"""One motion program for glTF playback and geometric interference tests.

A part can move more than once. The examples are an ignition latch opening
before a coil is removed, and a cylinder head lifted clear of the block before
the valves are removed. A service unit is never divided into new solids here.
"""
from collections import defaultdict
from dataclasses import dataclass
from math import floor
import numpy as np
from motion import transform,knots,service_path,release,rx
from solids import X,NX,Y,NY,Z,NZ,v
from interfaces import finger_angle
from export import quat


@dataclass
class Event:
    part: object
    host: str
    order: float
    label: str
    samples: list
    drop: bool

    @property
    def begin(self):
        return self.samples[0][1:]

    @property
    def end(self):
        return self.samples[-1][1:]


class Program:
    def __init__(self,order):
        self.steps=defaultdict(list)
        self.tracks=defaultdict(list)
        self.parts={q.name:q for q in order}
        groups=defaultdict(list)
        for q in order:groups[q.service].append(q)
        self.start={q.name:transform(q,0) for q in order}
        self.joints()
        hosts=sorted((self.parts[key] for key in groups),key=release)
        for host in hosts:
            group=groups[host.name]
            bench=self.teardown(host)
            for q in group:
                self.lift(q,host,not bench)
            if bench:bench(host,group)
        for q in order:
            assert self.tracks[q.name][-1].drop,q.name
        self.times={}
        ranks=defaultdict(list)
        for key in sorted(self.steps):ranks[floor(key)].append(key)
        for step,keys in ranks.items():
            for i,key in enumerate(keys):
                w=6./len(keys)
                lo=6*(step-1)+w*i
                self.times[key]=(lo,lo+w)

    def pose(self,q):
        steps=self.tracks.get(q.name,[])
        return steps[-1].end if steps else self.start[q.name]

    def add(self,q,at,host,label,samples,drop=False):
        assert not self.tracks[q.name] or (self.tracks[q.name][-1].order<at
                 and not self.tracks[q.name][-1].drop),(q.name,at)
        assert all(np.allclose(prev,new) for prev,new in zip(self.pose(q),samples[0][1:])),q.name
        segment=Event(q,host,at,label,samples,drop)
        self.tracks[q.name].append(segment)
        self.steps[at].append(segment)

    def shift(self,q,at,offsets=(),*,host='',label='On the bench',drop=True,turns=(),scale=1.):
        p,r,s=self.pose(q)
        samples=[(0.,p,r,s)]
        for i,offset in enumerate(offsets):
            f=(i+1)/len(offsets)
            angle=turns[i] if len(turns) else 0.
            samples.append((f,p+v(offset),r+[angle,0,0],s*[1,1,1+(scale-1)*f]))
        self.add(q,at,host or q.name,label,samples,drop)

    def lift(self,q,host,drop):
        start=self.pose(q)
        p,r,s=start
        samples=[(0.,p,r,s)]
        # Flexible lines can be slackened as they leave. Each rigid
        # connector follows its own extraction axis in that same beat.
        driver=q if host.flexible else host
        if not driver.flexible and q.name!='BLK_block':
            for t in knots(q,driver)[1:]:
                # Translate from the current pose if a previous operation
                # unloaded its spring or opened the lock.
                a,b=service_path(q,driver,t)
                p0,r0,_=self.start[q.name]
                samples.append((float(t),p+(a-p0),r+(b-r0),s))
        self.add(q,release(host),host.name,host.title,samples,drop)

    def joints(self):
        from motion import lift
        for q in self.parts.values():
            if q.name.startswith('IGN_latch_c'):
                self.shift(q,4.18,[(0,0,0)]*9,turns=np.arange(1,10)*7.,
                           label='Open the six coil locks',drop=False)
            m=q.motion
            kind=m.get('kind')
            if kind not in ('finger','valve','spring'):continue
            d=lift(m['c'],m['side'],0)
            if d<1e-9:continue
            samples=[]
            for f in np.linspace(0,1,33):
                distance=d*(1-f)
                p,r,s=v(q.p),v(q.rot),np.ones(3)
                if kind=='finger':r[0]+=finger_angle(distance,m['arm'])
                elif kind=='valve':p-=v(m['axis'])*distance
                else:s[2]-=distance/m['length']
                samples.append((f,p,r,s))
            self.add(q,6.82,q.name,'Release valve spring load',samples)

    def teardown(self,h):
        key=h.name
        from bench import RECIPES,bench
        if key in RECIPES:return lambda h,g:bench(self,h,g)
        if key=='HED_head':return self.head
        if key.startswith('ROT_piston_c'):return self.piston
        if key.startswith(('BLK_maincap_m','ROT_rodcap_c')):return self.bearing
        if key.startswith(('HED_camshaft_','TIM_hub_')):return self.coupling
        return None

    def head(self,host,group):
        for q in group:
            k=q.name
            if q==host:
                self.shift(q,8.99,[(0,0,116)],label='Bare cylinder head')
                continue
            if k.startswith(('HED_retainer_','HED_inner_','HED_outer_')):
                length=q.motion.get('length')
                scale=1.-5.8/length if length else 1.
                self.shift(q,8.49,[-v(q.direction)*5.8],scale=scale,drop=False,
                           label='Compress the springs')
            if k.startswith('HED_finger_'):
                # BMW 11 33 545. Rock up on the installed shaft before
                # withdrawing the adjustment plate with a magnetic wand.
                sign=1 if '_intake_' in k else -1
                self.shift(q,8.12,[(0,0,0)]*10,turns=np.arange(1,11)*sign*2.6,
                           label='Raise the followers',drop=False)
                self.shift(q,8.26,[(0,0,0)]*10,turns=-np.arange(1,11)*sign*2.6,
                           label='Set the followers back down',drop=False)
            if k.startswith('HED_shim_'):
                # Release from the recess, then pass the inner edge of
                # the lifted follower rather than its convex contact pad.
                s=1 if '_intake_' in k else -1
                v1=v(q.direction)*4
                self.shift(q,q.order,[v1,v1+(0,s*14,3),v1+(0,s*14,56)],label='Lift out the shims')
            elif k.startswith('HED_keeper'):
                away=rx(Y if k.startswith('HED_keeper1') else NY,q.rot[0])*1.8
                self.shift(q,q.order,[away,away+v(q.direction)*q.distance],
                           label='Lift the split keepers')
            elif k.startswith('HED_finger_'):
                sign=1 if '_intake_' in k else -1
                dx=10 if k.endswith('c1_front') else 0
                self.shift(q,q.order,[(dx,0,.12),(dx,0,6),(dx,sign*9,9),(dx,sign*9,124)],
                           label='Clear the rail with each follower')
            elif k.startswith(('HED_retainer_','HED_lowerseat_')) and k.endswith('c6_rear'):
                # Clear the valve tip before passing the rear cam saddle.
                z=53 if 'lowerseat' in k else 18
                self.shift(q,q.order+.01,[v(q.direction)*z,v(q.direction)*z+[-7.6,0,0],
                           v(q.direction)*q.distance+[-7.6,0,0]],label=q.title.split(' · ')[0])
            elif k.startswith('HED_valve_'):
                self.shift(q,q.order+(.025 if 'exhaust' in k else 0.),
                           [v(q.direction)*q.distance],label='Withdraw valves through the chamber')
            elif k.startswith('HED_seat_'):
                self.shift(q,q.order+(.025 if 'exhaust' in k else 0.),
                           [v(q.direction)*q.distance],label='Press out the seat rings')
            else:
                offsets=[v(q.direction)*q.distance] if not q.flexible else ()
                self.shift(q,q.order,offsets,label=q.title.split(' · ')[0])

    def piston(self,host,group):
        for q in group:
            at=release(host)
            k=q.name
            if q==host:self.shift(q,at+.18,[(0,0,92)],label='Bare pistons')
            elif k.startswith('ROT_circlip'):self.shift(q,at+.02,label='Release pin clips')
            elif k.startswith('ROT_pin_'):self.shift(q,at+.04,[(87,0,0)],label='Draw the wrist pins')
            elif k.startswith('ROT_rod_'):self.shift(q,at+.08,[(0,0,-92)],label='Lower the connecting rods')
            elif k.startswith('ROT_rodshell'):
                rod='ROT_rod_c'+str(q.motion['c'])
                self.shift(q,at+.08,[(0,0,-92)],host=rod,drop=False,label='Lower the connecting rods')
                self.shift(q,at+.10,[(0,0,-49)],label='Separate upper shells')
            elif k.startswith('ROT_ring_'):
                self.shift(q,at+.12+.5*(q.order-12.74),label='Release the piston rings')
            else:raise KeyError(k)

    def bearing(self,host,group):
        for q in group:
            if q==host:
                self.shift(q,host.order+.12,[v(q.direction)*43],label='Bearing caps')
            else:
                self.shift(q,q.order,[-v(host.direction)*54],label='Separate lower shells')

    def coupling(self,host,group):
        for q in group:
            if host.name.startswith('TIM_hub_'):
                if q==host:self.shift(q,5.633,[(-47,0,0)],label='Sprocket hubs')
                else:
                    # Opposite axial and angular rates preserve the helix.
                    from timing import RAMP
                    axial=[*np.linspace(-1,-23,23),-74.]
                    self.shift(q,5.629,[(x,0,0) for x in axial],
                               turns=[max(x,-23)*RAMP for x in axial],
                               label='Unwind the helical VANOS shafts')
            elif q==host:self.shift(q,6.8,[(0,0,82)],label='Bare camshafts')
            else:self.shift(q,q.order,[v(q.direction)*q.distance],label=q.title)

    def animation(self,glb):
        a=dict(name='S54_disassembly',channels=[],samplers=[])
        for key,events in self.tracks.items():
            frames=[]
            report=[]
            for e in events:
                start,end=self.times[e.order]
                hold=key=='BLK_block'
                report.append(dict(start_s=round(start,5),end_s=round(end,5),
                                   action=e.label,unit=e.host,stow=e.drop and not hold,
                                   hide_at_start=e.drop and not hold and len(e.samples)==1))
                for f,p,r,s in e.samples:
                    frames.append((start+f*(end-start)*.93,p,r,s))
            times,p,r,s=(np.asarray(x) for x in zip(*frames))
            if np.any(np.ptp(p,axis=0)>1e-9):
                glb.channel(a,key,'translation',times,p*.001)
            if np.any(np.ptp(r,axis=0)>1e-9):
                glb.channel(a,key,'rotation',times,[quat(x) for x in r])
            # Discrete stow avoids shrinking rigid parts through their seats.
            # Also sample the compliant spring heights without perturbing the
            # loaded pose at the start of the disassembly clip.
            stop=end if hold or len(e.samples)>1 else start+(end-start)*.02
            idx=np.nonzero(np.any(np.abs(np.diff(s,axis=0))>1e-8,axis=1))[0]+1
            glb.channel(a,key,'scale',[0.,*times[idx],stop],[s[0],*s[idx],s[-1] if hold else (0,0,0)],'STEP')
            glb.nodes[glb.ids[key]]['extras']['service_actions']=report
        return a
