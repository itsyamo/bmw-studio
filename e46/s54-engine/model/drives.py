"""Pitch-space timing and pump chain routing.

Each pin advances one tooth per pitch. On a sprocket the path parameter is
the tooth angle (not the arc length), so the chord equals the pitch exactly.
Guided spans use arc length. The guide handle closes the last pitch without
scaling either sprocket or changing the crank/cam centre distance.
"""
from interfaces import *
from functools import lru_cache

PITCH=9.525
PRIMARY_TEETH=19
CAM_TEETH=2*PRIMARY_TEETH
LINK_COUNT=124
ROW=4.5
ROLLER=3.14
PIN=1.43
BETA=1.16
OIL_X=-62.7
OIL_TEETH=27
OIL_LINKS=50
OIL_AXIS_ANGLE=-pi/2+.28

def sprocket_r(n):
    return .5*PITCH/sin(pi/n)


def circular_length(n,angle):
    return n*PITCH*angle/(2*pi)


def branch(h):
    end=v((E.camY+sprocket_r(CAM_TEETH)*cos(BETA),CAMZ-sprocket_r(CAM_TEETH)*sin(BETA)))
    r=sprocket_r(PRIMARY_TEETH)
    a=v((r,0))
    b=v((r,170))
    c=end-h*v((sin(BETA),cos(BETA)))
    t=np.linspace(0,1,1801)[:,None]
    points=a*(1-t)**3+3*b*t*(1-t)**2+3*c*(1-t)*t*t+end*t**3
    arc=np.r_[0,np.linalg.norm(np.diff(points,axis=0),axis=1).cumsum()]
    return points,arc


def route():
    side=(LINK_COUNT*PITCH-E.camY*2-circular_length(PRIMARY_TEETH,pi))/2-circular_length(CAM_TEETH,pi/2+BETA)
    lo,hi=60.,156.
    for i in range(34):
        h=(lo+hi)/2
        wall,d=branch(h)
        if d[-1]<side:lo=h
        else:hi=h
    assert abs(d[-1]-side)<.00001
    return wall,d,h


RUN,S,GUIDE_HANDLE=route()
SIDE=S[-1]
ARC=circular_length(CAM_TEETH,pi/2+BETA)
RETURN=2*(SIDE+ARC+E.camY)

def timing_yz(s):
    u=s%(PITCH*LINK_COUNT)
    if u>=RETURN:
        a=pi+(u-RETURN)*2*pi/(PITCH*PRIMARY_TEETH)
        return sprocket_r(PRIMARY_TEETH)*cos(a),sprocket_r(PRIMARY_TEETH)*sin(a)
    flip=1 if u<=RETURN/2 else -1
    u=min(u,RETURN-u)
    if u<=SIDE:
        return flip*np.interp(u,S,RUN[:,0]),np.interp(u,S,RUN[:,1])
    if u<=SIDE+ARC:
        a=-BETA+(u-SIDE)*2*pi/(PITCH*CAM_TEETH)
        return flip*(E.camY+sprocket_r(CAM_TEETH)*cos(a)),CAMZ+sprocket_r(CAM_TEETH)*sin(a)
    return flip*(E.camY-(u-SIDE-ARC)),CAMZ+sprocket_r(CAM_TEETH)


def cam_phase(side):
    # The tangent arrival is not itself necessarily a roller, so offset
    # both gear grooves from the pitch origin, independently.
    start=-BETA-SIDE*2*pi/(PITCH*CAM_TEETH)
    return degrees(start if side=='exhaust' else pi-start-RETURN*2*pi/(PITCH*CAM_TEETH))


def oil_layout():
    r0,r1=map(sprocket_r,[PRIMARY_TEETH,OIL_TEETH])
    lo,hi=58.,210.
    for _ in range(44):
        d=(lo+hi)/2
        gamma=np.arcsin((r1-r0)/d)
        span=d*cos(gamma)
        length=2*span+circular_length(PRIMARY_TEETH,pi-2*gamma)+circular_length(OIL_TEETH,pi+2*gamma)
        if length>OIL_LINKS*PITCH:hi=d
        else:lo=d
    center=v((cos(OIL_AXIS_ANGLE),sin(OIL_AXIS_ANGLE)))*d
    start=OIL_AXIS_ANGLE-pi/2-gamma
    return center,start,span,pi+2*gamma


PUMP_CENTER,PUMP_START,PUMP_SPAN,PUMP_ARC=oil_layout()
PUMP_PHASE=degrees(PUMP_START-PUMP_SPAN*2*pi/(PITCH*OIL_TEETH))

