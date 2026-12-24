"""Derive a small installed view from the S54 stand and the supplied car.
Run from any directory with the Python dependencies of e46/s54-engine.
The installed pose is a visual estimate. The engine exports remain untouched.
"""
from pathlib import Path
from functools import lru_cache
from math import sin, cos, pi, radians
import json, base64, gzip, struct, io, argparse
import numpy as np
from scipy.spatial.transform import Rotation

HERE=Path(__file__).resolve().parent
CAR=HERE.parent
STAND=CAR/'s54-engine'
SOURCE=STAND/'assets'/'S54_realtime.glb'
I=np.eye(3)
# Translate the bore 1 / crank origin into car XYZ, millimetres.
ORIGIN=np.array([1450.,377.,77.])
TILT=4.
def basis(deg=TILT):
    s,c=sin(radians(deg)),cos(radians(deg))
    return np.array([[-1.,0.,0.],[0.,-s,c],[0.,c,s]])

def native_parts():
    buf=SOURCE.read_bytes()
    size=struct.unpack_from('<I',buf,12)[0]
    gltf=json.loads(buf[20:20+size])
    @lru_cache(None)
    def read(i):
        a=gltf['accessors'][i]
        b=gltf['bufferViews'][a['bufferView']]
        width={'SCALAR':1,'VEC3':3}[a['type']]
        typ={5126:'<f4',5123:'<u2',5125:'<u4'}[a['componentType']]
        start=28+size+b.get('byteOffset',0)+a.get('byteOffset',0)
        return np.frombuffer(buf,dtype=typ,count=a['count']*width,offset=start).reshape((-1,3))
    mats=[m['name'] for m in gltf['materials']]
    for node in gltf['nodes']:
        if 'mesh' not in node:continue
        R=Rotation.from_quat(node['rotation']).as_matrix()
        mx=R*np.asarray(node['scale'])
        v=np.array(node['translation'])*1000
        name=node['name']
        for prim in gltf['meshes'][node['mesh']]['primitives']:
            a=prim['attributes']
            pos=read(a['POSITION'])@(mx.T*1000)+v
            normals=read(a['NORMAL'])@R.T
            yield name,mats[prim['material']],pos,normals,read(prim['indices'])

def car_parts():
    doc=json.loads((CAR/'car.json').read_text(encoding='utf-8'))
    buf=base64.b64decode(doc['bin'])
    for q in doc['pieces']:
        n=q['nv'];offset=q['off']
        p=np.frombuffer(buf,dtype='<u2',count=n*3,offset=offset).reshape((-1,3))
        p=(np.asarray(q['lo'])+p*np.asarray(q['sc'])/65535)*1000
        start=offset+((n*6+3)&~3)+n*12
        tri=np.frombuffer(buf,dtype='<u'+str(q['w']),count=q['ni'],offset=start).reshape((-1,3))
        yield q['slot'],p,tri


def installed():
    # Keep the same geometry and metre scale as the stand. The other model
    # remains the authoritative copy of all hidden/internal components.
    for name,mat,p,n,f in native_parts():
        if name.startswith(('ROT_','REA_clutch','REA_flywheel','TIM_chain')):continue
        q=p@basis().T+ORIGIN
        if q[:,1].max()<235:continue
        yield mat,q,n@basis().T,f

def merge(stream):
    v,n,t,m=[],[],[],[]
    total=0; names=[]
    for mat,points,normals,tri in stream:
        if not len(tri):continue
        if mat not in names:names.append(mat)
        v.append(points);n.append(normals);t.append(tri.astype('i')+total)
        m.append(np.full(len(tri),names.index(mat),'i'))
        total+=len(points)
    return names,np.vstack(v),np.vstack(n),np.vstack(t),np.concatenate(m)

def cast_scene(v,f):
    from embreex.rtcore_scene import EmbreeScene
    from embreex.mesh_construction import TriangleMesh
    scene=EmbreeScene()
    obj=TriangleMesh(scene,v.astype('f'),f.astype('i'))
    return scene

