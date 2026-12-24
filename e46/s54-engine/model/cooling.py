"""S54 coolant circuit, pump rotor, fan coupling and eleven-paddle fan.
The distorted profiles here are swept in vehicle-independent engine axes.
"""
from assembly import *
from interfaces import *
from hardware import machine,hose_band
from timing import CASE,PUMP_FLANGE,WATER_BOLTS,WATER_DOWELS,WATER_Z as WZ
from pulleys import *

WP='10-COL-water-pump-thermostat:'
FC='10-COL-fan-coupling:'
WH='10-COL-water-hoses:'
PUMP='COL_pump'
STAT='COL_stathousing'
FAN='COL_fan'
DRIVE='COL_coupling'
ROTOR='COL_impeller'
PULLEY='COL_pulley'
RAIL='COL_return'
GTH=.73
FACE=PUMP_FLANGE-GTH
# Maintain the offsets from the common belt path. The three front
# registers are estimated from the accessory envelope.
DX=MAIN_BELT+172.
HUB=MAIN_BELT-15.
BC=list(clock_points(26.9,4,45))
THX,THY,THZ=-155.,-97.,204.
BOSS=[(-186.,-64.),(-190.,-122.),(-114.,-101.)]
PIPE_Y=-134.
PIPE_Z=230.0
ROTOR_M=spin(WATER_R,0,WZ)
FAN_M=spin(WATER_R,0,WZ,(CRANK_R+1.4)/(WATER_R+1.4)*.85)
FAN_BC=list(clock_points(65,3,18))

def water_seal():
    gasket=ring(52.67,42.3,GTH,(PUMP_FLANGE-GTH/2,0,WZ),'x',80)
    for y,z in WATER_BOLTS:
        gasket+=cyl(8.95,GTH,(PUMP_FLANGE-GTH/2,y,z),'x',22)
        gasket-=cyl(3.31,5,(PUMP_FLANGE,y,z),'x',18)
    return cut(gasket,*(cyl(2.61,5,(PUMP_FLANGE,y,z),'x',16) for y,z in WATER_DOWELS))


def turbine():
    # Stamped swirl vanes on a dished back plate. Open inlet on the pump side.
    parts=[lathe([(6,-124),(13,-124),(21,-118),(31,-117),(41,-117),
             (41,-114.6),(27,-114.6),(17,-116.8),(13,-116.8),
             (13,-105),(10,-103),(6,-103)],axis='x',n=72)]
    # The open side faces the volute feed. A curved vane is a varying
    # thickness loft with a loaded leading edge and a slim trailing edge.
    for phi in np.arange(9)*2*pi/9:
        rows=[]
        for t in np.linspace(0.,1.,15 if FULL else 9):
            angle=phi+t*t*.38
            r=12.55+t*28
            x=-109.6+5*t
            rows.append([(u,r*cos(angle)-v*sin(angle),r*sin(angle)+v*cos(angle))
               for u,v in [(-116.4,-.75),(-116.4,.75),(x,.85),(x+.52,0),(x,-.85)]])
        parts.append(skin(rows))
    return union(*parts)


