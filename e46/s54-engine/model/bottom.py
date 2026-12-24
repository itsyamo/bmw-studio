"""Cast-iron crankcase, crankshaft and six complete rod/piston assemblies."""
from assembly import *
from interfaces import *

def crank_width(j):
    return E.thrustBand+PLAY if j==B.thrust else E.mainBand+1.4


def crank():
    """Single forging with stepped nose, crankpins, webs and cross drillings."""
    solid,borings=[],[]
    for j,x in enumerate(MAIN,1):
        width=crank_width(j)
        solid.append(cyl(MAIN_R,width+.08,(x,0,0),'x',JOURNAL_N))
        borings.append(cyl(2.25,73,(x,0,0),'z',16))
    for c,x in enumerate(XS,1):
        y,z,_,_=station(c)
        angle=degrees(atan2(-y,z))
        solid.append(cyl(ROD_R,ROD_SLOT+.1,(x,y,z),'x',JOURNAL_N))
        for side in [-1,1]:
            j=c if side==-1 else c+1
            end=MAIN[j-1]-side*crank_width(j)/2
            start=x+side*ROD_SLOT/2
            left,right=sorted((end,start))
            mid=(left+right)/2
            # Radiused cast webs with the balance mass below the crank axis.
            arc=[(73*sin(t),-73*cos(t)) for t in np.linspace(-.85,.85,26 if FULL else 15)]
            pts=[(-30,20),(-28,46),(-25,56),(-18,65),(-10,70.5),(0,72.5),
                 (10,70.5),(18,65),(25,56),(28,46),(30,20),(37,-13),
                 (54,-42),*reversed(arc),(-54,-42),(-37,-13)]
            physical_end=481.9 if c==6 and side==1 else right
            web=panel(pts,left,physical_end,fillet=4.3)
            gaps=[cyl(6.2,14,(left-1,s*21,-53),'x',18) for s in (-1,1)]
            web=cut(web,*gaps)
            if c==6 and side==1:
                web+=disc(37.8,right-left,((right+left)/2,0,0),'x',bevel=.55,n=64)
            else:
                web+=disc(33.75,right-left,((left+right)/2,0,0),'x',bevel=.5,n=56)
            solid.append(web.rotate((angle,0,0)))
        borings += [segment((x,y*.37,z*.37),(x,y*1.61,z*1.61),2.2,16),
                    segment((MAIN[c-1],0,0),(x,y,z),2.3,16)]
    # Nose and rear register for the damper, pilot and flywheel.
    front=MAIN[0]-crank_width(1)/2
    rear=MAIN[-1]+crank_width(7)/2
    solid += [lathe([(0,DRIVE_FACE),(28.85,DRIVE_FACE),(29.75,front),(29.75,front+.28),
                     (0,front+.28)],axis='x',n=JOURNAL_N),
              lathe([(0,rear-.3),(30,rear-.3),(30,rear),(43.9,rear),(45,rear+1.1),
                     (45,FLYWHEEL_FACE-1),(44,FLYWHEEL_FACE),(20.975,FLYWHEEL_FACE),
                     (20.975,FLYWHEEL_FACE+5),(16.08,FLYWHEEL_FACE+5),(16.08,FLYWHEEL_FACE-6),
                     (12,FLYWHEEL_FACE-6),(12,rear+4),(0,rear+4)],axis='x',n=JOURNAL_N)]
    for y,z in DAMPER_HOLES:borings.append(cyl(6.13,26,(DRIVE_FACE+12,y,z),'x',24))
    for y,z in FLYWHEEL_HOLES:borings.append(cyl(6.12,26,(FLYWHEEL_FACE-11,y,z),'x',20))
    # Pilot register and hollow sleeve in the first of eight positions.
    y,z=FLYWHEEL_HOLES[0]
    borings.append(cyl(7.30,9,(FLYWHEEL_FACE-3.5,y,z),'x',36))
    for y,z in wheel_bolts():borings.append(cyl(3.12,13,(476,y,z),'x',16))
    return cut(union(*solid),*borings)


def wheel_bolts():
    # A screw must clear the Ø90 rear register when backed out.
    return [(-40.,-38.),(0.,55.17),(40.,-38.)]


def impulse():
    ring_disc=lathe([(46.25,-2.1),(63,-2.1),(65,-2.1),(74,-2.1),(74,3.1),
                    (65,3.1),(63,1.6),(46.25,1.6)],axis='x',n=120)
    teeth=[box((5.2,4.2,5.2),(.5,0,76),r=.42,axis='x').rotate((6*k,0,0)) for k in range(58)]
    slots=[cyl(7.44,9,(0,0,55.5),'x',20).rotate((i,0,0)) for i in (26,57,88,151,180,209,272,303,334)]
    bolts=[cyl(3.2,10,(0,y,z),'x',16) for y,z in wheel_bolts()]
    return cut(union(ring_disc,*teeth),*slots,*bolts)


