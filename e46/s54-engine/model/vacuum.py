"""Engine-side vacuum system, US car. Booster and body hoses stop at
the bulkhead disconnect. No SMG reservoir or CSL intake hardware."""
from assembly import *
from interfaces import *
from hardware import hose_band,machine
from induction import SPLIT,VENT_Y,VENT_Z

C='07-INT-vacuum-control-1:'
SUB='Brake vacuum supply'
JET='INT_jetpump'
VALVE='INT_shutoff'
LINE='INT_vacuumfeed'
HOSE='INT_servoline'
ELBOW='INT_vacuumelbow'
RAIL='INT_airrail'
RET='INT_vacuumreturn'


def manifold_tapping(a):
    # Moulded port next to the lower collar. A snap-in elbow takes
    # atmospheric air upstream of the throttles, below the tank seam.
    x,z=138.6,290.
    p=(x,-480,z)
    stub=lathe([(3.17,-10),(5.42,-10),(6.11,-9),(6.11,-6.6),(5.3,-6),
                (5.3,-3.4),(6.28,-3.1),(6.28,0),(9.3,0),(9.3,23),
                (3.17,23)],p,axis='y',n=24)
    machine(a,SPLIT,[stub],[cyl(3.17,49,(x,-467,z),'y',n=20)])
    elbow=union(disc(9.88,15,(x,-487.5,z),'y',.88,n=28),
                disc(10.41,2.72,(x,-481.9,z),'y',.47,n=28),
                box((21,5.87,9.57),(x,-485.2,z),r=1.38,axis='y',bevel=.56))
    route=[(x,-489,z),(x,-507,z),(165,-507,314),(189,-506,329),
           (239,-499,330),(283,-494,307),(304,-490,287),(343,-490,287)]
    elbow=union(elbow,pipe(route,5.16,bend=17,n=18))
    elbow=cut(elbow,cyl(6.54,12,(x,-485,z),'y',n=24),pipe(route,3.46,bend=17,n=16))
    a.add(LINE,'Plenum to air shut-off valve',elbow,p,'plastic',SUB,2.083,NY,162,world=True,
          cat=C+'3',flex=True,blocked=['INT_vaclock'],
          note='Hard plastic feed with integrated 90 degree coupling. Brake vacuum supply.')
    # Two hooks on the retaining comb and a pull bar between them.
    clip=union(box((27.5,3.68,3.1),(x,-485.3,z+11.64),r=1,axis='y',bevel=.43),
               *(box((2.24,3.68,16.5),(x+s*12.5,-485.3,z+3),r=.84,axis='y') for s in [-1,1]),
               *(box((3.55,3.5,2.2),(x+s*12.39,-485.4,z-5.4),r=.6) for s in [-1,1]))
    a.add('INT_vaclock','Air line locking clip',clip,(x,-485.4,z),'orange',SUB,2.072,Z,67,
          flex=True,world=True,cat=C+'3')
    a.parts[SPLIT].blocks.append(LINE)


def shutoff(a):
    # Normally closed valve and integral nipple lands on its two sides.
    p=(378,-490,287)
    shell=lathe([(3.51,-35),(5.28,-35),(5.76,-33.8),(5.1,-32.9),(5.57,-30),
        (5.1,-29.1),(5.1,-23),(9,-22),(13.93,-19),(16.1,-17),(16.1,1),
        (19.2,1),(19.8,1.82),(19.8,6.11),(19.2,7),(15.43,7),(15,8.61),
        (13.1,14.2),(8.66,16.7),(7.8,17.3),(7.8,39.7),(8.2,40.61),
        (7.65,42),(5.74,42),(5.74,11),(9.77,7),(9.77,2.1),(7.04,-2.6),
        (7.04,-6.3),(11.71,-6.3),(11.71,-15.6),(3.51,-19.8)],axis='x',n=34)
    shell+=box((21,14,14),(17,0,14),r=3.4,axis='x',bevel=.85)
    shell-=box((13,10.1,9.9),(24.2,0,14),r=1.3,axis='x')
    for s in [-1,1]:
        shell+=box((7.68,1.1,3.8),(21,s*2.71,13.98),r=.36)
    a.add(VALVE,'Air shut-off valve',shell,p,'plastic',SUB,2.101,NY,119,
          cat=C+'3',blocked=[LINE,ELBOW,'INT_vacclamp'],
          note='Photo-based connector and housing. Poppet travel is outside the animation.')
    # Supporting angle on the collector shoulder, with a split saddle.
    machine(a,SPLIT,[box((18.8,32,21),(369,-460,260),r=4.71,axis='y',bevel=.72)],
         [box((10.92,11,4.82),(369,-473,260),r=.91,axis='y')])
    base=union(box((15.5,28.5,2.7),(369,-490.25,265.5),r=2.8,bevel=.42),
               box((15.5,2.7,13),(369,-477.35,259),r=2.8,axis='y',bevel=.42),
               box((10.1,8.4,3.91),(369,-473.4,260),r=.97,axis='y'))
    base-=cyl(3.42,8,(369,-490,265.5),n=20)
    a.add('INT_vacbracket','Shut-off valve angle bracket',base,(369,-476,260),'zinc',
          SUB,2.109,NY,83,world=True,cat=C+'4',blocked=[VALVE])
    clip=ring(18.64,16.38,10,(369,-490,287),'x',36,249,235.5)
    clip+=disc(5.72,3.22,(369,-490,268.46),n=18)
    clip+=disc(3.12,5.2,(369,-490,264.7),n=16)
    clip-=box((7.1,1.1,4.22),(369,-490,263))
    a.add('INT_vacclamp','Valve retaining saddle',clip,(369,-490,266.85),'rubber',
          SUB,2.094,Z,80,world=True,flex=True,cat=C+'5')
    a.parts[SPLIT].blocks.append('INT_vacbracket')


