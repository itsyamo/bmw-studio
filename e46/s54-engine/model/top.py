"""One-piece crossflow cylinder head, valvetrain and two-piece cover system."""
from assembly import *
from interfaces import *
from valves import *

def chamber(offset=ROOF_OFFSET):
    """Pent-roof cut in cylinder 1. Plunge cuts at the seat inserts blend
    into the two planes, while the outside of the deck remains a flat land."""
    def z(y):
        k='intake' if y<0 else 'exhaust'
        return BASE+VALVE_Z[k]+(VALVE_Y-abs(y))*tan(radians(VALVE_ANGLE[k]))-offset
    left=VALVE_Z['intake']+VALVE_Y*tan(radians(VALVE_ANGLE['intake']))+BASE-offset
    right=VALVE_Z['exhaust']+VALVE_Y*tan(radians(VALVE_ANGLE['exhaust']))+BASE-offset
    pitch=(left-right)/(tan(radians(VALVE_ANGLE['intake']))+tan(radians(VALVE_ANGLE['exhaust'])))
    roof=panel([(-46,BASE-5),(46,BASE-5),(46,z(46)),(-pitch,left-pitch*tan(radians(VALVE_ANGLE['intake']))),
                (-46,z(-46))],-46,46)
    shape=lathe([(0,-3),(CHAMBER_R,-3),(CHAMBER_R,.3),(CHAMBER_R-2.4,5.7),
                 (36.8,12.4),(0,12.4)],(0,0,BASE),n=BORE_N)
    return roof^shape


@lru_cache(None)
def port(side):
    """Two throats per cylinder transition to one oval outlet per side."""
    s=VALVE_SIDES[side]
    start_angle=VALVE_ANGLE[side]
    rx,rz=PORT_SIZE[side]
    n=40 if FULL else 24
    rim=np.arange(n)*2*pi/n
    parts=[]
    for hand in (-1,1):
        mouth=SEAT_FACE[side]-SEAT_WIDTH[side]/sqrt(2)-1.65
        seat_pos=v(seat(1,side,hand))
        probe=seat_pos+v(valve_dir(side))*5.78
        second=seat_pos+v(valve_dir(side))*18
        levels=[(VALVE_X,abs(probe[1]),probe[2],start_angle,mouth,mouth),
                (VALVE_X,abs(second[1]),second[2],start_angle+4,mouth+.5,mouth+.6)]
        if side=='intake':
            levels.extend([(17.9,28,BASE+35,37,14.7,14.44),
                           (16.3,40,BASE+48,52,15.3,15.06),
                           (13.4,58,BASE+60,66,15.8,16.4),
                           (8.,81,BASE+69,78,18.7,17.75)])
        else:
            levels.extend([(17.7,29,BASE+34,44,12.55,12.4),
                           (15.3,43,BASE+45,63,13.46,13.1),
                           (11.6,59,BASE+51,76,14.6,14.),
                           (6.4,82,BASE+55,86,15.1,14.65)])
        levels.extend([(0,105,PORT_Z[side],90,rx,rz),(0,114,PORT_Z[side],90,rx,rz)])
        loops=[]
        for x,y,z,a,rw,rh in levels:
            alpha=radians(a)
            loops.append(np.column_stack((x*hand+rw*np.cos(rim),s*y+cos(alpha)*rh*np.sin(rim),
                                          z-s*sin(alpha)*rh*np.sin(rim))))
        parts.append(skin(loops))
    # Leave aluminium around the pressed guides and a continuous floor
    # beneath each lower spring seat. Blend the bosses into the port roof.
    boss=lathe([(0,40),(6.62,40),(7.72,41.8),(8.31,53.3),
                (10.5,60.6),(14.55,63.55),(18.95,65.1),(18.95,81),(0,81)],n=36)
    webs=[along(boss,valve_dir(side),seat(1,side,hand)) for hand in (-1,1)]
    return cut(union(*parts),*webs)


def gas_core(x):
    """Counterbores, throat, guide liner, spring pocket and central plug."""
    tools=[chamber().translate((x,0,0)),cyl(6.055,43,(x,0,BASE+15),n=40),
           lathe([(0,0),(11.52,0),(11.52,13.1),(13.7,16.8),
                  (13.7,188),(0,188)],(x,0,PLUG_SEAT_Z),n=44)]
    for k in VALVE_SIDES:
        tools.append(port(k).translate((x,0,0)))
        for hand in (-1,1):
            p=(x+hand*VALVE_X,VALVE_SIDES[k]*VALVE_Y,BASE+VALVE_Z[k])
            direction=valve_dir(k)
            tools.extend([along(cyl(SEAT_OUT[k]+.026,20.,(0,0,-4.09),n=fit(72 if FULL else 48,24)),direction,p),
                          along(cyl(GUIDE_R+.029,54,(0,0,51),n=fit(64,24)),direction,p),
                          along(cyl(6.55,10,(0,0,66),n=32),direction,p),
                          along(cyl(16.21,61,(0,0,SPRING_BASE+30.5-1.63),n=48),direction,p)])
    return tools


