"""Front drive. The cam sleeves lock to the shafts but the gears stay in
time with the crank as the helical couplings move along their axes."""
from drives import *
from assembly import *

C1='03-TIM-timing-chain-1:'
C2='03-TIM-timing-chain-2:'
C0='03-TIM-timing-case:'
V1='06-VAN-vanos-unit:'
V2='06-VAN-mounting-parts:'
CASE='TIM_case'
PUMP_FLANGE=-127.
WATER_Z=157.
# TIS 11 51 000 calls out five screws. The individual locations are estimated.
WATER_BOLTS=[(y,WATER_Z+z) for y,z in clock_points(48.1,5,54)]
WATER_DOWELS=[(y,WATER_Z+z) for y,z in list(clock_points(48,5,90))[::2][:2]]
HUB_X=-104.
HUB_R=23.6
TAB_CENTER=23.55
GEAR_BOLTS=list(clock_points(37.4,6,30))
SLEEVE_BOLTS=list(clock_points(17.9,6,30))
GUIDE_PINS=[(-44.6,55),(44.6,55)]
UPPER_PINS=[(-46.,244.),(61.5,261.)]
RAMP=-2.5
BODY='VAN_housing'
LUG_D=9.7
PUMP_D=10.7

def circle(x,rad,count,phase=0):
    return [(x,y,z) for y,z in clock_points(rad,count,phase)]


def spline(length,x,major,minor,n,lead=0,gap=0):
    """Matched ruled flanks. Lead in degrees per axial millimetre.
    Gap is clearance normal to the root and relief at both flanks."""
    outline=[]
    grow=gap*n/(minor*2*pi)
    for i in range(n):
        for at,r in [(-.46+grow,minor),(-.296-grow,minor),(-.185-grow,major),
                     (.185+grow,major),(.296+grow,minor),(.46-grow,minor)]:
            a=(i+at)*2*pi/n
            outline.append(((r+gap)*cos(a),(r+gap)*sin(a)))
    m=M.extrude(section(outline),length,round(abs(length*lead)/(2 if FULL else 4)),lead*length)
    return turn(m.rotate((0,0,(x+83)*lead)),'x').translate((x,0,0))


def crank_gear(a):
    x=CHAIN_X
    stem=lathe([(3.1,FRONT_SHAFT),(23,FRONT_SHAFT),(24,FRONT_SHAFT+1),
                (24,-94),(24.4,-92.5),(24.4,-57.4),(24,DRIVE_FACE),(3.1,DRIVE_FACE)],
               axis='x',n=JOURNAL_N)
    primary=tooth_band(PRIMARY_TEETH,0)
    raw=union(stem,*(primary.translate((x+s*ROW,0,0)) for s in [-1,1]),
              tooth_band(PRIMARY_TEETH,degrees(PUMP_START)).translate((OIL_X,0,0)))
    holes=[cyl(6.33,75,(-87,y,z),'x',24) for y,z in DAMPER_HOLES]
    holes.extend(cyl(7.31,6.1,(FRONT_SHAFT+2.85,y,z),'x',28) for y,z in DAMPER_HOLES[:1])
    gear='TIM_cranksprocket'
    a.add(gear,'Crank sprocket and four-hole hub',cut(raw,*holes),(DRIVE_FACE,0,0),'steel',
          'Crank drive',11.84,NX,188,world=True,cat=[C1+'7','11-ACC-vibration-damper:2'],
          motion={'kind':'crank'},blocked=['TIM_chain_001',CASE],paint='edge',
          note='The primary duplex and pump single rows share a register. Tooth count estimated from an oblique component photograph.',
          dims={'teeth per row':PRIMARY_TEETH,'seal land diameter':48,'pitch':PITCH})
    a.parts['ROT_crankshaft'].blocks.append(gear)
    a.log(gear,'teeth per row',PRIMARY_TEETH,'Provisional. Photographic fit on the exposed arc of 11211401036, BimmerWorld')
    a.log(gear,'four through bolt PCD',CRANK_PCD,'Estimated from the four-hole hub around the front seal')
    a.log(gear,'first main register X',DRIVE_FACE,'Proposed mating surface at the front edge of the first main')


