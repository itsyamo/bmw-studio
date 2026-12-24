"""Write portable binary glTF with per-instance extras, metre scale and native pivots."""
from collections import defaultdict
from math import radians, sin, cos, sqrt
import json, struct
import numpy as np
from assembly import GROUPS, MATERIALS, PHASES
from solids import B, E, DATA, FULL, M, ROOT, xyz

def quat(rot):
    x,y,z=[radians(a)*.5 for a in rot]
    a,b,c=sin(x),sin(y),sin(z)
    d,e,f=cos(x),cos(y),cos(z)
    return (a*e*f-d*b*c, d*b*f+a*e*c, d*e*c-a*b*f, d*e*f+a*b*c)


def linear(h):
    def f(c):
        c=c/255
        return c/12.92 if c<.04045 else ((c+.055)/1.055)**2.4
    return [f(int(h[i:i+2],16)) for i in (0,2,4)]


def finishes(part, pos, normal, triangles):
    # Material boundaries are triangles on one body, not duplicates laid on top.
    if not part.paint:
        return {part.material:triangles}
    from finishes import masks
    keep=np.ones(len(triangles),dtype=bool)
    regions=defaultdict(list)
    for mat,mask in masks(part, pos[triangles].mean(axis=1), normal[triangles].mean(axis=1)):
        mask=mask&keep
        if np.any(mask):
            regions[mat].append(triangles[mask])
            keep[mask]=False
    if np.any(keep): regions[part.material].append(triangles[keep])
    result={key:faces[0] if len(faces)==1 else np.concatenate(faces) for key,faces in regions.items()}
    assert sum(map(len,result.values()))==len(triangles), part.name
    return result