@lru_cache(None)
def main_shell(upper,thrust):
    ri=MAIN_R+MAIN_GAP
    ro=SADDLE
    w=E.mainBand
    points=[(ri,-w/2)]
    if thrust:
        w2=E.thrustBand/2
        points=[(ri,-w2),(ro+4.9,-w2),(ro+5.3,-w2+.4),(ro+5.3,-w/2)]
    points.extend([(ro,-w/2),(ro,w/2)])
    if thrust:
        points.extend([(ro+5.3,w/2),(ro+5.3,w2-.4),(ro+4.9,w2),(ri,w2)])
    else:points.append((ri,w/2))
    if upper:points.extend([(ri,1.7),(ri+.8,1.1),(ri+.8,-1.1),(ri,-1.7)])
    shell=lathe(points,axis='x',n=JOURNAL_N,arc=180,angle=90 if upper else -90)
    if upper:shell-=cyl(2.2,7,(0,0,31),n=16)
    return shell


def shaft(a):
    block='BLK_block'
    main='ROT_crankshaft'
    drive={'kind':'crank'}
    a.add(main,'Forged crankshaft',crank(),xyz,'steel','Crankshaft',13.53,NZ,385,
          blocked=[f'BLK_maincap_m{i}' for i in range(1,8)]+['BLK_rearcarrier']+
                  [f'ROT_rod_c{i}' for i in range(1,7)],motion=drive,
          cat='02-ROT-crankshaft-bearings:1',paint='crank',
          note='Twelve counterweights. Main positions and drilled gallery routing are provisional.',
          dims={'[B] main Ø':B.mainD,'[B] crankpin Ø':B.rodD,'[C] throw':R,'[C] end play':PLAY})
    a.add('ROT_impulsewheel_c6','Crank impulse wheel',impulse(),(484,0,0),'steel','Crankshaft',
          13.64,X,150,motion=drive,cat='02-ROT-crankshaft-bearings:8',blocked=[main],
          dims={'register relief Ø':92.5,'relief ports Ø':14.88},
          note='Bolted to the sixth throw. Estimated register and fastener circle clear the rear flange. Tooth pattern approximate.')
    for k,(y,z) in enumerate(wheel_bolts(),1):
        a.screw(f'ROT_wheelbolt_{k}','ROT_impulsewheel_c6',(485.6,y,z),6,15,X,style='socket',
                step=13.6,motion=drive,cat='02-ROT-crankshaft-bearings:9',blocked=[main])
    for j,x in enumerate(MAIN,1):
        thrust=j==B.thrust
        title='Thrust bearing' if thrust else 'Main bearing'
        for upper,side in [(True,'upper'),(False,'lower')]:
            key=f'ROT_mainshell_{side}_m{j}'
            call=(2 if upper else 3) if thrust else (4 if upper else 5)
            host=main if upper else f'BLK_maincap_m{j}'
            a.add(key,f'{title} {j} · {side}',main_shell(upper,thrust),(x,0,0),'journal','Main bearings',
                  13.77 if upper else 13.44,NZ if upper else Z,100,
                  family=f'ROT_{"thrust" if thrust else "main"}shell_{side}',blocked=[host],
                  cat=f'02-ROT-crankshaft-bearings:{call}',unit_id=key if upper else host,
                  dims={'[C] radial gap':MAIN_GAP,'width':E.thrustBand if thrust else E.mainBand})
            a.parts[block].blocks.append(key)
    a.log(main,'axial bearing widths 1–7',','.join(str(crank_width(j)) for j in range(1,8)),
          'ACL width with proposed land margins and [C] thrust allowance')
    a.log(main,'primary bearing saddle diameter',SADDLE*2,'Matched to nominal shaft plus estimated shell build')
    a.log(main,'crankpin width',ROD_SLOT,'ZRP rod width plus assumed side clearance')