def oil_yz(s):
    u=s%(PITCH*OIL_LINKS)
    offset=circular_length(OIL_TEETH,PUMP_ARC)
    radial=lambda t:v((cos(t),sin(t)))
    r0,r1=map(sprocket_r,[PRIMARY_TEETH,OIL_TEETH])
    r=radial(PUMP_START)
    if u<PUMP_SPAN:
        return r*r0+(PUMP_CENTER+r*(r1-r0))*(u/PUMP_SPAN)
    u-=PUMP_SPAN
    if u<offset:return PUMP_CENTER+radial(PUMP_START+u*2*pi/(PITCH*OIL_TEETH))*r1
    u-=offset
    r=radial(PUMP_START+PUMP_ARC)
    if u<PUMP_SPAN:return r*r0+(PUMP_CENTER+r*(r1-r0))*(1-u/PUMP_SPAN)
    return radial(PUMP_START+PUMP_ARC+(u-PUMP_SPAN)*2*pi/(PITCH*PRIMARY_TEETH))*r0


def link_position(i,theta,oil=False):
    sample=oil_yz if oil else timing_yz
    s=(i+theta*PRIMARY_TEETH/360)*PITCH
    y,z=sample(s)
    y1,z1=sample(s+PITCH)
    return (OIL_X if oil else CHAIN_X,y,z),(degrees(atan2(z1-z,y1-y)),0,0)


@lru_cache(None)
def link(parity,duplex):
    """One articulated carrier. A pin joins alternating cheeks, leaving two
    rolling lanes on the primary and a single lane on the oil drive."""
    width=20.7 if duplex else 11.4
    rollers=[-ROW,ROW] if duplex else [0]
    outer=9.57 if duplex else 5.05
    inner=8.28 if duplex else 3.77
    cheeks=[outer,-outer] if parity else [inner,-inner]
    if duplex:cheeks.append(.61 if parity else -.61)
    n=20 if FULL else (8 if WEB else 10)
    pieces=[cyl(PIN,width,axis='x',n=n)]
    pieces.extend(cyl(ROLLER,5.58 if duplex else 5.72,(x,0,0),'x',n=n) for x in rollers)
    for x in cheeks:
        plate=hull(cyl(3.9,1.05,(x,0,0),'x',n=n),cyl(3.9,1.05,(x,PITCH,0),'x',n=n))
        plate-=cyl(PIN+.3,2.5,(x,PITCH,0),'x',n=n)
        if FULL:
            plate=cut(plate,*(cyl(3.15,2,(x,PITCH/2,k*6.2),'x',20) for k in [-1,1]))
        pieces.append(plate)
    return union(*pieces)


def tooth_band(count,phase=0,depth=4.25,pilot=24.2):
    radius=sprocket_r(count)
    # Roller pockets normal to the tooth flanks. Relief increases at entry
    # to accommodate the transition off the guide and onto the sprocket.
    tip=radius+(1.75 if count==CAM_TEETH else 2.08)
    blank=ring(tip,pilot,depth,axis='x',n=fit(count*(7 if FULL else 4)))
    flare=4.56 if count==PRIMARY_TEETH else 4.06
    groove=union(cyl(3.46,depth+1,(0,radius,0),'x',24 if FULL else 14),
                 panel([(radius,-3.46),(tip+1,-flare),(tip+1,flare),(radius,3.46)],
                       -depth,depth))
    return cut(blank,*(groove.rotate((phase+i*360/count,0,0)) for i in range(count)))


def add_chain(a,oil=False):
    group='OIL' if oil else 'TIM'
    sub='Pump chain' if oil else 'Duplex chain'
    master=group+'_chain_'
    title='Oil pump chain' if oil else 'Timing chain'
    total=OIL_LINKS if oil else LINK_COUNT
    step=10.74 if oil else 11.37
    for i in range(total):
        pos,r=link_position(i,0,oil)
        a.add(master+f'{i+1:03d}',f'{title} · link {i+1}',link(i%2,not oil),pos,
              'steel' if i%2 else 'journal',sub,step,NX,182,rot=r,
              family=master+('outer' if i%2 else 'inner'),flex=True,
              cat='04-OIL-pump-drive:12' if oil else '03-TIM-timing-chain-1:1',
              motion={'kind':'chain','index':i,'oil':oil},unit_id=master+'001',
              dims={'pitch':PITCH},note='Single row.' if oil else 'Double roller. Each link pivots on its pin.')
    a.log(master,'pitch',PITCH,'Febi 25381 oil-pump chain' if oil else 'Febi 25378 replacement timing chain')
    a.log(master,'number of links',total,'Febi 25381 oil-pump chain' if oil else 'Febi 25378 replacement timing chain')