def pump(a):
    sub='Coolant pump'
    gasket='COL_pumpseal'
    shaft='COL_pumpshaft'
    a.add(gasket,'Steel water pump gasket',water_seal(),(PUMP_FLANGE,0,WZ),
          'mls',sub,9.914,NX,125,world=True,blocked=[PUMP],cat=WP+'3')
    a.parts[CASE].blocks.extend([PUMP,gasket])
    skins=[lathe([(10.1,FACE),(52.7,FACE),(52.7,-135.4),(51.8,-136.3),
          (42.6,-140),(33,-150),(23.4,-155),(22.3,-157),(22.3,-171),(21,-172),
          (10.1,-172)],(0,0,WZ),'x',n=64)]
    tools=[lathe([(11,-123),(11,-136),(24,-136),(32,-134),(40.7,-128.8),
                  (42,-127.7),(42,-123)],(0,0,WZ),'x',n=60)]
    for ang in range(0,360,60):
        skins.append(panel([(18,-171),(23,-171),(38,-143),(18,-140)],-2.55,2.55,fillet=.8)
            .transform(((0,0,1,0),(0,1,0,0),(1,0,0,0))).rotate((ang,0,0)).translate((0,0,WZ)))
    for i,(y,z) in enumerate(WATER_BOLTS,1):
        long=i in (1,2)
        length=70 if long else 35
        pos=PUMP_FLANGE+(21 if long else 18)-length
        skins.append(disc(7.75,FACE-pos,((pos+FACE)/2,y,z),'x',bevel=1,n=24))
        tools.append(cyl(3.24,length+3,(pos+length/2,y,z),'x',18))
        tools.append(cyl(5.71,60,(pos-30,y,z),'x',20))
        a.screw(f'COL_pumpbolt_{i}',PUMP,(pos,y,z),6,length,NX,step=9.87,sub=sub,
            title=f'Pump mounting bolt {i} · M6 × {length}',cat=WP+('11' if long else '12'))
    for j,(y,z) in enumerate(WATER_DOWELS,1):
        tools.append(cyl(2.56,9,(FACE-3.22,y,z),'x',24))
        a.add(f'COL_pumpdowel_{j}',f'Pump dowel {j} · 5 × 14',disc(2.5,14,axis='x',n=24),
              (PUMP_FLANGE,y,z),'steel',sub,9.923,NX,108,family='COL_pumpdowel',blocked=[gasket],
              cat=WP+'2',dims={'[K] diameter':5,'[K] length':14})
    # Sweep the thermostat throat around the pulley, leaving room for
    # the ribs on the back of the rotating cup.
    x,y,z=THX,THY,THZ
    skins.extend([disc(39,42,(x,y,z-21),bevel=3.2,n=56),
        hull(disc(33,29,(x,y,z-18),bevel=3,n=36),disc(22.1,23,(-139.3,-27,176),'x',n=36))])
    tools.extend([cyl(35.24,4.1,(x,y,z-.14),n=60),cyl(32.15,30,(x,y,z-13),n=60),cyl(14.11,36,(x,y,z-17),n=36),
        pipe([(x,y,z),(x,y,z-22),(-140,-46,179),(-136,-27,173),(-128,-15,171)],14,12,n=26)])
    for j,(xx,yy) in enumerate(BOSS,1):
        skins.append(disc(8.43,23,(xx,yy,z-11.5),bevel=.9,n=24))
        tools.append(cyl(3.17,23,(xx,yy,z-10),n=18))
    tools.extend([box((55,164,131),(FACE+27.5,6,WZ)),
                  ring(61.75,50.56,60,(-188,0,WZ),'x',n=68)])
    # Tapered bearing support behind the stepped drive hub.
    skins.append(lathe([(10.1,HUB+14.25),(16.88,HUB+14.25),(18.23,HUB+15.2),
        (18.23,HUB+17.4),(17.95,HUB+18),(20,-171),(10.1,-171)],(0,0,WZ),'x',n=40))
    for phi in range(0,360,60):
        pad=segment((HUB+16,16.5,0),(-159,22,0),2.22,10)
        skins.append(pad.rotate((phi,0,0)).translate((0,0,WZ)))
    casting=cut(union(*skins),*tools)
    a.add(PUMP,'Coolant pump housing',casting,(FACE,0,WZ),'cast',sub,9.895,NX,205,world=True,
          cat=WP+'1',blocked=['COL_pumpshaft',PULLEY,STAT],
          note='Five fasteners and two dowels. Cast exterior, port transitions and shaft registers estimated.',paint='edge')
    impeller=turbine().translate((0,0,WZ))
    a.add(ROTOR,'Coolant impeller',impeller,(-123,0,WZ),'steel',sub,9.897,NX,197,cat=WP+'1',
         world=True,motion=ROTOR_M,unit_id=PUMP,dims={'blade tip circle':81.1},
         note='Internal turbine vane count and profile estimated. Captive in the pump during service.')
    # The coolant-side shaft and the mounting face for the pulley.
    rotor=union(lathe([(0,HUB-27),(10.66,HUB-27),(11.9,HUB-26),(11.9,HUB-10),(13.1,HUB-8),
              (13.1,HUB),(33.65,HUB),(34.5,HUB+.95),(34.5,HUB+8.3),(33,HUB+10),
              (13,HUB+10),(12,HUB+13),(9.64,HUB+13),(9.64,-125.1),(5.94,-124.3),(5.94,-102),(0,-102)],
              (0,0,WZ),'x',n=60))
    rotor=cut(rotor,*(cyl(3.13,16,(HUB+6,u,WZ+w),'x',n=20) for u,w in BC))
    a.add(shaft,'Water pump shaft and drive hub',rotor,(HUB,0,WZ),'steel',sub,
          9.886,NX,177,world=True,cat=WP+'1',motion=ROTOR_M,
          blocked=[PULLEY,DRIVE],paint='edge',unit_id=PUMP)
    pulley=sheave(WATER_R,6,54.32).translate((MAIN_BELT,0,WZ))
    pulley+=lathe([(13.25,-187.),(45,-187.),(54.9,-181.9),(55.8,-181.9),(55.8,-188),
        (49,-190.9),(14.6,-190.9),(13.25,-190.1)],(DX,0,WZ),'x',n=PULLEY_N)
    pulley=cut(pulley,*(cyl(3.25,12,(HUB,u,WZ+w),'x',20) for u,w in BC))
    a.add(PULLEY,'Water pump pulley · 6PK',pulley,(MAIN_BELT,0,WZ),'powder',sub,1.40,NX,152,
          world=True,cat=FC+'4',motion=ROTOR_M,blocked=[DRIVE],dims={'outside diameter':116})
    a.log(PULLEY,'Outside diameter',116,'URO 11517840403 interchange with BMW 11517830704, FinditParts. Replacement data, OEM geometry provisional.')
    for i,(u,w) in enumerate(BC,1):
        a.screw(f'COL_pulleybolt_{i}',PULLEY,(HUB-3.9,u,WZ+w),6,12,NX,step=1.389,cat=FC+'5',
                title=f'Pump pulley bolt {i} · M6 × 12',motion=ROTOR_M)