def piston():
    """Local origin at the wrist pin. Machined valve pockets follow the stems."""
    ro=B.pistonD/2
    land=ro-.21
    zs=PISTON_Z
    profile=[(0,23.7),(26,23.7),(31,22.8),(34,21.2),(35.7,18.8),(35.7,14.1),(39,13.1),(land,13.1)]
    for z,w in reversed(GROOVES):
        inner=39.15 if w==2 else 39.8
        play={1.2:.05,1.5:.0375,2:.04}[w]
        profile.extend([(land,z-w/2-play/2),(inner,z-w/2-play/2),
                        (inner,z+w/2+play/2),(land,z+w/2+play/2)])
    profile.extend([(land,zs-.6),(land-.6,zs),(DISH_R,zs),
                    (DISH_R-2,zs-DISH_DEPTH),(0,zs-DISH_DEPTH)])
    crown=lathe(profile,n=BORE_N)
    # Two slipper faces, tangential fillets into the internal boss webs.
    faces=lathe([(38.85,SKIRT_Z+1),(39.5,SKIRT_Z),(ro-.6,SKIRT_Z),
                 (ro,SKIRT_Z+.8),(ro,12.6),(land,14.2),(38.8,14.2)],n=BORE_N)
    faces=faces^box((51,94,44),(0,0,-3),r=9,axis='y')
    bosses=[]
    bores=[cyl(B.pinD/2+.022,91,axis='x',n=fit(64))]
    for side in [-1,1]:
        x=side*20.65
        pin=disc(14.6,20,(x,0,.2),'x',bevel=1)
        shoulder=box((19,26,15),(x,0,15),r=4.8,axis='y',bevel=1)
        bosses.extend([pin,shoulder])
        for s in [-1,1]:
            rib=panel([(0,-12),(s*35,-18),(s*38,8),(s*28,21),(0,24)],x-2.2,x+2.2,fillet=3)
            bosses.append(rib)
        bores.append(cyl(11.08,1.38,(side*29.23,0,0),'x',fit(64,48)))
        bores.append(cyl(11.9,6,(side*32.9,0,0),'x',48))
        bores.append(cyl(2.6,8,(side*29.4,0,-10.8),'x',12))
    for ysgn in (-1,1):
        for x in (-13,0,13):
            r=GROOVES[-1][0]
            bores.append(cyl(1,14,(x,ysgn*37,r),'y',10))
    for side in VALVE_SIDES:
        for pos in (-1,1):
            point=v(seat(1,side,pos))
            direction=valve_dir(side)
            target=PISTON_Z-RECESS[side]
            point[2]-=B.rodLength+R
            start=point+v(direction)*((target-point[2])/direction[2])
            bores.append(along(cyl(VALVE_D[side]/2+.9,16,(0,0,8),n=48),direction,start))
    # Recessed orientation arrow, pointing to cylinder one's timing end.
    arrow=[(-41,0),(-38,-2.65),(-38,-1),(-36.6,-1),(-36.6,1),(-38,1),(-38,2.65)]
    bores.append(panel(arrow,zs-.32,zs+.4,'z'))
    internals=union(*bosses)^cyl(ro-.86,64,(0,0,3),n=BORE_N)
    return cut(union(crown,faces,internals),*bores)


def piston_rings():
    ro=B.pistonD/2-.013
    ri=40.05
    n=BORE_N
    # Breaks clocked apart. Ring faces stay inside the nominal bore even
    # at their chamfered and stepped ends.
    first=lathe([(ri,-.6),(ro-.15,-.6),(ro,-.45),(ro,.45),(ro-.15,.6),(ri,.6)],
                n=n,arc=360-degrees(.275/ro),angle=30)
    second=lathe([(ri,-.75),(ro-.5,-.75),(ro-.5,-.41),(ro,-.41),
                  (ro,.18),(ro-.1,.75),(ri,.75)],n=n,arc=360-degrees(.475/ro),angle=150)
    oil=lathe([(40.85,-1),(ro-.12,-1),(ro,-.7),(ro,-.46),(ro-.4,-.35),
               (ro-.4,.35),(ro,.46),(ro,.7),(ro-.12,1),(40.85,1),
               (40.85,.6),(41.1,.4),(41.1,-.4),(40.85,-.6)],n=n,arc=360-degrees(.375/ro),angle=270)
    # Corrugated expander immediately behind the bevelled oil ring.
    a=np.linspace(.012,2*pi-.012,385 if FULL else 193)
    exp=pipe([(40.15*cos(t),40.15*sin(t),.37*sin(36*t)) for t in a],.38,n=7 if FULL else 5)
    return first,second,oil,exp


def split_rod():
    # I-beam with a tapered forged web and flanges on both sides. The
    # parting line is keyed by a shallow irregular fracture, not a sleeve.
    end=disc(32.4,BIG_W,axis='x',bevel=1.2,n=64)
    upper=disc(16.5,18,(0,0,B.rodLength),'x',bevel=1.2,n=48)
    outline=[(-22,19),(-20,35),(-14,57),(-11,112),(-13,127),(-14,137),
             (14,137),(13,127),(11,112),(14,57),(20,35),(22,19)]
    stem=panel(outline,-7.8,7.8,fillet=4.5)
    boss=[]
    drill=[cyl(BIG_R,BIG_W+4,axis='x',n=JOURNAL_N),
           cyl(B.pinD/2+.0075,24,(0,0,B.rodLength),'x',JOURNAL_N),
           cyl(1.18,11,(0,0,B.rodLength+13),n=12)]
    pocket=[(-14,35),(-10,57),(-7.3,106),(-8.1,123),(0,121),
            (8.1,123),(7.3,106),(10,57),(14,35),(0,31)]
    for s in (-1,1):
        u=s*ROD_BOLT_Y
        z=-ROD_BOLT_H
        boss.append(panel([(s*16,-27),(s*30,z),(s*41,z),(s*41,17),
                           (s*22,32),(s*14,27),(s*16,0)],-BIG_W/2,BIG_W/2,fillet=1.1))
        drill.extend([cyl(5.08,ROD_BOLT_L+2,(0,u,z+ROD_BOLT_L/2),n=fit(20)),
                      cyl(9.22,14,(0,u,z-7),n=24),
                      panel(pocket,s*7-4.6,s*7+4.6,fillet=5)])
    rod=cut(union(end,upper,stem,*boss),*drill)
    # Keep the fracture relief on the webs only. The seating edges of
    # the two bearing halves are planar at the machined big-end bore.
    points=[(-50,-42),(50,-42),(50,0)]+[(y,.29*sin(y*2.43) if abs(y)>BIG_R+1 else 0.)
              for y in range(42,-43,-1)]+[(-50,0)]
    divider=panel(points,-13,13)
    return rod-divider,rod^divider


