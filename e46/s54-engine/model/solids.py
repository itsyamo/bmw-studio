"""Small millimetre-scale solid modelling vocabulary for the S54.
A part is generated as a closed triangle mesh using Manifold. Right-handed
coordinates, X to flywheel, Y to exhaust, Z along the bores. Angles in degrees.
"""
from functools import lru_cache
from math import ceil, atan2, cos, degrees, hypot, pi, radians, sin, sqrt, tan
from pathlib import Path
from types import SimpleNamespace
import json
import os

import manifold3d as mf
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
DATA = json.loads((ROOT / 'model/datums.json').read_text(encoding='utf8'))
B, E, D = [SimpleNamespace(**DATA[k]) for k in ('spec', 'envelope', 'drawing')]
FULL = os.environ.get('S54_DETAIL') == 'full'
WEB = os.environ.get('S54_DETAIL', 'web') == 'web'
R = B.stroke / 2
XS = [i * B.pitch for i in range(B.cylinders)]
MID = XS[-1]/2
BASE = E.deck + E.gasket
TOP = BASE + E.headHeight
CAMZ = BASE + E.camAboveHeadFace
MAIN = E.mainX
BORE_N = 192 if FULL else 96
M, CS = mf.Manifold, mf.CrossSection
v = lambda a: np.asarray(a, dtype=float)
unit = lambda a: v(a) / np.linalg.norm(a)
xyz = (0, 0, 0)
X, Y, Z = (1,0,0), (0,1,0), (0,0,1)
NX, NY, NZ = (-1,0,0), (0,-1,0), (0,0,-1)


class Gauge(int):
    """Keep coaxial bearing, seal and tool profiles matched at each LOD."""


def fit(n,web=None):
    return Gauge(web if WEB and web is not None else n)


def resolution(radius,n,arc=360):
    if not WEB or n<=14 or isinstance(n,Gauge):return int(n)
    # Keep planar tooling profiles (hex, splines) and the roundness of
    # gauge surfaces. Use a chord tolerance elsewhere.
    if n>=80:return n
    r=float(radius)
    rounded=4*int(ceil(pi*sqrt(max(r,0.)/(2*.17))/4.))
    if arc<360:rounded=int(ceil(rounded*arc/360))
    return min(n,max(12,rounded))


def quality(r):
    n = 12 if r < 3 else 16 if r < 7 else 20 if r < 13 else 32 if r < 35 else 48 if r < 80 else 64
    return n*2 if FULL else n


def union(*args):
    return M.batch_boolean([x for x in args if x is not None], mf.OpType.Add)


def cut(base, *args):
    return M.batch_boolean([base, *(x for x in args if x is not None)], mf.OpType.Subtract)


def hull(*args):
    return M.batch_hull(list(args))


def section(points):
    pts = np.asarray(points, dtype=np.float64)
    if np.dot(pts[:,0], np.roll(pts[:,1],-1)) < np.dot(pts[:,1], np.roll(pts[:,0],-1)):
        pts = pts[::-1].copy()
    return CS(pts)


def turn(m, axis):
    if axis == 'x':
        return m.rotate((0,90,0))
    if axis == 'y':
        return m.rotate((-90,0,0))
    if axis == 'z':
        return m
    raise ValueError(axis)


def placed(m, where=xyz, rot=xyz):
    return m.rotate(tuple(rot)).translate(tuple(where))


def round_rect(w,h,r):
    r = min(r, min(w,h)*.499)
    if r < .001:
        return CS.square((w,h),True)
    return CS.square((w-2*r,h-2*r),True).offset(r,quality=24 if FULL else (8 if WEB else 12))


def box(size,pos=xyz,r=0,axis='z',bevel=0):
    """Dimensions always in engine axes. Round the section perpendicular to axis."""
    x,y,z = size
    if min(size) <= 0:
        raise ValueError(size)
    if r == 0 and bevel == 0:
        return M.cube(size, True).translate(tuple(pos))
    w,h,l = {'x':(z,y,x),'y':(x,z,y),'z':(x,y,z)}[axis]
    r = min(r,.499*min(w,h))
    bevel = min(bevel, .49*min(w,h,l))
    if not bevel:
        m = M.extrude(round_rect(w,h,r),l).translate((0,0,-l/2))
    else:
        # The end sections recede on a quarter-circle, not just a 45° chamfer.
        shapes = []
        count = 4 if FULL else (1 if WEB and bevel<1.7 else 2)
        for i in range(count+1):
            a = pi/2*i/count
            d = bevel*(1-cos(a))
            t = l-2*bevel*(1-sin(a))
            shapes.append(M.extrude(round_rect(w-2*d,h-2*d,max(0,r-d)),t).translate((0,0,-t/2)))
        m=hull(*shapes)
    return turn(m,axis).translate(tuple(pos))