def fan_shape():
    # Airfoil sections defined in polar coordinates. This holds the maximum
    # diameter at 420 mm including the swept leading/trailing edges.
    ring_blank=lathe([(48,-226),(48,-221),(50,-219.6),(80.2,-219.6),(85.4,-222),
        (86,-226),(86,-258),(85.12,-260),(81.6,-260),(81.3,-226)],axis='x',n=110)
    blades=[]
    rows=[]
    for r in [83,87,97,113,138,163,185,201,206,209,210]:
        f=(r-83)/(210-83)
        a=.073+f**1.31*.16
        half_width=15+f*19.82-max(0,(r-204)*1.03)
        pitch=32-12.5*f
        shift=6*f-240.
        row=[]
        # Closed cambered section with a radiused entry.
        for t in np.linspace(0,2*pi,22 if FULL else 12,endpoint=False):
            u=cos(t)
            angle=a+u*half_width/r
            x=shift+u*half_width*tan(radians(pitch))-3.1*sin(.5*pi*(1+u))
            x+=(2.33-f*.84)*sin(t)*(.92-.29*u)
            row.append((x,cos(angle)*r,sin(angle)*r))
        rows.append(row)
    blade=skin(rows)
    for i in range(11):
        blades.append(blade.rotate((i*360/11,0,0)))
    return cut(union(*blades,ring_blank),*(cyl(3.31,16,(-223,u,w),'x',22) for u,w in FAN_BC))


def fan(a):
    sub='Viscous fan'
    fins=[]
    # The rim is 160 mm at the tips of the radial cooling fins.
    block=lathe([(0,-261),(9,-261),(11,-260),(34,-260),(40,-258),
       (59,-257),(65.6,-250),(68,-247),(68,-236),(70,-235),(70,-231),
       (67,-228),(63,-227.4),(63,-226.22),(38,-226.22),(28,-222),(18,-221),
       (16,-219),(15.1,-210),(12.13,-210),(12.13,-215),(0,-215)],axis='x',n=84)
    # Left-handed fan nut and spindle.
    block+=disc(32/sqrt(3),17,(-205.5,0,0),'x',n=6,bevel=1.2)-cyl(12.16,25,(-204,0,0),'x',n=36)
    for i in range(30):
        f=panel([(-256,44),(-265,50),(-264,69),(-260,79.92),(-233,79.92),
                 (-230,62),(-245,42)],-1.44,1.44,fillet=1.22).transform(
                   ((0,1,0,0),(0,0,1,0),(1,0,0,0)))
        fins.append(f.rotate((i*12,0,0)))
        fin=panel([(-258,17),(-269,19),(-267,45),(-263,51),(-254,48),(-251,18)],
                 -1.34,1.34,fillet=1).transform(((0,1,0,0),(0,0,1,0),(1,0,0,0)))
        fins.append(fin.rotate((i*12+5,0,0)))
    block+=box((2.19,25.6,7),(-261.52,0,0),r=1,axis='x',bevel=.21)
    block=union(block,*fins,*(disc(7.5,16,(-234,u,w),'x',bevel=.6,n=20) for u,w in FAN_BC))
    block=cut(block,*(cyl(3.18,14,(-231.8,u,w),'x',18) for u,w in FAN_BC))
    a.add(DRIVE,'Viscous fan coupling',block.translate((214,0,0)),(DX-214,0,WZ),'cast',sub,1.164,NX,229,
         motion=FAN_M,cat=FC+'2',dims={'fin tip envelope':160,'fan nut AF':32},
         note='MAHLE CFC75000P envelope. Nut left-hand thread. Assumed constant 15% clutch slip, no thermal model.')
    fn=fan_shape()
    # Mesh coordinates are measured from the shaft here, then moved to
    # the fan mounting face to preserve useful part-level pivots.
    a.add(FAN,'Engine cooling fan · 11 blades',fn.translate((226,0,0)),(DX-226,0,WZ),'plastic',sub,
          1.18,X,134,cat=FC+'1',motion=FAN_M,unit_id=DRIVE,blocked=[DRIVE],
          dims={'[K] diameter':420},note='Blade count and envelope per catalog. Twist, camber and sweep estimated.')
    for i,(u,w) in enumerate(FAN_BC,1):
        a.screw(f'COL_fanscrew_{i}',FAN,(DX-219.6,u,WZ+w),6,16,X,style='socket',motion=FAN_M,unit_id=DRIVE,
                title=f'Fan socket screw {i} · M6 × 16',step=1.174,cat=FC+'3')


LOWER=(-144.,151.,223.)
UPPER=(-174.,-217.,253.)
THROW=-100.
LINK=-41.
PORT_N=52