def rod_set(a):
    rod,cap=split_rod()
    shells=[ring(BIG_R,ROD_R+.025,E.rodBand,axis='x',n=JOURNAL_N,arc=180,angle=t) for t in [90,-90]]
    slug=piston()
    rings=piston_rings()
    half=E.pinLength/2
    pin=lathe([(7.8,-half),(10.25,-half),(10.5,.3-half),(10.5,half-.3),(10.25,half),
              (7.8,half),(6.4,half-8),(6.4,8-half)],axis='x',n=JOURNAL_N)
    clip=torus(10.43,.595,axis='x',n=52,sides=10,arc=321,angle=18)
    for c,x in enumerate(XS,1):
        y,z,pz,angle=station(c)
        pos=(x,y,z)
        pinpos=(x,0,pz)
        sub=f'Cylinder {c}'
        mot={'kind':'rod','c':c}
        lift={'kind':'piston','c':c}
        r=(angle,0,0)
        cap_id=f'ROT_rodcap_c{c}'
        rod_id=f'ROT_rod_c{c}'
        body=f'ROT_piston_c{c}'
        pin_id=f'ROT_pin_c{c}'
        a.add(cap_id,f'Rod cap · cylinder {c}',cap,pos,'steel',sub,12.18,NZ,140,rot=r,
              family='ROT_rodcap',motion=mot,cat='02-ROT-connecting-rod:1',
              note='Fracture split with no centering sleeves.')
        for side,key in [(1,'exhaust'),(-1,'intake')]:
            dz=-ROD_BOLT_H
            dy=side*ROD_BOLT_Y
            phi=radians(angle)
            p=(x,y+dy*cos(phi)-dz*sin(phi),z+dy*sin(phi)+dz*cos(phi))
            a.screw(f'ROT_rodbolt_c{c}_{key}',cap_id,p,10,ROD_BOLT_L,NZ,step=12.09,
                    style='torx',mat='blackbolt',rot=(180+angle,0,0),motion=mot,
                    cat='02-ROT-connecting-rod:2',title=f'M10 × 1.25 rod bolt · {c} {key}',
                    note='Late S54 E12 head. Length under head is a proposal.')
        a.add(rod_id,f'Connecting rod · cylinder {c}',rod,pos,'steel',sub,12.4,Z,420,
              blocked=[cap_id],family='ROT_rod',motion=mot,cat='02-ROT-connecting-rod:1',
              rot=r,unit_id=body,paint='rod',dims={'[B] centres':B.rodLength,'big end housing Ø':BIG_R*2,
              'width over big end':BIG_W},note='Integral small-end bush. Withdraw with piston through the bore.')
        for upper,key,m,index in [(True,'upper',shells[0],3),(False,'lower',shells[1],4)]:
            a.add(f'ROT_rodshell_{key}_c{c}',f'Rod shell {c} · {key}',m,pos,'journal',sub,
                  12.47 if upper else 12.23,NZ if upper else Z,85,rot=r,
                  blocked=[rod_id if upper else cap_id],family='ROT_rodshell_'+key,motion=mot,
                  unit_id=body if upper else cap_id,
                  cat=[f'02-ROT-connecting-rod:{index}',f'02-ROT-crankshaft-bearings:{index+3}'])
        a.add(body,f'Piston · cylinder {c}',slug,pinpos,'piston',sub,12.38,Z,420,
              family='ROT_piston',motion=lift,blocked=[cap_id],cat='02-ROT-pistons:1',paint='piston',
              dims={'[B] diameter':B.pistonD,'compression height':PISTON_Z,'skirt to crown':E.pistonHeight,
                    'dish depth':DISH_DEPTH,'intake pocket at axis':RECESS['intake'],'exhaust pocket at axis':RECESS['exhaust']},
              note='Arrow faces the timing drive. Crown and reliefs are estimated from nominal replacement dimensions.')
        clips=[]
        for s,key in [(-1,'front'),(1,'rear')]:
            name=f'ROT_circlip_c{c}_{key}'
            clips.append(name)
            a.add(name,f'Pin clip {c} · {key}',clip,(x+s*29.23,0,pz),'spring',sub,12.58,
                  X if s==1 else NX,90,family='ROT_circlip',motion=lift,cat='02-ROT-pistons:2',
                  blocked=[body],unit_id=body,flex=True)
        a.add(pin_id,f'Wrist pin · cylinder {c}',pin,pinpos,'journal',sub,12.65,X,130,motion=lift,
              family='ROT_pin',blocked=clips,unit_id=body,cat='02-ROT-pistons:1',
              dims={'[B] diameter':B.pinD,'length':E.pinLength},note='Hollow with a tapered bore at each end.')
        for j,(key,title) in enumerate([('top','Top ring'),('second','Stepped ring'),('oil','Oil control ring'),('expander','Oil expander')]):
            off,h=GROOVES[min(j,2)]
            a.add(f'ROT_ring_{key}_c{c}',f'{title} · cylinder {c}',rings[j],(x,0,pz+off),
                  'journal' if j!=3 else 'spring',sub,12.74+j*.02,Z,90+30*(3-j),
                  family='ROT_ring_'+key,motion=lift,unit_id=body,flex=True,blocked=[body],
                  cat='02-ROT-pistons:3',dims={'[B] axial height':h} if j!=3 else {})
    a.log('ROT_piston','volume of solid in cubic millimetres',round(slug.volume(),3),'Generated casting before coatings')
    a.log('ROT_rodbolt','[K] nominal thread and pitch','10, 1.25','02-ROT-connecting-rod:2 late production','exact')
    a.log('ROT_rod','big end axial width',BIG_W,'ZRP S54 replacement rod catalogue')
    a.log('ROT_rod','big end bore',BIG_R*2,'BMW TIS 11 24 large eye, base nominal','exact')
    a.log('ROT_rod','integral bush bore',21.015,'BMW TIS 11 24 midpoint of +0.013 to +0.017','exact')
    a.log('ROT_rodshell','diametral allowance',.05,'BMW TIS 11 21 conrod play midpoint, interpretation documented','estimated')
    a.log('ROT_rings','end gaps top / second / oil', '.275, .475, .375','BMW TIS 11 25 second sheet, midpoint','exact')
    a.log('ROT_rings','groove play top / second / oil', '.05, .0375, .04','BMW TIS 11 25 second sheet, midpoint','exact')


