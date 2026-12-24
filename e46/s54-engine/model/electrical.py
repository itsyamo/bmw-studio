"""Crank impulse pickup, knock transducers, ventilation and engine loom."""
from assembly import *
from interfaces import *
from hardware import machine, hose_band
from functools import lru_cache

SENSE='12-ELE-sensors:'
MOUNT='01-BLK-mounting-parts:'
SEP='12-CCV-oil-separator-1:'
CCV='CCV_separator'
LOOM='ELE_harness'

def knock(a):
    sub='Combustion sensing'
    # The crush sleeve and connector belong to the moulded transducer.
    body=lathe([(4.25,0),(10.6,0),(11.72,-.6),(12.6,-2),(12.6,-13.6),
        (11.4,-15.5),(8.2,-15.5),(8.2,-16.1),(7.8,-16.5),(4.25,-16.5)],
        axis='y',n=32)
    body+=box((16.5,10.5,14),(0,-7.7,13.5),r=3.6,axis='z',bevel=.71)
    body+=box((18.7,13.3,16),(0,-8,23),r=3.05,axis='z',bevel=.81)
    body+=box((8,2.7,6.1),(0,-14.2,24.7),r=1.12,axis='x')
    body-=box((14.6,8.65,13),(0,-8,26),r=2.1)
    for s in (-1,1):body+=box((1.65,.92,8),(s*3.8,-8,23.1),r=.27)
    for i,(x,y,z) in enumerate(KNOCK_HOLES,1):
        key='ELE_knock_'+str(i)
        y-=2 # end plane of the cast pad
        a.add(key,f'Knock sensor · cylinders {2*i-1} and {2*i}',body,(x,y,z),'plastic',
              sub,2.914,NY,161,family='ELE_knock',cat=[SENSE+'5',MOUNT+'11'],paint='knock')
        a.screw(key+'_bolt',key,(x,y-16.5,z),8,30,NY,step=2.901,
             cat=[SENSE+'7',MOUNT+'12'],title='Knock sensor screw · M8 × 30')
        a.parts['BLK_block'].blocks.append(key)
    a.log('ELE_knock','intake side mounting centers',list(KNOCK_HOLES),
          'US BMW 12_1102 establishes three sensors. Paired-cylinder center placement is provisional')

def speed(a):
    sub='Engine speed'
    sensor='ELE_cranksensor'
    attitude=(90+CRANK_SENSOR_ANGLE,0,0)
    direction=unit((0,CRANK_SENSOR[1],CRANK_SENSOR[2]))
    def pt(x=0,t=0,h=0):
        return v(CRANK_SENSOR)+v((x,0,0))+t*direction+v((0,direction[2],-direction[1]))*h
    # The casting has a matching blind pad, drilled before the crankcase relief.
    pickup=lathe([(0,-27.2),(8.31,-27.2),(9.68,-25.4),(9.68,-12),
                 (10,-11.3),(10,-10.4),(8.94,-10.4),(8.94,-7.79),
                 (10,-7.79),(10,0),(11.8,0),(12.6,.81),(12.6,6.26),
                 (11.74,7),(11.74,19),(10.8,20),(0,20)],n=40)
    pickup+=hull(disc(9,5,(0,0,2.5),bevel=.36,n=22),
                 disc(7.36,5,(-20,0,2.5),bevel=.42,n=20))
    pickup+=box((15.1,14,13),(10,0,13),r=5.1,axis='x',bevel=.81)
    pickup+=disc(4.52,7,(20,0,13),'x',bevel=.35,n=16)
    pickup-=cyl(3.29,10,(-20,0,3),n=18)
    a.add(sensor,'Crankshaft speed and position sensor',pickup,CRANK_SENSOR,'plastic',sub,
          2.925,direction,74,rot=attitude,cat=[SENSE+'1',MOUNT+'13'],paint='pulse',
          note='Reads the sixth counterweight target. The air gap and mounting angle are provisional.',
          dims={'axis to sensing tip':79.8,'tilt degrees':CRANK_SENSOR_ANGLE})
    a.screw('ELE_crankscrew',sensor,pt(-20,5),6,16,direction,rot=attitude,
            style='socket',cat=[SENSE+'6',MOUNT+'15'],step=2.921,
            title='Pulse pickup screw · M6 × 16',
            note='The sensor sheet specifies 16 mm. The earlier block sheet lists 14 mm for this location.')
    a.add('ELE_crankseal','Crankshaft sensor seal',torus(9.6,.6,n=40),pt(t=-9.08),'orange',sub,
          2.945,direction,78,rot=attitude,cat=[SENSE+'2',MOUNT+'14'],flex=True,unit_id=sensor,
          blocked=[sensor],dims={'[K] ID':18,'[K] section':1.2})
    lead=pipe([pt(23.5,13),pt(30,13),(510,-131,-69),(505,-205,-71),
               (517,-230,-10),(543,-215,43),(543,-215,95)],2.9,bend=15,n=12)
    a.add('ELE_cranklead','Crank sensor cable',lead,pt(23.5,13),'wire',sub,
          2.922,NY,181,cat=SENSE+'1',world=True,flex=True,unit_id=sensor)
    a.parts['BLK_block'].blocks.append(sensor)
    a.log(sensor,'estimated peak radial gap to trigger teeth',1.2,
          'Nominal 79.8 mm radial reach minus the modeled 78.6 mm target radius')


INLET=(213.,-54.)
BREATHER_SEATS=[(191.,-36.),(254.,-75.),(311.,-33.),(403.,-36.),(401.,-73.)]
RETURN_X=227.5
CCV_Z=402.3
MM='HED_cover'
CCV_OUT='CCV_vaporhose'
TAG='Oil separator'