def guide_path(z,side,clear=4.5):
    y=np.interp(z,RUN[:,1],RUN[:,0])
    slope=(np.interp(z+.25,RUN[:,1],RUN[:,0])-np.interp(z-.25,RUN[:,1],RUN[:,0]))*2
    return (side*(y+clear*hypot(1,slope)),z)


def rail(a,index,side,z0,z1,depth,pin,calls):
    short=index==3
    ribbon=np.linspace(z0,z1,48 if FULL else 25)
    outer=lambda z,w:guide_path(z,side,4.72+w)
    face=[outer(z,0) for z in ribbon]
    back=[outer(z,depth) for z in ribbon[::-1]]
    rail_id={1:'TIM_guiderail',2:'TIM_longrail',3:'TIM_shortrail'}[index]
    sub='Chain guides'
    title={1:'Aluminum chain guide',2:'Long tension rail',3:'Upper tension rail'}[index]
    half=10.8
    yy,zz=pin
    def land(u,w):return panel([outer(z,u) for z in ribbon]+[outer(z,w) for z in ribbon[::-1]],
                                  CHAIN_X-half,CHAIN_X+half,fillet=.52)
    body=union(panel(face+back,CHAIN_X-2,CHAIN_X+2,fillet=2),land(0,3.55),land(depth-2.8,depth),
               disc(9.15,half*2,(CHAIN_X,yy,zz),'x',bevel=.6,n=28))
    braces=[]
    zzs=list(np.linspace(z0+5,z1-5,max(3,round((z1-z0)/17)+1)))
    for i,z in enumerate(zzs):
        y0,z0a=outer(z,1.6 if i%2==0 else depth-1.6)
        if i:
            # A two-sided lattice backs the wear surface.
            braces.append(hull(cyl(1.18,2*half-1.65,(CHAIN_X,y0,z0a),'x',10),
                               cyl(1.18,2*half-1.65,(CHAIN_X,y1,z1a),'x',10)))
        y1,z1a=y0,z0a
    tools=[cyl(5.12,27,(CHAIN_X,yy,zz),'x',28)]
    if index==2:
        for z in [81.,125.,171.]:
            tools.append(cyl(1.68,42,(CHAIN_X,outer(z,7)[0],z),'y',16))
    if index==1:
        y,z=UPPER_PINS[0]
        braces.append(disc(8.05,2*half,(CHAIN_X,y,z),'x',bevel=.56,n=28))
        tools.append(cyl(4.17,25,(CHAIN_X,y,z),'x',24))
    m=cut(union(body,*braces),*tools)
    step=7.36 if short else 11.63
    a.add(rail_id,title,m,(CHAIN_X,yy,zz),'cast' if index==1 else 'nylon',sub,step,
          NX,122,world=True,cat=[C2+str(k) for k in calls],
          blocked=['TIM_tensioner'] if short else ['TIM_chain_001'],
          note='Three through oil feeds.' if index==2 else 'Provisional track offset from the pitch line.')
    if short:
        return
    # The lower pivot bears on the back of the case. Retainers pull forward.
    pid=f'TIM_railpin_{index}'
    # Shoulders bear on the front web just above the blind main bolt holes.
    # The tension pin has two seal lands and a drilled oil feed.
    shaft_profile=[(0,-94.7),(3.46,-95.1),(3.9,-94.85),(3.9,-92.78)]
    if index==2:shaft_profile.extend([(3.26,-92.78),(3.26,-90.82)])
    shaft_profile.extend([(5,shaft_profile[-1][1]),(5,-69),(6.9,-69)])
    if index==2:shaft_profile.extend([(6.9,-60.57),(4.89,-60.57),(4.89,-58.23),(6.9,-58.23)])
    shaft_profile.extend([(6.9,-56.36),(5.67,-55.06),(4.86,-55.06),(4.86,-42.52),(4.41,-42),(0,-42)])
    shaft=lathe(shaft_profile,(0,yy,zz),'x',28)
    if index==2:
        shaft=cut(shaft,cyl(1.58,43,(-61.5,yy,zz),'x',16),cyl(1.1,14,(-81,yy,zz),'z',12))
    cut_in(a,'BLK_block',cyl(5.04,16,(-48,yy,zz),'x',28))
    a.add(pid,'Chain rail pivot '+str(index),shaft,(-55.06,yy,zz),'steel',sub,11.7,NX,108,
          world=True,blocked=[rail_id],cat=C2+('12' if index==1 else '13'),
          note='Shoulder and threaded engagement estimated to clear the front main fasteners.')
    a.parts['BLK_block'].blocks.append(pid)
    clip_id=f'TIM_pinclip_{index}'
    a.add(clip_id,'Guide pin circlip '+str(index),ring(6.7,3.98,1.12,axis='x',n=32,arc=318,
          angle=21),(-93.5,yy,zz),'spring',sub,11.49,NX,76,cat=C2+'16',family='TIM_pinclip')
    a.parts[rail_id].blocks.append(clip_id)
    if index==2:
        for k,x,outer,r,no in [(1,-91.78,4.24,1.78,14),(2,-59.4,6,2,15)]:
            a.add(f'TIM_pinoilring_{k}',f'Tension rail oil seal {k}',torus(outer,r/2,axis='x',n=28),
                (x,yy,zz),'rubber',sub,11.55 if k==1 else 11.74,NX,94,flex=True,cat=C2+str(no),
                blocked=[clip_id if k==1 else pid],unit_id=pid if k==2 else '',
                dims={'[K] ID':round(2*outer-r,3),'[K] section':r})
        a.parts[rail_id].blocks.append('TIM_pinoilring_1')


