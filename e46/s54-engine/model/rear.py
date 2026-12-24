"""Manual transmission interface for the US E46 M3, in crank coordinates.
LuK DMF050 sets the rear register, bolt circles and machined faces. Internal
spring dimensions and undimensioned ribs are a sectional interpretation.
"""
from assembly import *
from interfaces import *
from hardware import machine
from math import atan

CRANK={'kind':'crank'}
N=192 if FULL else 96
F=FLYWHEEL_FACE
FRICTION=F+40.4
PAD=FRICTION+8.95
GEAR=FRICTION-38.7
RING_TEETH=113
PINS=list(clock_points(130,3,20))
COVER=list(clock_points(130,6,-10))
FW='12-REA-flywheel:'
CL='12-REA-clutch:'
BR='12-REA-engine-mounts:'
S='12-ELE-starter:'
PRIMARY='REA_flywheel'
SECONDARY='REA_secondary'
FACINGS='REA_clutch'
SHELL='REA_pressurecover'

def turn_part(m,deg):
    return m.rotate((deg,0,0))

def sweep_x(ro,ri,x0,x1,start,span):
    return ring(ro,ri,x1-x0,((x1+x0)/2,0,0),'x',
                N*2,span,start+90)

def gear(count,root,outside,inside,width):
    """Continuous rim and involute flanks, with a short entry chamfer.
    Gear is in the YZ plane. Pitch module is inferred from the tip radius."""
    step=2*pi/count
    pitch=outside*count/(count+2)
    pa=radians(20)
    base=pitch*cos(pa)
    def flank(r):
        t=sqrt(max(0.,(r/base)**2-1))
        return step*.25+sin(pa)/cos(pa)-pa-(t-atan(t))
    pts=[]
    for i in range(count):
        a=i*step
        shape=[(root,-.49*step),(root,-.37*step)]
        shape.extend((r,-flank(r)) for r in np.linspace(max(root+.27,base),outside,6 if FULL else 3))
        for r,t in shape+[(r,-t) for r,t in shape[::-1]]:
            pts.append((r*cos(a+t),r*sin(a+t)))
    outer=panel(pts,0,width)
    cutter=disc(outside,width,(width/2,0,0),'x',bevel=.46,inner=inside,n=max(count*4,48))
    return outer^cutter

def curved_spring(start,end,radius,turns):
    t=np.linspace(0.,1.,turns*(20 if FULL else 11)+1)
    path=[]
    for u in t:
        angle=radians(start+(end-start)*u)
        r=radius+6.12*cos(2*pi*turns*u)
        path.append((554+6.12*sin(2*pi*turns*u),r*cos(angle),r*sin(angle)))
    return pipe(path,1.72,n=8 if FULL else 5)