def separator(a):
    """Manual 11_2996 variant, with baffles under the removable coil trim."""
    sub=TAG
    ox,oy=BREATHER
    ix,iy=INLET
    mx=RETURN_X
    # The inlet O-ring sits between the raised cover collar and the long
    # molded cap. Condensate crosses the cover at the fifth plug bridge.
    collars=[disc(22.8,9,(ix,iy,393.8),bevel=1.2,n=40),
             disc(24.9,8.2,(ox,oy,395.8),bevel=1,n=42),
             box((33,22,8.2),(250,-54,395.8),r=6,bevel=.9)]
    drills=[cyl(15.7,25,(ix,iy,395),n=40),
            cyl(4.21,12,(245,-54,398.5),n=24),
            box((233,9,5),(296,-31,404.8),r=2),cyl(21.35,6,(ix,iy,401.3),n=44)]
    gallery=[(245,-54,393),(mx+13,-54,393),(mx+13,77,393),(mx+12,88,386),(mx,100,386),(mx,109,386)]
    collars.extend([pipe(gallery,6.4,bend=8,n=18),
                    disc(11.22,24,(mx,99,386),'y',.8,n=28),
                    box((22,19,15),(mx,94,380),r=4,axis='y',bevel=1)])
    drills.extend([pipe(gallery,3.15,bend=8,n=16),
                   cyl(6.18,16,(mx,104,386),'y',28)])
    for px,py in BREATHER_SEATS:
        collars.append(disc(6.5,13,(px,py,395.8),n=22,bevel=.64))
        drills.append(cyl(3.12,18,(px,py,396),n=18))
    machine(a,MM,collars,drills)
    vapor='Crankcase vapor inlet'
    # Removable inlet screen carrier. Two raised lands retain the gasket.
    tube=lathe([(13.1,383.65),(14.7,383.65),(15.26,384.21),(15.26,398.3),
               (16.64,398.3),(16.64,402.3),(13.1,402.3)],n=40)
    tube+=ring(13.8,12.3,1.8,(0,0,388),n=40)
    for i in range(3):
        tube+=box((26.8,1.5,1.56),(0,0,388),r=.68,axis='x').rotate((0,0,60*i))
    a.add('CCV_inlet',vapor,tube.translate((0,0,-398.3)),(ix,iy,398.3),'plastic',sub,4.363,Z,126,cat=SEP+'1',
          blocked=[CCV])
    a.add('CCV_inletseal','Inlet O-ring · 34 × 4',torus(19,2,n=44,sides=12),(*INLET,400.3),
          'rubber',sub,4.35,Z,96,cat=SEP+'12',flex=True,
          blocked=[CCV],dims={'[K] ID':34,'[K] section':4})
    # Tangential inlet channel and alternately handed partition walls.
    shell=[disc(23.4,14.2,(ix,iy,409.4),bevel=1.9,n=36),
           box((169,33.8,14.2),(294,iy,409.4),r=6.2,bevel=1.25),
           disc(26.98,16.8,(ox,oy,410.7),bevel=1.46,n=48),
           disc(18.7,18.2,(ox,oy,425.5),bevel=.68,n=44),
           disc(20.21,3.7,(ox,oy,431.27),bevel=.65,n=44)]
    core=[disc(19.4,9.1,(ix,iy,409.65),n=36),
          box((165,28.1,9.1),(294,iy,409.65),r=5.8,bevel=.49),
          disc(24.1,10.1,(ox,oy,410.15),bevel=.59,n=42),
          cyl(13.1,7,(ix,iy,403),n=36),cyl(11.5,32,(ox,oy,425),n=36),
          cyl(4.21,11,(245,-54,404),n=20)]
    for i,(px,py) in enumerate(BREATHER_SEATS):
        shell.append(hull(disc(6.23,5.5,(px,py,405.05),bevel=.62,n=24),
                          disc(5.58,5.5,(min(max(px,211),389),iy+(py-iy)*.49,405.05),bevel=.5,n=20)))
        core.extend([cyl(3.15,13,(px,py,405.6),n=20),cyl(5.8,19,(px,py,417.3),n=20)])
    flow=cut(union(*shell),*core)
    for k in range(10):
        x=232+k*12.55
        handed=1 if k%2 else -1
        fin=box((1.67,23,9.9),(x,iy+handed*4.7,409.64),r=.81)
        flow+=fin
    flow+=ring(18.8,16.9,10.55,(ox,oy,410.1),n=48,arc=248,angle=77)
    a.add(CCV,'Crankcase oil separator · labyrinth',flow,(*INLET,CCV_Z),'plastic',sub,
          4.326,Z,158,world=True,cat=SEP+'1',blocked=['HED_trim',CCV_OUT],
          note='First BMW separator layout. Baffle count and drain galleries are provisional.')
    gasket=disc(9,2.4,(0,0,1.2),inner=4.29,bevel=.42,n=24)
    gasket+=ring(8.31,6.72,2.4,(7.5,0,1.2),n=24)
    gasket-=cyl(4.29,5,(0,0,1.2),n=24)
    a.add('CCV_returnseal','Separator drain profile gasket',gasket,(245,-54,399.9),'rubber',
          sub,4.369,Z,84,cat=SEP+'13',blocked=[CCV],flex=True)
    for i,(px,py) in enumerate(BREATHER_SEATS,1):
        a.screw(f'CCV_separatorbolt_{i}',CCV,(px,py,407.8),6,20,step=4.309,
                title='Separator screw · M6 × 20',cat=SEP+'6',blocked=['HED_trim'])
    a.parts[MM].blocks.extend(['CCV_inlet','CCV_inletseal','CCV_returnseal'])
    # The quick connect is an elbow with a visible annular locking tab.
    vaporpath=[(ox,oy,445.5),(ox,oy,462),(373,-82,470.5),
               (360,-167,449),(358,-277,436),(357,-310,421),(357,-310,391)]
    hose=pipe(vaporpath,12.6,bend=28,n=24,inner=9.8)
    # Sockets sit against both hose ends, with separate grab bands.
    head=lathe([(18.96,422.8),(21.4,422.8),(21.4,437.4),(20.15,440),
                (17.72,443),(13.35,446),(12.58,449),(9.82,449),(9.82,434.71),
                (18.96,434.71),(18.96,433.5),(20.5,433.5),(20.5,429.18),
                (18.96,429.18)],(ox,oy,0),n=48)
    tail=lathe([(9.71,369),(13.3,369),(13.85,370.1),(13.85,376.8),(14.72,377.6),
                (14.72,384.7),(12.94,386.16),(12.5,395.4),(9.53,395.4),(9.71,383.5)],(357,-310,0),n=32)
    a.add(CCV_OUT,'Vapor hose · separator to plenum',union(hose,head,tail),(ox,oy,432),'hose',
          sub,1.298,Z,192,cat=SEP+'2',world=True,flex=True,paint='vapor',
          note='S54 breather. The bend follows the intake side of the cam trim.')
    for i,(x,y,z,r) in enumerate([(ox,oy,437,21.46),(357,-310,381,14.76)],1):
        band=ring(r+1.4,r,3.7,n=fit(44),arc=322,angle=-71)
        band+=box((6.4,3.4,6.3),(0,r+1.93,0),r=.88)
        a.add(f'CCV_lock_{i}','Vapor hose release ring',band,(x,y,z),'plastic',sub,
              1.281,Z,82,cat=SEP+'2',unit_id=CCV_OUT,flex=True)
    for key in ['INT_collector','HED_trim']:a.parts[key].blocks.append(CCV_OUT)