class GLB:
    def __init__(self,asm):
        self.asm=asm
        self.bin=bytearray()
        self.js=dict(asset=dict(version='2.0',generator='S54B32 · Manifold mesh assembly'),
                     scene=0,scenes=[dict(name='BMW E46 M3',nodes=[0])],
                     nodes=[],meshes=[],materials=[],accessors=[],bufferViews=[],buffers=[])
        self.ids={}
        self.meshes={}
        self.mats={}
        self.count=0
        self.nodes=self.js['nodes']
        self.accessor_cache={}

    def acc(self,array,typ,target=None,bounds=False):
        array=np.ascontiguousarray(array)
        kinds={'float32':5126,'uint16':5123,'uint32':5125}
        while len(self.bin)%4:self.bin.append(0)
        off=len(self.bin)
        self.bin.extend(array.tobytes())
        index=len(self.js['bufferViews'])
        self.js['bufferViews'].append(dict(buffer=0,byteOffset=off,byteLength=array.nbytes))
        if target: self.js['bufferViews'][-1]['target']=target
        a=dict(bufferView=index,componentType=kinds[array.dtype.name],count=len(array),type=typ)
        if bounds:
            a.update(min=np.atleast_1d(array.min(axis=0)).tolist(),max=np.atleast_1d(array.max(axis=0)).tolist())
        self.js['accessors'].append(a)
        return len(self.js['accessors'])-1

    def material(self,mat):
        if mat not in self.mats:
            h,metal,rough,title=MATERIALS[mat]
            alpha=.14 if mat=='guide' else 1.
            desc=dict(name=mat,extras={'description':title},
                      pbrMetallicRoughness=dict(baseColorFactor=linear(h)+[alpha],
                            metallicFactor=metal,roughnessFactor=rough))
            if alpha<1: desc.update(alphaMode='BLEND',doubleSided=True)
            self.mats[mat]=len(self.js['materials'])
            self.js['materials'].append(desc)
        return self.mats[mat]

    def mesh(self,q):
        key=(id(q.mesh),q.material,q.paint)
        if key not in self.meshes:
            m=q.mesh
            if m.is_empty() or m.volume()<=0:
                raise ValueError(f'{q.name}: {m.status()}, {m.num_tri()} triangles, vol {m.volume()}')
            raw=m.calculate_normals(40).to_mesh64()
            points=raw.vert_properties[:,:3]
            normals=raw.vert_properties[:,3:6].copy()
            norm=np.linalg.norm(normals,axis=1)
            bad=norm<.00001
            normals[bad]=[0,0,1]
            normals/=np.linalg.norm(normals,axis=1)[:,None]
            if not np.all(np.isfinite(points)) or not np.all(np.isfinite(normals)):
                raise ValueError(f'Non-finite geometry on {q.name}')
            attrs=dict(POSITION=self.acc((points*.001).astype('<f4'),'VEC3',34962,True),
                       NORMAL=self.acc(normals.astype('<f4'),'VEC3',34962))
            prim=[]
            for mat,t in finishes(q,points,normals,raw.tri_verts).items():
                idx=t.reshape(-1).astype(np.uint16 if len(points)<65535 else np.uint32)
                prim.append(dict(attributes=attrs,
                    indices=self.acc(idx,'SCALAR',34963),material=self.material(mat)))
            self.meshes[key]=(len(self.js['meshes']),m.num_tri())
            self.js['meshes'].append(dict(name=q.family,primitives=prim))
        idx,count=self.meshes[key]
        self.count+=count
        return idx

    def node(self,name,parent=None,**kwargs):
        idx=len(self.nodes)
        if name in self.ids: raise ValueError(name)
        self.ids[name]=idx
        self.nodes.append(dict(name=name,**kwargs))
        if parent is not None: self.nodes[parent].setdefault('children',[]).append(idx)
        return idx

    def build(self,animations=True):
        asm=self.asm
        order=asm.finish()
        root=self.node('S54_ROOT',rotation=[-sqrt(.5),0,0,sqrt(.5)],extras=dict(
            variant='US E46 M3 · S54B32 · 6MT', axes='+X rear, +Y exhaust, +Z bore',stage=asm.stage,
            scale='1 unit = 1 metre. Mechanical dimensions and directions in extras use native mm and Z up.',
            datum=DATA,phases=PHASES,groups=GROUPS,
            usage='Interactive reference model. Estimated surfaces and layouts are not shop dimensions.'))
        for group,title in GROUPS.items():
            subs=defaultdict(list)
            for q in asm.parts.values():
                if q.group==group: subs[q.sub].append(q)
            if not subs: continue
            group_id=self.node(group,root,extras=dict(display_name=title))
            for sub,parts in subs.items():
                si=self.node(group+'_'+sub,group_id,extras=dict(display_name=sub))
                for q in parts:
                    from motion import transform
                    pos,rot,scale=transform(q,0)
                    extra=q.metadata()
                    extra['pivot_mm']=pos.tolist()
                    extra['seated_pivot_mm']=q.p
                    self.node(q.name,si,mesh=self.mesh(q),translation=(pos*.001).tolist(),
                              scale=scale.tolist(),rotation=quat(rot),extras=extra)
        if animations and asm.stage>=2:
            from motion import clips
            clips(self,order)
        return self

    def channel(self,anim,node,property_name,times,values,interpolation='LINEAR'):
        def once(a,typ):
            a=np.asarray(a,dtype='<f4')
            key=(typ,a.tobytes())
            if key not in self.accessor_cache:
                self.accessor_cache[key]=self.acc(a,typ,bounds=typ=='SCALAR')
            return self.accessor_cache[key]
        i=len(anim['samplers'])
        anim['samplers'].append(dict(input=once(times,'SCALAR'),
            output=once(values,'VEC4' if property_name=='rotation' else 'VEC3'),interpolation=interpolation))
        anim['channels'].append(dict(sampler=i,target=dict(node=self.ids[node],path=property_name)))

    def save(self,path):
        while len(self.bin)%4:self.bin.append(0)
        self.js['buffers']=[dict(byteLength=len(self.bin))]
        js=json.dumps(self.js,separators=(',',':'),ensure_ascii=False,allow_nan=False).encode('utf8')
        js+=b' '*(-len(js)%4)
        size=len(js)+len(self.bin)+28
        path.parent.mkdir(parents=True,exist_ok=True)
        # Readers can keep using the previous model during a rebuild.
        tmp=path.with_suffix('.glb.tmp')
        with tmp.open('wb') as f:
            f.write(struct.pack('<4sIII4s',b'glTF',2,size,len(js),b'JSON'))
            f.write(js)
            f.write(struct.pack('<I4s',len(self.bin),b'BIN\0'))
            f.write(self.bin)
        tmp.replace(path)
        print(f'{path.name}: {len(self.asm.parts)} nodes, {len(self.meshes)} masters, '
              f'{self.count:,} instanced triangles, {size/1e6:.2f} MB',flush=True)
