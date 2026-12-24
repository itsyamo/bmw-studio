"""Double VANOS, radial pump, control block and remote oil accumulator."""
from assembly import *
from timing import (BODY, HUB_X, TAB_CENTER, PUMP_D, RAMP, V1, V2, cut_in,
                    CAMZ,HEAD,VALVE_SIDES,CHAIN_X)

MOUNT_HOLES_V=[(-114,346),(-41,302),(41,302),(114,346),(-14,334)]
CAP_POINTS=tuple(clock_points(28,4,45))
FLANGE=-107.
PRESSURE='VAN_solenoidpack'
ECCENTRIC=1.12
DIA_R=39.5
ROTOR_X=-116.75
PUMP_R=37.8
VAN_ACC=(110,147,12)
VAN_LINE=(280.,107.5)


def radial_pump(a):
    name='VAN_radialpump'
    sub='High-pressure pump'
    y=E.camY
    axis=(ROTOR_X,y,CAMZ)
    raw=disc(PUMP_R,18,axis='x',bevel=.78,inner=18.5,n=80)
    drill=[cyl(PUMP_D/2,15, (2.25,s*TAB_CENTER,0),'x',36) for s in [-1,1]]
    # Offset rotor track. The two hub drivers and the four plungers are
    # angularly staggered so the radial bores stay out of the drive holes.
    for i in range(4):
        angle=45+90*i
        drill.extend([cyl(3.62,17.7,(0,31,0),'y',24).rotate((angle,0,0)),
                      cyl(1.24,8,(0,20,0),'y',16).rotate((angle,0,0)),
                      cyl(1.02,14,(5,22,0),'x',16).rotate((angle,0,0))])
    a.add(name,'VANOS pump disc',cut(raw,*drill),axis,'steel',sub,5.22,X,136,paint='edge',
          motion={'kind':'spin','ratio':.5,'pivot':axis},unit_id=BODY,cat=V1+'1',blocked=[BODY],
          dims={'factory lug bore diameter':PUMP_D,'track eccentricity':ECCENTRIC},
          note='Exhaust sprocket lugs drive the radial-piston disc. Factory bore from Beisan, eccentricity estimated.')
    track=ring(43,DIA_R,18.91,axis='x',n=96)
    a.add('VAN_track','Eccentric pump track',track,(ROTOR_X,y+ECCENTRIC,CAMZ),'journal',sub,
          5.26,X,95,unit_id=BODY,blocked=[name],cat=V1+'1')
    piston=lathe([(0,0),(3.31,0),(3.52,.19),(3.52,8.35),(3.28,8.77),(2.5,9),
                  (1.36,9.21),(0,9.32)],n=24)
    for i in range(4):
        angle=45+i*90
        rad=radians(angle)
        reach=ECCENTRIC*cos(rad)+sqrt(DIA_R**2-(ECCENTRIC*sin(rad))**2)-9.44
        pt=(ROTOR_X,y+reach*cos(rad),CAMZ+reach*sin(rad))
        motion={'kind':'radial','angle':angle,'pivot':axis,'ecc':ECCENTRIC,'track':DIA_R,'reach':9.44}
        a.add(f'VAN_radialpiston_{i+1}',f'Pump plunger {i+1}',piston,pt,'journal',sub,5.232,
              (0,cos(rad),sin(rad)),50,rot=(angle-90,0,0),family='VAN_radialpiston',unit_id=BODY,
              cat=V1+'1',blocked=[name],motion=motion)
    a.log(name,'tab bore and driver width','10.70 / 9.70','Beisan S54 VANOS procedure, factory components. No re-drilled replacement.')
    a.log(name,'pressure regulation, bar',100,'[B] S54 training p. 22','exact')