def oil_return(a):
    sub='Condensate return'
    key='CCV_returnpipe'
    flex='CCV_returnflex'
    bolt='CCV_banjoscrew'
    s=RETURN_X
    # A cross-drilled union secures the hard line to the rocker cover.
    tip=(s,127,386)
    union_bolt=union(disc(17/sqrt(3),6,(0,3,0),'y',bevel=.61,n=6),
                    lathe([(0,-28.5),(5.47,-28.5),(6,-27.8),(6,-13),(4.61,-12),
                        (4.61,-4),(5.97,-2.9),(6,1.4),(0,1.4)],axis='y',n=24))
    union_bolt=cut(union_bolt,cyl(2.68,28,(0,-16,0),'y',20),cyl(2.51,16,(0,-8,0),n=16))
    a.add(bolt,'Cross-drilled banjo bolt · M12 × 1.5',union_bolt,tip,'zinc',sub,1.327,Y,102,
          cat=SEP+'7',dims={'[K] thread and pitch':[12,1.5],'flats':17,'threaded length under head':28.5})
    for i,y in enumerate([126.5,111.5],1):
        a.add(f'CCV_copper_{i}','Copper sealing washer',master_ring(7.5,6.06,1.,n=32),
              (s,y,386),'copper',sub,1.33 if i==1 else 1.473,Y,89,rot=ORIENT[Y],
              family='CCV_copper',cat=SEP+'8',blocked=[bolt if i==1 else key],
              dims={'[K] nominal diameters':[12,15]})
    joint=disc(11.55,14,(s,119,386),'y',2.4,n=32)
    joint^=disc(12.2,26,(s,119,386),bevel=1.2,n=32)
    hardpath=[(s,119,382),(s,119,363),(s,131,339),(s,131,266),
              (s,132,197),(s,107,175),(s,106,144),(242,104,80),(266,117,58),
              (266,123,-23),(284,127,-66),(326,134,-96),(326,134,-114)]
    hard=union(pipe(hardpath,5.55,bend=16,n=18),joint,
             ring(7.82,4.2,8,(326,134,-110),n=24),ring(7.1,3.7,10,(s,119,369),n=20))
    hard=cut(hard,pipe(hardpath,3.84,bend=16,n=16),
             cyl(6.24,18,(s,119,386),'y',28),cyl(8,5.7,(s,119,386),'y',24))
    a.add(key,'Separator oil return · formed line',hard,(s,119,386),'zinc',sub,
          1.432,Y,188,cat=SEP+'4',world=True,blocked=['CCV_copper_1',flex],fast=[bolt],
          flex=True,note='Bent metal segment and attached flex tail are detached at the banjo and sump.')
    end=(354,126,-185)
    tube=pipe([(326,134,-114),(326,134,-141),(339,159,-172),
               (354,154,-185),end],7.32,bend=17,n=22,inner=4.18)
    tube+=ring(8.51,4.48,9,(326,134,-118.5),n=24)
    tube+=ring(9.33,4.38,12,(354,132,-185),'y',n=6)
    a.add(flex,'Flexible return to sump',tube,(326,134,-114),'hose',sub,
          1.412,Y,155,cat=SEP+'5',flex=True,world=True,paint='drain')
    # One welded return boss, clear through to the rear well.
    machine(a,'OIL_pan',[disc(10.76,19,(354,116.5,-185),'y',1,n=24)],
            [cyl(4.45,31,(354,112,-185),'y',n=20)])
    a.parts[MM].blocks.append('CCV_copper_2')
    a.parts['OIL_pan'].blocks.append(flex)
    # Datum clamp locations are on the two lengths of nearly vertical pipe.
    for i,(px,py,pz,hx,hz) in enumerate([(s,106.34,154,213.75,154),(266,122.6,-12,285,-12)],1):
        y1=py-4
        pt=(hx,y1,pz)
        # The lower bracket only reaches the outer skin of crank bay 4.
        # Do not project a solid mounting pad into the big-end sweep.
        d=52 if i==1 else 19.1
        qs=disc(7.9,d,(hx,y1-2-d/2,pz),'y',.52,n=24)
        machine(a,'BLK_block',[qs],[cyl(3.15,16,(hx,y1-8,pz),'y',18)])
        tab=hull(disc(6.54,2,(hx,y1-1,pz),'y',.43,n=20),
                 disc(5.31,2,(px,y1-1,pz),'y',.37,n=20))
        tab+=ring(7.68,6.55,10,(px,py,pz),n=28)
        tab-=cyl(6.54,17,(px,py,pz),n=28)
        tab-=cyl(3.17,8,(hx,y1,pz),'y',18)
        part='CCV_lineclip_'+str(i)
        a.add(part,'Return pipe retaining tab',tab,pt,'zinc',sub,1.409,Y,106,cat=SEP+'4',
              world=True,flex=True,unit_id=key,family='CCV_lineclip')
        a.screw('CCV_linebolt_'+str(i),part,pt,6,12,Y,step=1.384,cat=SEP+'9',
                title='Return line clip screw · M6 × 12')
        a.parts[key].fasteners.append('CCV_linebolt_'+str(i))
    for i,clamp in enumerate([(-116.9,8.71,'10'),(-126.25,7.48,'11')],1):
        z,r,num=clamp
        a.add(f'CCV_band_{i}','Return line clamp',hose_band(r,5,'z'),(326,134,z),
              'stainless',sub,1.352,Y,89,cat=SEP+num,flex=True,unit_id=flex)