def flywheel(a):
    sub='Dual-mass flywheel'
    plate=lathe([(21,F),(44.6,F),(49,F+2.4),(56,F+2.4),(59,540.6),(93,540.6),
        (96,F+1.7),(129,F+1.7),(130,F+2.65),(130,547),(134.4,548.9),
        (135.4,550),(135.4,561.9),(134.4,562.9),(119,562.9),
        (117.9,560.9),(117.9,545.8),(116.6,544.5),(95.6,544.5),
        (94.5,545.6),(94.5,561),(92.25,561),(92.25,551),(84,551),
        (83.5,550.5),(51,550.5),(49.85,552),(49.85,564.6),(48.45,566),
        (21.6,566),(21,565.4)],axis='x',n=N*2)
    primary_stops=[sweep_x(119,94,544,561,ang-3,6) for ang in (0,180)]
    cutouts=[cyl(6.25,32,(551,y,z),'x',32) for y,z in FLYWHEEL_HOLES]
    dy,dz=FLYWHEEL_HOLES[0]
    cutouts.append(cyl(7.30,9,(539.5,dy,dz),'x',36))
    for y,z in clock_points(67,6,26):
        cutouts+= [disc(8.2,7,(540.6,y,z),'x',.56),cyl(5.3,21,(545,y,z),'x')]
    for angle in (0,180):
        cutouts+=[sweep_x(108,85,536.8,541.8,angle+16,148)]
    for y,z in clock_points(36.8,2):
        cutouts+=[cyl(4.1,32,(551,y,z),'x')]
    plate=cut(union(plate,*primary_stops),*cutouts)
    a.add(PRIMARY,'Dual-mass flywheel · crank flange',plate,(F,0,0),'steel',sub,9.22,X,275,
          motion=CRANK,cat=FW+'1',world=True,paint='edge',
          note='LuK DMF050 mounting data. Interior section and stops are provisional.',
          dims={'crank PCD':72,'pilot':42,'crank bolt bore':12.5,'hole count':8})
    for i,(y,z) in enumerate(clock_points(36.8,2),1):
        a.add(f'REA_flywheelpin_{i}','Drive flange pin',disc(4,29.9,axis='x'),
              (551,y,z),'zinc',sub,9.24,X,112,unit_id=PRIMARY,motion=CRANK,cat=FW+'1',
              family='REA_flywheelpin',blocked=[PRIMARY])
    for i,(y,z) in enumerate(FLYWHEEL_HOLES,1):
        a.screw(f'REA_flywheelbolt_{i}',PRIMARY,(566,y,z),12,50,X,step=9.20,
                title='Flywheel bolt · M12 × 1.5 × 50',motion=CRANK,cat=FW+'4',
                mat='blackbolt',head=7.45)
    a.add('REA_flywheeldowel','Hollow crank register dowel',disc(7.25,15.5,axis='x',
          inner=6.27,bevel=.21,n=36),(536,dy,dz),'steel',sub,9.26,X,132,
          motion=CRANK,cat=FW+'3',blocked=[PRIMARY],dims={'[K] OD':14.5})
    race=lathe([(7.5,0),(9.7,0),(10.1,.4),(10.1,1),(13.6,1),(13.6,.3),(13.9,0),
                (15.6,0),(16,.4),(16,9.6),(15.6,10),(13.9,10),(13.6,9.7),(13.6,9),
                (10.1,9),(10.1,9.6),(9.7,10),(7.5,10)],axis='x',n=48 if FULL else 32)
    a.add('REA_pilotbearing','Input shaft pilot bearing',race,(530,0,0),'journal',sub,
          9.28,X,162,motion=CRANK,cat=FW+'5',blocked=[PRIMARY],paint='pilot',
          dims={'[K] bore':15,'[K] OD':32,'[K] width':10})
    ring_mesh=gear(RING_TEETH,137.82,143.51,129.9,9)-cyl(130,11,(4.5,0,0),'x',N*2)
    a.add('REA_ringgear','Starter ring gear · 113 teeth',ring_mesh,(GEAR,0,0),'blackbolt',
          sub,9.29,NX,160,cat=FW+'1',motion=CRANK,unit_id=PRIMARY,blocked=[PRIMARY],
          dims={'OD':287.02,'bore':260,'thickness':9,'teeth':113})
    # Tangential torsion coupling. Each spring lies between adjacent dogs.
    spring=curved_spring(5,169,106.2,30)
    for i in range(2):
        a.add(f'REA_arcspring_{i+1}','Curved torsion spring',spring,xyz,'spring',sub,
              9.32,X,142,cat=FW+'1',motion=CRANK,rot=(180*i,0,0),family='REA_arcspring',
              unit_id=PRIMARY,blocked=[PRIMARY],flex=True,
              note='Internal spring rate, winding and travel unmeasured. No simulated torsional deflection.')
    ring_seal=disc(53.5,12,(558,0,0),'x',inner=49.94,n=N)
    a.add('REA_flywheelbearing','Flywheel support bearing',ring_seal,(552,0,0),'blackbolt',
          sub,9.33,X,142,cat=FW+'1',motion=CRANK,world=True,unit_id=PRIMARY,blocked=[PRIMARY])
    drive=lathe([(53.6,552.4),(86.4,552.4),(90.4,555.5),(90.4,562.35),
                 (105,562.35),(105,563.35),(138,563.35),(139.5,565),
                 (139.5,584.15),(138.3,PAD),(123.5,PAD),(122.5,584.35),
                 (122.5,577.4),(121.5,576.4),(120.5,576.4),
                 (74,576.4),(72.5,574.9),(72.5,571),(71.5,570),
                 (56,570),(53.6,568.45)],axis='x',n=N*2)
    for angle in (0,180):
        drive+=sweep_x(116.9,99.1,546,563,angle+171,4.8)
    dcut=[cyl(4.175,18,(577.6,y,z),'x',24) for y,z in COVER]
    dcut+=[cyl(5.085,15,(581,y,z),'x',28) for y,z in PINS]
    for angle in (80,200,320):
        drive+=sweep_x(143.5,137,566,579.5,angle-7,14)
        dcut.append(sweep_x(146,122,581,589,angle-8,16))
    for i,(y,z) in enumerate(clock_points(64.8,6,26),1):
        dcut+=[cyl(5.8,9,(569,y,z),'x',20),cyl(3,23,(561,y,z),'x',16),
               sweep_x(72.8,63,551,578,-16+60*(i-1),27.8)]
        plug=union(disc(5.5,2,(1,0,0),'x',.3,n=20),disc(2.9,12.2,(-6,0,0),'x',.2,n=16))
        a.add(f'REA_flywheelrivet_{i}','Secondary plate rivet',plug,(564.5,y,z),'steel',
              sub,9.34,X,92,cat=FW+'1',motion=CRANK,unit_id=PRIMARY,blocked=[PRIMARY],family='REA_flywheelrivet')
    a.add(SECONDARY,'Flywheel · clutch face and drive dogs',cut(drive,*dcut),
          (FRICTION,0,0),'iron',sub,9.31,X,172,cat=FW+'1',motion=CRANK,unit_id=PRIMARY,
          world=True,paint='dmf',blocked=[PRIMARY],
          dims={'friction diameters':[148,241],'friction to crank':40.4,'to ring gear':38.7,
                'cover PCD':260,'dowel PCD':260,'cup depth':-8.95,'overall OD':287,'installed depth to pins':61.5})
    locating=disc(5,23,axis='x',bevel=.65,n=28)
    for i,(y,z) in enumerate(PINS,1):
        a.add(f'REA_coverpin_{i}','Pressure plate dowel',locating,(586,y,z),'steel',sub,
              9.35,X,105,cat=FW+'2',motion=CRANK,unit_id=PRIMARY,family='REA_coverpin',
              blocked=[PRIMARY],dims={'[K] OD':10,'[K] length':23})
    a.parts['ROT_crankshaft'].blocks.extend([PRIMARY,'REA_flywheeldowel','REA_pilotbearing'])
    a.parts['BLK_rearplate'].blocks.append(PRIMARY)
    for key,feature,value in [
      ('ROT_crankshaft','flywheel PCD',72),(PRIMARY,'bore, bolt clearance',[42,12.5]),
      (SECONDARY,'friction surface ID, OD',[148,241]),(SECONDARY,'crank face to friction face',40.4),
      (SECONDARY,'signed cup depth, thickness, OD',[-8.95,61.5,287]),
      (SECONDARY,'dowel, pressure plate PCD',[260,260]),
      ('REA_ringgear','teeth, width, major and mounting diameters, offset to friction face',[113,9,287.02,260,38.7])]:
        a.log(key,feature,value,'LuK DMF050 product dimensions via CARiD and Wrench Monkey','exact')
    a.log('ROT_crankshaft','rear register OD, projection',[41.95,5],'Fit to the 42 mm LuK pilot bore. Running gap unconfirmed')
    a.log(SECONDARY,'friction face to cover mounting lip',8.95,'Interpretation of LuK negative cup depth and product photographs')