def front_casting(a):
    sub='Adjustment unit'
    # Carved from the same core as the rear gasket. Two tunnels for the
    # sliding servo pistons and a thin web over the double-row chain.
    outline=[(-120,323),(-122,351),(-110,365),(-83,377),(-60,382),
             (-32,382),(-18,371),(18,371),(32,382),(60,382),(83,377),
             (109,365),(122,351),(120,323),(111,306),(84,299),(48,288),
             (-48,288),(-84,299),(-111,306)]
    body=[panel(outline,-133,FLANGE,fillet=6.8),
          box((43,170,23),(-132.5,0,304.5),r=4,bevel=2.5),
          box((21,126,17),(-139,0,324),r=4,bevel=2),
          box((18.5,83,16),(-132,0,353),r=6,axis='x',bevel=1.2)]
    cuts=[]
    for side,s in VALVE_SIDES.items():
        cy=s*E.camY
        body.extend([disc(45.5,27.8,(-120.9,cy,CAMZ),'x',bevel=1.6,n=66),
                     disc(25.9,39,(-144.5,cy,CAMZ),'x',bevel=2.1,n=48),
                     disc(29.5,6,(-161,cy,CAMZ),'x',bevel=.9,n=48)])
        cuts.extend([cyl(20.62,37,(-146.4,cy,CAMZ),'x',48),
                     cyl(18.54,34,(-118,cy,CAMZ),'x',48)])
        if s>0:cuts.append(cyl(43.14,21.7,(-116.1,cy+ECCENTRIC,CAMZ),'x',96))
        else:cuts.append(cyl(28.7,17.4,(-114,cy,CAMZ),'x',64))
        for y,z in CAP_POINTS:
            body.append(disc(7,36,(-146,cy+y,CAMZ+z),'x',bevel=1.15,n=24))
            cuts.append(cyl(3.15,28,(-151,cy+y,CAMZ+z),'x',18))
        body.extend([box((14,27,8),(-135,cy*.43,CAMZ),r=2.5,axis='y',bevel=1.2),
                     segment((-146,cy,326),(-140,cy*.77,311),5.4,18)])
        for x in [-148,-143]:
            cuts.append(segment((x,cy,335),(x,cy,291),1.8,16))
    # Four solenoid seats, relief outlet and two oil ducts across the body.
    for y in (-60.,-20.,20.,60.):
        cuts.extend([cyl(6.8,12,(-136,y,295),n=24),cyl(2.28,22,(-136,y,301),n=16)])
    cuts.extend([cyl(2.15,142,(-136,0,308),'y',16),cyl(3,124,(-122,0,326),'y',16)])
    # BMW training p.22 shows the feed centered below the cam axes at
    # the mating face, with the wide land retained in the hydraulic block.
    oil_z=315.5
    body.extend([disc(13.15,34,(-124,0,oil_z),'x',bevel=.95,n=32),
                 box((17,65,12),(-125,0,358),r=4.4,axis='x',bevel=1.5)])
    cuts.extend([cyl(10.22,25.5,(-118.75,0,oil_z),'x',40),
                 cyl(4.78,8,(-131.75,0,oil_z),'x',28),
                 cyl(1.86,45,(-122,21.5,oil_z),'y',18)])
    fix=[]
    for i,(y,z) in enumerate(MOUNT_HOLES_V,1):
        face=-127 if abs(y)>90 else -123
        body.append(disc(9,FLANGE-face,(.5*(face+FLANGE),y,z),'x',bevel=.65,n=24))
        cuts.extend([cyl(3.36,42,(-123,y,z),'x',18),cyl(7.2,37,(face-18.5,y,z),'x',24)])
        fix.append((i,y,z,face))
    casting=cut(union(*body),*cuts).trim_by_plane(Z,293)
    a.add(BODY,'Double VANOS housing',casting,(FLANGE,0,CAMZ),'cast',sub,5.16,NX,215,world=True,
          cat=V1+'1',paint='edge',blocked=['HED_cover','VAN_pressureline'],
          note='Two hydraulic cylinders, supply and return drillings. Track eccentricity and core shape estimated.')
    cut_in(a,HEAD,*(cyl(3.18,15,(-100,y,z),'x',20) for _,y,z,_ in fix))
    for i,y,z,x in fix:
        corner=abs(y)>90
        length=35 if corner else 30
        a.screw(f'VAN_mountbolt_{i}',BODY,(x,y,z),6,length,NX,style='hex' if corner else 'socket',
                step=5.098,blocked=[PRESSURE],
                title=f'VANOS housing screw {i} · M6 × {length}',cat=V2+('11' if corner else '12'),
                mat='zinc' if corner else 'blackbolt')
    # Open-top steel gasket forms a U around the exposed sprockets.
    gasket=cut(panel(outline,FLANGE,-105,fillet=6.8),
               panel([(-107,360),(-94,327),(-82,310),(-32,304),(32,304),(82,310),
                      (94,327),(107,360),(107,396),(-107,396)],-110,-102,fillet=4),
               box((6,248,58),(-106,0,392.59)),*(cyl(3.4,6,(-106,y,z),'x',20) for _,y,z,_ in fix))
    a.add('VAN_gasket','VANOS perimeter gasket',gasket,(-105,0,323),'mls',sub,5.27,NX,133,
          blocked=[BODY],cat=V2+'1',world=True,flex=True)
    inlet(a,oil_z,sub)