def check_valve(a):
    """Plenum condensate drains via a tapered seat to the dipstick tube."""
    sub='Air collector drain'
    inlet=(311,-331,140)
    machine(a,'INT_collector',[disc(7.48,29,(311,-331,154.5),bevel=.7,n=24),
        ring(8.42,5,3,(311,-331,144),n=24)],
        [cyl(5.1,39,(311,-331,155),n=26)])
    # A short barb on the side of the dipstick duct at a straight station.
    tap=(288,-124,-100)
    machine(a,'OIL_dipsticktube',[disc(6.3,17.1,(299.45,-124,-100),'x',bevel=.63,n=20)],
           [cyl(3.01,23,(299,-124,-100),'x',16),
            pipe([(288,-83,-100),(288,-132,-100),(260,-148,-79)],4.19,13,18)])
    line='CCV_drainhose'
    valve='CCV_checkvalve'
    path=[inlet,(311,-331,104),(311,-331,71)]
    boot=union(ring(10.85,8.62,14.8,(311,-331,147.4),n=24),
               ring(10.78,4.75,6.6,(311,-331,136.7),n=24))
    a.add(line,'Plenum drain inlet',union(pipe(path,7.54,n=20,inner=4.95),boot),
          inlet,'hose',sub,1.571,NY,126,cat=SEP+'3',flex=True,world=True)
    seat=lathe([(4.8,0),(7.5,0),(8.3,1),(8.3,7),(11.6,11),(11.6,33),
                (9.5,36),(8.36,36.5),(8.36,41),(5.16,41),(5.16,34),
                (8.13,30.2),(8.13,12.5),(4.8,9)],n=32)
    a.add(valve,'One-way valve · plenum drain',seat,(311,-331,30),'plastic',sub,
          1.58,NY,131,cat=SEP+'3',unit_id=line,blocked=[line],
          note='Open position. Intake depression closes the drain. Seat and poppet form are estimates.')
    plunger=union(disc(6.87,1.82,(0,0,15),bevel=.48,n=24),
                   disc(2.41,17,(0,0,15),bevel=.62,n=16),
                   cyl(5.8,4,(0,0,17.84),n=24,r2=3.85))
    a.add('CCV_poppet','Drain check poppet',plunger,(311,-331,30),'orange',sub,
          1.59,NY,132,cat=SEP+'3',unit_id=line,blocked=[valve])
    tail=[(311,-331,30),(311,-331,7),(329,-302,-31),
          (329,-181,-76),(331,-124,-100),(308,-124,-100)]
    a.add('CCV_drainout','Check valve to dipstick tube',pipe(tail,6.97,17,n=18,inner=4.43),
          tail[0],'hose',sub,1.546,NY,211,world=True,cat=SEP+'3',flex=True)
    a.parts['INT_collector'].blocks.append(line)
    a.parts['OIL_dipsticktube'].blocks.append('CCV_drainout')


def socket_pin(a,name,owner,socket,pos,mat,sub,order,direction,*,family=None,unit_id=LOOM,rot=xyz,cat=(),paint=''):
    """A connector remains individually pickable, even when carried with its branch."""
    a.add(name,owner,socket,pos,mat,sub,order,direction,32,unit_id=unit_id,
          family=family,rot=rot,cat=cat,paint=paint)

def coil_cable(a):
    sub='Ignition loom'
    key='ELE_ignition'
    # Low cable channel passes under the back edge of the cosmetic trim.
    race=box((493,13.5,13), (237,50,413.6),r=3.2,axis='x',bevel=1.12)
    race+=box((492,14,2.25),(237,50,418),r=1.,axis='x')
    race+=pipe([(476,50,413.6),(494,50,409),(505,50,407),(545,50,407)],5.22,6,n=16)
    race+=disc(6.42,16,(543,50,407),'x',.42,n=18)
    for i in range(4):race+=ring(7,5.8,1.71,(536+i*3.5,50,407),'x',n=20)
    for x in XS:
        race+=disc(4.1,5,(x,44.6,414),'y',.4,n=16)
        for y in [43.3,44.8]:
            race+=disc(4.82,.81,(x,y,414),'y',.2,n=16)
        race+=box((7.5,15,9.34),(x+13,50,414.6),r=1.3,axis='y',bevel=.43)
        race-=box((4,6.2,4),(x+13,55,413.6),r=1.13,axis='y')
    a.add(key,'Six-coil wiring rail',race,(0,50,414),'wire',sub,4.212,Z,158,
          world=True,flex=True,blocked=['HED_trim',*[f'IGN_latch_c{i}' for i in range(1,7)]],
          note='The engine trunk uncouples at the back. The coil rail releases after lifting the trim and locks.')
    contact=box((15.74,10,7.81),(0,-4.72,0),r=1.82,axis='y',bevel=.71)
    contact+=box((21.1,12.05,12.8),(0,6.025,0),r=2.7,axis='y',bevel=.77)
    contact+=box((8.5,7.1,1.7),(0,5.8,6.65),r=.7)
    for i in [-1,0,1]:
        contact-=box((1.5,8,4.46),(i*5.1,-7.29,0),r=.52,axis='y')
    for i,x in enumerate(XS,1):
        socket_pin(a,'ELE_coilplug_c'+str(i),f'Coil socket · cylinder {i}',contact,(x,30.05,414),
                   'plastic',sub,4.208,Y,family='ELE_coilplug',unit_id=key,cat='08-IGN-coil-spark-plug:4')
        a.parts[f'IGN_coil_c{i}'].blocks.append(key)