def main_cap():
    profile=[(-57,0),(57,0),(57,-36),(33,-36),(24,-43),(-24,-43),(-33,-36),(-57,-36)]
    holes=[cyl(SADDLE,30,axis='x',n=JOURNAL_N)]
    for s in (-1,1):
        holes.extend([cyl(5.28,60,(0,s*CAP_Y,-13),n=20),
                      cyl(9.28,16,(0,s*CAP_Y,-44),n=22)])
    return cut(panel(profile,-10,10,fillet=1.6),*holes)


def crankcase():
    """Full length foundry shell. Build the coolant cavities around the
    cylinder barrels, then add the mains webs and machine the deck and rail."""
    lo,hi=E.frontX,E.rearX
    L=hi-lo
    mid=(hi+lo)/2
    casting,tools=[],[]
    # The lower crankcase has room for the rotating crank cheeks and impulse
    # wheel. Saddles are cast back in on the seven independent stations.
    section_lower=[(-95,-60),(95,-60),(95,13),(91,36),(78,62),
                   (68,86),(-68,86),(-78,62),(-91,36),(-95,13)]
    lower=panel(section_lower,lo,hi,fillet=4)
    hollow=union(box((L+4,175,127),(mid,0,-58)),cyl(84.4,L+4,(mid,0,0),'x',96))
    lower-=hollow
    casting.extend([lower,box((L,226,11),(mid,0,-54.5),r=7,bevel=1.2)-
                   box((L+2,178,21),(mid,0,-55))])
    # Barrels blend into a continuous jacket and a scalloped deck rail.
    outer=[]
    for x in XS:
        outer.extend([cyl(62.2,121,(x,0,145),n=64),
                      box((66,117,124),(x,0,144),r=25,bevel=2.1)])
    jacket=union(*outer,box((L-12,112,128),(mid,0,144),r=16,bevel=2))
    jacket=jacket^box((L,174,137),(mid,0,147.5))
    coolant=box((L-17,105,111),(mid,0,149),r=13,bevel=4)
    coolant=cut(coolant,*(cyl(47.9,116,(x,0,149),n=64) for x in XS))
    casting.append(jacket-coolant)
    deck=union(box((L,124,13),(mid,0,E.deck-6.5),r=5,bevel=1.4),
               *(cyl(65,13,(x,0,E.deck-6.5),n=64) for x in XS))
    deck=deck^box((L,189,16),(mid,0,E.deck-7))
    casting.append(deck)
    # Longitudinal oilways, side reinforcing fillets and rail lands.
    for side in (-1,1):
        casting.extend([cyl(9.3,L,(mid,side*63.5,91),'x',24),
                        box((L,8,8),(mid,side*96,-24),r=2.1,axis='x'),
                        box((L-12,7,11),(mid,side*65,123),r=2.6,axis='x')])
        tools.append(cyl(4.7,L+4,(mid,side*63.5,91),'x',28))
        for x in MAIN:
            casting.extend([cyl(12.7,125,(x,side*HEAD_BOLT_Y,154.5),n=24),
                            cyl(15.1,13,(x,side*HEAD_BOLT_Y,210.5),n=24),
                            box((7,37,104),(x,side*60,144),r=3,bevel=1.4),
                            panel([(side*70,9),(side*101,9),(side*73,105),(side*54,130),
                                   (side*52,81)],x-3.2,x+3.2,fillet=3),
                            panel([(side*90,-58),(side*110,-55),(side*90,-1)],x-3,x+3,fillet=1.8)])
            if x not in (MAIN[0],MAIN[-1]):
                casting.append(disc(9.5,22,(x,side*89,-24),'y',bevel=1.2))
                tools.append(cyl(3.42,12,(x,side*96,-24),'y',14))
        for x in XS:
            casting.extend([box((7,17,83),(x,side*75,50),r=1.8,bevel=1.8),
                            box((7,16,48),(x,side*90,-27),r=1.8,bevel=1.2)])
    for x,y in GALLERY:
        casting.append(cyl(7.4,133,(x,y,150.5),n=20))
    for x in MAIN:
        # Uncut shell has an open lower face where the removable cap sits.
        casting.extend([panel([(-90,0),(90,0),(77,75),(60,99),(-60,99),(-77,75)],
                              x-10,x+10,fillet=0)])
        for s in (-1,1):
            casting.extend([cyl(10,57,(x,s*CAP_Y,28.5),n=20),
                            cyl(9.5,23,(x,s*95,8),'y',20)])
            tools.extend([cyl(5.15,47,(x,s*CAP_Y,22),n=20)])
        tools.append(segment((x,0,29),(x,0,65),2.25,16))
        tools.append(segment((x,0,62),(x,63.5,91),2.25,16))
        if x not in (MAIN[0],MAIN[-1]):
            # As-cast breathing windows between adjacent crank bays.
            for sign in [-1,1]:
                tools.append(box((28,28,19),(x,sign*32,56.5),r=9,axis='x'))
    # Front and rear registration webs around the two end journals.
    for a,b in [(lo,-36),(490.5,hi)]:
        midx=(a+b)/2
        cast_end=panel([(-111,-60),(111,-60),(111,-46),(98,-31),(98,39),
                  (78,89),(76,217),(-76,217),(-78,89),(-98,39),(-98,-31),(-111,-46)],a,b,fillet=3.2)
        cast_end-=box((b-a+5,116,63),(midx,0,-31.5))
        if b==hi:cast_end-=cyl(47.5,hi-510.45,(hi/2+510.55/2,0,0),'x',80)
        casting.append(cast_end)
    casting.extend([cyl(12,26,(x,y+11,z),'y',24) for x,y,z in KNOCK_HOLES])
    tools.extend([cyl(4.16,24,(x,y+9,z),'y',20) for x,y,z in KNOCK_HOLES])
    casting.extend([disc(11.5,24,(x,y*.9,z),'y') for x,y,z in MOUNT_HOLES])
    tools.extend([cyl(4.16,21,(x,y*.917,z),'y',20) for x,y,z in MOUNT_HOLES])
    # Scallops on the thick timing-end and flywheel-end bulkheads.
    for x in [lo+2.4,hi-6.9]:
        for sign in [-1,1]:
            tools.extend([box((17,31,49),(x-1,sign*39,132),r=12,axis='x',bevel=3),
                          box((16,42,27),(x,sign*31,188),r=9,axis='x',bevel=2),
                          box((17,26,21),(x,sign*28,86),r=9,axis='x',bevel=2)])
        tools.append(box((11,24,55),(x-2,0,170),r=10,axis='x',bevel=2))
    # The freeze plug and the drain both open into the exhaust-side jacket.
    casting.extend([cyl(26,24,(182,64,149),'y',48),
                    cyl(12,28,(364,62,118),'y',24),cyl(12,30,(485,64,105),'y',24)])
    tools.extend([cyl(22.54,32,(182,62,149),'y',56),cyl(7.1,30.65,(364,62.175,118),'y',fit(20)),
                  cyl(7.65,26,(485,68,105),'y',20)])
    # Crank sender scans the rim of the incremental wheel.
    # Timing-case coolant feeds open on each side of the first barrel.
    # The flare in the end plate changes to a slim slot inside the jacket.
    for s in (-1,1):
        y,z=s*WATER_FEED_Y,WATER_FEED_Z
        shoulder=hull(disc(12.65,4,(-39,s*60.5,z),'x',n=28,bevel=.65),
                     box((4,16.2,24),(-21,s*48.9,z),r=6.7,axis='x',bevel=1.33))
        casting.append(shoulder^box((50,26,40),(-30,s*66,z)))
        tools.extend(block_feed(s))
    # A cross-drill at the rear check valve meets the pressure gallery.
    tools.append(cyl(2.6,15,(485,63.5,98.3),n=16))
    # Bore the sender seat before relieving the six crank bays. This keeps
    # the fastener pad out of the rod cap sweep without cutting the probe.
    def speed_pad(m):return placed(m,CRANK_SENSOR,(90+CRANK_SENSOR_ANGLE,0,0))
    casting.append(speed_pad(hull(disc(14.35,18,(0,0,-9),bevel=.86,n=32),
                                  disc(8.45,18,(-20,0,-9),bevel=.96,n=24))))
    tools.extend([speed_pad(cyl(10.24,36,(0,0,-16),n=40)),speed_pad(cyl(13.24,23,(0,0,11.5),n=40)),
                  speed_pad(cyl(3.15,15,(-20,0,-6.5),n=18))])
    from passages import return_castings
    walls,drains=return_castings()
    casting.extend(walls)
    tools+=drains+block_drills()+deck_drills(207,27)
    tools+=[cyl(3.1,21,(x,y,-51),n=24 if FULL else 12) for x,y in PAN_HOLES if x>=lo]
    tools+=[cyl(d/2+.13,24,(509.5,y,z),'x',16) for y,z,d,_ in BLOCK_REAR_BOLTS]
    tools+=[cyl(3.16,19,(-46.5,y,z),'x',16) for y,z in CASE_BOLTS]
    tools+=[cyl(SADDLE,L+9,(mid,0,0),'x',JOURNAL_N)]
    for x in XS:
        tools.extend([cyl(B.bore/2,167,(x,0,144.5),n=BORE_N),
                      cyl(3.1,16,(x+18,63.5,79),n=16),
                      cyl(1.9,22,(x+23.25,63.5,82),n=12)])
        casting.append(box((23,18,23),(x+18,63.5,83.5),r=5,bevel=1))
        tools.append(box((24,32,24),(x+20,60,60),r=4))
        # Core clearance inside the ribs for the two rotating rod fasteners.
        for s in [-1,1]:
            casting.append(box((32,14,79),(x,s*92,-19.8),r=7,axis='y',bevel=2.1))
        tools.append(panel([(-96.7,-64),(96.7,-64),(94,-47),(94,0),(87,26),(73,59),
                            (45,75),(-45,75),(-73,59),(-87,26),(-94,0),(-94,-47)],x-11.75,x+11.75,fillet=4))
        # Relief beneath the cylinder skirts stays below the oil galleries.
        for s in [-1,1]:
            tools.append(box((54,23,23),(x,s*45,77),r=7,axis='y',bevel=3))
    # The gallery ports in the end faces close with selected steel plugs.
    for y in [-63.5,63.5]:
        for x in [lo+4,hi-4]:tools.append(cyl(6.05,10,(x,y,91),'x',24))
    base=union(*casting)^box((L,232,E.deck+E.panDrop),(mid,0,(E.deck-E.panDrop)/2))
    return cut(base,*tools)