def cyl(r,h,pos=xyz,axis='z',n=None,r2=None):
    return turn(M.cylinder(h,r,r if r2 is None else r2,resolution(r,n or quality(r)),True),axis).translate(tuple(pos))


def ring(ro,ri,h,pos=xyz,axis='z',n=None,arc=360,angle=0):
    n=n or quality(ro)
    if not ri:
        return cyl(ro,h,pos,axis,n)
    if not ro>ri>0:
        raise ValueError((ro,ri,h))
    return lathe([(ri,-h/2),(ro,-h/2),(ro,h/2),(ri,h/2)],pos,axis,n,arc,angle)


def lathe(points,pos=xyz,axis='z',n=None,arc=360,angle=0):
    r=max(x[0] for x in points)
    n=resolution(r,n or quality(r),arc)
    m=M.revolve(section(points),n,arc)
    return turn(m.rotate((0,0,angle)) if angle else m,axis).translate(tuple(pos))


def torus(r,t,pos=xyz,axis='z',n=None,sides=None,arc=360,angle=0):
    q=sides or (12 if FULL else 8)
    if WEB:q=min(q,6 if t<1.9 else 8)
    return lathe([(r+t*cos(a),t*sin(a)) for a in np.arange(q)*2*pi/q],pos,axis,n,arc,angle)


def disc(r,h,pos=xyz,axis='z',bevel=0.45,inner=0,n=None):
    e = min(bevel,h*.45,(r-inner)*.45)
    if e < 1e-4: return ring(r,inner,h,pos,axis,n)
    z=h/2
    return lathe([(inner,-z),(r-e,-z),(r,-z+e),(r,z-e),(r-e,z),(inner,z)],pos,axis,n)


def panel(points,start,end,axis='x',fillet=0):
    """Extrude a profile. X uses (y,z), Y uses (x,z), Z uses (x,y)."""
    if start >= end: raise ValueError((start,end))
    s=section(points)
    if fillet:
        s=s.offset(-fillet,quality=12).offset(fillet,quality=20 if FULL else 10)
    m=M.extrude(s,end-start).translate((0,0,start))
    if axis=='x': return m.transform(((0,0,1,0),(1,0,0,0),(0,1,0,0)))
    if axis=='y': return m.transform(((1,0,0,0),(0,0,1,0),(0,1,0,0)))
    return m


def along(m,axis,pos=xyz):
    d=unit(axis)
    x=unit(np.cross(Y if abs(d[1])<.95 else Z,d))
    return m.transform(np.column_stack((x,np.cross(d,x),d,pos)))


def segment(a,b,r,n=None,inner=0):
    d=v(b)-a
    return along(ring(r,inner,np.linalg.norm(d),n=n),d,(v(a)+b)/2)


def smooth_path(points, bend=0, steps=None):
    """Quadratic tangent bends with straight runs between them."""
    p=np.array(points,dtype=float)
    if len(p)<3 or not bend: return p
    res=[p[0]]
    for a,b,c in zip(p,p[1:],p[2:]):
        d=min(np.linalg.norm(b-a)*.45,np.linalg.norm(c-b)*.45,bend)
        left=b+unit(a-b)*d
        right=b+unit(c-b)*d
        for f in np.linspace(0,1,steps or (8 if FULL else (4 if WEB else 5))):
            res.append(left*(1-f)**2+2*b*f*(1-f)+right*f*f)
    return np.array([*res,p[-1]])


def skin(rings, closed=False):
    """Indexed surface with consistent seams and optional caps on simple ends."""
    p=np.asarray(rings,dtype=np.float32)
    m,n,_=p.shape
    j=np.arange(n)
    k=(j+1)%n
    triangles=[]
    for i in range(m if closed else m-1):
        u,v0=i*n,((i+1)%m)*n
        triangles.extend((np.column_stack((u+j,u+k,v0+k)),np.column_stack((u+j,v0+k,v0+j))))
    if not closed:
        # A fan overlaps itself at a re-entrant corner such as the return
        # under the air collector. Ear-clip the dominant projection of
        # each cap, preserving the indices of every boundary edge.
        for i in (0,m-1):
            cap=p[i].astype(np.float64)
            area=np.cross(cap,np.roll(cap,-1,axis=0)).sum(axis=0)
            d=int(np.argmax(np.abs(area)))
            flat=np.column_stack((cap[:,(d+1)%3],cap[:,(d+2)%3]))
            if area[d]<0:flat[:,0]*=-1
            cells=mf.triangulate([flat],allow_convex=False)
            triangles.append((cells if i else cells[:,::-1])+i*n)
    faces=np.vstack(triangles).astype(np.uint32)
    manifold=M(mf.Mesh(p.reshape(-1,3).copy(),faces))
    if manifold.volume()<0:
        manifold=M(mf.Mesh(p.reshape(-1,3).copy(),faces[:,::-1].copy()))
    return manifold