def injector_cable(a):
    from induction import FUEL_Z,FUEL_Y
    sub='Injector loom'
    key='ELE_injectorloom'
    socket=box((8.8,10.88,6.6),(0,0,-2.88),r=1.11,bevel=.38)
    socket+=box((13.84,15.8,10.8),(0,0,5.4),r=2.12,bevel=.69)
    socket+=box((7,2.3,7.6),(0,-8.67,4.9),r=.81,axis='y',bevel=.3)
    socket+=disc(4.24,4.7,(0,0,12.9),bevel=.5,n=16)
    for s in [-1,1]:
        socket-=box((1.48,3.92,8),(s*2.62,0,-3.35),r=.54)
    wiring=[pipe([(19,-151,376),(477,-151,376),(511,-151,381),(535,-147,384),(548,-147,384)],5.06,bend=14,n=14)]
    for i,x in enumerate(XS,1):
        side=-1 if i>=5 else 1
        d=v((side*sin(radians(51)),0,cos(radians(51))))
        rotation=(0,51,180 if side<0 else 0)
        point=v((x+8*side,FUEL_Y,FUEL_Z+28.5))+d*13
        lead=point+d*15.25
        wiring.extend([pipe([lead,lead+d*3.28,(x+33*side,-151,372),(x+33*side,-151,376)],2.68,bend=5,n=10),
                       disc(5.76,12,(x+33*side,-151,376),'x',.57,n=16)])
        socket_pin(a,'ELE_injectorplug_c'+str(i),f'Injector connector · cylinder {i}',socket,point,
                   'plastic',sub,1.024,d,rot=rotation,family='ELE_injectorplug',unit_id=key)
        a.parts[f'FUE_injector_c{i}'].blocks.append(key)
    a.add(key,'Six-injector branch',union(*wiring),(548,-147,384),'wire',sub,1.028,Z,214,
          world=True,flex=True)
    a.parts['FUE_injectionrail'].blocks.append(key)

def lambda_sockets(a):
    sub='Lambda junctions'
    # Complementary housing over each of the five cable plugs. The four
    # insulated contacts remain in the mating cavities on a section.
    plug=lathe([(0,20.24),(6.16,20.24),(6.16,28.23),(8.12,28.23),(8.58,28.78),
                (8.58,42),(7.86,42.7),(5.51,43.7),(5.51,46.4),(4.85,47.15),(0,47.15)],n=24)
    for x in [-2.45,2.45]:
        for y in [-2.45,2.45]:
            plug-=cyl(1.06,7,(x,y,23),n=10)
    plug+=box((4.8,2.6,10),(0,8.72,34),r=1)
    contacts=[]
    for key,q in list(a.parts.items()):
        if not (key.startswith('EXH_') and 'plug_b' in key):continue
        s=int(q.direction[0])
        part='ELE_'+key[4:]
        socket_pin(a,part,q.title.replace('connector','socket'),plug,q.p,'plastic',sub,1.017,
                   q.direction,family='ELE_lambdasocket',rot=ORIENT[(s,0,0)])
        q.blocks.append(part)
        p=v(q.p)
        contacts.append((key,p+v((s*33.5,0,0))))
    return contacts


@lru_cache(None)
def plug_shell(w,h,l,r):
    m=box((w,h,l),(0,0,l/2),r=min(3.1,.24*h),bevel=.64)
    m+=box((w+1.1,h+1.1,2.7),(0,0,2.41),r=min(3.53,.28*h),bevel=.39)
    m+=box((w*.43,3.2,l*.66),(0,h/2+.82,l*.53),r=.86,axis='y',bevel=.38)
    m-=box((w*.22,3.85,l*.23),(0,h/2+1.12,l*.57),r=.54,axis='y')
    m+=disc(r+1.2,7,(0,0,l+3.5),bevel=.56,n=16)
    for z in [1.7,3.6,5.5]:m+=disc(r+1.8,.97,(0,0,l+z),bevel=.2,n=16)
    return m