def thermostat(a):
    # Seat and frame with two formed straps and a hollow wax element guide.
    sub='Thermostat'
    x,y,z=THX,THY,THZ
    origin=(x,y,z)
    core='COL_thermostat'
    outer=lathe([(20,-1.92),(31.1,-1.92),(31.1,-.11),
              (21.5,-.11),(18.4,5.7),(17,5.7),(17,3.4)],n=56)
    crown=lathe([(4.54,20),(9.4,20),(10,21),(10,23),(6.37,23),(6.37,29.6),(4.54,29.6)],n=28)
    base=disc(17.5,2.63,(0,0,-24),bevel=.3,n=34,inner=7)
    bands=[]
    for s in (-1,1):
        edge=[(20*s,0,-1),(20*s,0,-21),(15*s,0,-24)]
        top=[(s*22,0,-.67),(17*s,0,9),(s*6,0,22)]
        bands.extend([segment(u,w,1.7,10) for path in [edge,top] for u,w in zip(path[:-1],path[1:])])
    # The lower spring seat and legs release together. The small
    # retaining shoe is kept on its own axis at the foot of the capsule.
    cage,bridge=union(outer,base,crown,*bands).split_by_plane(Z,-2.03)
    a.add(core,'Thermostat · 80 °C',cage,origin,'steel',sub,1.731,Z,102,cat=WP+'5',
            blocked=[STAT],dims={'flange diameter':62.2},note='80 °C opening per catalog. Frame and seat reconstructed.')
    a.add('COL_statfoot','Capsule retaining shoe',disc(8,1.4,n=28,bevel=.25),
          (x,y,z-32.3),'steel',sub,5.195,NZ,36,unit_id=core,cat=WP+'5',blocked=[core],
          note='The pressed end and spring carrier are illustrated as separate components. Seat and joint inferred.')
    a.add('COL_statbridge','Thermostat spring carrier',bridge,origin,'steel',sub,5.196,
          NZ,47,cat=WP+'5',unit_id=core,blocked=['COL_statfoot'])
    wax=lathe([(0,-31.6),(5.6,-31.6),(5.6,-21.6),
         (7.8,-21.6),(8.42,-16.2),(8.42,-3.7),(16.8,-3.7),(16.8,-2.2),
         (7.16,-2.2),(7.16,2.1),(4.28,5.4),(4.28,31),(2.3,33),(0,33)],n=32)
    a.add('COL_wax','Thermostat wax capsule and valve',wax,origin,'bronze',sub,1.738,
          Z,107,cat=WP+'5',unit_id=core,blocked=[core])
    a.add('COL_statspring','Thermostat spring',coil(12.8,1.17,18.89,5.2),(x,y,z-22.62),
           'spring',sub,1.739,Z,107,flex=True,cat=WP+'5',unit_id=core)
    a.add('COL_statseal','Thermostat O-ring',torus(33.695,1.31,n=72,sides=14),
          (x,y,z-.75),'rubber',sub,1.734,Z,103,flex=True,cat=WP+'6',
          dims={'[K] ID':64.77,'[K] section diameter':2.62},blocked=[STAT])
    # Three-bolt housing. Two radial stubs, a rear O-ring socket and a
    # thermostat seat. Keep the bypass open from the inlet into the impeller.
    cold=[(x,y-1,z+17),(-147.4,-55,221.5),(-147.4,83,221.5),(-144,117,223),LOWER]
    hot=[(x-2,y,z+19),(-141,-150,228),(-174,-180,253),UPPER]
    sh=[lathe([(0,0),(38.8,0),(39,3.1),(37.9,6),(36.25,6.5),(35,28),
          (33.35,31.7),(22.9,36.9),(14,41),(0,42)],origin,n=60),
        pipe(cold,15.12,24,n=36)+hull(disc(15.12,4,cold[2],'y',n=36),disc(20.04,31,(-144,135.5,223),'y',n=36)),pipe(hot,20.04,28,n=36),
        disc(25.29,53,(-126.5,PIPE_Y,PIPE_Z),'x',bevel=1.52,n=48)]
    holes=[cyl(35.17,6,(x,y,z-2),n=64),
        lathe([(0,-3),(26,-3),(25,26.5),(23,29.4),(12,34.3),(0,34.3)],origin,n=56),
        pipe([*cold,(-144,155,223)],12.56,24,n=32)+hull(cyl(12.55,4,cold[2],'y',n=36),cyl(16.31,36,(-144,137,223),'y',n=36)),
        pipe([*hot,(-174,-221,253)],16.31,28,n=32),
        # Slip fit so the transfer tube can retract into the housing
        # to disengage the collector before the latter is lifted away.
        cyl(22.19,44,(-119.6,PIPE_Y,PIPE_Z),'x',PORT_N),
        cyl(17.25,49,(-128,PIPE_Y,PIPE_Z),'x',36)]
    for j,(xx,yy,zz) in enumerate((LOWER,UPPER)):
        sign=1 if not j else -1
        sh.append(disc(21.41,5,(xx,yy-5*sign,zz),'y',bevel=.85,n=40))
    for j,(xx,yy) in enumerate(BOSS,1):
        height=64 if j in [1,2] else 67
        sh.append(disc(8.12,height,(xx,yy,z+height*.5),bevel=.67,n=22))
        holes.append(cyl(3.25,70,(xx,yy,z+34),n=18))
        a.screw(f'COL_statbolt_{j}',STAT,(xx,yy,z+67),6,85,step=1.681,sub=sub,
             title=f'Thermostat housing bolt {j} · M6 × 85',cat=WP+'10')
    a.add(STAT,'Thermostat housing and outlet necks',cut(union(*sh),*holes,box((200,250,18),(x,y,z-9))),origin,
        'cast',sub,1.715,NX,212,world=True,cat=WP+'4',blocked=['COL_statstay'],paint='faces')
    arms=[disc(10.61,3,(xx,yy,z+65.5),n=24) for xx,yy in BOSS[:2]]
    support=hull(*arms,disc(10,3,(-208,-120,z+65.5),n=24))
    support+=box((3.12,31,27),(-212,-119,z+54),r=4,axis='x')
    support=cut(support,*(cyl(3.24,10,(xx,yy,z+65),n=16) for xx,yy in BOSS[:2]),
        cyl(4.33,10,(-212,-119,z+52),'x',18),cyl(6.6,9,(-183,-100,z+65),n=18))
    a.add('COL_statstay','Thermostat housing bracket',support,(*BOSS[0],z+64),
          'zinc',sub,1.69,Z,132,world=True,cat=WP+'9',fast=['COL_statbolt_1','COL_statbolt_2'])
    a.parts[PUMP].blocks.extend([core,'COL_statseal'])
    # Replaceable joining pipe. Two O-rings are carried in machined grooves.
    link='COL_statpipe'
    points=[(16.1,THROW-19),(20.84,THROW-19),(21.28,THROW-18.3)]
    for pos in (THROW-12,LINK+12):
        points.extend([(21.28,pos-1.91),(18.91,pos-1.91),(18.91,pos+1.91),(21.28,pos+1.91)])
    points+=[(21.28,LINK+18.1),(20.36,LINK+19),(16.1,LINK+19)]
    a.add(link,'Thermostat to return pipe connector',lathe(points,(0,PIPE_Y,PIPE_Z),'x',PORT_N),
          (THROW,PIPE_Y,PIPE_Z),'cast',sub,1.765,NX,171,world=True,cat=WP+'7',blocked=[STAT])
    for i,off in enumerate((THROW-12,LINK+12),1):
        a.add(f'COL_pipeoring_{i}',f'Thermostat pipe O-ring {i}',torus(20.5,1.5,axis='x',n=PORT_N),
           (off,PIPE_Y,PIPE_Z),'rubber',sub,1.78,NX,171,flex=True,family='COL_pipeoring',cat=WP+'8',
           unit_id=link,dims={'[K] ID':38,'[K] section diameter':3},blocked=[link])