def oil_jet():
    lug=disc(7,6,(0,0,-3),inner=3.16,n=24)
    feed=disc(3.4,6,(5.25,0,-3),inner=1.27)
    jet=pipe([(5.5,0,-3),(5.5,-7,-4.5),(4,-18,-7),(4,-26,-6),(4,-29,-3.8)],
             1.8,bend=3.8,n=12,inner=1.04)
    return cut(union(lug,feed,jet),cyl(3.16,8,(0,0,-3),n=24),cyl(1.2,4,(5.25,0,-1.4),n=12))


def carrier_parts(a):
    gasket=.54
    thickness=13.9
    x=E.rearX
    x0=x+gasket
    collar='BLK_rearcarrier'
    sub='Rear closure'
    outline=[(-93,-60),(93,-60),(93,-35),(76,-23),(76,17),(60,29),
             (49,64),(32,63),(23,68),(-23,68),(-32,63),(-49,64),(-61,33),
             (-77,20),(-77,-27),(-93,-36)]
    def drills(l):return [cyl(d/2+.28,l+3,(l/2,y,z),'x',16) for y,z,d,_ in BLOCK_REAR_BOLTS]
    body=union(panel(outline,0,thickness-4,fillet=5),
               disc(60.5,thickness,(thickness/2,0,0),'x',n=72),
               box((thickness,178,8),(thickness/2,0,-56),r=2,axis='x'))
    for y,z,d,l in BLOCK_REAR_BOLTS:
        body+=disc(d*.96,thickness,(thickness/2,y,z),'x',bevel=.42)
    body=cut(body,cyl(55.035,18,(7,0,0),'x',96),*drills(thickness))
    seal=lathe([(45.05,3),(45.05,2.4),(46,-1),(46,-5.1),(47,-6),
                (54.7,-6),(55,-5.7),(55,5.7),(54.7,6),(52.6,6),(52.6,-3.8),
                (47.7,-3.8),(47.7,3.7),(46,4.6)],axis='x',n=96)
    steel=cut(panel(outline,0,gasket,fillet=5),cyl(55.4,4,axis='x',n=72),*drills(gasket))
    a.add(collar,'Rear main seal carrier',body,(x0,0,0),'cast',sub,13.12,X,230,
          blocked=['BLK_rearplate'],cat='01-BLK-mounting-parts:1')
    a.add('BLK_reargasket','Rear carrier gasket',steel,(x,0,0),'mls',sub,13.18,X,240,
          blocked=[collar],cat='01-BLK-mounting-parts:2')
    a.add('BLK_rearseal','Rear crankshaft seal',seal,(x0+7.7,0,0),'rubber',sub,13.15,X,120,
          blocked=[collar],unit_id=collar,cat='01-BLK-mounting-parts:5',
          dims={'[K] ID':90,'[K] OD':110,'[K] width':12})
    for i,(y,z,d,l) in enumerate(BLOCK_REAR_BOLTS,1):
        a.screw(f'BLK_carrierbolt_{i}',collar,(x0+thickness,y,z),d,l,X,step=13.09,
                cat='01-BLK-mounting-parts:'+('3' if d==6 else '4'))
    # Formed dust shield, open underneath to allow the oil pan to drop.
    shroud=panel([(-155,-69),(-161,43),(-134,105),(-76,139),(-16,155),(48,143),
                  (100,119),(136,89),(158,39),(155,-69),(98,-54),(95,37),(55,83),
                  (-53,83),(-95,37),(-98,-54)],0,.86,fillet=9)
    shroud=cut(shroud,*(cyl(6.1,4,(0,y,z),'x',16) for y,z in [(-144,0),(144,0),(-112,100),(112,100),(-58,132),(58,132)]),
               *(box((4,52,31),(0,s*91,94),r=12,axis='x') for s in (-1,1)),
               box((4,59,25),(0,0,118),r=12,axis='x'),cyl(32.5,4,(0,-151.12,18.5),'x',48))
    a.add('BLK_rearplate','Flywheel dust shield',shroud,(x+14.65,0,0),'shield',sub,13.02,X,185,
          cat='01-BLK-mounting-parts:7')