def loom(a):
    from rear import START_Y,START_Z
    cable=[]
    def bundle(r,points,bend=14):
        body=pipe(points,r,bend=bend,n=12 if r>4 else 10)
        cable.append(body)
    def plug(code,host,point,axis,w,h,l=13.5,r=2.98,title='',family=''):
        key='ELE_'+code+'socket'
        mesh=plug_shell(w,h,l,r)
        name=title or a.parts[host].title+' plug'
        socket_pin(a,key,name,mesh,point,'plastic','Engine loom',1.012,axis,
                   family=family or key,rot=ORIENT[tuple(axis)])
        a.parts[host].blocks.append(key)
        return v(point)+v(axis)*(l+7)
    # A body-side break at the rear of the engine, with a moulded strain
    # relief, is the end of this stand model. DME and vehicle loom excluded.
    dme=(578,-287,297)
    shell=union(box((61,63,32),(0,-31.5,0),r=4.8,axis='y',bevel=1.4),
                box((64,4.6,37),(0,-53,0),r=4.56,axis='y',bevel=.88),
                box((48,11,6),(0,-24,17.7),r=2,bevel=.85),
                disc(13,19,(0,6.5,0),'y',.94,n=22))
    shell-=box((55,21,25),(0,-58,0),r=2.9,axis='y')
    for z in [-7,0,7]:
        for i in range(-4,5):
            shell+=box((2,9,1.07),(i*5.52,-51,z),r=.4,axis='y')
    for j in range(4):
        shell+=disc(14.5,2,(0,3.5+3*j,0),'y',.36,n=20)
    socket_pin(a,'ELE_bodyconnector','Engine-to-chassis connector',shell,dme,'plastic','Engine loom',
               1.011,NY,paint='bodyplug')
    bundle(9.61,[(578,-271,297),(578,-219,297),(578,-164,350),(578,-145,410),
                 (578,-92,426),(578,48,426),(573,97,444),(503,105,443)],21)
    # Cover edge cable and concentric boots. The male coil-side branch
    # disconnects separately, remaining under the trim until step 4.
    bundle(6.44,[(551,50,407),(578,50,407),(578,50,426)],10)
    bundle(5.14,[(548,-147,384),(562,-147,384),(578,-146,390)])
    for kind,s in VALVE_SIDES.items():
        p=plug(kind+'cam','HED_camsensor_'+kind,(548.5,s*80,CAMZ+2),X,15,18,11,2.86,
               title=kind.title()+' cam sender plug',family='ELE_camsocket')
        bundle(2.86,[p,p+[11,0,0],(585,s*80,380),(578,s*80,438 if s>0 else 426)])
    # Four O2 probes and the bank-two thermocouple share a cable race.
    bundle(5.39,[(38,105,424),(165,105,424),(224,103,432),(329,105,430),
                  (442,105,431),(505,105,443)])
    for name,q in list(a.parts.items()):
        if not (name.startswith('EXH_') and 'plug_b' in name):continue
        s=int(q.direction[0])
        p=v(q.p)+v((s*47.15,0,0))
        if 'temperature' in name:
            tr=[p,p+v((-14,0,0)),(273,165,409),(279,162,447),(299,105,431)]
        elif 'preplug_b1' in name:tr=[p,p+v((17,0,0)),(539,124,440),(492,105,441)]
        elif 'preplug_b2' in name:tr=[p,p+v((15,0,0)),(543,158,423),(525,113,446),(492,105,441)]
        elif 'postplug_b1' in name:tr=[p,p+v((-12,0,0)),(60,126,440),(63,105,424)]
        else:tr=[p,p+v((-21,0,0)),(44,115,395),(43,105,424)]
        bundle(2.82,tr,11)
    # Intake-side trunk below the throttle bodies.
    bundle(8.57,[(578,-219,297),(569,-236,202),(537,-247,148),(471,-249,120),
                 (337,-245,114),(271,-245,124),(224,-245,127),(185,-273,131),(112,-273,133),(64,-244,138),
                 (24,-234,114),(-14,-228,112)],24)
    # Two cable towers on the actuator. The throttle and motor position
    # plugs retain the same housing master and different free lengths.
    for label,x,y,z in [('switch',-37,-192,337.65),('pot',285,-192,179)]:
        p=plug(label,'INT_'+label,(x,y,z),Z,8.74,16,12.6,2.95,
               family='ELE_tpsconnector',title='Throttle position connector')
        if label=='switch':
            bundle(2.95,[p,p+[0,0,9],(-59,-248,366),(-23,-252,358),(13,-246,352),
                         (45,-252,340),(45,-251,205),(14,-259,143),(31,-234,118)])
        else:
            bundle(2.95,[p,p+[0,0,12],(308,-206,219),(314,-228,207),(291,-236,164),(294,-245,121)])
    p=plug('motor','INT_motor',(398,-182,195),Z,21.8,24.6,12.3,4.2,
           title='Throttle actuator supply')
    bundle(4.2,[p,p+[0,0,9],(400,-237,213),(400,-245,115)])
    p=plug('idle','INT_idlevalve',(30,-192,155),NX,18.5,23,12,3.39)
    bundle(3.39,[p,p+[-6,0,0],(2,-226,140),(27,-235,116)])
    from inlet_trims import PURGE_SOCKET
    p=plug('purge','INT_purge',PURGE_SOCKET,NZ,14.95,13,11,2.79)
    bundle(2.79,[p,p+[0,0,-12],(193,-405,81),(119,-373,103),(102,-312,114),(112,-273,133)])
    # Redundant sensing on the two sides of the cooling circuit.
    bundle(2.91,[(-9,-202,230),(-9,-221,230),(11,-237,213),(19,-235,131),(24,-234,114)])
    p=plug('oilpressure','OIL_senderplug',(-28,-214.5,186),NY,14,14,12,2.83,
           title='Pressure warning lead')
    bundle(2.83,[p,p+[0,-9,0],(-22,-247,143),(8,-235,113)])
    for i,(x,y,z) in enumerate(KNOCK_HOLES,1):
        p=plug('knock'+str(i),'ELE_knock_'+str(i),(x,y-10,z+31),Z,
               18.52,13.25,11.6,2.62,family='ELE_knocksocket',
               title='Knock pickup connector '+str(i))
        if i==1:tr=[p,p+[0,0,13],(49,-112,182),(33,-148,195),(12,-216,197),(20,-234,122)]
        elif i==2:tr=[p,p+[0,0,13],(219,-153,176),(225,-212,156),(222,-245,127)]
        else:tr=[p,p+[0,0,8],(446,-113,173),(452,-157,165),(469,-232,148),(471,-249,121)]
        bundle(2.62,tr)
    p=plug('crank','ELE_cranklead',(543,-215,95),Z,16.6,15.2,22,3.11,
           title='Crank pickup connector')
    bundle(3.11,[p,p+[0,0,12],(544,-237,151),(535,-247,148)])
    # Oil-level sensor via the rear of the sump, opposite the collectors.
    p=plug('level','OIL_levelsensor',(417.5,-34,-255.5),X,12,26,13,3.77,
           title='Sump sensor plug')
    bundle(3.77,[p,p+[15,0,0],(476,-48,-260),(478,-121,-247),(484,-138,-200),
                 (486,-143,-98),(483,-182,-64),(473,-264,-14),(471,-249,120)],30)
    # Reach around the level lead and lock onto the cast blade on the rear well.
    shoe=(485.,-140.5,-149.)
    machine(a,'OIL_pan',[box((19,19,3.5),(483,-114,-149),r=1.6,bevel=.42)])
    clamp=ring(6.73,4.82,12,shoe,n=26,arc=311,angle=-66)
    clamp+=box((15,13,7.3),(485,-128.42,-149),r=2.12,bevel=.64)
    clamp+=box((15,8,7.3),(485,-118.7,-149),r=1.4,bevel=.41)
    clamp-=box((19,12.5,3.8),(485,-117.44,-149),r=.63,bevel=.31)
    clamp-=cyl(4.82,17,shoe,n=26)
    a.add('OIL_levelclamp','Oil level sensor cable clip',clamp,shoe,'plastic','Oil sump',1.036,NY,38,
          world=True,cat='04-OIL-pan-dipstick:23',flex=True,blocked=[LOOM],
          note='Clip on the level sensor branch. Snap fit and routing are illustrative.')
    a.parts['OIL_pan'].blocks.append('OIL_levelclamp')
    # Feed to the idle-air meter, with slack alongside the air-filter lid.
    p=plug('meter','INT_maf',(70,-604,330),Z,13.1,16,16.2,3.12,
           title='Air mass meter connector')
    bundle(3.12,[p,p+[0,0,9],(124,-599,365),(153,-525,334),(72,-497,289),
                 (72,-496,161),(81,-448,129),(117,-390,122),(108,-316,109),(86,-244,136)],27)
    # B+ and solenoid connections. No battery, fuse box or earth strap
    # extends beyond the fitted engine.
    post=(356,START_Y-62,START_Z+13)
    ring_lug=ring(8.35,4.32,1.3,(.25,0,0),'x',n=26)
    ring_lug+=box((1.3,17,7.45),(.25,-14.9,0),r=1.47,axis='x')
    ring_lug+=disc(5.93,15,(-1.9,-28.4,0),'y',.41,n=18)
    socket_pin(a,'ELE_starterlug','Starter supply lug',ring_lug,post,'copper','Engine loom',1.013,NX)
    bundle(4.92,[(354.1,START_Y-97.9,START_Z+13),(354.1,-261,START_Z+13),
                  (393,-274,59),(406,-245,115)],15)
    # B+ eyelet on the alternator output stud. The nut is inside the
    # rubber cover with a lip over the outgoing cable.
    terminal=(-62,-241,117)
    lug='ELE_alteye'
    socket_pin(a,lug,'Alternator B+ eyelet',ring(7.7,4.17,2.4,(1.2,0,0),'x',28),terminal,
               'copper','Engine loom',1.013,X)
    a.add('ELE_altterminal','Alternator B+ nut · M8',nut(8),(-59.6,-241,117),
          'zinc','Engine loom',1.008,X,49,rot=ORIENT[X],blocked=['ELE_altboot'])
    a.parts[lug].fasteners.append('ELE_altterminal')
    boot=lathe([(7.88,0),(8.75,0),(8.75,16),(8.5,17),(6,19),(6,25),(5.5,26),
                (0,26),(0,15.32),(8.28,15.32),(8.28,1.3),(7.88,1.3)],axis='x',n=24)
    a.add('ELE_altboot','Output post cover',boot,terminal,'rubber','Engine loom',1.004,
          X,49,flex=True)
    a.parts['ACC_altpost'].blocks.append(lug)
    plugpos=(-36,-241,117)
    bundle(5.02,[plugpos,(-26,-241,117),(-14,-228,112)])
    # The VANOS plug is under the exhaust servo. The front branch follows
    # the stationary metalwork, clear of the rotating fan and both drives.
    p=plug('vanos','VAN_socket',(-135,101.6,260),Y,27,17,14.4,4.04,
           title='VANOS six-pole connector')
    bundle(4.04,[p,p+[0,10,0],(-122,148,264),(-67,148,281),(-65,138,386),
                 (-54,143,421),(2,106,424),(38,105,424)],22)
    p=plug('radiator','COL_lowertemp',(-296.8,268,125.3),Z,15.2,14.8,13,3,
           title='Lower hose temperature signal')
    bundle(3,[p,p+[0,0,12],(-264,260,186),(-218,234,197),
              (-190,163,250),(-139,149,260),(-122,148,264)])
    # Sleeves and the forks of the loom are a common flexible assembly.
    a.add(LOOM,'Main engine wiring harness',union(*cable),dme,'wire','Engine loom',
          1.019,Z,307,flex=True,world=True,
          note='Simplified engine-side wiring tree. Splices and connector pin counts are illustrative.')
    for k in ['COL_socket','ELE_ignition','ELE_injectorloom','ACC_alternator','ELE_starter']:
        a.parts[k].blocks.append(LOOM)