def friction_plate(a):
    """Rigid 10-spline organic clutch used with the damped flywheel."""
    sub='Driven disc'
    x=FRICTION+4.3
    d=lathe([(20,578.4),(26,578.4),(27.8,579.3),(77,579.3),
       (78.6,580),(118.8,580),(118.8,581.4),(78.6,581.4),(77,582.1),
       (27.8,582.1),(26,583),(20,583)],axis='x',n=N)
    d=cut(d,*(cyl(10.6,8,(x,y,z),'x',20) for y,z in clock_points(51.5,10,18)))
    rivets=list(clock_points(97,20,4.5))
    d=cut(d,*(cyl(2.31,8,(x,y,z),'x',16) for y,z in rivets),
          *(cyl(3.5,8,(x,y,z),'x',12) for y,z in clock_points(68,10)),
          *(sweep_x(130,79,x-3,x+3,12+18*i,.9) for i in range(20)))
    a.add(FACINGS,'Clutch disc · sprung carrier leaves',d,(x,0,0),'steel',sub,9.15,X,255,
          cat=CL+'2',world=True,motion=CRANK,blocked=[SHELL],dims={'[K] diameter':240})
    broach=[]
    for i in range(10):
        for r,k in [(14,-17.8),(14,-8.95),(17.5,-7.8),(17.5,7.8),(14,8.95),(14,17.8)]:
            t=radians(k+i*36)
            broach.append((r*cos(t),r*sin(t)))
    boss=lathe([(12.8,567),(18.6,567),(19.96,568.4),(19.96,583),
       (26,583),(26.8,583.8),(26.8,585.2),(23,585.2),(21,587.2),
       (21,592.1),(20,592.1),(20,595.4),(18.3,597),(12.8,597)],axis='x',n=N)
    boss-=panel(broach,566,598)
    a.add('REA_clutchhub','Ten-spline driven hub',boss,(x,0,0),'zinc',sub,9.16,X,138,
          motion=CRANK,cat=CL+'2',unit_id=FACINGS,world=True,blocked=[FACINGS],
          dims={'spline root, major and count':[28,35,10]})
    for i,(side,x0) in enumerate([('flywheel',FRICTION),('plate',581.4)]):
        face=disc(120,3.6,(x0+1.8,0,0),'x',.3,inner=79.2,n=N*2)
        tools=[]
        for j,(y,z) in enumerate(rivets):
            tools += [cyl(2.3,6,(x0+1.8,y,z),'x',16),
                      cyl(4.55,3.5,(x0+(.95 if i==0 else 2.65),y,z),'x',14),
                      turn_part(box((2.7,48,1.6),(x0+(.79 if not i else 2.81),99,0),
                           r=.45,axis='y').rotate((5 if i else -5,0,0)),18*j+8.5 if i else 18*j+17.5)]
        face=cut(face,*tools)
        a.add('REA_facing_'+side,'Organic facing · '+side,face,(x0,0,0),'friction',sub,
              9.17,X if i else NX,128,cat=CL+'2',motion=CRANK,blocked=[FACINGS],
              unit_id=FACINGS,world=True,flex=True,dims={'[K] OD':240})
    rivet=lathe([(1,-2.85),(3.32,-2.85),(3.72,-2.42),(3.72,-1.6),(2.17,-1.6),
                 (2.17,1.6),(3.7,1.6),(3.7,2.52),(3.38,2.85),(1,2.85)],axis='x',n=12)
    for i,(y,z) in enumerate(rivets,1):
        a.add(f'REA_facingrivet_{i}','Hollow friction rivet',rivet,(x,y,z),'bronze',
              sub,9.18,X,62,cat=CL+'2',motion=CRANK,unit_id=FACINGS,blocked=[FACINGS],
              family='REA_facingrivet')
    a.log('REA_clutchhub','hub profile, spline count',[28,35,10],
          'SACHS E46 M3 application 28 x 35-10N, tooth flank form estimated')
    a.parts[PRIMARY].blocks.append(FACINGS)
    for i in range(1,9):a.parts[f'REA_flywheelbolt_{i}'].blocks.append(FACINGS)