def aspirator(a):
    # The moulding contains a convergent nozzle, throat, mixing chamber
    # and diffuser. One side port extracts air from the booster line.
    x,y,z=536.,-410.,300.
    end=(420,-490,287)
    turnpath=[end,(479,-490,287),(536,-490,300),(x,-452,300)]
    elbow=pipe(turnpath,10.62,bend=22,n=22,inner=7.58)
    a.add(ELBOW,'Vacuum valve outlet elbow',elbow,end,'hose',SUB,
          2.078,NY,84,world=True,flex=True,cat=C+'2')
    body=lathe([(7.45,-42),(9.63,-42),(10.18,-41.26),(10.18,-38.4),
                (9.61,-37.2),(9.61,-25),(13.32,-22.5),(13.32,-16.55),
                (14.85,-15),(14.85,13.01),(12.2,16),(10.45,31),
                (9.29,34),(9.29,49),(9.87,50.8),(9.4,52),(6.94,52),
                (6.94,36),(4.32,12),(4.32,5.4),(11.16,3),(11.16,-11.3),
                (6.9,-15),(3.44,-3.5),(2.26,-3.5),(2.26,-11.5),(7.45,-28)],axis='y',n=32)
    body+=disc(10.48,16,(14,0,0),'x',.76,n=24)
    body-=cyl(7.06,19.42,(16.7,0,0),'x',22)
    for k in [-14,8.25]:body+=ring(15.83,14.56,3.1,(0,k,0),'y',n=28)
    a.add(JET,'Brake booster suction jet pump',body,(x,y,z),'plastic',SUB,
          2.099,X,162,blocked=[ELBOW,HOSE,RET],cat=C+'1',
          note='Nozzle shape approximated. Booster and vehicle master cylinder excluded.')
    booster=[(558,y,z),(594,y,z),(629,-434,316),(638,-486,316)]
    a.add(HOSE,'Brake booster connection hose',pipe(booster,10.21,bend=24,n=20,inner=6.62),
          booster[0],'hose',SUB,2.081,X,132,cat=C+'1',flex=True,world=True)
    # Rail vacuum is taken downstream of the six throttle butterflies.
    machine(a,RAIL,[disc(7.85,19,(492,VENT_Y,VENT_Z),'x',n=26)],
            [cyl(5.98,28,(490,VENT_Y,VENT_Z),'x',24)])
    outlet=[(x,-358,z),(x,-332,z),(527,-293,369),(527,-237,370),
            (527,VENT_Y,VENT_Z),(501.5,VENT_Y,VENT_Z)]
    riser=pipe(outlet,9.64,bend=25,n=20,inner=6.55)
    riser+=ring(12.51,8.09,20,(501,VENT_Y,VENT_Z),'x',n=24)
    riser+=ring(13.19,12.12,3.71,(503,VENT_Y,VENT_Z),'x',n=24)
    a.add(RET,'Vacuum pipe to the additional air rail',riser,outlet[-1],'hose',SUB,2.082,
          X,127,world=True,cat=C+'1',flex=True,blocked=['INT_vacband_2'])
    a.parts[RAIL].blocks.append(RET)
    for i,(r,w,axis,pt,host) in enumerate([(10.7,6.3,'y',(x,-468,z),ELBOW),
          (13.33,5.4,'x',(503,VENT_Y,VENT_Z),RET)],1):
        k=f'INT_vacband_{i}'
        a.add(k,'Hose clamp · suction jet pump '+str(i),hose_band(r,w,axis),pt,'stainless',
              SUB,2.066,Y,70,cat=C+'6',flex=True)
        a.parts[host].fasteners.append(k)


def construct(a):
    manifold_tapping(a)
    shutoff(a)
    aspirator(a)
    a.log(JET,'body centroid and diameter',[536,-410,300,29.7],
          'BMW US 11_3013. Hose turns, clamp positions and internals estimated.')