CV='05-HED-head-cover:'

def junctions(a):
    """Stamped two-place rear carrier and the front cable retainers."""
    sub='Lambda junctions'
    key='HED_lambdabracket'
    pre1,pre2=[a.parts['EXH_preplug_b'+str(i)] for i in [1,2]]
    # Two M5 screws land on reinforced pads along the cam cover edge.
    body=box((33,23,2.5),(474,106.4,381.75),r=4.6,bevel=.29)
    body+=box((19.6,66,2.5),(472.5,139,381.75),r=4.2,bevel=.28)
    body+=box((2.42,54,5.76),(481.1,141,383.38),r=2.24,axis='x',bevel=.31)
    body-=box((10,12,9),(472,144,382),r=3.9)
    for i,x in enumerate([464.5,484],1):
        machine(a,'HED_cover',[disc(6.7,22.5,(x,103.2,380.25),bevel=.8,n=22)],
                [cyl(2.65,13,(x,103.2,387),n=16)])
        body-=cyl(2.74,8,(x,103.2,382),n=18)
        a.screw(f'HED_lambdascrew_{i}',key,(x,103.2,394),5,10,Z,step=1.086,
                sub=sub,title='Sensor carrier bolt · M5 × 10',cat=CV+'20')
    body=body.translate((0,0,11))
    cradles=[]
    for i,q in enumerate((pre1,pre2),1):
        cx=q.p[0]+10.83
        y=q.p[1]
        body-=box((7.6,5.34,6),(cx,y,392.75),r=1.11)
        seat=ring(10.66,8.53,3.63,(0,0,14),'x',24,230,245)
        seat+=box((12,16,2.66),(0,0,1.33),r=2.4,bevel=.44)
        seat+=box((7,8,2.82),(0,0,3.28),r=.88)
        seat+=box((7.26,5.02,4.6),(0,0,-1.88),r=1.5)
        seat-=box((1.66,6.2,4.5),(0,0,-3))
        k=f'HED_lambdaseat_{i}'
        a.add(k,f'Oxygen sensor socket retainer {i}',seat,(cx,y,394),'plastic',sub,
              1.081,Z,65,cat=CV+'19',family='HED_lambdaseat',flex=True,blocked=[q.name])
        cradles.append(k)
    a.add(key,'Oxygen sensor connector bracket',body,(474,103.2,391.5),'zinc',sub,
          1.091,Z,96,cat=CV+'18',blocked=cradles,world=True,
          note='Two plug positions on the rear carrier. Bend, orientation and pads reconstructed.')
    a.parts['HED_cover'].blocks.append(key)