def visible(v,f,quality):
    # Static outer surfaces visible from above and from either side. A generous
    # ring of neighbouring faces keeps tiny hardware intact at close range.
    s=cast_scene(v,f)
    mask=np.zeros(len(f),bool)
    extent=705.
    eye=np.array([1280.,530.,0.])
    lat=[.24,.54,.90,1.27] if quality else [.3,.94]
    beams=[(tilt,j*pi/5+tilt*.39) for tilt in lat for j in range(10)]+[(1.57,0.)]
    for tilt,yaw in beams:
        d=np.array([cos(yaw)*cos(tilt),sin(tilt),sin(yaw)*cos(tilt)])
        u=np.array([sin(yaw),0.,-cos(yaw)])
        w=np.cross(u,d)
        # Two slightly different sampling lattices for distant oblique views.
        size=840 if quality else 382
        q=np.linspace(-extent,extent,size,dtype='f')
        grid=(eye+1300*d+u*q[:,None]+w*q[:,None,None]).reshape(-1,3).astype('f')
        hit=s.run(grid,np.tile((-d).astype('f'),(len(grid),1)))
        mask[hit[hit>=0]]=True
    seen=np.zeros(len(v),bool)
    seen[f[mask]]=True
    mask|=seen[f].any(axis=1)
    return mask

def ambient(v,f,n,quality):
    import igl.embree as eb
    pts=v+n*.075
    return np.clip(eb.ambient_occlusion(np.ascontiguousarray(v,'d'),f.astype('int64'),
                       np.ascontiguousarray(pts,'d'),np.ascontiguousarray(n,'d'),64 if quality else 12),0,1)

def prepare(assets,quality,trim=False):
    names,v,n,t,m=merge(assets)
    if trim:
        mask=visible(v,t,quality)
        print('Bay visible triangles',mask.sum(),'of',len(t),flush=True)
        t=t[mask];m=m[mask]
    used,idx=np.unique(t.ravel(),return_inverse=True)
    v=v[used];n=n[used]
    t=idx.reshape(-1,3)
    ao=ambient(v,t,n,quality)
    for k,name in enumerate(names):
        if np.any(m==k):
            want,tri=np.unique(t[m==k].ravel(),return_inverse=True)
            yield name,v[want],n[want],tri,ao[want]

def pack(parts,fp):
    def raw(a):fp.write(a.tobytes(order='C'))
    for key,v,n,idx,ao in parts:
        h=json.dumps(dict(m=key,n=len(v),i=len(idx)),separators=(',',':')).encode()
        fp.write(struct.pack('<I',len(h)));fp.write(h)
        raw(np.rint(v*12).astype('<i2'))
        raw(np.rint(np.clip(n,-1,1)*127).astype('b'))
        raw(np.rint(ao*255).astype('B'))
        raw(idx.astype('<u4' if len(v)>65535 else '<u2'))

def check_mount():
    # First surface hit looking UP. Missing hits in the vent and behind the
    # bonnet are explicitly excluded. The threshold is for this drawing only.
    from body import surround
    car={k:(p,t) for k,p,t in car_parts()}
    context=surround({k:p for k,(p,t) in car.items()})
    _,v,n,f,m=merge(q for q in context if q[0].startswith('lid_'))
    layers={'skin':cast_scene(*car['hood']),'liner and fittings':cast_scene(v,f)}
    def verify(kind,assets):
        xyz=np.vstack([p[np.unique(t)] for k,p,n,t in assets if p[:,1].max()>640])
        r=np.ascontiguousarray(xyz[xyz[:,1]>640],dtype='f')
        start=r.copy();start[:,1]=0.
        for name,scene in layers.items():
            hit=scene.run(start,np.tile([0.,1.,0.],(len(start),1)).astype('f'),output=1)
            ok=hit['primID']>=0
            gap=hit['tfar'][ok]-r[ok,1]
            print(f'{kind} / {name}: {ok.sum()}/{len(r)} rays, min {gap.min():.3f} mm')
            if gap.min()<6:raise ValueError('Review the bonnet envelope and the installed pose.')
    verify('Engine',installed())
    verify('Surrounds',(q for q in context if not q[0].startswith('lid_') and q[0] not in ('ram','rod')))

if __name__=='__main__':
    a=argparse.ArgumentParser()
    a.add_argument('--draft',action='store_true')
    a.add_argument('--body',action='store_true')
    a.add_argument('--mount',action='store_true')
    args=a.parse_args()
    check_mount()
    if not args.body:
        buf=io.BytesIO()
        pack(prepare(installed(),not args.draft,True),buf)
        (HERE/'motor.bin').write_bytes(gzip.compress(buf.getvalue(),compresslevel=8,mtime=0))
    if not args.mount:
        from body import surround
        buf=io.BytesIO()
        pack(prepare(surround(dict((n,p) for n,p,f in car_parts())),not args.draft),buf)
        (HERE/'frame.bin').write_bytes(gzip.compress(buf.getvalue(),compresslevel=8,mtime=0))