def inlet(a,z,sub):
    from hardware import machine
    # Approximate machined feed boss at the front of the head. The
    # discharge drill rises from the housing into the pump's annulus.
    feed=disc(10.82,17.4,(-96.3,0,z),'x',.66,n=32)
    ribs=[hull(disc(r,7.5,(-101.25,s*y,z1),'x',.66,n=22),
               disc(r1,7.5,(-101.25,s*y1,z2),'x',.66,n=22))
          for s in [-1,1] for (y,z1,r,y1,z2,r1) in
          [(0,z,8.8,48,338,7.7),(48,338,7.7,96,324,7.3),(0,z,7.1,83,278,7.62)]]
    drill=pipe([(-92,0,z),(-92,0,z-5),(-100.7,13,309.71),
                (-100.7,87,276.44),(-100.7,87,263)],1.95,bend=4.1,n=16)
    machine(a,HEAD,[feed,*ribs],[cyl(7.2,14.4,(-99,0,z),'x',36),drill,
          *(cyl(43.55,18,(-100,s*E.camY,CAMZ),'x',72) for s in [-1,1]),
          *(cyl(3.18,15,(-100,y,h),'x',20) for y,h in MOUNT_HOLES_V)])
    ref='05-HED-attached-parts:'
    p=(-107.,0,z)
    reducer=lathe([(1.52,-27),(2.64,-27),(2.64,-24.25),(4.34,-24.25),(4.34,-23.7),
                   (8.6,-23.7),(9.68,-23),(9.68,-20.18),(7.83,-20.18),(7.83,-17.77),
                   (9.68,-17.77),(9.68,-14),(9.25,-13.6),(9.25,-13.2),(9.68,-12.8),
                   (9.68,-1.13),(8.82,0),(4.6,0),(4.6,8.14),(6.74,8.14),
                   (6.74,9.86),(4.91,9.86),(4.91,12.23),(6.75,12.23),
                   (6.75,12.89),(5.67,14.05),(1.52,14.05)],axis='x',n=36)
    reducer-=cyl(1.59,23,(-15,0,0),'y',18)
    a.add('VAN_reducer','Inlet pressure reducing valve',reducer,p,'zinc',sub,
          5.21,X,96,unit_id=BODY,cat=ref+'1',blocked=[BODY],
          note='0.5 bar inlet reduction. Fitted between head and VANOS as shown on BMW p. 22. Internal regulation simplified.')
    for j,(bore,dx) in enumerate([(16,-18.97),(10,11.04)]):
        a.add('VAN_reducerseal'+('_head' if j else ''),'Inlet valve seal · '+str(bore)+' × 2',
              torus(bore/2+1,1,axis='x',n=36,sides=10),(p[0]+dx,0,z),'rubber',sub,5.24,
              NX if not j else X,65,unit_id=BODY,cat=ref+str(j+2),flex=True,blocked=['VAN_reducer'],
              dims={'[K] bore':bore,'[K] section diameter':2})
    a.log('VAN_reducer','center of VANOS feed on rear face',p,
          'Centerline from BMW training p.22. Height and case bore depths estimated from the assembly.')