def rail_mounts(a):
    # Two captive screws keep the low-tension rail on the cam cover.
    key='ELE_ignition'
    for i,x in enumerate([46.,411.],1):
        machine(a,'HED_cover',[disc(6.04,12.7,(x,35,400.65),bevel=.76,n=22)],
                [cyl(2.65,12,(x,35,402.4),n=18)])
        foot=box((13,20.3,5.34),(x,40,409.67),r=4.8,bevel=.73)
        machine(a,key,[foot],[cyl(2.75,11,(x,35,410),n=16)])
        a.screw(f'ELE_coilbolt_{i}',key,(x,35,412.34),5,12,Z,step=4.161,
                title='Ignition rail screw '+str(i),mat='blackbolt',blocked=['HED_trim'],
                note='Two 8 mm hex heads visible in the Beisan procedure. Shank length estimated.')
    # The electrical earth is removed ahead of the rail.
    lug=(352,109,378)
    machine(a,'HED_cover',[disc(10.47,19,(352,99.5,378),'y',.84,n=24)],
            [cyl(4.15,14,(352,103,378),'y',22)])
    ribbon=pipe([(345.03,111.62,383.4),(340,114,389),(338,108,398),(336,88,399),
                 (328,67,412),(328,57,412)],2.55,8,n=12)
    ringlug=ring(9,4.28,2.1,(352,110.05,378),'y',n=24)
    strap='ELE_coilearth'
    a.add(strap,'Ignition ground strap',union(ringlug,ribbon),lug,'copper','Ignition loom',
          4.146,Y,136,world=True,flex=True,blocked=['HED_trim'])
    a.screw('ELE_earthbolt',strap,(352,111.1,378),8,14,Y,step=4.134,
            title='Coil ground bolt',blocked=['HED_trim'])
    a.parts[key].blocks.append(strap)


def secondary_clips(a):
    # Slide-on clips engage the narrow groove ahead of the plug's collar.
    # On the exhaust side these clear the shield and the banjo for the
    # separator. The two tall elements support the after-catalyst pair.
    cat='09-EXH-oxygen-sensors:3'
    sub='Lambda junctions'
    low,high,temp=[a.parts['EXH_'+k] for k in ['postplug_b2','postplug_b1','temperatureplug_b2']]
    for i,q in enumerate([low,temp],1):
        x=q.p[0]-10.83
        y,z=q.p[1:]
        base=box((13,3.13,15),(x,110.565,375.75),r=3.16,axis='y',bevel=.64)
        base+=box((7,8,5.23),(x,106,375.75),r=1.1,axis='y')
        base-=box((7.6,7.1,1.8),(x,104,375.75),r=.64)
        machine(a,MM,[box((16,15,16.4),(x,101.5,376.2),r=3.4,axis='y',bevel=.6)],
                [box((7.3,11,5.55),(x,105.5,375.75),r=1.06,axis='y')])
        base+=ring(10.62,8.55,3.5,(x,y,z),'x',26,235,242.5)
        base+=box((6.5,y-109,3),(x,(109+y)/2,z-10.77),r=1,axis='y')
        deps=[q.name]
        if q is low:
            cx=high.p[0]-10.83
            base+=ring(10.62,8.55,3.5,(cx,145,430),'x',26,235,242.5)
            base+=pipe([(x,111.56,382),(x,111.57,406),(x,117,415),(cx,136,417),(cx,145,419.16)],
                       2.31,5,n=12)
            deps.append(high.name)
        else:
            # Small reinforcing rib below the bridge.
            base+=panel([(111,375),(145,375.5),(142,376.5),(111,368)],x-1.44,x+1.44,fillet=.45)
        key='EXH_plugclip_'+str(i)
        a.add(key,('Post-catalyst plug clip' if i==1 else 'Thermocouple plug clip'),base,
              (x,109,375.75),'plastic',sub,1.082,Y,86,world=True,flex=True,cat=cat,
              blocked=deps,note='Retainer form and placement estimated.')
        a.parts[MM].blocks.append(key)


def construct(a):
    speed(a)
    knock(a)
    separator(a)
    oil_return(a)
    check_valve(a)
    coil_cable(a)
    injector_cable(a)
    lambda_sockets(a)
    loom(a)
    junctions(a)
    rail_mounts(a)
    secondary_clips(a)