def water_cores():
    """Feed on exhaust side, cross webs between pairs and collect at three
    separate intake-side outlets. Avoid the four millimetre inter-bore webs."""
    tools=[]
    for s in [-1,1]:
        tools.append(cyl(7.3,530,(MID,s*72,BASE+18),'x',28))
    for x in MAIN[1:-1]:
        # Bypass the head fasteners on their rear sides, away from the
        # return strainers. Leave a dry sleeve around every bolt bore.
        z=BASE+18
        bridge=union(box((12,147,14),(x,0,z),r=5.25,axis='y'),
            *(box((17,29,13.2),(x+6,s*58,z),r=5.05,axis='y',bevel=1.55)
                for s in (-1,1)))
        tools.append(cut(bridge,*(cyl(8.5,24,(x,s*58,z),n=24) for s in (-1,1))))
    for x,y in JACKET:
        s=np.sign(y)
        # Rise above the locating sleeves before turning to the side
        # rails. These coordinates are centre lines of the water cores.
        if any(abs(x-u)<5 and np.sign(w)==s for u,w in BLOCK_DOWELS):
            path=[(x,y,BASE-2),(x,y,BASE+16),(x,s*62,BASE+18),(x,s*72,BASE+18)]
        else:
            path=[(x,y,BASE-2),(x,y,BASE+10),(x,s*62,BASE+17),(x,s*72,BASE+18)]
        tools.append(pipe(path,3.1,5,n=12))
    for x,y,z in OUTLETS:
        tools.extend([cyl(11.6,29,(x,y+13,z),'y',32),
                      pipe([(x,-86,z),(x,-74,z),(x,-72,BASE+18)],7,8,n=18)])
    return tools


def gasket_shape():
    x0,x1=HED_FRONT,E.headRearX
    plate=union(box((x1-x0,155,E.gasket),((x1+x0)/2,0,E.deck+E.gasket/2),r=8),
                box((63,206,E.gasket),(x0+31.5,0,E.deck+E.gasket/2),r=9))
    return cut(plate,*(cyl(43.78,6,(x,0,E.deck),n=BORE_N) for x in XS),
               box((32,193,6),(CHAIN_X,0,E.deck),r=6),*deck_drills(E.deck,6),
               *(cyl(6.15,6,(x,y,E.deck),n=20) for x,y in HEAD_HOLES),
               *(cyl(6.95,6,(x,y,E.deck),n=24) for x,y in BLOCK_DOWELS))