def rails(a):
    rail(a,1,-1,36,281,16.1,GUIDE_PINS[0],[1])
    rail(a,2,1,36,208,15.6,GUIDE_PINS[1],[2])
    rail(a,3,1,211,283,15.1,UPPER_PINS[1],[3])
    sub='Chain guides'
    for i,(y,z) in enumerate(UPPER_PINS):
        s='intake' if not i else 'exhaust'
        ref='05-HED-attached-parts:'
        op='TIM_guidebolt_'+s
        thickness=1.6 if i else 1.
        x=-105-thickness
        if i:
            # A20 x 24 copper seal bears on the threaded shoulder, not
            # the 10 mm guide pivot running inside the short rail.
            bolt=lathe([(0,-5.7),(11.12,-5.7),(11.77,-5.1),(11.77,-.47),
                (11.32,0),(9.94,0),(9.94,10),(9.4,10.46),(5,10.46),(5,47.5),
                (4.5,48),(0,48)],axis='x',n=36)-cyl(5.77,6.4,(-3.3,0,0),'x',6)
            d={'thread Ø':20,'guide pin Ø':10,'length':48}
        else:
            bolt=lathe([(0,-5.55),(6.72,-5.55),(7.45,-4.92),(7.45,-.39),
                        (7.12,0),(4,0),(4,30.3),(3.35,31),(0,31)],axis='x',n=fit(24))
            bolt-=cyl(3.45,5,(-3.66,0,0),'x',6)
            d={'[K] thread Ø':8,'[K] length':31}
        spacer='TIM_guidewasher_'+s
        key='7' if i else '10'
        sealkey='8' if i else '11'
        a.add(op,'Upper guide pin · '+s,bolt,(x,y,z),'steel',sub,7.041,NX,119,
              cat=[C2+key,ref+key],blocked=[BODY],dims=d)
        owner='TIM_shortrail' if i else 'TIM_guiderail'
        a.parts[owner].fasteners.append(op)
        a.add(spacer,'Guide washer · '+s,ring(12 if i else 6.5,10.06 if i else 4.08,
              thickness,axis='x',n=36 if i else 24),
              (x+thickness*.5,y,z),'copper' if i else 'machined',sub,7.055,NX,100,
              blocked=[op],cat=[C2+sealkey,ref+sealkey],
              dims={'[K] ID':20 if i else 8,'[K] OD':24 if i else 13,'thickness':thickness})
    # Hollow threaded cartridge and sprung plunger on the return side.
    tx,tz=CHAIN_X,235
    body=union(disc(12.84,41,(0,20.5,0),'y',bevel=.9,n=36),disc(16.7,11,(0,46.5,0),'y',bevel=.85,n=6))
    body-=cyl(7.8,42,(0,18,0),'y',32)
    a.add('TIM_tensioner','Hydraulic timing tensioner',body,(tx,62,tz),'steel',sub,5.28,Y,158,
          cat=C2+'5',blocked=[BODY])
    a.add('TIM_tensioner_washer','Tensioner gasket ring',ring(15.5,13.05,1,axis='y',n=36),(tx,102.5,tz),
          'machined',sub,5.31,Y,110,blocked=['TIM_tensioner'],cat=C2+'6')
    plunger=disc(7.66,40,axis='y',inner=5.2,n=28)+disc(7.6,6,(0,-17,0),'y',bevel=.7,n=28)
    a.add('TIM_tensionpiston','Tensioner piston',plunger,(tx,66.5,tz),'journal',sub,5.33,Y,151,
          blocked=['TIM_tensioner'],cat=C2+'5',unit_id='TIM_tensioner')
    a.add('TIM_tensionspring','Tensioner return spring',coil(4.15,.79,41,9,axis='y'),(tx,55,tz),
          'spring',sub,5.34,Y,121,flex=True,blocked=['TIM_tensionpiston'],cat=C2+'5',unit_id='TIM_tensioner')
    a.parts[HEAD].blocks.extend(['TIM_shortrail','TIM_guidebolt_intake'])
    # The separate upper bridge and slipper are carried by VANOS.