def cylinders(a):
    for side,s in VALVE_SIDES.items():
        y=s*E.camY
        sub=side.title()+' servo'
        key='VAN_piston_'+side
        lid='VAN_cover_'+side
        cap=union(disc(29.25,6,(-3,0,0),'x',bevel=1.3,n=52),
                  disc(17.6,6,(-5,0,0),'x',bevel=1,n=42),
                  *(disc(6.94,6,(-3,yy,zz),'x',bevel=.52,n=20) for yy,zz in CAP_POINTS))
        cap=cut(cap,*(cyl(3.32,8,(-3,yy,zz),'x',20) for yy,zz in CAP_POINTS))
        a.add(lid,side.title()+' servo end cover',cap,(-164,y,CAMZ),'cast',sub,5.21,NX,82,
              unit_id=BODY,cat=V1+'1',blocked=[BODY],family='VAN_cover')
        for j,(yy,zz) in enumerate(CAP_POINTS,1):
            a.screw(f'VAN_capbolt_{side}_{j}',lid,(-170,y+yy,CAMZ+zz),6,30,NX,style='socket',step=5.19,
                    title=f'{side.title()} servo cap bolt {j}',unit_id=BODY,cat=V1+'1',blocked=[BODY])
        piston=lathe([(0,0),(19.9,0),(20.49,.66),(20.49,3.1),(18.45,3.1),
                      (18.45,6.88),(20.49,6.88),(20.49,10.7),(19.9,11.24),(10.4,11.24),
                      (10.4,24.85),(8.9,26),(4.43,26),(4.43,36),(0,36)],axis='x',n=56)
        action={'kind':'servo','travel':1/RAMP,'side':side}
        a.add(key,side.title()+' control piston',piston,(-142.2,y,CAMZ),'machined',sub,5.23,NX,85,
              unit_id=BODY,cat=V1+'1',blocked=[lid],motion=action,family='VAN_piston')
        a.add('VAN_pistonseal_'+side,side.title()+' piston seal',ring(20.57,18.5,3.71,axis='x',n=56),
              (-137.2,y,CAMZ),'rubber',sub,5.25,NX,73,unit_id=BODY,cat=V1+'1',flex=True,
              motion=action,blocked=[key],family='VAN_pistonseal')