def returns(a):
    # Three two-bolt flanges retain the one longitudinal collector. Each
    # transition turns down into the rail independent of the next cylinder.
    sub='Crossflow return pipe'
    skin=[lathe([(0,LINK),(25.,LINK),(25.82,LINK+1),(25.82,-19),(21.6,-10),
           (17.65,6),(17.65,410),(16.6,416),(12.46,429),(12.46,465),
           (13.32,468),(13.32,470),(12.13,472),(0,472)],(0,PIPE_Y,PIPE_Z),'x',n=52)]
    tools=[lathe([(0,LINK-1),(22.18,LINK-1),(22.18,LINK+21),(18.61,-18),(14.25,6),
           (14.25,409),(10.2,426),(10.2,479),(0,479)],(0,PIPE_Y,PIPE_Z),'x',PORT_N)]
    cast=[]
    bores=[]
    for c,(xx,yy,zz) in enumerate(OUTLETS,1):
        x,y,z=xx,yy,zz
        face=y-1.08
        toolp=box((52,11.1,30),(x,-104.45,z),r=10,axis='y',bevel=.96)
        cast.extend([toolp,disc(14.5,23,(x,-98.5,z),'y',bevel=1.2,n=32)])
        bores.append(cyl(11.59,27,(x,-98,z),'y',n=32))
        # Use the centre-line radius of the elbow. A short clipped corner
        # can double back through its wall near the merge with the main rail.
        bend=15.5
        elbow=[(x,PIPE_Y+bend*(1-sin(t)),z-bend*(1-cos(t)))
               for t in np.linspace(0,pi/2,15 if FULL else 10)]
        elbow.append((x,PIPE_Y,PIPE_Z))
        skin.extend([box((50,9.7,27),(x,face-4.85,z-.5),r=9,axis='y',bevel=.67),
            disc(14,17,(x,face-8.5,z),'y',n=32),
            pipe([(x,face-3,z),*elbow],13.11,n=28)])
        tools.extend([pipe([(x,y+1,z),*elbow],10.84,n=28)])
        seal=disc(14.04,1.08,axis='y',inner=11.56,n=36,bevel=.12)
        a.add(f'COL_outletseal_{c}',f'Head outlet gasket {c}',seal,(x,y-.54,z),'gasket',sub,
                2.956,NY,112,cat=WH+'11',family='COL_outletseal',blocked=[RAIL])
        for i,u in enumerate((-18.75,18.75),1):
            bx=x+u
            bz=z+1.44
            cast.append(disc(7,20,(bx,-100,bz),'y',bevel=.8,n=20))
            bores.append(cyl(3.22,16,(bx,-103,bz),'y',n=18))
            skin.extend([disc(7.12,37.92,(bx,-130.04,bz),'y',n=20),
                      box((6.82,15,24),(bx,-129,z-10),r=2.6,axis='x')])
            tools.append(cyl(3.23,46,(bx,-130,bz),'y',n=20))
            a.screw(f'COL_returnbolt_{c}_{i}',RAIL,(bx,-149,bz),6,50,NY,step=2.916,cat=WH+'17',
                    title=f'Return flange bolt {c}.{i} · M6 × 50',sub=sub)
    # One locating pin at the rear and two studs in the forward casting.
    x,y,z=OUTLETS[-1]
    bores.append(cyl(1.96,6,(x+14,y+2,z-9),'y',16))
    tools.append(cyl(1.96,6,(x+14,y-2,z-9),'y',16))
    a.add('COL_outletdowel','Return rail locating dowel',disc(1.85,8,axis='y',n=18),
           (x+14,y-.5,z-9),'zinc',sub,2.963,NY,82,cat=WH+'9',blocked=[RAIL],
           dims={'[K] diameter':3.7,'[K] length':8})
    machine(a,HEAD,cast,bores)
    # The stud pads project into the rail. They are cast after the water
    # core and each blind tapped bore leaves a web on the coolant side.
    studs=[]
    holes=[]
    for j,h in enumerate((-9.6,9.6),1):
        studs.append(disc(6.42,16,(45.5+h,-143,231),'y',n=20))
        holes.append(cyl(3.16,13,(45.5+h,-145.5,231),'y',n=18))
        a.add(f'COL_returnstud_{j}',f'Collector support stud {j} · M6 × 22',stud(6,22),
            (45.5+h,-152,231),'zinc',sub,2.922,NY,106,rot=ORIENT[NY],cat=WH+'8',
            family='COL_returnstud',dims={'[K] diameter':6,'[K] length':22})
    # Sender threads into the forward land. The other two temperature
    # callouts apply to the radiator hose quick connector.
    s=(-9.,-161.,230.)
    skin.append(disc(12.97,26,(-9,-148,230),'y',n=28))
    tools.append(cyl(6.17,32,(-9,-146,230),'y',n=24))
    casting=cut(union(cut(union(*skin),*tools),*studs),*holes)
    a.add(RAIL,'Intake-side coolant collector',casting,(OUTLETS[0][0],-111.08,251.15),
          'cast',sub,2.941,NY,231,world=True,blocked=['COL_statpipe','COL_sender','COL_returnstud_1','COL_returnstud_2'],
          cat=WH+'7',note='All three head outlet ports connected. Heater supply ends at its chassis-side spigot.')
    sensor=union(lathe([(0,-23),(3.1,-23),(3.5,-22),(3.5,-11),(5.94,-11),
           (5.94,.1),(10.58,.1),(10.58,1.76),(8.22,1.76),(8.22,11),(0,11)],n=28),
           disc(10.22,8,(0,0,5.9),n=6),box((15,13,13),(0,0,15),r=3.6,bevel=1.3))
    sensor-=box((11.11,9.2,12),(0,0,19),r=1.9)
    sensor+=union(*(box((.85,3.1,6.7),(u,0,16)) for u in (-2.9,2.9)))
    a.add('COL_sender','Coolant outlet temperature sender',sensor,s,'bronze',sub,2.898,NY,154,
          rot=ORIENT[NY],cat=WH+'18',paint='tempsensor',blocked=['COL_socket'])
    plug=union(box((19.89,15,15),(0,0,29),r=3.1,bevel=.54),
          box((10.4,8.82,9),(0,0,18.32),r=1.39),
          box((18.5,18,4),(0,0,25),r=3,bevel=.43),
          disc(5.82,6,(0,0,38),n=22))
    plug=cut(plug,*(box((1.71,4.11,7.1),(u,0,17)) for u in (-2.9,2.9)))
    a.add('COL_socket','Coolant temperature connector',plug,s,'plastic',sub,1.086,NY,94,
            rot=ORIENT[NY],cat=WH+'19',flex=True)
    a.parts[HEAD].blocks.append(RAIL)