def cut_in(a,key,*holes):
    q=a.parts[key]
    q.mesh=cut(q.mesh,*(m.translate(tuple(-v(q.p))) for m in holes))


def guides_and_case(a):
    sub='Timing case'
    back=E.frontX-.52
    outline=[(-114,-60),(114,-60),(114,-49),(93,-37),(90,32),(81,61),
             (77,93),(73,143),(73,203),(91,217),(-91,217),(-73,203),
             (-73,143),(-77,93),(-81,61),(-90,32),(-93,-37),(-114,-49)]
    inner=[(-65,-75),(65,-75),(65,41),(58,67),(55,112),(49,177),(49,201),
           (63,212),(85,224),(-85,224),(-63,212),(-49,201),
           (-49,177),(-55,112),(-58,67),(-65,41)]
    inside=panel(inner,-96.5,-52,fillet=4)
    skins=[panel(outline,-103,back,fillet=3.5),
           panel([(-46,115),(-10,56),(10,56),(46,115)],-107,-100,fillet=2),
           disc(42,13,(-104.5,0,0),'x',bevel=1.7,n=64),
           disc(53.5,27,(-113.5,0,WATER_Z),'x',bevel=1.5,n=72),
           box((47.48,226,10),((-103+back)/2,0,-55),axis='x',r=1.8),
           box((49,188,7),(-80.5,0,213.5),r=2.)]
    tools=[inside,cyl(32.55,13,(-106,0,0),'x',80),cyl(29.2,18,(-102,0,0),'x',60),
           cyl(42.6,31,(-114.1,0,WATER_Z),'x',64)]
    # Two return ducts and a pump volute just forward of the timing tunnel.
    for s in (-1,1):
        # Carry the pump discharge around the timing tunnel, through
        # both gasket strips and into the cast jackets. The elbows turn
        # inboard of the case wall and clear the long timing case bolts.
        y,z=s*WATER_FEED_Y,WATER_FEED_Z
        skins.append(box((22.5,69,27),(-111.55,s*39,z),r=8,axis='y',bevel=2.1))
        tools.append(pipe([(-111,s*30,z),(-111,y,z),(-53,y,z)],
                          WATER_FEED_R,bend=14.5,n=fit(24)))
        for y,z in [(s*66,32),(s*65,-39),(s*5,92),(s*45,73)]:
            skins.append(segment((-102,y,z),(-102,s*21,21 if z>0 else -21),3.1,12))
        for y,z in [(s*61,200),(s*63,126),(s*63,75)]:
            skins.append(segment((-102,y,z),(-102,s*28,158),3,12))
    for y,z in WATER_BOLTS:
        skins.append(disc(9.5,27,(-113.5,y,z),'x',n=24))
        tools.append(cyl(3.15,22,(-117,y,z),'x',20))
    tools.extend(cyl(2.56,8.1,(-123.1,y,z),'x',24) for y,z in WATER_DOWELS)
    tools.extend(cyl(3.14,22,(x,y,-51),n=16) for x,y in PAN_HOLES if x<E.frontX)
    case_pitch=[]
    for i,(y,z) in enumerate(CASE_BOLTS,1):
        # US 11_2989 lists five of each depth. Proposed counterbore
        # distribution pending a view of the bare cover from both sides.
        short=z in (-36,81) or (z==28 and y>0)
        length=40 if short else 60
        face=-82 if short else -104.5
        # Some fasteners sit below the heavy cast face, in counterbores.
        skins.append(disc(10.45,back-face,((back+face)/2,y,z),'x',bevel=.8,n=24))
        tools.append(cyl(3.33,62,(-79,y,z),'x',20))
        tools.append(cyl(7.3,28,(face-14,y,z),'x',20))
        case_pitch.append((i,(face,y,z),length))
    dowels=[(73,54,5,14),(-73,54,5,14)]
    dowelholes=[cyl(d/2+.075,l+1,(E.frontX,y,z),'x',24) for y,z,d,l in dowels]
    tools.extend(dowelholes)
    cut_in(a,'BLK_block',*dowelholes)
    housing=cut(union(*skins),*tools)
    # Gasket strips continue right to the ends of the pan rail.
    a.add(CASE,'Front timing case',housing,(back,0,0),'cast',sub,11.17,NX,204,world=True,
          paint='edge',cat=C0+'1',blocked=['HED_gasket'],
          note='Hollow chain tunnel, crank sealing land and water-pump volute. Bolt locations are provisional.')
    for side in (-1,1):
        strip=panel(outline,back,E.frontX,fillet=3.5)^box((3,126,340),(-55,side*65,68))
        gasket=cut(strip,*tools)
        name='TIM_casegasket_'+('intake' if side<0 else 'exhaust')
        a.add(name,'Timing cover gasket · '+('intake' if side<0 else 'exhaust'),gasket,
              (E.frontX,side*65,0),'gasket',sub,11.27,NX,176,cat=C0+('4' if side<0 else '5'),
              blocked=[CASE],world=True,flex=True)
        a.parts['BLK_block'].blocks.append(name)
    for i,pos,length in case_pitch:
        a.screw(f'TIM_casebolt_{i:02d}',CASE,pos,6,length,NX,step=11.08,style='torx',
                title='Timing case screw '+str(i),cat=C0+('8' if length==60 else '7'))
    for i,(y,z,d,l) in enumerate(dowels,1):
        a.add(f'TIM_dowel_{i}',f'Timing case locating dowel {i}',disc(d/2,l,axis='x',bevel=.3,n=20),
              (E.frontX,y,z),'steel',sub,11.3,NX,93,blocked=[CASE],cat=C0+('2' if d==5 else '3'),
              family=f'TIM_dowel_{d:g}x{l:g}')
    seal=lathe([(24.08,-5),(31.9,-5),(32.5,-4.45),(32.5,4.56),(32,5),(30.4,5),
                (30.4,-2),(27,-2),(25.3,4.5),(24.21,4.5),(24.04,3.3),(25,1)],
               axis='x',n=80)
    a.add('TIM_frontseal','Crankshaft front seal',seal,(-105.4,0,0),'rubber',sub,11.21,NX,133,
          cat=C0+'6',blocked=[CASE],dims={'[K] nominal bore':48,'[K] OD':65,'[K] depth':10},
          unit_id=CASE)
    # Bores continue into the thin front of the head.
    cut_in(a,HEAD,cyl(13.05,62,(CHAIN_X,93,235),'y',40),
           cyl(10.08,12.6,(-100,*UPPER_PINS[1]),'x',36),
           *(cyl(4.14+i,53,(-81,y,z),'x',fit(24)) for i,(y,z) in enumerate(UPPER_PINS)))
    a.log(CASE,'front seal nominal ID × OD × depth','48 × 65 × 10','[K] BMW 11142249532','exact')
    a.log(CASE,'pump shaft height',WATER_Z,'Proposed from the timing case envelope and accessory belt plane')