def pressure(a):
    sub='Self-adjusting pressure plate'
    holes=[*COVER,*PINS]
    skin=lathe([(124,PAD),(139.2,PAD),(139.2,PAD+2.6),(126.6,PAD+2.6),
          (124,590.4),(124,599.2),(119.5,611.4),(115.5,614.2),
          (64.8,614.2),(63.8,612.8),(65,611),(115.2,611),(117,609.2),
          (121,598.3),(121,589.1)],axis='x',n=N*2)
    for y,z in holes:
        skin+=disc(9.65,3.2,(PAD+1.6,y,z),'x',.4,n=18)
    cutouts=[cyl(8.7,32,(PAD+19,y,z),'x',20) for y,z in holes]
    cutouts.extend(cyl(4.31 if j<6 else 5.17,6,(PAD+1.6,y,z),'x',24)
                   for j,(y,z) in enumerate(holes))
    for j in range(18):
        a0=20*j+1
        cutouts.extend([sweep_x(131,92,605.5,616,a0-1.45,2.9),
                        sweep_x(140,120,590,596,a0-3.1,6.2)])
    for j in range(3):
        for a0 in [j*120+72]:
            cutouts+=[sweep_x(97.5,76.8,608,618,a0-12,24),
                      sweep_x(149,119,584,608,a0-8,16)]
            for y,z in clock_points(134,1,a0-16):
                cutouts+=[cyl(3.7,8,(587,y,z),'x',16)]
    skin=cut(skin,*cutouts)
    a.add(SHELL,'Clutch cover · stamped carrier',skin,(PAD,0,0),'zinc',sub,9.04,X,213,
          motion=CRANK,cat=CL+'1',world=True,paint='clutch_cover',
          note='Manual self-adjusting clutch. Spring supports and compensation mechanism are schematic.')
    for i,(y,z) in enumerate(COVER,1):
        a.screw(f'REA_pressurebolt_{i}',SHELL,(PAD+3.2,y,z),8,18,X,style='socket',step=9.02,
                title='Pressure plate screw · M8 × 18',motion=CRANK,cat=CL+'4',mat='blackbolt')
    casting=lathe([(75,585),(119,585),(120,586),(120,594.5),(118.5,596),
        (91,596),(87.5,598.2),(86,600.75),(82,600.75),(80.5,599),
        (74,599),(74,586)],axis='x',n=N)
    for i in range(3):
        casting+=sweep_x(130.5,116,589,594,120*i+66,11.4)
    casting=cut(casting,*(sweep_x(122,96,593.2,598,20*i+2,12) for i in range(18)))
    a.add('REA_pressureplate','Machined clutch pressure ring',casting,(585,0,0),'iron',sub,
          9.08,X,138,cat=CL+'1',motion=CRANK,unit_id=SHELL,blocked=[SHELL],world=True,
          paint='edge',dims={'[K] clutch diameter':240})
    # The clutch diaphragm acts as a disc spring. The rounded ends of all 18
    # separation slots leave the outside annulus continuous.
    diaphragm=lathe([(23,612),(28,611.45),(60,603.15),(73,601.5),(84,600.75),
                     (89,600.75),(89,603.4),(84,603.4),(73,604.15),(61,605.8),
                     (29,614.1),(24,614.85),(23,614.07)],axis='x',n=N*2)
    tools=[]
    for i,(y,z) in enumerate(clock_points(57.6,18,10)):
        tools+=[cyl(3.72,20,(608,y,z),'x',14),sweep_x(58,18,600,617,8.18+20*i,3.64)]
    diaphragm=cut(diaphragm,*tools)
    a.add('REA_diaphragm','Diaphragm spring · 18 release fingers',diaphragm,(612,0,0),
          'spring',sub,9.09,X,143,motion=CRANK,unit_id=SHELL,cat=CL+'1',blocked=[SHELL],
          world=True,flex=True)
    contact=lathe([(66,605.31),(66.6,605.06),(69.85,605.06),(71,606.06),
                   (71,611),(66,611)],axis='x',n=N)
    a.add('REA_adjuster','Clutch wear compensation ring',contact,(611,0,0),'steel',sub,
           9.10,X,104,cat=CL+'1',unit_id=SHELL,motion=CRANK,world=True,blocked=[SHELL])
    for i in range(3):
        theta=120*i+72
        strap=sweep_x(129,124.8,594,595.45,theta-4,8.4)
        tab=sweep_x(127.8,123.3,595.1,599,theta-5.5,8.2)
        link=sweep_x(125.9,124.05,598.6,599.1,theta-10.9,11.6)
        a.add(f'REA_returnstrap_{i+1}','Tangential drive strap',union(strap,tab,link),
              (594,0,0),'spring',sub,9.11,X,108,cat=CL+'1',unit_id=SHELL,motion=CRANK,
              world=True,blocked=[SHELL],family='REA_returnstrap')
    spring=coil(3.26,.79,27.1,10,segments=15 if FULL else 8)
    for i in range(3):
        theta=radians(120*i+72)
        t=(0,-sin(theta),cos(theta))
        p=tuple(v((609,86*cos(theta),86*sin(theta)))-13.6*v(t))
        a.add(f'REA_adjustspring_{i+1}','Clutch compensator spring',along(spring,t),p,'bronze',
              sub,9.12,X,86,motion=CRANK,unit_id=SHELL,cat=CL+'1',blocked=[SHELL],flex=True,
              family='REA_adjustspring')
        guide=union(cyl(1.7,32,(0,0,13.7),n=12),
                    *(box((6,8,2),(2,0,z),r=.85) for z in [-1.28,28.52]),
                    *(box((3,7.5,5),(.5,0,z),r=.68) for z in [-4,31.24]))
        a.add(f'REA_adjustguide_{i+1}','Compensator support',along(guide,t),p,'zinc',sub,
              9.13,X,80,motion=CRANK,unit_id=SHELL,cat=CL+'1',blocked=[SHELL],
              family='REA_adjustguide')