def pipe(points,r,bend=0,n=None,inner=0,steps=None):
    """Parallel-transport sweep. Optional inner wall is stitched to both end lips."""
    p=smooth_path(points,bend,steps)
    n=resolution(r,n or quality(r))
    delta=np.diff(p,axis=0)
    delta/=np.linalg.norm(delta,axis=1)[:,None]
    axes=np.vstack((delta[0],delta[:-1]+delta[1:],delta[-1]))
    axes/=np.linalg.norm(axes,axis=1)[:,None]
    a=np.arange(n)*2*pi/n
    u=unit(np.cross(axes[0],X if abs(axes[0,0])<.8 else Y))
    frames=[]
    for d in axes:
        u=unit(u-d*(d@u))
        frames.append(np.cos(a[:,None])*u+np.sin(a[:,None])*np.cross(d,u))
    f=np.asarray(frames)
    outer=p[:,None,:]+r*f
    # At a tight return the inside of consecutive rings can fold back on
    # itself. Use the envelope of successive sections there. This keeps
    # both pressure passages and insulated wires closed at the elbow.
    step=outer[1:]-outer[:-1]
    if (np.einsum('ijk,ik->ij',step,axes[:-1]).min()<=0 or
            np.einsum('ijk,ik->ij',step,axes[1:]).min()<=0):
        def envelope(radius):
            sections=p[:,None,:]+radius*f
            return union(*(M.hull_points(np.vstack((a,b))) for a,b
                           in zip(sections,sections[1:])))
        result=envelope(r)
        return result-envelope(inner) if inner else result
    if not inner:
        return skin(outer)
    return skin(np.concatenate((outer,(p[:,None,:]+inner*f)[::-1])),True)


def coil(r,wire,height,turns,pos=xyz,axis='z',segments=None):
    n=segments or (24 if FULL else 14)
    ts=np.linspace(0,1,max(8,int(n*turns))+1)
    path=[(r*cos(2*pi*turns*t),r*sin(2*pi*turns*t),wire+(height-2*wire)*t) for t in ts]
    return turn(pipe(path,wire,n=8 if FULL else 5),axis).translate(tuple(pos))


def bolt(d,length,style='hex',head=None):
    """Origin under the head. The thread axis goes down -Z."""
    r=d/2
    h=head or d*.66
    if WEB:
        # The underside chamfer is hidden against the seat. Keep the
        # bearing diameter, top bevel and projection under the head.
        top=lathe([(0,0),(d*.90-.12,0),(d*.90,h*.24-.12),
                   (d*.90-.12,h*.24),(0,h*.24)],n=12)
    else:
        top=disc(d*.90,h*.24,(0,0,h*.12),bevel=.12,n=16 if not FULL else 32)
    if style=='socket':
        crown=disc(d*.77,h,(0,0,h/2),bevel=d*.08)
        crown-=cyl(d*.39,h*.66,(0,0,h*.85),n=6)
    else:
        crown=disc(d*.86,h,(0,0,h/2),bevel=d*.085,n=6)
        if style=='torx':
            crown=union(*(cyl(d*.24,h,(d*.44*cos(a),d*.44*sin(a),h/2),n=8) for a in np.arange(6)*pi/3),
                        cyl(d*.51,h,(0,0,h/2)))
    shank=lathe([(0,-length),(r*.84,-length),(r,-length+r*.18),(r,.04),(0,.04)],n=24 if FULL else 12)
    return union(shank,top,crown)


def clock_points(radius,num,phase=0):
    for i in range(num):
        a=2*pi*i/num+radians(phase)
        yield (radius*cos(a),radius*sin(a))


def station(c,theta=0):
    a=radians(theta-(B.firing.index(c)*120)%360)
    y,z=-R*sin(a),R*cos(a)
    dz=sqrt(B.rodLength**2-(B.pinOffset-y)**2)
    return y,z,z+dz,degrees(atan2(y-B.pinOffset,dz))


@lru_cache(None)
def nut(d,h=None,flange=True):
    h=h if h else d*.83
    m=disc(d*.922,h,(0,0,h/2),bevel=.48,n=6)
    if flange:m+=disc(d*1.01,h*.25,(0,0,h*.125),bevel=.18,n=20)
    return m-cyl(d/2+.085,h+2,(0,0,h/2),n=fit(24))


@lru_cache(None)
def stud(d,length):
    return disc(d/2,length,bevel=.36,n=16 if FULL else 12)
