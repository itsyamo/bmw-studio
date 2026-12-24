"""Shared mating geometry. Proposed interfaces are centralized here so that
a measured casting or shaft can replace an estimate without re-scaling it."""
from solids import *

MAIN_R=B.mainD/2
ROD_R=B.rodD/2
MAIN_GAP=sum(B.mainClearance)/4  # diametral specification -> radial space
PLAY=sum(B.endPlay)/2
SADDLE=32.5
CAP_T=20
BIG_R=26.5
BIG_W=19.91
ROD_SLOT=BIG_W+.35
ROD_BOLT_Y=33.75
ROD_BOLT_H=20
ROD_BOLT_L=37
PISTON_Z=E.compressionHeight
SKIRT_Z=PISTON_Z-E.pistonHeight
GROOVE_TOP=PISTON_Z-9.1
GROOVES=[(GROOVE_TOP-.6,1.2),(GROOVE_TOP-3.95,1.5),(GROOVE_TOP-7.45,2)]
DISH_R=35.5
DISH_DEPTH=1.5
VALVE_X=18.45
VALVE_Y=17.45
VALVE_SIDES={'intake':-1,'exhaust':1}
VALVE_D={'intake':35.,'exhaust':30.5}
STEM_D={'intake':5.97,'exhaust':5.95}
VALVE_ANGLE={'intake':13.,'exhaust':12.}
VALVE_Z={'intake':6.5,'exhaust':6.5}
VALVE_LENGTH={'intake':117.38,'exhaust':118.85}
RECESS={'intake':3.4,'exhaust':2.8}
FLYWHEEL_FACE=536
FRONT_SHAFT=-118.
DRIVE_FACE=MAIN[0]-(E.mainBand+1.4)/2-.4
CRANK_PCD=31.6
REAR_PCD=72  # LuK DMF050 crank bolt circle
DAMPER_HOLES=list(clock_points(CRANK_PCD/2,4,45))
FLYWHEEL_HOLES=list(clock_points(REAR_PCD/2,8,22.5))
PAN_CENTER=107
PAN_XS=tuple([-90,-40,5,54,98,143,188,235,282,329,376,423,467,510])
PAN_HOLES=[(x,side*PAN_CENTER) for x in PAN_XS for side in (-1,1)]
CAP_Y=46
HEAD_BOLT_Y=58
# Paired transfer openings from the impeller to the two block jackets.
WATER_FEED_Y=62.3
WATER_FEED_Z=164.8
WATER_FEED_R=7.45


def block_feed(s):
    """Same core in the front web and the secondary oil-filter land."""
    y,z=s*WATER_FEED_Y,WATER_FEED_Z
    return [cyl(WATER_FEED_R,9,(-52.5,y,z),'x',fit(24)),
            hull(cyl(WATER_FEED_R,2,(-50,y,z),'x',fit(24)),
                 box((7.5,10.2,18),(-29,s*46.9,z),r=4.5,axis='x',bevel=1.1))]



HEAD_HOLES=[(x,side*HEAD_BOLT_Y) for x in MAIN for side in (-1,1)]
BLOCK_DOWELS=[(-22,58),(480,-58)]
# Ports sit beside the webs. No passage interrupts the four mm of bridge iron.
JACKET=[(x+u*24,s*43.5) for x in XS for s in [-1,1] for u in [-1,1]]
GALLERY=[(x,68) for x in (45.5,227.5,409.5)]
# Return bores from the five screened ports in the cam chest. These are a
# proposed route, independent of the smaller, pressurised exhaust-side feeds.
DRAINS=[(x-12.55,-58.8) for x in MAIN[1:-1]]
BLOCK_REAR_BOLTS=[(s*y,z,d,l) for s in [-1,1] for y,z,d,l in [(72,-41,8,28),(66,5,6,25),(44,52,6,25)]]
MOUNT_HOLES=[(x,s*108,z) for s in (-1,1) for x,z in [(136.5,36),(227.5,36),(136.5,-21),(227.5,-21)]]
KNOCK_HOLES=[(x,-86,116) for x in (45.5,227.5,409.5)]
CRANK_SENSOR_ANGLE=18.
CRANK_SENSOR=(484.5,-107*cos(radians(CRANK_SENSOR_ANGLE)),-107*sin(radians(CRANK_SENSOR_ANGLE)))
# Locating face shared by timing case, block and gasket.
CASE_BOLTS=[(s*y,z) for s in (-1,1) for y,z in [(76,-36),(77,28),(68,81),(64,142),(68,199)]]
# Main and rod contact cylinders share angular divisions at the reference pose.
JOURNAL_N=192 if FULL else 96

def seat(c,side,which):
    s=VALVE_SIDES[side]
    x=XS[c-1]+which*VALVE_X
    return (x,s*VALVE_Y,BASE+VALVE_Z[side])


def valve_dir(side):
    angle=radians(VALVE_ANGLE[side])
    return (0,VALVE_SIDES[side]*sin(angle),cos(angle))


def valve_rot(side):
    return (-VALVE_SIDES[side]*VALVE_ANGLE[side],0,0)


def from_seat(c,side,which,t):
    return tuple(v(seat(c,side,which))+v(valve_dir(side))*t)