def clutch(a):
    pressure(a)
    friction_plate(a)


# Starter axis from a common inferred pitch (113/9). Neither pitch nor the
# angular station on the bellhousing was independently measured.
START_R=143.51*(113+9)/(113+2)
START_Z=18.5
START_Y=-sqrt(START_R**2-START_Z**2)
START_P=(520.,START_Y,START_Z)
MOUNT_ANGLE=82.5
START_BOLTS=list(clock_points(52.5,2,MOUNT_ANGLE))
TERMINAL=(363,START_Y-62,START_Z+13)
def starter(a):
    sub='Starter motor'
    motor='ELE_starter'
    switch='ELE_solenoid'
    center=v(START_P)
    bearing=disc(14,7,(-179.5,0,0),'x',1.6,n=28)
    bell=lathe([(0,-176),(26,-176),(32,-174.5),(34,-171.5),(35,-169),
        (35,-145),(36.4,-145),(37,-144.4),(37,-53.8),(36.3,-53),
        (36.3,-42),(36.9,-41.2),(36.9,-28),(34.1,-22.6),(33.8,-7.7),
        (38,-7.7),(38,0),(29.75,0),(26,5.85),(16,5.85),(15,4.85),
        (15,-6),(7.1,-6),(7.22,-28),(0,-28)],axis='x',n=56)
    bell+=bearing
    bell+=disc(8.6,9,(-179.75,0,0),'x',.8,n=20)
    for alpha in [22,67,112,157,202,247,292,337]:
        bell+=turn_part(box((40.8,5.8,3.5),(-22.2,35.1,0),r=1.35,axis='x',bevel=.72),alpha)
    bell+=hull(*(disc(8.4,4,(-176,y,z),'x',.71,n=20)
                  for y,z in [(0,-26),(0,26),(19,0),(-19,0)]))
    for y,z in clock_points(24,2,90):
        bell+=disc(4.4,2,(-178.8,y,z),'x',.28,n=6)
        bell-=cyl(2.45,6,(-180,y,z),'x',6)
    # Cast arm joins the solenoid to the reduction housing.
    bell+=hull(disc(25.15,20,(-44,-62,0),'x',1.2,n=30),
               disc(31.4,33,(-37,-8,0),'x',1.3,n=32))
    for y,z in START_BOLTS:
        ear=disc(11.72,31,(-15.5,y,z),'x',1.32,n=24)
        bell+=hull(ear,disc(19,22,(-11,y*.29,z*.29),'x',.72,n=22))
    bell=cut(bell,*(cyl(5.23,65,(-22,y,z),'x',22) for y,z in START_BOLTS))
    bell=cut(bell,cyl(15,19,(2.55,0,0),'x',36),cyl(7.22,32,(-12,0,0),'x',24))
    # The nose stops just in front of the gear plane with the pinion withdrawn.
    a.add(motor,'Starter motor · 1.3 kW',bell,START_P,'cast',sub,2.86,NX,56,
          cat=S+'1',paint='starter',note='Starter shown retracted. Transmission and its casting are excluded.',
          dims={'flange OD':76,'threaded bolt spacing':105,'body to pinion length':205})
    # Starter flanges bridge the left rear wall. The engine is on a stand,
    # so the two screws are shown seated against the sheet-metal back plate.
    collar=disc(38,13.9,(7,0,0),'x',1.2,inner=30.3,n=56)
    sleeve=union(collar,sweep_x(32.1,26.4,12.5,16.7,104,152))
    # The two bosses are integral with a curved extension of the crankcase.
    # They support the fasteners at the sides of the 76 mm register.
    extension=[]
    for y,z in START_BOLTS:
        extension.extend([hull(disc(12.5,14.65,(527.325,START_Y+y,START_Z+z),'x',.45,n=24),
                              disc(12,14.65,(527.325,-93 if z>0 else -107,START_Z+z*.76),'x',.45,n=24)),
                          hull(disc(9.8,12,(519,-93 if z>0 else -107,START_Z+z*.76),'x',.6,n=24),
                               disc(10.6,10,(514,-80 if z>0 else -95,61 if z>0 else -17),'x',.6,n=24))])
    machine(a,'BLK_block',extension,[
        *(cyl(5.3,35,(520,START_Y+y,START_Z+z),'x',24) for y,z in START_BOLTS),
        cyl(38.3,42,(514,START_Y,START_Z),'x',48)])
    shims=[hull(disc(13,.86,(535.08,START_Y+y,START_Z+z),'x',.2,n=28),
                disc(20,.86,(535.08,-123,START_Z+z*.73),'x',.22,n=28)) for y,z in START_BOLTS]
    machine(a,'BLK_rearplate',shims,[
        *(cyl(5.35,4,(535,START_Y+y,START_Z+z),'x',24) for y,z in START_BOLTS),
        cyl(32.5,5,(535,START_Y,START_Z),'x',48)])
    a.add('ELE_starternose','Starter locating nose',sleeve,START_P,'cast',sub,2.87,NX,65,
          cat=S+'1',unit_id=motor,blocked=[motor])
    pinion=gear(9,9.,13.64,6.9,9.65).translate((6.95,0,0))
    pinion+=disc(6.95,47.5,(-3,0,0),'x',.32,n=28)
    pinion+=disc(8.3,2,(17.8,0,0),'x',.31,n=22)
    pinion+=disc(8.0,1.4,(10.5,0,0),'x',.21,n=22)
    a.add('ELE_pinion','Starter pinion · 9 teeth',pinion,START_P,'steel',sub,2.88,NX,93,
          cat=S+'1',unit_id=motor,blocked=[motor],
          note='Entry chamfer, root circle and pinion module estimated to match the LuK ring.')
    relay=lathe([(0,-104),(18.9,-104),(19.9,-103),(19.9,-88),(21.52,-87.3),
        (22.5,-85.5),(22.5,-3.4),(24.55,-2.6),(24.55,0),(0,0)],axis='x',n=36)
    for j in [-13,13]:
        relay+=disc(6.14,6,(-106.1,0,j),'x',.51,n=16)
        relay+=disc(4,18,(-116,0,j),'x',.25,n=16)
    relay+=box((8.6,7.6,4.1),(-107,-12,0),r=1,axis='x')
    a.add(switch,'Starter solenoid',relay,(466,START_Y-62,START_Z),'zinc',sub,2.84,NX,
          157,cat=S+'2',paint='relay')
    for j,z in enumerate((-13,13),1):
        a.add(f'ELE_starterterminal_{j}','Terminal nut · M8',nut(8),
              (355.6,START_Y-62,START_Z+z),'copper',sub,2.811,NX,70,rot=ORIENT[NX],
              cat=S+'2',family='ELE_starterterminal')
    for j,(y,z) in enumerate(START_BOLTS,1):
        a.screw(f'ELE_starterbolt_{j}',motor,(535.51,START_Y+y,START_Z+z),10,65,X,
            step=2.832,style='torx',mat='zinc',cat=S+'3',title='Starter bolt · M10 × 65')
    a.parts[motor].blocks.append(switch)
    a.parts['BLK_rearplate'].blocks.append(motor)
    a.log(motor,'flange diameter, mounting centers, total length, teeth',[76,105,205,9],
          'Valeo 438094 S54 replacement, JAE Auto Electrical dimensions. Mount orientation provisional')