def radiator_hoses(a):
    # Quick disconnects terminate just before the excluded radiator.
    sub='Radiator connections'
    for upper,p0,path,ref in [
          (True,UPPER,[(-174,-254,253),(-203,-272,261),(-257,-275,279),(-286,-275,279)],1),
          (False,LOWER,[(-144,209,223),(-171,255,186),(-213,268,89),(-269,268,74),(-286,268,74)],3)]:
        key='COL_upperhose' if upper else 'COL_lowerhose'
        title='Upper' if upper else 'Lower'
        sign=-1 if upper else 1
        p=v(p0)
        q=v(path[-1])
        band=key+'band'
        a.add(band,title+' radiator hose clamp',hose_band(24.04,9,'y'),p-[0,sign*13,0],
              'stainless',sub,1.111,NY if upper else Y,107,cat=WH+'14',flex=True,
              family='COL_hoseband',dims={'[K] minimum diameter':42,'[K] maximum diameter':48})
        a.add(key,title+' radiator hose',pipe([p-[0,sign*20,0],p,*path],23.8,28,n=32,inner=21.61),
             p,'hose',sub,1.162,NY if upper else Y,178,cat=WH+str(ref),world=True,flex=True,blocked=[band,key+'lock'],
             note='Extends to a quick-release stub. Vehicle radiator excluded.')
        a.parts[STAT].blocks.append(key)
        fitting=lathe([(17.44,0),(24.78,0),(25.6,-1.2),(25.6,-7.2),(24.8,-8),
              (24.8,-19),(27.1,-20),(27.1,-23.8),(23.2,-23.8),(23.2,-26.8),
              (27.1,-26.8),(27.1,-35),(26.07,-37),(20.44,-37),
              (20.44,-20),(17.44,-16)],axis='x',n=38)
        r=5.13 if upper else 7.7
        fitting+=disc(10.43,17,(-10.8,0,24.5),bevel=.86,n=22)
        fitting-=cyl(r,22,(-10.8,0,26),n=22)
        a.add(key+'lock',title+' hose quick connector',fitting,q,'plastic',sub,1.158,NX,97,
              cat=WH+str(ref),blocked=[key+'clip'],unit_id=key)
        a.add(key+'clip',title+' hose retaining spring',torus(24.53,1.17,axis='x',arc=295,n=fit(30)),
              q-[25,0,0],'steel',sub,1.14,Z,94,flex=True,cat=WH+str(ref))
        p=q+[-10.8,0,33.]
        if upper:
            cap=union(disc(8.86,6.1,(0,0,3.05),n=24),
                 disc(4.92,14.9,(0,0,-7.3),n=20),
                 disc(9.51,2,(0,0,1),n=26))
            cap=cut(cap,*(box((13,2.4,4),(0,0,5)).rotate((0,0,i)) for i in (0,90)))
            a.add('COL_bleeder','Radiator hose vent screw',cap,p,'plastic',sub,1.133,Z,47,cat=WH+'2',
                  dims={'[K] thread':10,'[K] pitch':1})
            a.parts[key+'lock'].blocks.append('COL_bleeder')
        else:
            sensor=union(lathe([(0,-19),(3.08,-19),(4.03,-18),(4.24,-10),
                  (6.7,-9),(7.32,-8),(7.32,.35),(10.78,.6),(10.78,3.4),(9.6,5),(0,5)],n=22),
                  box((15,14.6,16),(0,0,10.3),r=4,bevel=.52))
            sensor-=box((11.1,10,14),(0,0,14),r=2.5)
            for s in [-1,1]:sensor+=box((1.11,3.2,8),(s*2.71,0,10))
            a.add('COL_lowertemp','Radiator outlet temperature sensor',sensor,p,'plastic',sub,
                  1.133,Z,79,cat=[WH+'4',WH+'20'],note='Both callouts give BMW 13621433077. Installed once in the lower hose.')
            a.parts[key+'lock'].blocks.append('COL_lowertemp')