def head_cast():
    x0,x1=HED_FRONT,E.headRearX
    L=x1-x0
    center=(x0+x1)/2
    body,drill=[],[]
    # Continuous lower casting and dry valvetrain well. The two upper rails
    # are independent of the lobes and have real threaded land thickness.
    body.extend([box((L,182,71),(center,0,BASE+35.5),r=8,bevel=2.5),
                 box((L,187,13),(center,0,BASE+6.5),r=7,bevel=1.25),
                 box((550,193,17),(229,0,BASE+73.5),r=5,bevel=2)])
    for k,s in VALVE_SIDES.items():
        body.extend([box((L,11,117),(center,s*96.5,TOP-58.5),r=4.5,bevel=1),
                     box((L,17,8),(center,s*99,TOP-4),r=5,bevel=.8),
                     box((555,10,7),(225,s*99,BASE+106),r=1.7,axis='x')])
        for i,(x,w,r) in enumerate(zip(CAM_BEARINGS,CAM_WIDTH,CAM_RADII)):
            if i:
                body.extend([box((w,62,CAMZ-BASE-74),(x,s*60,(CAMZ+BASE+74)/2),r=3,bevel=1),
                             box((w+2,28,56),(x,s*82,BASE+99),r=3,bevel=1.8)])
                drill.append(cyl(r+CAM_CLEARANCES[i],w+4,(x,s*E.camY,CAMZ),'x',fit(64)))
                for j,(xx,y) in enumerate(cam_holes(x,s)):
                    drill.append(cyl(3.61,45,(xx,y,CAMZ+5.7 if j else CAMZ-14.5),n=20))
                    drill.append(cyl(4.83,6,(xx,y,CAMZ-2),n=24))
            else:
                body.extend([box((21,63,19),(x,s*59,BASE+81.5),r=2),
                            box((20,14,33),(x,s*87,BASE+99.5),r=3)])
            # Webbing down to the bolt head access bosses.
            if i:body.append(box((16,33,29),(x,s*27,BASE+85),r=5,bevel=2))
            body.append(box((8,15,45),(x,s*93,BASE+100),r=2,bevel=1))
        for x in XS:
            y,z=s*94,PORT_Z[k]
            for hand in (-1,1):
                # The arm and its spring clip need an interrupted outboard rail.
                clear=7.5 if x==0 and hand==-1 else 0.
                drill.append(box((27.8+clear,23,37),(x+hand*VALVE_X+clear/2,s*87.3,FINGER_Z+1.6),
                                 r=4.5,bevel=1))
            # The rising induction runner breaks above the deck of the
            # cam chest. Leave a separate raised roof over every branch.
            if k=='intake':
                body.append(hull(box((65.9,29,23.5),(x,-86,300),
                                r=10.3,axis='y',bevel=1.8),
                          box((59.8,9,14),(x,-47,294.45),r=6.35,axis='y',bevel=1.24)))
            # Cast oblong flanges with a fillet under each stud boss.
            body.append(box((77,32,47),(x,y,z),r=10,axis='y',bevel=2))
            body.append(ellipse(31 if s<0 else 27,24.5 if s<0 else 20.2,34,(x,s*93,z),'y'))
            for px,py,pz in port_holes(x,k):
                body.append(disc(8.5,24,(px,s*98,pz),'y',bevel=.8,n=18))
                drill.append(cyl(3.6,21,(px,py-s*9,pz),'y',16))
        body.append(cyl(8.,25,(500.5,s*FINGER_Y,FINGER_Z-3),n=26))
        body.append(disc(11.5,14,(513,s*FINGER_Y,FINGER_Z),'x',n=36))
        drill.extend([cyl(FINGER_R+.06,630,(205,s*FINGER_Y,FINGER_Z),'x',fit(48)),
                      cyl(8.14,15,(516,s*FINGER_Y,FINGER_Z),'x',36),
                      cyl(5.1,20,(500.5,s*FINGER_Y,FINGER_Z+3),n=24),
                      cyl(5.56,42,(500.5,s*FINGER_Y,FINGER_Z+30.5),n=24)])
    # The timing-end window reaches the deck. The front thrust support
    # mounts to the separate shelf immediately behind it.
    body.extend([box((10,199,137),(x0+5,0,BASE+68.5),r=5,axis='x',bevel=2),
                 box((17,194,143),(x1-8.5,0,BASE+71.5),r=5,axis='x',bevel=2),
                 box((23,196,18),(-40,0,BASE+82),r=4)])
    body.append(panel([(-96,275),(96,275),(126,317),(126,TOP),
                       (-126,TOP),(-126,317)],-105,-57,fillet=5))
    drill.extend([box((32,192,180),(CHAIN_X,0,BASE+80),r=5),
                  box((36,246,98),(CHAIN_X,0,BASE+122),r=4),
                  box((52,183,91),(CHAIN_X,0,BASE+129),r=6),
                  box((58,177,63),(-82,0,347),r=3),
                  *(cyl(43.55,18,(-100,s*E.camY,CAMZ),'x',72) for s in (-1,1))])
    for s in (-1,1):
        drill.extend([box((14.7,49,78),(507.15,s*E.camY,CAMZ+13),r=4),
                      cyl(8.7,12,(518,s*80,CAMZ),'x',40),
                      cyl(11.72,6.2,(517.9,s*80,CAMZ),'x',36),
                      cyl(3.11,10,(517,s*61,CAMZ-3),'x',16)])
    for x in XS:
        # Integral plug towers protrude into the six cover seals.
        body.append(cyl(17.35,PLUG_WELL_Z-BASE-40,(x,0,(PLUG_WELL_Z+BASE+40)/2),n=44))
        body.append(disc(19.4,7,(x,0,PLUG_WELL_Z-3.5),bevel=.65,n=44))
        drill+=gas_core(x)
    for x,y,z in OUTLETS:
        body.append(disc(16.3,34,(x,-93,z),'y',bevel=1,n=32))
    for x,y in HEAD_HOLES:
        drill.extend([cyl(6.01,87,(x,y,BASE+35),n=24),
                      cyl(11.7,144,(x,y,HEAD_LAND_Z+72),n=36)])
    for x,y in BLOCK_DOWELS:drill.append(cyl(6.81,12,(x,y,BASE+4.6),n=24))
    drill+=water_cores()+deck_drills(BASE+3,11)
    for x,y in COVER_OUTER:
        if y==0:
            # The centre post is on the VANOS body, ahead of the head.
            body.append(box((10.8,181,8.8),(-97.5,y,TOP-4.4),r=4,axis='z'))
            continue
        else:body.append(cyl(7,21,(x,y,TOP-10.5),n=20))
        drill.append(cyl(3.68,21,(x,y,TOP-8.5),n=20))
    casting=union(*body)
    return cut(casting,*drill)