MOUNT_FEET={-1:(153.,-254.,-41.),1:(176.,248.,-43.)}
FACES=109.2

@lru_cache(None)
def rubber_foot():
    """Single bonded insulator with captive end studs."""
    return lathe([(0,-95),(4.5,-95),(5,-94.55),(5,-71),(48.5,-71),(49.3,-70.3),
           (49.3,-69.1),(50.5,-68.8),(51.5,-67.9),(51.5,-61.5),(50.55,-60.5),
           (49.85,-60.5),(49.85,-57),(48.9,-56.1),(47.6,-56.1),(47.6,-54.4),
           (50.5,-54.4),(50.5,-51.8),(49.5,-51.3),(46.9,-51.3),(44.2,-47),
           (43.3,-41),(42.8,-29),(39.5,-23),(36.2,-20),(35.6,-17),
           (36,-16),(37.5,-16),(37.5,-14.6),(35,-13),(35,-8),(33.4,-6.25),
           (25.5,-5.2),(20.4,-2.6),(19,-1.7),(19,0),(5,0),(5,24.6),(4.6,25),(0,25)],n=N)

def mounts(a):
    for side,label in [(-1,'left'),(1,'right')]:
        sign=Y if side>0 else NY
        sub='Engine support · '+label
        foot='REA_mount_'+label
        arm='REA_bracket_'+label
        x,y,z=MOUNT_FEET[side]
        hs=[(px,pz) for px,py,pz in MOUNT_HOLES if py*side>0]
        # Four open recesses in the vertical mating face. The rear frame,
        # upper and lower flanges are tied together by two tapered ribs.
        base=box((112,10,79),(182,side*(FACES+5),7.5),r=10,axis='y',bevel=1.2)
        for hx in [159.25,204.75]:
            for hz in [-7.25,22.25]:
                base-=box((39,6.4,24),(hx,side*(FACES+1.35),hz),r=4.15,axis='y',bevel=1.8)
        shapes=[base]
        drill=[]
        for i,(hx,hz) in enumerate(hs,1):
            long=side>0 and hz<0
            thickness=19 if long else 10
            shapes.append(disc(10.9,thickness,(hx,side*(FACES+thickness/2),hz),'y',.76,n=24))
            drill.extend([cyl(4.27,thickness+4,(hx,side*(FACES+thickness/2),hz),'y',20),
                          cyl(8.2,87,(hx,side*(FACES+thickness+43.5),hz),'y',20)])
            a.screw(f'REA_armbolt_{label}_{i}',arm,(hx,side*(FACES+thickness),hz),
                  8,35 if long else 26,sign,step=1.833,sub=sub,cat=BR+('10' if long else '3'))
        y0=side*(FACES+9)
        foot_pad=disc(26,10,(x,y,z+5),bevel=1.8,n=36)
        shapes.extend([foot_pad,disc(12,11,(x,y,z+5.5),bevel=1.2,n=28)])
        # Keep the arm inboard of the oil level tube and clear of the
        # pressure accumulator by tapering both rails toward the foot.
        xL,xR=(142,192) if side<0 else (151,217)
        xa,xb=(x-13,x+13)
        for inner,outer in [(xL,xa),(xR,xb)]:
            shapes.extend([
             hull(box((7,6.5,64),(inner,y0,7),r=2.8),
                  box((7,9,8),(outer,y-side*6,z+5),r=2.8)),
             hull(disc(6.9,5,(inner,y0,38),bevel=.86,n=16),
                  disc(6.4,5,(outer,y-side*8,z+8),bevel=.84,n=16)),
             hull(disc(5.7,5,(inner,y0,-23.2),bevel=.97,n=16),
                  disc(6,5,(outer,y-side*5,z+3),bevel=.76,n=16))])
        shapes+=[hull(box((xR-xL+3,6,4),((xL+xR)/2,y0,22),r=2),
                      box((27,14,4),(x,y-side*17,z+5),r=3.8))]
        drill.append(cyl(5.36,55,(x,y,z+19),n=26))
        drill.append(cyl(10.77,57,(x,y,z+11+28.5),n=28))
        bracket=cut(union(*shapes),*drill)
        a.add(arm,'Cast engine arm · '+label,bracket,(182,FACES*side,7.5),'cast',sub,1.881,
              sign,254,cat=BR+('1' if side<0 else '2'),world=True,blocked=[foot])
        footz=z-(1.2 if side>0 else 0)
        a.add(foot,'Bonded mount · '+label,rubber_foot(),(x,y,footz),'rubber',sub,
              1.79,NZ,193,cat=BR+'4',family='REA_mount',paint='insulator',
              dims={'stud diameter':10,'overall length':120,'major diameter':103,'body height':71})
        for j,az,d in [(1,z+11,Z),(2,footz-71,NZ)]:
            name=f'REA_mountnut_{label}_{j}'
            a.add(name,'Flange nut · M10',nut(10),(x,y,az),'zinc',sub,
                  1.744,d,83,rot=ORIENT[d],cat=BR+'5',family='REA_mountnut')
            a.parts[foot].fasteners.append(name)
        if side>0:
            # Formed skirt with a rolled-down edge over the hot side.
            hood=lathe([(5.45,0),(28,0),(38,-4),(53,-15),(56,-28),(56,-41),
               (54.8,-41),(54.8,-28),(52,-15.7),(37.4,-5),(27.8,-1.2),(5.45,-1.2)],
               (x,y,z),n=60)
            hood-=box((77,93,76),(x-12,y-65,z-32),r=13,axis='z')
            a.add('REA_mountshield','Heat shield · rubber insulator',hood,(x,y,z),'shield',sub,
                  1.803,NZ,158,world=True,cat=BR+'6',blocked=[foot])
            a.parts[arm].blocks.append('REA_mountshield')
            seats=[(145,10,204),(192,-15.4,191.5)]
            wings=[disc(7.2,223.2-x0,((x0+223.2)/2,yy,zz),'x',.48,n=20) for yy,zz,x0 in seats]
            machine(a,arm,wings,[cyl(3.2,15,(217.5,yy,zz),'x',20) for yy,zz,_ in seats])
            cheek=panel([(133.55,-24),(149,-24),(215,-35),(242,-35),(248,-27),
                         (219,-22),(145,23),(133.55,25)],223.2,224.4,axis='x',fillet=3.1)
            for yy,zz,_ in seats:
                cheek-=cyl(3.34,4,(224,yy,zz),'x',16)
            cheek+=panel([(139,-22),(151,-22),(215,-32),(230,-32),(230,-30.8),
                          (215,-30.8),(151,-20.8),(139,-20.8)],224,228,axis='x')
            a.add('REA_armshield','Heat shield · right engine arm',cheek,(223.2,145,10),'shield',sub,
                  1.821,Y,184,cat=BR+'7',world=True)
            for j,(yy,zz,_) in enumerate(seats,1):
                a.screw(f'REA_shieldbolt_{j}','REA_armshield',(224.4,yy,zz),6,12,X,step=1.805,
                        title='Support heat shield screw',note='Provisional M6 captive fixing')
            a.parts[arm].blocks.append('REA_armshield')
        else:
            clip=ring(7.65,6.51,10,axis='x',arc=284,angle=142)
            clip+=box((10,1.96,14),(0,7,-4),r=.87,axis='y')
            clip+=box((10,7,1.5),(0,10,-10),r=.69)
            a.add('REA_cableclip','Mount cable clip',clip,(159,-132.7,46.5),'plastic',
                  sub,1.69,NY,122,cat=BR+'9',flex=True)
            a.parts[arm].blocks.append('REA_cableclip')
        a.parts['BLK_block'].blocks.append(arm)
    a.log('REA_mount','stud thread, length, OD, height',[10,120,103,71],
          'Replacement mount envelope for 11812228298. Both bracket reach and stud lengths are preliminary')