def pipeseal(a,host,pos,side,j):
    a.add(f'COL_tubeseal_{j}',f'Coolant tube O-ring {j} · 18 × 3',torus(10.5,1.5,axis=side,n=32),
         pos,'rubber','Heater and reservoir',1.636,NY,64,cat=WH+'12',family='COL_tubeseal',
         unit_id=host,flex=True,dims={'[K] ID':18,'[K] section diameter':3})


def heater(a):
    sub='Heater and reservoir'
    # A heater-core return hard line over the exhaust side of the block,
    # with an O-ring socket on the back of the water pump.
    key='COL_heaterpipe'
    x,y,z=-104.,103.,180.
    socket=union(disc(15.33,34,(x-17,y,z),'x',n=28),
         pipe([(-144,28,173),(-143,90,180),(-129,103,180)],14.53,12,n=24))
    core=union(cyl(12.18,21,(x-9,y,z),'x',32),
        pipe([(-135,17,172),(-142,90,180),(-129,103,180),(-118,103,180)],8.25,13,n=20))
    machine(a,PUMP,[socket],[core])
    tip=lathe([(7,-18),(10.8,-18),(11.4,-17),(11.4,-12),(8.92,-12),
        (8.92,-8),(11.41,-8),(11.41,3),(10.6,4),(10.6,8),(7,8)],(x,y,z),'x',32)
    path=[(x+7,y,z),(-81,103,180),(-68,109,190),(-33,113,210),
        (396,113,210),(429,115,214),(471,116,211),(573,116,211)]
    metal=pipe(path,10.43,24,n=22,inner=7.93)
    body=[tip,metal,disc(11.27,5,(565,116,211),'x',bevel=.72,n=24)]
    holes=[cyl(7.94,19,(564,116,211),'x',24)]
    for j,(xx,yy,zz) in enumerate([(-109,119,153),(409.5,104,232)],1):
        pos=(xx,yy+5,zz)
        bolt_id=f'COL_heaterbolt_{j}'
        body.append(hull(disc(7.9,5,(xx,yy+2.5,zz),'y',n=18),
                 disc(5.4,5,(xx,yy+(2.5 if j==1 else 3),zz+(20 if j==1 else -15)),'y',n=18)))
        holes.extend([cyl(3.23,12,(xx,yy+2,zz),'y',n=16),cyl(5.69,11,(xx,yy+10.5,zz),'y',n=18)])
        boss=[disc(7.8,18,(xx,yy-9,zz),'y',n=20)]
        if j==1:boss.append(box((12,15,24),(xx,yy-9,zz+6.15),r=3))
        machine(a,PUMP if j==1 else HEAD,boss,[cyl(3.18,13,(xx,yy-5,zz),'y',n=18)])
        a.screw(bolt_id,key,pos,6,14,Y,sub=sub,step=1.601,cat=WH+'16',title=f'Heater pipe screw {j} · M6 × 14')
    body.append(segment((-100,121,170),(-96,111,175),4.55,16))
    body.append(segment((-110,123,171),(-99,123,170),4.55,16))
    machine(a,PUMP,[],[core])
    a.add(key,'Heater return hard pipe',cut(union(*body),*holes,ring(13,8.86,4,(x-10,y,z),'x',32)),(x,y,z),'zinc',sub,1.621,X,165,
          cat=WH+'10',world=True,note='Exhaust-side attachment per BMW 11 51 000. Ends before the heater hoses.')
    pipeseal(a,key,(x-10,y,z),'x',1)
    a.parts[PUMP].blocks.append(key)
    # Expansion tank bleed line and bracket, terminating on the chassis side.
    key='COL_reservoirpipe'
    x,y,z=-161,110,242.64
    boss=disc(15.22,20,(x,y,z-10),n=36)
    drill=cyl(12.17,24,(x,y,z-10),n=34)
    machine(a,STAT,[boss],[drill])
    line=lathe([(7,-15),(11.35,-15),(11.35,-10),(8.92,-10),(8.92,-6),
         (11.35,-6),(11.35,5),(10.48,6),(10.48,11),(7,11)],(x,y,z),n=32)
    path=[(x,y,z+9),(-161,110,273),(-161,137,286),(-104,151,290),(-104,185,290)]
    line+=pipe(path,10.21,20,n=22,inner=7.41)
    line+=ring(11.29,8.1,4,(-104,180,290),'y',n=22)
    xx,yy=x-19,y+4
    tab=hull(disc(6.75,4,(xx,yy,z+2),n=22),disc(4,4,(x-8,y,z+2),n=20))
    tab-=cyl(3.25,12,(xx,yy,z),n=18)
    machine(a,STAT,[disc(7.18,16,(xx,yy,z-8),n=22),segment((xx,yy,z-10),(x-9,y,z-10),6,16)],
           [cyl(3.19,9,(xx,yy,z-3),n=16),drill])
    a.add(key,'Expansion tank branch',line+tab,(x,y,z),'zinc',sub,1.618,Z,112,
          world=True,cat=WH+'5',blocked=['COL_reservoirhose'])
    a.screw('COL_reservoirbolt',key,(xx,yy,z+4),6,10,Z,step=1.61,cat=WH+'15')
    pipeseal(a,key,(x,y,z-8),'z',2)
    path=[(-104,167,290),(-104,238,290),(-89,293,347),(10,293,380),(10,370,380)]
    hose=pipe(path,14.87,26,n=24,inner=11.56)
    for i in (0,-1):
        pos=v(path[i])+[0,9 if i==0 else -9,0]
        hose+=ring(16.37,13.51,15,pos,'y',28)
    a.add('COL_reservoirhose','Expansion tank hose',hose,path[0],'hose',sub,1.265,Y,220,
          world=True,flex=True,cat=WH+'6',note='Expansion tank is vehicle-mounted and excluded.')
    a.parts[STAT].blocks.append(key)


def construct(a):
    pump(a)
    fan(a)
    thermostat(a)
    returns(a)
    radiator_hoses(a)
    heater(a)