def gears(a,side):
    s=VALVE_SIDES[side]
    exh=s>0
    y,z=s*E.camY,CAMZ
    sub=side.title()+' drive'
    title=side.title()
    cat=C1+('2' if exh else '4')
    gear='TIM_sprocket_'+side
    hub='TIM_hub_'+side
    plate='TIM_backplate_'+side
    sleeve='VAN_sleeve_'+side
    shaft='VAN_shaft_'+side
    spring='TIM_diaphragm_'+side
    rotate={'kind':'spin','pivot':(0,y,z),'ratio':.5}
    cam={'kind':'cam','pivot':(0,y,z),'side':side}
    def gear_item(key,name,m,material,step,**kw):
        motion=kw.pop('motion',rotate)
        localX=kw.pop('x',-80.)
        return a.add(key,name,m.translate((-localX,0,0)),(localX,y,z),material,sub,step,NX,163,
                     motion=motion,cat=kw.pop('cat',cat),**kw)
    def bores(m,rels,r=3.3):
        return cut(m,*(cyl(r,58,(-77,yy,zz),'x',20) for yy,zz in rels))
    teeth=tooth_band(CAM_TEETH,cam_phase(side),pilot=42)
    web=lathe([(26.24,-86.8),(42.5,-86.8),(46,-86),(46,-74),(42.5,-73.2),(26.24,-73.2)],axis='x',n=76)
    cutouts=[cyl(6.32,20,(-80,yy,zz),'x',24) for yy,zz in clock_points(36,6)]
    gearbody=union(web,*(teeth.translate((CHAIN_X+t*ROW,0,0)) for t in (-1,1)))
    gear_item(gear,title+' timing sprocket',cut(bores(gearbody,GEAR_BOLTS),*cutouts),'steel',5.66,
              blocked=[hub],paint='edge',dims={'pitch':PITCH,'teeth':CAM_TEETH},
              note='Duplex row pair indexed to the timing pins. Provisional count at twice crank tooth count.')
    raw=lathe([(0,HUB_X),(26,HUB_X),(26.04,-96),(28,-94),(41.75,-92.8),
               (43,-91.75),(43,-86.8),(26,-86.8),(26,-74.32),(0,-74.32)],axis='x',n=72)
    if exh:
        # Factory exhaust hub. Two opposing drive tabs enter the pump disk.
        raw=union(raw,*(disc(LUG_D/2,14.3,(-110.15,t*TAB_CENTER,0),'x',bevel=.84,n=24) for t in (-1,1)))
    raw=cut(bores(raw,GEAR_BOLTS),spline(24,-106,17.75,15.3,16,RAMP,.22),
            cyl(14.45,12,(-77,0,0),'x',44),
            *(cyl(5.47,5,(-95.3,yy,zz),'x',fit(28)) for yy,zz in GEAR_BOLTS))
    gear_item(hub,title+' sprocket hub'+(' · two pump drivers' if exh else ''),raw,'steel',5.62,x=-86.8,
              blocked=[shaft],paint='edge',dims={'driver tab width':LUG_D} if exh else {})
    # Axial preload is separate from the mounting ring.
    support=bores(disc(42.3,4.95,(-68.675,0,0),'x',bevel=.4,inner=26.62,n=60),GEAR_BOLTS,3.16)
    gear_item(plate,title+' backing ring',support,'steel',5.73,x=-71.15,blocked=[spring])
    disc_spring=lathe([(27,-71.15),(27,-71.94),(32.9,-73.2),(32.9,-72.4)],axis='x',n=60)
    gear_item(spring,title+' diaphragm spring',disc_spring,'spring',5.69,x=-71.15,cat=C1+'3',blocked=[gear])
    for i,(yy,zz) in enumerate(GEAR_BOLTS,1):
        key=f'TIM_hubbolt_{side}_{i}'
        a.screw(key,hub,(-92.8,y+yy,z+zz),6,25,NX,step=5.55,motion=rotate,cat=C1+'6',
                title=f'{title} sprocket bolt {i}',blocked=[shaft])
        a.parts[gear].fasteners.append(key)
        a.parts[plate].fasteners.append(key)
    # Straight splines at the camshaft. The two splines have independent leads.
    shell=union(disc(23.1,11,(-64.5,0,0),'x',bevel=.56,n=56),
                disc(12.35,15,(-75.1,0,0),'x',bevel=.4,n=48))
    shell=cut(bores(shell,SLEEVE_BOLTS,3.21),spline(28,-84,11.64,9.85,14,0,.15))
    gear_item(sleeve,title+' camshaft sleeve',shell,'steel',5.85,x=-59,blocked=[plate],motion=cam)
    for i,(yy,zz) in enumerate(SLEEVE_BOLTS,1):
        a.screw(f'VAN_sleevebolt_{side}_{i}',sleeve,(-70,y+yy,z+zz),6,16,NX,style='socket',
                mat='blackbolt',step=5.8,cat=C1+'5',motion=cam,blocked=[plate],
                title=f'{title} sleeve bolt {i}')
    tip=union(spline(20.8,-104.2,17.75,15.3,16,RAMP),spline(24.7,-84.1,11.64,9.85,14),
              disc(12.95,12.,(-109.7,0,0),'x',bevel=.7,n=40))
    tip-=cyl(4.65,66,(-88,0,0),'x',32)
    gear_item(shaft,title+' splined adjustment shaft',tip,'journal',5.48,x=-115.7,blocked=[BODY],
              motion={**cam,'travel':1/RAMP},dims={'spline lead degrees/mm':RAMP,'total stroke':9 if exh else 12},
              note='The helical section runs in the hub. Straight splines turn the cam sleeve. Travel is derived from a proposed helix lead.')
    a.parts['HED_camshaft_'+side].blocks.append(sleeve)
    a.log(gear,'tooth count',CAM_TEETH,'Derived from the provisional crank sprocket × 2','estimated')
    a.log(shaft,'straight / helical spline count','14 / 16','Proposed joint based on BMW training section, clearances provisional')
    a.log(shaft,'axial stroke',9 if exh else 12,'Provisional lead, matching the specified crank-equivalent travel')

def construct(a):
    import vanos
    crank_gear(a)
    add_chain(a)
    guides_and_case(a)
    rails(a)
    for side in VALVE_SIDES:gears(a,side)
    vanos.construct(a)
    from bridge import saddle,case_joint
    saddle(a)
    case_joint(a)