def eyes(a):
    sub='Lifting attachments'
    for front,tag in [(True,'front'),(False,'rear')]:
        key='REA_lifteye_'+tag
        x,z=(-71.5,349) if front else (515,350)
        holes=[(-95,289),(-54,290)] if front else [(509,282),(509,310)]
        seat_y=-130 if front else -116
        flange=hull(disc(15.6,4,(x,seat_y-2,z),'y',.71,n=32),
                    *(disc(9.35,4,(px,seat_y-2,pz),'y',.41,n=20) for px,pz in holes))
        flange-=cyl(9.43,7,(x,seat_y-2,z),'y',32)
        bosses=[]
        for i,(px,pz) in enumerate(holes,1):
            length=abs(seat_y)-102
            bosses.append(disc(9.2,length,(px,seat_y+length/2,pz),'y',.49,n=24))
            flange-=cyl(4.3,7,(px,seat_y-2,pz),'y',20)
            a.screw(f'{key}_bolt_{i}',key,(px,seat_y-4,pz),8,20,NY,step=2.709,
                    title='Lifting eye flange screw',sub=sub,mat='blackbolt')
        machine(a,HEAD,bosses,[cyl(4.17,19,(px,seat_y+8.5,pz),'y',20) for px,pz in holes])
        a.add(key,'Lifting eye · '+tag,flange,(x,seat_y,z),'zinc',sub,2.75,NY,113,
              note='Position inferred from BMW TIS A11 2230. Lug form and fasteners are illustrative.',
              world=True)
        a.parts[HEAD].blocks.append(key)
    a.log('REA_lifteye','eye diameters, plate thickness',[18.86,4],
          'BMW TIS engine removal A11 2230 shows two support locations on the intake side. Exact fixings unknown')

def construct(a):
    flywheel(a)
    clutch(a)
    starter(a)
    mounts(a)
    eyes(a)