def attach_head(a):
    block='BLK_block'
    section='Head casting'
    heads='Head fasteners'
    head=head_cast()
    gasket=gasket_shape()
    a.add(HEAD,'Crossflow cylinder head',head,(MID,0,BASE),'head',section,8.04,Z,454,world=True,
          cat=['05-HED-cylinder-head:1'],paint='head',
          note='Single casting with intake-side coolant returns, central spark plug wells and paired valve throats.',
          dims={'height':E.headHeight,'port face spacing':PORT_Y*2})
    a.add('HED_gasket','Multi-layer steel head gasket',gasket,(MID,0,E.deck),'mls',section,8.1,Z,300,
          world=True,blocked=[HEAD],cat='05-HED-attached-parts:4',dims={'[K] thickness':E.gasket},
          note='Catalogue 11127832022. The compressed stack thickness is unresolved.')
    a.parts[block].blocks.append('HED_gasket')
    for j,(x,y) in enumerate(HEAD_HOLES,1):
        id=f'HED_headbolt_{j:02d}'
        no=f'HED_washer_{j:02d}'
        # TIS 11 12 100, figure R11 2232. Read from the timing end
        # with exhaust above. Release in descending order.
        mark=([11,9,3,1,5,7,13] if y>0 else [14,8,6,2,4,10,12])[MAIN.index(x)]
        a.screw(id,HEAD,(x,y,HEAD_LAND_Z+HEAD_WASHER),11,99,Z,style='torx',sub=heads,step=7.086+(14-mark)*.006,
                title=f'M11 × 99 head bolt {j} · sequence {mark}',mat='blackbolt',cat='05-HED-attached-parts:5',
                blocked=['HED_camshaft_intake','HED_camshaft_exhaust'])
        a.washer(no,HEAD,(x,y,HEAD_LAND_Z+HEAD_WASHER/2),10.7,5.66,HEAD_WASHER,
                 sub=heads,step=7.18,title=f'Head bolt washer {j}',blocked=[id],cat='05-HED-attached-parts:6')
    a.log(HEAD,'nominal height',E.headHeight,'BMW TIS 11 12 146 ± 0.05','exact')
    a.log(HEAD,'guide diameter installed',6.0,'BMW TIS 11 12 nominal H7','exact')
    a.log(HEAD,'seat face ID control, intake / exhaust outside diameters','34.5, 30.0','BMW TIS 11 12 seat sheet','exact')
    a.log(HEAD,'valve axis inclinations to Z, degrees','13, 12','BMW training manual photographs, proposed port layout')
    a.log(HEAD,'seat contact widths','1.05, 1.25','BMW TIS 11 12 midpoint','exact')


    a.log(HEAD,'pent-roof setback',ROOF_OFFSET,'Estimated shape parameter chosen to match [C] clearance volume. Not independently measured.')
    a.log('HED_camshaft','guide bearing width in housing',20.4,'BMW TIS 11 12 nominal','exact')
    a.log('HED_camshaft','cam journal diametral allowances, first / other','.05, .04','TIS 11 31 midpoint. Radial play interpreted as total indicator movement')
    a.log('HED_camshaft','axial float',.15,'BMW TIS 11 12 and 11 31 nominal fit, proposed within tolerance')
    a.log('HED_camshaft','opening law, crank degrees',260,'Approximate duration and harmonic lift. BMW manual p. 15 only specifies equal profiles and peak lift.')
    a.log('HED_finger','outboard shaft Y and height','87, 331.5','Provisional axial contact solution based on BMW pp. 12, 15–17')
    a.log('HED_valve','effective overall lengths inlet and exhaust','117.38, 118.85','Supertech replacement family, proxy for stock lengths')

