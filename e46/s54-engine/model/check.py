"""Quantitative mesh tests using the same indexed source solids as the exports.
No rigid pair is exempt by part type. Surface tangency has zero common volume.
"""
from argparse import ArgumentParser
from collections import Counter,defaultdict
from math import floor
from time import perf_counter
import csv,json
import numpy as np
from build import assemble
from assembly import *
from interfaces import *
from motion import transform,service_path
EPS=1e-4

def pose(q,angle=0,vanos=(130,83)):
    p,r,scale=transform(q,angle,vanos)
    m=q.mesh if tuple(scale)==(1,1,1) else q.mesh.scale(tuple(scale))
    return placed(m,tuple(p),tuple(r))


def common(left,right):
    if left.is_empty() or right.is_empty():return 0.
    return (left^right).volume()


def aabb_pairs(bounds,active=None):
    """Incremental moving vs. static work. Never revisit a static pair."""
    positions=np.asarray(bounds)
    low,high=positions[:,:3],positions[:,3:]
    indices=range(len(bounds)) if active is None else active
    active=set(indices)
    for i in indices:
        hits=np.flatnonzero((low[:,0]<high[i,0]-1e-6)&(high[:,0]>low[i,0]+1e-6)&
                            (low[:,1]<high[i,1]-1e-6)&(high[:,1]>low[i,1]+1e-6)&
                            (low[:,2]<high[i,2]-1e-6)&(high[:,2]>low[i,2]+1e-6))
        for j in hits:
            if j>i or j not in active:yield i,j


def collisions(a,angle=0,vanos=(130,83),focus=None,debug=False):
    parts=list(a.parts.values())
    objects=[pose(p,angle,vanos) for p in parts]
    active=None if focus is None else [i for i,p in enumerate(parts) if focus(p)]
    issues=[]
    for i,j in aabb_pairs([m.bounding_box() for m in objects],active):
        overlap=common(objects[i],objects[j])
        if overlap>EPS:
            issues.append((round(overlap,6),parts[i].name,parts[j].name))
            if debug:print(issues[-1],flush=True)
    return sorted(issues,reverse=True)


def compact(a,issues):
    rows=defaultdict(list)
    for volume,first,second in sorted(issues,reverse=True):
        rows[tuple(sorted([a.parts[first].family,a.parts[second].family]))].append((volume,first,second))
    for key,items in rows.items():
        volume,one,two=items[0]
        print(f'{len(items):4} {volume:11.5f} mm3 {one} / {two}',flush=True)
    print(f'{len(issues)} pairs, {len(rows)} distinct master pairs',flush=True)


def inspect(a):
    seen=set()
    for q in a.parts.values():
        if id(q.mesh) in seen:continue
        seen.add(id(q.mesh))
        parts=q.mesh.decompose()
        positive=[p for p in parts if p.volume()>1e-5]
        if len(positive)!=1 or q.mesh.status()!=mf.Error.NoError:
            print(q.name,q.mesh.status(),len(parts),','.join(f'{m.volume():.2f}' for m in parts[:10]))
    print(f'{len(seen)} unique meshes')


if __name__=='__main__':
    ap=ArgumentParser()
    ap.add_argument('stage',type=int)
    ap.add_argument('--angle',type=float,default=0.)
    ap.add_argument('--phase',type=float,nargs=2,default=(130.,83.))
    ap.add_argument('--group',default='')
    ap.add_argument('--name',default='')
    ap.add_argument('--inspect',action='store_true')
    ap.add_argument('--verbose',action='store_true')
    args=ap.parse_args()
    a=assemble(args.stage)
    a.finish()
    if args.inspect:inspect(a)
    focus=None
    if args.group or args.name:
        focus=lambda p:(args.group and p.group in args.group.split(',')) or (args.name and args.name in p.name)
    start=perf_counter()
    results=collisions(a,args.angle,args.phase,focus,args.verbose)
    compact(a,results)
    print(f'Elapsed {perf_counter()-start:.2f}s',flush=True)