def block(a):
    block_id='BLK_block'
    body=crankcase()
    base=a.add(block_id,'Cast-iron cylinder block',body,(MID,0,E.deck),'iron','Crankcase',14.98,NZ,370,
          world=True,paint='block',cat=['01-BLK-engine-block:1','01-BLK-short-engine:1'],
          dims={'[B] bore':B.bore,'[B] spacing':B.pitch,'[C] web':B.pitch-B.bore,'deck above crank':E.deck,
                'deck to rail':E.deck+E.panDrop},note='Closed deck with coolant jackets and drilled main gallery. Casting envelope estimated.')
    a.measures['block_volume_cm3']=round(body.volume()/1000,3)
    m=main_cap()
    for i,x in enumerate(MAIN,1):
        cap=f'BLK_maincap_m{i}'
        a.add(cap,f'Main bearing cap {i}',m,(x,0,0),'iron','Main caps',13.36,NZ,210,
              family='BLK_maincap',cat='01-BLK-engine-block:1',paint='cap',
              note='Exhaust-side identification in BMW TIS.' if i<=5 else 'BMW TIS specifies an unmarked cap here.')
        for s,side in [(-1,'intake'),(1,'exhaust')]:
            a.screw(f'BLK_capbolt_m{i}_{side}',cap,(x,s*CAP_Y,-36),10,80,NZ,
                    title=f'Main bolt {i} · {side}',step=13.28,mat='blackbolt',cat='01-BLK-engine-block:2')
        base.blocks.append(cap)
    nozzle=oil_jet()
    for c,x in enumerate(XS,1):
        name=f'BLK_squirter_c{c}'
        a.add(name,f'Oil spray nozzle · cylinder {c}',nozzle,(x+18,63.5,72),'bronze','Oil jets',14.2,
              NZ,190,family='BLK_squirter',cat='01-BLK-mounting-parts:8')
        a.screw(f'BLK_squirterbolt_c{c}',name,(x+18,63.5,66),6,16,NZ,
                style='socket',step=14.12,cat='01-BLK-mounting-parts:9')
        base.blocks.append(name)
    for k,(x,y) in enumerate(BLOCK_DOWELS,1):
        a.add(f'BLK_dowel_deck_{k}',f'Head locating dowel {k}',master_ring(6.75,5.5,19,n=24),
              (x,y,E.deck),'steel','Deck dowels',14.28,Z,80,family='BLK_dowel_deck',
              cat='01-BLK-engine-block:11',dims={'[K] OD':13.5})
    cup=lathe([(0,-6),(22.12,-6),(22.5,-5.62),(22.5,2),(21.1,2),(21.1,-4.6),(0,-4.6)],
              axis='y',n=56)
    a.add('BLK_coolantplug','Coolant core plug',cup,(182,74,149),'zinc','Gallery closures',
          14.32,Y,110,cat='01-BLK-engine-block:12',dims={'[K] diameter':45})
    for key,xx,axis in [('front',-51,NX),('rear',516,X)]:
        for n,y in enumerate((-63.5,63.5),1):
            a.add(f'BLK_oilplug_{key}_{n}',f'{key.title()} oilway plug {n}',master_ring(6,0,8,n=24),
                  (xx,y,91),'steel','Gallery closures',14.4,axis,115,rot=ORIENT[axis],family='BLK_oilplug',
                  cat='01-BLK-engine-block:5',dims={'[K] OD':12})
    a.add('BLK_drain','M14 × 1.5 block drain',master_bolt(14,13,'hex'),(364,77.5,118),'zinc',
          'Gallery closures',14.51,Y,120,rot=ORIENT[Y],cat='01-BLK-engine-block:9',
          dims={'[K] diameter':14,'[K] pitch':1.5})
    a.add('BLK_drainwasher','Block drain crush washer',master_ring(10,7.08,1.5),
          (364,76.75,118),'machined','Gallery closures',14.55,Y,105,rot=ORIENT[Y],
          blocked=['BLK_drain'],cat='01-BLK-engine-block:10',dims={'[K] ID':14,'[K] OD':20})
    a.add('BLK_pressurevalve','Oil pressure valve · 1 bar',master_bolt(15,17,'socket'),(485,79,105),
          'zinc','Gallery closures',14.62,Y,105,rot=ORIENT[Y],cat='01-BLK-mounting-parts:10')
    carrier_parts(a)


def construct(a):
    block(a)
    shaft(a)
    rod_set(a)