def cam_supports(a):
    from marks import punch
    sub='Cam bearings'
    above=CAMZ+15.2
    for k,s in VALVE_SIDES.items():
        letter='E' if s<0 else 'A'
        for i in range(1,7):
            x=CAM_BEARINGS[i]
            label=letter+str(i+1)
            name='HED_camcap_'+label
            # Upper half of the oil-fed split bearing.
            cap=union(box((16,50,15.2),(0,-s*1,7.6),r=3,bevel=.7),
                      disc(19.8,16,axis='x',bevel=.6,n=48).trim_by_plane(Z,0))
            holes=[cyl(CAM_RADII[i]+CAM_CLEARANCES[i],22,axis='x',n=fit(64))]
            for xx,yy in cam_holes(x,s):
                holes.extend([cyl(3.74,31,(0,yy-s*E.camY,12),n=22),
                              cyl(4.83,6,(0,yy-s*E.camY,2),n=24),
                              cyl(7.62,10,(0,yy-s*E.camY,20.2),n=24)])
            holes.append(punch(label,4.5,1.24).translate((0,0,19.77)))
            cap=cut(cap,*holes)
            a.add(name,'Cam bearing cap '+label,cap,(x,s*E.camY,CAMZ),'cast',sub,6.29,
                  Z,152,cat='05-HED-cylinder-head:1',paint='edge',
                  note='Location-specific '+('intake' if s<0 else 'exhaust')+' bearing cap.')
            for j,(u,y) in enumerate(cam_holes(x,s)):
                id=f'HED_camnut_{label}_{j+1}'
                foot=f'HED_camstud_{label}_{j+1}'
                length=60 if not j else 50
                a.add(id,'M7 flange nut · '+label,nut(7),(x,y,above),'zinc',sub,6.16,Z,99,
                      family='HED_camnut',cat='05-HED-cylinder-head:12',dims={'[K] thread':7})
                a.add(foot,f'M7 × {length} cam stud · '+label,stud(7,length),(x,y,(386.68 if j else 377)-length/2),'blackbolt',
                      sub,6.36,Z,131,blocked=[name],family='HED_camstud_'+str(length),
                      cat='05-HED-cylinder-head:'+('10' if not j else '11'),
                      dims={'[K] diameter':7,'[K] length':length})
                a.add(f'HED_camloc_{label}_{j+1}',f'Bearing dowel · {label} · {j+1}',
                      master_ring(4.75,3.61,9.8,n=24),(x,y,CAMZ),'steel',sub,6.38,Z,93,
                      blocked=[name,foot],family='HED_camloc',cat='05-HED-cylinder-head:13',
                      dims={'[K] outside diameter':9.5,'assumed height':9.8})
                a.parts[name].fasteners.append(id)
    from thrust import front_support
    front_support(a)
    # Cam targets are read from the rear face by a separate probe on each side.
    for k,s in VALVE_SIDES.items():
        key='HED_camsensor_'+k
        o=(E.headRearX,s*80,CAMZ)
        m=union(cyl(8.4,6.6,(-3.3,0,0),'x',32),
                disc(11.95,7,(3.5,0,0),'x',bevel=1.3,n=28),
                box((7,21,13),(3.5,-s*14,-3),r=5,axis='x'),
                disc(6.75,9.4,(4.7,-s*19,-3),'x',bevel=.25,n=28),
                box((25,18,14),(16,0,2),r=5,axis='x',bevel=1.1),
                box((6,20,16),(23,0,2),r=4,axis='x',bevel=.8))
        m=cut(m,cyl(3.26,12,(4,-s*19,-3),'x',16),box((12,14,10),(25,0,2),r=3,axis='x'))
        a.add(key,k.title()+' cam position sensor',m,o,'plastic','Cam sensors',1.24,X,125,
              cat='05-HED-attached-parts:'+('16' if s<0 else '19'),family='HED_camsensor_'+k,
              dims={'sensor fixing boss':9.4,'rear wall at sensor fixing':5.5})
        a.add('HED_sensororing_'+k,k.title()+' cam sensor seal',torus(10,1.5,axis='x',n=28),
              (517,*o[1:]),'rubber','Cam sensors',1.26,X,114,family='HED_sensororing',
              blocked=[key],cat='05-HED-attached-parts:17',dims={'[K] ID':17,'[K] section':3})
        a.screw('HED_sensorbolt_'+k,key,(529.4,s*61,CAMZ-3),6,14,X,style='socket',step=1.19,
                cat='05-HED-attached-parts:18')


def construct(a):
    attach_head(a)
    for side in VALVE_SIDES:
        install_camshaft(a,side)
        valve_stack(a,side)
    cam_supports(a)
    import passages
    passages.construct(a)

    import cover
    cover.construct(a)
