"""Read the delivered GLB independently of the modeler's in-memory meshes.
All primitives of a part are welded by *identical* exported coordinates.
The count includes each visible instance, even when several share a mesh.
"""
from pathlib import Path
from collections import Counter
from argparse import ArgumentParser
import json,struct,csv
import numpy as np


class Asset:
    def __init__(self,path):
        self.path=Path(path)
        raw=self.path.read_bytes()
        magic,version,size,lenj,typ=struct.unpack_from('<4s4I',raw)
        assert magic==b'glTF' and version==2 and size==len(raw) and typ==0x4e4f534a
        self.g=json.loads(raw[20:20+lenj])
        lenb,typ=struct.unpack_from('<II',raw,lenj+20)
        assert typ==0x004e4942 and lenb==len(raw)-lenj-28
        self.bin=memoryview(raw)[lenj+28:]
        self.nodes=self.g['nodes']
        self.instances=Counter(n['mesh'] for n in self.nodes if 'mesh' in n)
        self.parts={q['name']:q for q in self.nodes if 'mesh' in q}
        assert len(self.parts)==sum(self.instances.values())

    def acc(self,index):
        a=self.g['accessors'][index]
        view=self.g['bufferViews'][a['bufferView']]
        assert 'byteStride' not in view
        offset=a.get('byteOffset',0)+view.get('byteOffset',0)
        n={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']]
        dt={5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']]
        return np.frombuffer(self.bin,dt,a['count']*n,offset).reshape(-1,n)

    def geometry(self,index):
        prim=self.g['meshes'][index]['primitives']
        assert len(set(p['attributes']['POSITION'] for p in prim))==1
        x=self.acc(prim[0]['attributes']['POSITION'])
        t=np.vstack([self.acc(p['indices']).reshape(-1,3) for p in prim])
        # Seam normals and material splits in glTF do not split the solid.
        _,keep,remap=np.unique(x.view('V12').ravel(),return_index=True,return_inverse=True)
        return x[keep].astype(float)*1000,remap.ravel()[t]

    def report(self,limit=10,thorough=False):
        if thorough:
            from scipy.sparse import coo_matrix
            from scipy.sparse.csgraph import connected_components
            from igl.copyleft.cgal import remesh_self_intersections as crossings
        names={}
        for k,p in self.parts.items():names.setdefault(p['mesh'],k)
        problems=Counter();seen=0;tris=0;all_tris=0
        for i in self.instances:
            p,t=self.geometry(i)
            tris+=len(t);all_tris+=len(t)*self.instances[i]
            u,v,w=p[t[:,0]],p[t[:,1]],p[t[:,2]]
            cross=np.cross(v-u,w-u)
            volume=np.sum(u*cross)/6
            e=np.concatenate([t[:,[0,1]],t[:,[1,2]],t[:,[2,0]]])
            edges=e[:,0]*len(p)+e[:,1]
            reverse=e[:,1]*len(p)+e[:,0]
            z=int(np.sum(np.all(cross==0,axis=1)))
            dupe=len(edges)-len(np.unique(edges))
            holes=np.count_nonzero(np.sort(edges)!=np.sort(reverse))
            issues={k:int(q) for k,q in dict(zero=z,duplicated=dupe,open=holes,
                    inverted=volume<=0,nonfinite=not np.isfinite(p).all()).items() if q}
            if thorough:
                # A vented or hollow body is one solid. An entirely closed
                # interior (e.g. sodium cavity) has negative signed volume.
                graph=coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),shape=(len(p),len(p)))
                count,component=connected_components(graph,directed=False)
                volumes=np.bincount(component[t[:,0]],weights=(u*cross).sum(axis=1)/6)
                outer=np.count_nonzero(volumes>0)
                if outer!=1:issues['exterior shells']=int(outer)
                if np.count_nonzero(volumes)!=count:issues['zero volume shell']=1
                _,_,pairs,_,_=crossings(p,t.astype('int64'),True,False)
                if len(pairs):issues['crossings']=len(pairs)
            if issues:
                if seen<limit:print(names[i],issues)
                problems.update(issues)
                seen+=1
        print(self.path.name, len(self.parts),'part instances,',len(self.instances),
              'meshes,',tris,'unique faces,',all_tris,'drawn')
        print('Issues:',seen,'meshes',dict(problems))
        self.triangles=all_tris
        return seen

    def circular(self,k,times,values):
        """Check serialized Hermite motion against a rigid circle between keys."""
        node=self.parts[k]
        cfg=node['extras']['motion']
        center=np.asarray(cfg.get('pivot',[0.,0.,0.]))*.001
        a,b,c=np.asarray(values,dtype=float).reshape(-1,3,3).transpose(1,0,2)
        assert np.array_equal(a,c)
        assert len(times)==145 and np.isfinite(values).all()
        speed=np.deg2rad(120*cfg.get('ratio',.5 if cfg['kind']=='cam' else 1.))
        dt=np.diff(times.astype(float))[:,None]
        delta=np.asarray(node['translation'])-center
        for u in (0.,.25,.5,.75,1.):
            interpolated=(1-u)**2*((1+2*u)*b[:-1]+dt*u*c[:-1])+u**2*((3-2*u)*b[1:]+dt*(u-1)*a[1:])
            theta=(times[:-1].astype(float)+u*dt.ravel())*speed
            y,z=delta[1:]
            target=center+np.column_stack((np.full(len(theta),delta[0]),
                y*np.cos(theta)-z*np.sin(theta),z*np.cos(theta)+y*np.sin(theta)))
            error=np.linalg.norm(target-interpolated,axis=1).max()*1000
            assert error<.00012,(k,error)
            self.orbit_error=max(getattr(self,'orbit_error',0.),error)

    def gauge(self):
        """Fit circles to mesh stations, independently of the metadata and recipes.

        Input locations select each seating surface. Solve for the centre
        and radius, require circumferential coverage, and check residuals.
        """
        def surface(key):
            n=self.parts[key]
            assert np.allclose(n['rotation'],[0,0,0,1]) and np.allclose(n['scale'],1)
            return self.geometry(n['mesh'])[0]+np.asarray(n['translation'])*1000

        def ring(p,centre,radius,sector=320):
            candidates=p-np.asarray(centre)
            delta=candidates[np.abs(np.linalg.norm(candidates,axis=1)-radius)<.0001]
            phi=np.sort(np.arctan2(delta[:,1],delta[:,0]))
            span=360-np.degrees(np.max(np.diff(np.r_[phi,phi[0]+2*np.pi])))
            assert len(delta)>=20 and span>sector,(centre,radius,len(delta),span)
            h=np.column_stack((2*delta,np.ones(len(delta))))
            u,_,_,_=np.linalg.lstsq(h,np.sum(delta*delta,axis=1),rcond=None)
            r=np.sqrt(u[2]+u[:2]@u[:2])
            assert np.linalg.norm(u[:2])<.0001 and abs(r-radius)<.0001
            return u[:2]+centre,2*r

        block=surface('BLK_block')
        crank=surface('ROT_crankshaft')
        heads=block[block[:,2]>200,:2]
        holes=[ring(heads,(x,0),43.5) for x in np.arange(6)*91.]
        xs=np.asarray([p[0][0] for p in holes])
        assert np.allclose(np.diff(xs),91,rtol=0,atol=.0001)
        assert abs(xs[-1]-xs[0]-455)<.0001
        def section(x):
            return crank[abs(crank[:,0]-x)<14.8,1:]
        mains=[ring(section(x),(0,0),30) for x in xs[0]-45.5+np.arange(7)*91.]
        pins=[]
        for i,x in enumerate(xs,1):
            pin=np.array(self.parts[f'ROT_rod_c{i}']['translation'])*1000
            assert abs(pin[0]-x)<.0001 and abs(np.linalg.norm(pin[1:])-45.5)<.0001
            pins.append(ring(section(x),pin[1:],24.5))
        rod=self.geometry(self.parts['ROT_rod_c1']['mesh'])[0][:,1:]
        big,_=ring(rod,(0,0),26.5,160)
        small,_=ring(rod,(0,139),10.5075)
        length=np.linalg.norm(small-big)
        assert abs(length-139)<.0001
        print('Bore diameters',np.round([v[1] for v in holes],4),
              'mm, span %.5f mm'%(xs[-1]-xs[0]))
        print('Main journals',np.round([v[1] for v in mains],4),
              'mm, crankpins',np.round([v[1] for v in pins],4),'mm, rod %.5f mm'%length)

    def delivery(self):
        self.gauge()
        """Check the actual glTF accessors and hierarchy, without model imports."""
        assert self.nodes[0]['name']=='S54_ROOT'
        assert self.g['scenes'][0]['nodes']==[0]
        root=self.nodes[0]
        assert root['extras']['stage']==7
        assert np.allclose(root['rotation'],[-.5**.5,0,0,.5**.5])
        for x in ('translation','scale','matrix'):assert x not in root
        assert len(set(n['name'] for n in self.nodes))==len(self.nodes)
        parent={}
        for i,q in enumerate(self.nodes):
            for j in q.get('children',[]):
                assert j not in parent
                parent[j]=i
        assert set(parent)==set(range(1,len(self.nodes)))
        info={k:q['extras'] for k,q in self.parts.items()}
        with (self.path.parents[1]/'S54_parts.csv').open(encoding='utf-8-sig',newline='') as f:
            rows={q['part_id']:q for q in csv.DictReader(f)}
        assert set(rows)==set(info), set(rows)^set(info)
        counts=Counter(e['master'] for e in info.values())
        assert sorted(e['sequence'] for e in info.values())==list(range(1,len(info)+1))
        assert set(e['removal_step'] for e in info.values())==set(range(1,15))
        for i,q in enumerate(self.nodes):
            if 'mesh' not in q:
                if i:assert not any(x in q for x in ('translation','rotation','matrix','scale'))
                continue
            k=q['name']
            e=info[k]
            sub=parent[i];group=parent[sub]
            assert parent[group]==0 and self.nodes[group]['name']==e['group']==k.split('_')[0],k
            assert self.nodes[sub]['extras']['display_name']==e['subassembly']
            assert e['part_id']==k and e['material'] and e['display_name']
            assert e['quantity_in_engine']==counts[e['master']]
            row=rows[k]
            for key in ('material','group','removal_step','master','quantity_in_engine','sequence'):
                assert str(e[key])==row[key],(k,key,e[key],row[key])
            assert int(row['quantity'])==1 and row['name']==e['display_name']
            assert e['dimension_confidence'] in ('estimated','exact','measured')
            assert e['removal_distance_mm']>0 and abs(np.linalg.norm(e['removal_direction'])-1)<1e-8
            assert e['service_unit'] in info and len(e['service_actions'])>0,k
            assert set(e['fastened_by'])<=set(e['blocked_by'])
            assert all(info[j]['sequence']<e['sequence'] for j in e['blocked_by']),k
            assert np.max(np.abs(np.array(q['translation'])*1000-e['pivot_mm']))<1e-6
            assert abs(np.linalg.norm(q['rotation'])-1)<1e-8 and min(q['scale'])>0
        x=[self.parts['ROT_piston_c'+str(i)]['translation'][0] for i in range(1,7)]
        assert np.allclose(x,np.arange(6)*.091,rtol=0,atol=1e-9)
        assert np.allclose(self.parts['ROT_crankshaft']['translation'],[0,0,0])
        animations=self.g['animations']
        assert [a['name'] for a in animations]==['S54_720_cycle','S54_disassembly']
        motion={}
        for anim in animations:
            name=anim['name']
            channels=motion[name]={}
            total=0
            for channel in anim['channels']:
                q=self.nodes[channel['target']['node']]
                k=q['name'];prop=channel['target']['path']
                sampler=anim['samplers'][channel['sampler']]
                times=self.acc(sampler['input']).ravel()
                values=self.acc(sampler['output'])
                if sampler.get('interpolation')=='CUBICSPLINE':
                    assert prop=='translation' and name=='S54_720_cycle'
                    self.circular(k,times,values)
                    values=values[1::3]
                assert len(times)==len(values) and np.all(np.diff(times)>0),(k,name,prop)
                assert times[0]>=0 and np.isfinite(values).all()
                assert k in info and prop in ('translation','rotation','scale')
                total=max(total,times[-1])
                delta=np.abs(values[0]-q[prop])
                if prop=='rotation':
                    delta=np.minimum(delta,np.abs(values[0]+q[prop]))
                    assert np.max(abs(np.linalg.norm(values,axis=1)-1))<2e-6
                assert np.max(delta)<1e-6,(k,name,prop,delta)
                assert (k,prop) not in channels
                channels[k,prop]=(times,values)
            print(name,len(channels),'channels',round(float(total),3),'seconds')
        cycle,teardown=motion.values()
        stroke=[]
        for c in range(1,7):
            times,values=cycle['ROT_piston_c'+str(c),'translation']
            assert len(times)==721 and abs(times[-1]-6)<1e-6
            angle=np.radians(np.arange(721)-((c-1 if c<4 else 6-c)*120))
            z=45.5*np.cos(angle)+np.sqrt(139**2-(45.5*np.sin(angle))**2)
            assert np.max(np.abs(values[:,2]*1000-z))<.00004,c
            stroke.append(float(np.ptp(values[:,2])*1000))
            _,big=cycle['ROT_rod_c'+str(c),'translation']
            delta=(values.astype(float)-big.astype(float))*1000
            assert np.max(abs(np.linalg.norm(delta,axis=1)-139))<.00004,c
            assert np.max(abs(big[:,1]*1000+45.5*np.sin(angle)))<.00004,c
            assert np.max(abs(big[:,2]*1000-45.5*np.cos(angle)))<.00004,c
        for k in info:
            _,s=teardown[k,'scale']
            assert np.all(s[-1]==(1 if k=='BLK_block' else 0)),k
        if hasattr(self,'orbit_error'):print(f'Between-key orbit error at quarter intervals {self.orbit_error:.8f} mm')
        print('All part names, family counts, parents, pivots, dependencies and poses checked.')
        print('Pitch',np.diff(x).round(6),'m, strokes in mm',np.round(stroke,5))
        if self.path.name=='S54_realtime.glb':assert self.triangles<=1_500_000
        return {k:(q['translation'],q['rotation'],q['scale'],q['extras']) for k,q in self.parts.items()}


if __name__=='__main__':
    parser=ArgumentParser()
    parser.add_argument('glb',type=Path,nargs='+')
    parser.add_argument('--limit',type=int,default=10)
    parser.add_argument('--thorough',action='store_true',help='Check shell orientation, connectedness and exact triangle intersections')
    parser.add_argument('--delivery',action='store_true',help='Require the service metadata, Kinematics and parts table')
    args=parser.parse_args()
    failures=0
    editions=[]
    for path in args.glb:
        model=Asset(path)
        failures+=model.report(args.limit,args.thorough)
        if args.delivery:editions.append(model.delivery())
    if editions:assert all(x==editions[0] for x in editions), 'Editions differ'
    raise SystemExit(bool(failures))