def block_drills():
    return [cyl(5.65,42,(x,y,E.deck-20),n=20) for x,y in HEAD_HOLES]+[
            cyl(6.78,12,(x,y,E.deck-5.5),n=24) for x,y in BLOCK_DOWELS]


def deck_drills(z,h):
    return [box((13,6.8,h),(x,y,z),r=3.25) for x,y in JACKET]+[
            cyl(3.5,h,(x,y,z)) for x,y in GALLERY]+[
            cyl(3.85,h,(x,y,z),n=24) for x,y in DRAINS]


SEAT_OUT={'intake':18.22,'exhaust':16.02}
SEAT_FACE={'intake':17.25,'exhaust':15.}
SEAT_WIDTH={'intake':1.05,'exhaust':1.25}
GUIDE_R=5.55
GUIDE_T0=32
GUIDE_T1=65
VALVE_TIP={k:length-1.3 for k,length in VALVE_LENGTH.items()}
SHIM_H={'intake':2.08,'exhaust':2.12}
LASH={'intake':.205,'exhaust':.305}
SPRING_BASE=69.
SPRING_OD=30.
SPRING_TOP={k:t-9.2 for k,t in VALVE_TIP.items()}
CAM_BEARINGS=[-40.,45.5,136.5,227.5,318.5,409.5,492.34]
CAM_WIDTH=[20.4]+[16.]*6
CAM_RADII=[14.]+[12.5]*6
CAM_CLEARANCES=[.025]+[.02]*6
CAM_BASE_R=7.8
CAM_FRONT=-59
CAM_REAR=500.5
FINGER_Y=87.
FINGER_Z=331.5
FINGER_R=7.
PAD_R=17.
PAD_Y=43.
TIP_R=7.
HEAD='HED_head'
WELLS=[(x,0) for x in XS]
HED_COVER_SEAL=3.4
CAM_OVERLAP=E.camY*2
PORT_Z={'intake':BASE+72,'exhaust':BASE+56}
PORT_Y=E.headWidth/2
OUTLETS=[(x,-PORT_Y,BASE+33.5) for x in (45.5,227.5,409.5)]

def pad_center(side):
    return v((0,VALVE_SIDES[side]*PAD_Y,328.92))


def finger_center(side):
    return v((0,VALVE_SIDES[side]*FINGER_Y,FINGER_Z))


def shim_point(side):
    return v((0,VALVE_SIDES[side]*VALVE_Y,BASE+VALVE_Z[side]))+v(valve_dir(side))*(VALVE_TIP[side]+SHIM_H[side])


def arm_parameters(side):
    d=v(valve_dir(side))
    p=shim_point(side)+d*TIP_R-finger_center(side)
    return float(p@d),float(p[1]*d[2]-p[2]*d[1])


def finger_angle(height,arm):
    """Solve normal contact on the small shim. Return the near root."""
    a,b=arm
    t=-height/(b+np.copysign(sqrt(b*b-height*(height-2*a)),b))
    return degrees(2*atan2(t,1))


CAM_BOLT_Y=(40.,77.64)
COVER_BOLTS=[(x,s*62.) for x in CAM_BEARINGS[1:-1:2] for s in (-1,1)]
COVER_OUTER=[(x,s*103.) for x in (-53.,-13.,91.,192.,293.,394.,504.) for s in (-1,1)]+[(-138.,0.)]
PLUG_TIP_Z=BASE+8.65
PLUG_SEAT_Z=PLUG_TIP_Z+19
PLUG_WELL_Z=TOP+22
HEAD_WASHER=2.6
HEAD_LAND_Z=BASE+63.
ROOF_OFFSET=.574
CHAMBER_R=42.75
CHAIN_X=-80.
CHAIN_GAP=(-96.,-64.)
CHAIN_HALF=100.
HED_SIDES=102.
HED_FRONT=-105.
# Intake and exhaust stub geometry shared by the ports, flange gaskets and
# the six bundles of induction and exhaust hardware.
PORT_SIZE={'intake':(26.8,18.3),'exhaust':(21.,15.4)}
PORT_BOLTS={'intake':[(-32,17),(32,-17)],
            'exhaust':[(-26.6,15.6),(26.6,15.6),(0,-28.1)]}
def outlet(x,side):
    return (x,VALVE_SIDES[side]*PORT_Y,PORT_Z[side])
def port_holes(x,side):
    return [(x+u,VALVE_SIDES[side]*PORT_Y,PORT_Z[side]+w) for u,w in PORT_BOLTS[side]]
def ellipse(rx,rz,depth,pos=xyz,axis='y',n=40):
    m=cyl(1,depth,axis=axis,n=fit(n, min(n,32)))
    dims={'x':(1,rx,rz),'y':(rx,1,rz),'z':(rx,rz,1)}
    return m.scale(dims[axis]).translate(tuple(pos))
def cam_holes(x,s):
    return [(x,s*y) for y in CAM_BOLT_Y]


COVER_Z=TOP+HED_COVER_SEAL
LID_Z=399.
FILLER=(104.,-51.)
BREATHER=(378.,-54.)
TRIM_Z=431.
TRIM_MOUNTS=[(x,s*73.) for x in (179.,442.) for s in [-1,1]]