def rigid_signature(q):
    """Parts moved by exactly the same rigid transform can only have their
    initial common volume. Flexible springs always receive a fresh test."""
    m=q.motion
    if not m:return ('fixed',)
    if m['kind']=='spring':return (q.name,)
    if m['kind']=='spin' and not m.get('travel') and not m.get('axis',0):
        # A component on a sheave and a bolt seated on it have the same
        # rotation about X whenever ratio and the axis through YZ agree.
        return ('spin',m['ratio'],tuple(m.get('pivot',q.p))[1:],m.get('side'))
    if m['kind'] in ('rod','piston','valve','crank'):
        return (m['kind'],m.get('c'),m.get('side'))
    return (q.name,)


def sweep(a,phases=((130,83),(70,128),(70,83),(130,128)),inc=5,focus=None,output=None):
    """Test every changing pair. The cache key includes the master identity
    and relative transform, including non-uniform spring compression."""
    from scipy.spatial.transform import Rotation
    parts=list(a.parts.values())
    classes=[rigid_signature(q) for q in parts]
    movers=[i for i,q in enumerate(parts) if q.motion]
    use=[True if focus is None else bool(focus(q)) for q in parts]
    cam=[i for i in movers if parts[i].motion.get('side')]
    placed_mesh=[pose(q) for q in parts]
    bounds=np.array([m.bounding_box() for m in placed_mesh])
    matrices=np.tile(np.eye(4),(len(parts),1,1))
    def update(indices,deg,phase):
        if not indices:return
        poses=[transform(parts[i],deg,phase) for i in indices]
        p,r,s=map(np.asarray,zip(*poses))
        matrices[indices,:3,:3]=Rotation.from_euler('xyz',r,degrees=True).as_matrix()*s[:,None,:]
        matrices[indices,:3,3]=p
        for i in indices:
            m=parts[i].mesh.transform(matrices[i,:3])
            placed_mesh[i]=m
            bounds[i]=m.bounding_box()
    update(list(range(len(parts))),0,phases[0])
    cache={}
    violations={}
    candidates=tests=cached=0
    start=perf_counter()
    for phase in phases:
        indices=movers if phase==phases[0] else cam
        if not indices:continue
        for deg in range(0,721,inc):
            first=deg==0 and phase==phases[0]
            update(movers,deg,phase)
            inv=np.linalg.inv(matrices)
            for i,j in aabb_pairs(bounds,None if first else indices):
                if not (use[i] or use[j]):continue
                if not first and classes[i]==classes[j]:continue
                candidates+=1
                mi,mj=id(parts[i].mesh),id(parts[j].mesh)
                if mi>mj:mi,mj,i,j=mj,mi,j,i
                rel=(inv[i]@matrices[j])[:3]
                key=(mi,mj,(rel*1e7).round().astype('i8').tobytes())
                if key in cache:
                    overlap=cache[key];cached+=1
                else:
                    overlap=cache[key]=common(placed_mesh[i],placed_mesh[j])
                    tests+=1
                if overlap>EPS:
                    pair=tuple(sorted([parts[i].name,parts[j].name]))
                    if pair not in violations or overlap>violations[pair][0]:
                        violations[pair]=(overlap,deg,phase[0],phase[1])
            if deg%90==0:
                if output:
                    with Path(output).open('w',encoding='utf8',newline='') as f:
                        writer=csv.writer(f)
                        writer.writerow(['part1','part2','peak_mm3','crank_deg','intake','exhaust'])
                        for k,vv in sorted(violations.items(),key=lambda q:-q[1][0]):writer.writerow([*k,*vv])
                print(f'{phase} {deg}°: {len(violations)} collisions, {tests} CSG tests, {cached} rigid repeats, {perf_counter()-start:.1f}s',flush=True)
    compact(a,[(res[0],*key) for key,res in violations.items()])
    return violations