def solenoids(a):
    sub='Solenoid pack'
    # The control block is a separate service item with four vertical barrels.
    raw=union(box((38,183,19),(-135,0,282.5),r=4,bevel=1.2),
              box((36,161,8),(-135,0,274),r=3.2,bevel=.8),
              disc(11.95,36,(-135,-80,281.7),'y',n=32))
    ys=[60.,20.,-20.,-60.]
    tools=[cyl(8.91,32,(-136,y,278),n=32) for y in ys]
    tools.extend(cyl(2.26,156,(-124.15,0,z),'y',n=16) for z in (287,277))
    tools.extend([cyl(8.77,29,(-135,-85.5,281.7),'y',32),cyl(9.62,7,(-135,-95,281.7),'y',36)])
    # Beisan removal photographs show three screws driven from above
    # and two from below. The four small E5s retain the coil pack itself.
    from hardware import machine
    high=[(-149.82 if not y else -148.6,y) for y in (-27.,0.,27.)]
    low=[(-146.3,y) for y in (-39.,39.)]
    small=[(-123.1,y) for y in (-72.24,-40.7,40.7,72.24)]
    pads,holes=[],[]
    for i,(x,y) in enumerate(high+low,1):
        upper=i<=3
        length=70 if upper else 30
        if upper:
            tools.append(cyl(3.12,18,(x,y,285),n=18))
            pads.extend([disc(6.49,37,(x,y,328.5),bevel=.83,n=24),
                         box((10,11.8,26),(x+3,y,321),r=2,bevel=.7)])
            holes.extend([cyl(3.31,57,(x,y,319),n=20),cyl(5.71,7,(x,y,350.5),n=24)])
        else:
            tools.extend([cyl(3.32,33,(x,y,281),n=18),cyl(5.87,10,(x,y,268),n=24)])
            holes.append(cyl(3.14,16,(x,y,299),n=18))
        a.screw(f'VAN_coilbolt_{i}',PRESSURE,(x,y,347 if upper else 273),
                6,length,Z if upper else NZ,style='socket',sub=sub,
                step=5.003 if upper else 5.005,cat=V1+('9' if upper else '10'),
                title=f'Solenoid screw {i} · M6 × {length}')
    for x,y in small:tools.append(cyl(2.09,9.1,(x,y,272.5),n=16))
    machine(a,BODY,pads,holes)
    a.add(PRESSURE,'Hydraulic solenoid block',cut(raw,*tools).trim_by_plane(NZ,-292),(-135,0,292),'machined',
          sub,5.078,NZ,94,world=True,cat=V1+'2',blocked=['HED_cover','VAN_pressureline'])
    a.add('VAN_plate','Solenoid sealing plate',cut(box((34,164,1),(-136,0,292.5),r=3),*tools),
          (-136,0,293),'gasket',sub,5.08,Z,67,world=True,unit_id=PRESSURE,cat=V1+'7',blocked=[PRESSURE])
    cover=box((38,153,19.7),(-135,0,257.85),r=7,bevel=2.5)
    cover=union(cover,*(box((42,138,1.8),(-135,0,z),r=4,bevel=.58) for z in (251,255,259,263)))
    locators=[disc(4.08,22,(x,y,259),bevel=.4,n=20) for x,y in small]
    cover=cut(union(cover,*locators),*(cyl(13.81,22,(-136,y,260.68),n=32) for y in ys),
              *(cyl(6.05,34,(x,y,257),n=24) for x,y in low),
              *(cyl(2.21,27,(x,y,261),n=16) for x,y in small),
              *(cyl(3.75,11,(x,y,246.5),n=20) for x,y in small))
    a.add('VAN_coilcover','Solenoid pack cover',cover,(-135,0,267.7),'plastic',sub,5.083,NZ,75,
          world=True,unit_id=PRESSURE,cat=V1+'2',blocked=[PRESSURE])
    for i,(x,y) in enumerate(small,1):
        a.screw(f'VAN_packbolt_{i}','VAN_coilcover',(x,y,252),4,24,NZ,style='torx',
                step=5.082,unit_id=PRESSURE,cat=V1+'2',blocked=[PRESSURE],
                title=f'Coil cover screw {i}',note='Four E5 heads per Beisan. M4 thread and length estimated.')
    winding=lathe([(0,0),(12.4,0),(13.55,1.3),(13.55,17.3),(12.7,18.9),(8.7,18.9),
                   (8.7,41.45),(6.42,41.45),(6.42,47),(0,47)],n=32)
    for i,y in enumerate(ys):
        side='exhaust' if i<2 else 'intake'
        action='advance' if i%2==0 else 'retard'
        a.add(f'VAN_solenoid_{side}_{action}',side.title()+' '+action+' solenoid',winding,
              (-136,y,250.5),'blackbolt',sub,5.084,NZ,93,unit_id=PRESSURE,cat=V1+'2',family='VAN_solenoid',
              blocked=['VAN_coilcover'])
    socket=union(box((27,25,18),(-135,89.1,260),r=3,axis='y',bevel=1.1),
                 box((31,4,18),(-135,99.5,260),r=3.1,axis='y'))
    socket-=box((22,18,12),(-135,95,260),r=2,axis='y')
    socket=union(socket,*(box((1.3,11,1),(-135+6*u,90,260+v*2.5)) for u in [-1,0,1] for v in [-1,1]))
    a.add('VAN_socket','Six-pin solenoid socket',socket,(-135,76.6,260),'plastic',sub,5.084,Y,70,
          world=True,unit_id=PRESSURE,blocked=[PRESSURE],cat=V1+'11')
    # Coaxial filter, valve and two separate O-rings sit in the return end.
    p=(-135,-98,281.7)
    cartridge=lathe([(1.7,-8),(8.6,-8),(8.6,1.5),(6.76,1.5),(6.76,4.9),(8.58,4.9),
                     (8.58,9.4),(5.21,9.4),(5.21,11.44),(6.41,11.44),(6.41,18),(1.7,18)],axis='y',n=28)
    cartridge+=disc(11.1,8,(0,-4,0),'y',bevel=.64,inner=2,n=6)
    a.add('VAN_regulator','100 bar pressure regulator',cartridge,p,'zinc',sub,5.079,NY,70,
          unit_id=PRESSURE,cat=V1+'3',blocked=[PRESSURE])
    for i,(r,t,u,num) in enumerate([(8.12,1.27,3.15,6),(6.15,.89,10.4,5)],1):
        a.add(f'VAN_regulatorseal_{i}',f'Regulator O-ring {i}',torus(r,t,axis='y',n=28),(-135,-98+u,281.7),
              'rubber',sub,5.08,NY,54,flex=True,unit_id=PRESSURE,cat=V1+str(num),blocked=['VAN_regulator'])
    a.add('VAN_screen','VANOS inlet screen',ring(5.9,3.74,8,axis='y',n=24),(-135,-75.9,281.7),
          'bronze',sub,5.081,NY,60,unit_id=PRESSURE,cat=V1+'4',blocked=['VAN_regulator'])

