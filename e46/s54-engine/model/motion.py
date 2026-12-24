"""Shared kinematics for the glTF clips and the mesh interference runner.

Positive X rotation moves a TDC throw toward -Y. The rotation is clockwise
looking at the nose. No geometry is baked into the animation.
"""
from math import sqrt,sin,cos,radians,atan,atan2,degrees,pi
import numpy as np
from solids import B,E,XS,v,station,unit,xyz,X,Z,NZ
from export import quat
from interfaces import finger_angle

def rx(p,a):
    x,y,z=p
    co,si=cos(radians(a)),sin(radians(a))
    return np.array([x,y*co-z*si,y*si+z*co])


def lift(c,side,angle,spread=None):
    spread=spread if spread is not None else (130 if side=='intake' else 83)
    fire=B.firing.index(c)*120
    center=fire+360+(spread if side=='intake' else -spread)
    duration=260.
    delta=(angle-center+360)%720-360
    if abs(delta)>=duration/2:return 0.
    return 12*cos(pi*delta/duration)**2


def transform(q,theta,vanos=(130.,83.)):
    """Absolute pose as pivot mm, Euler XYZ degrees and local scale."""
    m=q.motion
    p=np.array(q.p)
    angles=np.array(q.rot,dtype=float)
    scale=np.ones(3)
    kind=m.get('kind')
    if not kind:return p,angles,scale
    if kind=='chain':
        from drives import link_position
        p0,r0=link_position(m['index'],theta,m.get('oil',False))
        return v(p0),v(r0),scale
    if kind=='radial':
        # Exhaust hub turns the disk. Each sprung plunger follows the eccentric.
        a=m['angle']+theta/2
        si,co=sin(radians(a)),cos(radians(a))
        arm=m['ecc']*co+sqrt(m['track']**2-(m['ecc']*si)**2)-m['reach']
        p=v(m['pivot'])+[0,arm*co,arm*si]
        angles[0]=a-90
    elif kind=='servo':
        phase=130-vanos[0] if m['side']=='intake' else vanos[1]-83
        p[0]+=m['travel']*phase*.5
    elif kind in ('piston','rod'):
        c=m['c']
        y,z,h,angle=station(c,theta)
        oy,oz,oh,base=station(c)
        if kind=='piston':p[2]+=h-oh
        else:
            delta=angle-base
            p=rx(p-v((XS[c-1],oy,oz)),delta)+[XS[c-1],y,z]
            angles[0]+=delta
    elif kind in ('crank','spin','cam'):
        side=m.get('side')
        phase=130-vanos[0] if side=='intake' else vanos[1]-83 if side=='exhaust' else 0.
        a=(theta+phase)*m.get('ratio',.5 if kind=='cam' else 1.)
        axis=m.get('axis',0)
        anchor=v(m.get('pivot',xyz if kind=='crank' else q.p))
        if axis==0:p=anchor+rx(p-anchor,a)
        if m.get('travel'):p[0]+=m['travel']*phase*.5
        if axis==0 and (q.rot[1] or q.rot[2]):
            # World-axis rotation of a fastener with a nonzero mounting attitude.
            from scipy.spatial.transform import Rotation as Rot
            r=Rot.from_euler('x',a,degrees=True)*Rot.from_euler('xyz',angles,degrees=True)
            angles=r.as_euler('xyz',degrees=True)
        else:angles[axis]+=a
    elif kind in ('valve','spring','finger'):
        side=m['side']
        distance=lift(m['c'],side,theta,vanos[0 if side=='intake' else 1])
        if kind=='finger':
            angles[0]+=finger_angle(distance,m['arm'])
        elif kind=='valve':p-=v(m['axis'])*distance
        else:scale[2]-=distance/m['length']
    return p,angles,scale


def cycle(glb,parts):
    a=dict(name='S54_720_cycle',channels=[],samplers=[])
    steps=721
    degrees_grid=np.linspace(0,720,steps)
    for part in parts:
        if not part.motion:continue
        kind=part.motion['kind']
        # The nominal checks use a 5° grid. Include every one of those
        # positions exactly, even on the two closed chain paths.
        circular=kind in ('crank','cam','spin')
        angles=degrees_grid[::5] if circular else degrees_grid
        times=angles/120
        p,r,s=(np.asarray(k) for k in zip(*(transform(part,angle) for angle in angles)))
        if np.any(np.ptp(p,axis=0)>1e-8):
            if circular:
                # The head of an off-axis bolt follows a circle, not the
                # chords between quaternion samples. glTF Hermite tangents
                # are velocities in m/s, evaluated at the knot on both sides.
                axis=part.motion.get('pivot',xyz if kind=='crank' else part.p)
                speed=radians(120*part.motion.get('ratio',.5 if kind=='cam' else 1.))
                velocity=np.cross([speed,0.,0.],p-axis)
                values=np.stack((velocity,p,velocity),axis=1).reshape(-1,3)*.001
                glb.channel(a,part.name,'translation',times,values,'CUBICSPLINE')
            else:
                glb.channel(a,part.name,'translation',times,p*.001)
        if np.any(np.ptp(r,axis=0)>1e-8):
            glb.channel(a,part.name,'rotation',times,[quat(x) for x in r])
        if np.any(np.ptp(s,axis=0)>1e-8):
            glb.channel(a,part.name,'scale',times,s)
    return a


def release(host):
    # A flexible chain may be slacked and tucked clear before it comes
    # off the crank sprocket. Keep the final service step on every link.
    if host.name.startswith('ROT_piston_c') and host.motion.get('c',1)%2==0:
        return host.order+.23
    return host.stow_order or host.order


def distances(host):
    a=np.asarray(((0,0,0),*host.waypoints),dtype=float)
    if host.stops:return np.asarray((0.,*host.stops)),a
    lengths=np.cumsum(np.r_[0,np.linalg.norm(np.diff(a,axis=0),axis=1)])
    return lengths/lengths[-1],a


def knots(part,host):
    if host.waypoints:return distances(host)[0]
    if host.name.startswith('ROT_piston_') and part.motion.get('kind')=='rod':
        return sorted(set([*np.linspace(0,72/host.distance,49),1.]))
    return [0.,1.]


def service_path(part,host,t):
    """Rigid lift. Keep each piston over its own bore as its rod swings clear."""
    p,r,_=transform(part,0)
    if host.flexible:return p,r
    if host.waypoints:
        times,offsets=distances(host)
        p+=np.array([np.interp(t,times,d) for d in offsets.T])
    elif host.name.startswith('ROT_piston_c'):
        m=part.motion
        h=host.distance*t
        if m.get('kind')=='rod':
            c=m['c']
            y,z,pin,a=station(c)
            # Initially pull the open bearing off the crankpin along the
            # rod axis. Only centre it in the bore once both lips are clear.
            u=min(1.,h/72.)
            k=72.*(pin-z)/B.rodLength**2
            f=(1-u)*(1+(1-k)*u)
            new=degrees(atan2(y*f,(B.rodLength**2-(y*f)**2)**.5))
            p=rx(p-v((XS[c-1],0,pin)),new-a)+[XS[c-1],0,pin+h]
            r[0]+=new-a
        else:p[2]+=h
    else:
        p+=v(host.direction)*host.distance*t
    return p,r


def disassembly(glb,order):
    from sequence import Program
    return Program(order).animation(glb)


def clips(glb,order):
    glb.js['animations']=[cycle(glb,order),disassembly(glb,order)]