def accumulator(a):
    x,y,z=VAN_ACC
    line='VAN_pressureline'
    bottle='VAN_accumulator'
    carrier='VAN_bracket'
    sub='Pressure accumulator'
    body=lathe([(0,-47),(18,-47),(21,-46),(23,-43),(23,41),(22.5,44),(18,47),
                (11,48),(11,57),(5.15,57),(5.15,36),(17,36),(18.4,33),
                (18.4,-39),(0,-39)],n=44)
    a.add(bottle,'Nitrogen pressure accumulator',body,(x,y,z),'blackbolt',sub,5.085,Z,158,cat=V2+'4',
          blocked=[line],note='Exhaust side behind the A/C compressor. Hose routing is schematic.')
    band=ring(25,23.15,60,n=44)
    a.add('VAN_grommet','Accumulator rubber sleeve',band,(x,y,z),'rubber',sub,5.09,Y,192,
          flex=True,cat=V2+'5',blocked=[bottle])
    clamp=union(ring(27.7,25.13,43,n=44),
                box((31,12.9,32),(0,-30,0),r=4,axis='y',bevel=1.1),
                box((18,9,77),(0,-38.5,0),r=3.8,axis='y',bevel=.95),
                *(disc(9,12,(0,-37,k),'y',bevel=.8,n=20) for k in [-32,32]))
    # Split clamp with two integral lugs. The front side is accessible
    # after removing the A/C bracket. Two M8 screws seat against the block.
    clamp+=hull(disc(7.25,39,(-32,0,0),'y',n=22),disc(9.8,27,(-21,0,0),'y',n=22))
    holes=[cyl(4.23,26,(0,-33,k),'y',n=20) for k in [-32,32]]
    holes.extend([box((22,2.7,48),(-34,0,0)),cyl(3.23,48,(-32,0,0),'y',n=20)])
    clamp=cut(clamp,cyl(25.14,62,n=44),*holes)
    a.add(carrier,'Accumulator clamp',clamp,(x,y,z),'cast',sub,5.119,Y,176,cat=V2+'6',
          blocked=['VAN_grommet'])
    pinch='VAN_clampbolt'
    seal='VAN_clampwasher'
    a.screw(pinch,carrier,(x-32,y+21.05,z),6,45,Y,step=5.075,cat=V2+'7',
            title='Accumulator pinch screw · M6 × 45')
    a.washer(seal,carrier,(x-32,y+20.275,z),6.2,3.2,1.55,Y,
             step=5.076,blocked=[pinch],title='Accumulator clamp washer',cat=V2+'8')
    a.parts[bottle].blocks.extend([pinch,seal])
    for i,u in enumerate([-32,32],1):
        # A small cast foot joins the wall of the proposed block.
        yy=y-43
        pid=f'VAN_bracketbolt_{i}'
        block=a.parts['BLK_block']
        foot=disc(9,yy-88,(x,88+(yy-88)/2,z+u),'y',n=24)
        block.mesh+=foot.translate(tuple(-v(block.p)))
        cut_in(a,'BLK_block',cyl(4.18,26,(x,yy-11,z+u),'y',n=20))
        a.screw(pid,carrier,(x,y-31,z+u),8,35,Y,cat=V2+'15',step=5.11,
                blocked=['VAN_grommet'],title=f'Accumulator clamp screw {i}')
    # Two hollow union screws and crush washers, on orthogonal seats.
    bx,bz=-142,306
    upper=(bx,111,bz)
    housing=a.parts[BODY]
    port=disc(9.85,27,(bx,91.5,bz),'y',bevel=.54,n=30)
    housing.mesh+=port.translate(tuple(-v(housing.p)))
    lower=(x,y,z+63)
    route=[(-142,111,303),(-142,111,284),(-110,111,270),(-109,122,235),(-103,129,216),
             (-81,134,198),(-44,134,145),(7,134,115),(51,144,101),(111,170,97),
             (126,173,82),(127,157,75),(112,148.2,75)]
    # Drill the tube through both union eyes so that the cross-drillings
    # open into a single continuous gallery.
    hp=union(pipe(route,3.55,bend=11,n=16),disc(9,10,upper,'y',bevel=.67,n=32),
             disc(9,10,lower,bevel=.67,n=32))
    hp=cut(hp,pipe(route,1.85,bend=11,n=16),
           cyl(5.17,14,upper,'y',24),cyl(5.17,14,lower,n=24))
    # Formed support welded to the line. A saddle at the lower hose
    # picks up the casting on the outboard edge of the timing cover.
    from hardware import machine
    tx,tz=-80.,152.5
    tab=hull(disc(7.43,2.46,(tx,107.23,tz),'y',n=20),
             disc(4.16,2.46,(-68,107.23,153.6),'y',n=20))
    tab+=hull(disc(4.16,2.46,(-68,107.23,153.6),'y',n=20),
              disc(3.25,1.91,(-56,132.2,159.25),'y',n=16))
    # A brazed lip meets the outer wall without occluding the oilway.
    tab-=segment((-81,134,198),(-44,134,145),1.9,18)
    tab-=cyl(3.26,9,(tx,106,tz),'y',n=20)
    hp+=tab
    machine(a,'TIM_case',[disc(8.76,35,(tx,88.5,tz),'y',n=22)],
                        [cyl(3.15,13,(tx,100,tz),'y',n=18)])
    a.screw('VAN_linebolt',line,(tx,108.46,tz),6,12,Y,sub=sub,step=5.056,
            title='Accumulator pipe fastener · M6 × 12',cat=V2+'13')
    a.add(line,'High-pressure line',hp,upper,'steel',sub,5.064,Y,215,cat=V2+'2',world=True,flex=True)
    cut_in(a,BODY,cyl(5.16,22,(bx,98,bz),'y',24),cyl(3.12,16,(-146,78,299),n=18))
    for i,(pt,axis) in enumerate([(upper,Y),(lower,Z)],1):
        p=v(pt)
        boltID=f'VAN_hollowbolt_{i}'
        shank=cut(bolt(10,26),cyl(1.95,26,(0,0,-14),n=16),cyl(1.7,13,(0,0,-6),'y',12))
        a.add(boltID,'Hollow union bolt '+str(i),shank,p+v(axis)*6,'zinc',sub,5.038,axis,76,
              cat=V2+'9',family='VAN_hollowbolt',rot=ORIENT[axis])
        a.parts[line].fasteners.append(boltID)
        for w in [-1,1]:
            key=f'VAN_banjowasher_{i}_{(w+3)//2}'
            a.add(key,'Union sealing washer',master_ring(6.75,5.04,1,n=fit(24)),p+v(axis)*w*5.5,
                  'copper',sub,5.052 if w>0 else 5.07,axis,69,rot=ORIENT[axis],cat=V2+'10',
                  family='VAN_banjowasher',blocked=[boltID] if w>0 else [line])
    a.parts[BODY].blocks.extend(['VAN_banjowasher_1_1','VAN_banjowasher_2_1'])


def construct(a):
    front_casting(a)
    radial_pump(a)
    cylinders(a)
    solenoids(a)
    accumulator(a)
