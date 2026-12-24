"""Dual drive plane, alternator, steering pump and air conditioning."""
from assembly import *
from interfaces import *
from hardware import machine
from pulleys import *
from cooling import DRIVE,PULLEY

DAMP='11-ACC-vibration-damper:'
AUX='11-ACC-belt-alternator-pump:'
ACB='11-ACC-belt-ac-compressor:'
ALTKEY='11-ACC-alternator:1'
PS='11-ACC-power-steering-pump:'
CC='11-ACC-ac-compressor-bracket:'
HARM='ACC_damper'
PUL='ACC_crankpulley'
BELT='ACC_belt'
CBELT='ACC_acbelt'
ALT_BODY='ACC_alternator'
PS_BODY='ACC_steeringpump'
AC_BODY='ACC_compressor'
AC_BASE='ACC_acbracket'
ARM='ACC_lever'
BASEPLATE='ACC_baseplate'
FIL='OIL_filterhousing'
CRANK={'kind':'crank'}
TIP=-143.5
BOLT_CIRCLE=list(clock_points(39.5,6,30))
PS_CIRCLE=list(clock_points(25,3,-90))

def belts(a):
    for key,label,layout,x,n,count,ref,order in [
          (BELT,'Alternator, water pump and steering belt',SERPENTINE,MAIN_BELT,1460,6,AUX+'1',1.282),
          (CBELT,'A/C compressor belt',CLIMATE,AC_BELT,829,5,ACB+'1',1.253)]:
        a.add(key,f'{label} · {count}PK × {n}',belt_mesh(layout,count),(x,0,0),
            'rubber','Accessory belts',order,NX,155,flex=True,cat=ref,
            blocked=[CBELT,DRIVE] if count==6 else [DRIVE],
            dims={'[K] pitch length':n,'axial rib pitch':PK,'axial center':x},
            note='The arc and tangent paths close at the catalog length. Uniform flexible belt. No logos or textured markings.')
        for j,(p,r,start,angle) in enumerate(layout,1):
            a.log(key,f'Pulley {j} center Y Z, signed running radius',[*p,r],
                  'Belt solution, topology per BMW 11 28 010. Negative radius touches the back of the belt.')
    a.parts[PULLEY].blocks.append(BELT)


def harmonic(a):
    sub='Crankshaft pulley and damper'
    gear='TIM_cranksprocket'
    # The small screw is a separate recessed sprocket retainer. Four long
    # M12 bolts, passing through one washer, retain the vibration damper.
    small=-102.6
    machine(a,gear,drill=[cyl(5.57,20,(small-10,0,0),'x',n=24)])
    machine(a,'ROT_crankshaft',drill=[cyl(3.16,9,(DRIVE_FACE+1.5,0,0),'x',n=20)])
    a.screw('ACC_sprocketscrew',gear,(small,0,0),6,50,NX,style='socket',step=11.76,
         mat='blackbolt',cat=DAMP+'4',motion=CRANK,sub=sub,blocked=[HARM],
         title='Recessed sprocket screw · M6 × 50',
         note='Separate sprocket retaining screw. Counterbore depth provisional. It does not fasten the damper.')
    y,z=DAMPER_HOLES[0]
    a.add('ACC_damperdowel','Hollow damper register',disc(7.25,11,axis='x',inner=6.12,n=32,bevel=.21),
        (FRONT_SHAFT,y,z),'steel',sub,9.817,NX,84,family='ACC_damperdowel',
        cat=DAMP+'3',motion=CRANK,dims={'[K] diameter':14.5,'length':11},blocked=[HARM])
    raw=lathe([(5.4,FRONT_SHAFT),(22.9,FRONT_SHAFT),(25,-119),(28,-121.7),
           (37,-124),(48,-124),(51,-123),(61,-122.5),(61,-141.4),
           (56,-141.4),(55,-140.7),(50,-140.7),(48,TIP),(5.15,TIP)],axis='x',n=80)
    cutters=[cyl(6.22,39,(-130,b,c),'x',n=22) for b,c in DAMPER_HOLES]
    cutters.append(cyl(7.37,7,(FRONT_SHAFT-2.6,y,z),'x',n=26))
    cutters.extend(cyl(4.18,16,(TIP+7.55,b,c),'x',n=20) for b,c in BOLT_CIRCLE)
    plate='ACC_boltplate'
    a.add(HARM,'Vibration damper hub',cut(raw,*cutters).translate((-FRONT_SHAFT,0,0)),(FRONT_SHAFT,0,0),
        'steel',sub,9.782,NX,227,motion=CRANK,paint='edge',cat=DAMP+'1',blocked=[plate,PUL],
        note='Bonded steel and rubber construction. Approximate inertia ring, through register and bolt circle.')
    for i,(key,label,mat,profile) in enumerate([
      ('ACC_isolator','Damper elastomer','rubber',[(61.04,-122.85),(67.4,-122.85),(67.4,-141.65),(61.04,-141.65)]),
      ('ACC_inertiaring','Torsional inertia ring','blackbolt',[(67.48,-121.55),(88,-121.55),(89.4,-122.95),
            (89.4,-129),(88.86,-130.5),(88.86,-134),(89.4,-135.1),(89.4,-141.3),(87.95,-142.5),(67.48,-142.5)])]):
        part=lathe(profile,(132,0,0),'x',n=96)
        a.add(key,label,part,(-132,0,0),mat,sub,9.79+i*.01,NX,222,cat=DAMP+'1',blocked=[HARM],
             motion=CRANK,unit_id=HARM,note='Bonded part of the torsional damper.')
    collar=disc(28.97,5.5,(TIP-2.75,0,0),'x',inner=6.5,n=54)
    collar=cut(collar,*(cyl(6.25,13,(TIP-3,b,c),'x',n=24) for b,c in DAMPER_HOLES))
    a.add(plate,'Four-hole damper washer plate',collar,(TIP,0,0),'steel',sub,9.77,NX,155,
          world=True,blocked=[PUL],motion=CRANK,cat=DAMP+'7',dims={'bolt pitch diameter':CRANK_PCD})
    for i,(u,w) in enumerate(DAMPER_HOLES,1):
        name=f'ACC_damperbolt_{i}'
        a.screw(name,HARM,(TIP-5.5,u,w),12,110,NX,style='torx',mat='blackbolt',
           title=f'Damper through bolt {i} · M12 × 1.5 × 110',step=9.751,cat=DAMP+'8',motion=CRANK,
           blocked=[PUL]).dims['[K] thread pitch']=1.5
        a.parts[plate].fasteners.append(name)
    # Two independent belt tracks on a single bolt-on cup.
    pulley=lathe([(30.1,TIP),(48.2,TIP),(50,-146.3),(50.7,-156.2),(51.76,-162),
               (51.76,AC_BELT-9),(48.6,AC_BELT-9),(48.6,MAIN_BELT+8),(47.9,MAIN_BELT+13),
               (47.9,-167),(47,-163),(47,-154),(45,-150.9),(30.1,-150.9)],axis='x',n=PULLEY_N)
    pulley+=sheave(CRANK_R,6,50.6).translate((MAIN_BELT,0,0))
    pulley+=sheave(AC_R,5,50.68).translate((AC_BELT,0,0))
    pulley=cut(pulley,*(cyl(4.24,26,(TIP-2,b,c),'x',n=22) for b,c in BOLT_CIRCLE),
         *(cyl(7.44,21,(-161.4,b,c),'x',n=20) for b,c in BOLT_CIRCLE))
    a.add(PUL,'Two-track crankshaft pulley',pulley,(TIP,0,0),'powder',sub,9.723,NX,191,
             world=True,motion=CRANK,cat=DAMP+'5',blocked=[BELT,CBELT,'ACC_cap'],
             dims={'6PK lip diameter':2*CRANK_R+3,'5PK lip diameter':2*AC_R+3})
    for i,(u,w) in enumerate(BOLT_CIRCLE,1):
        a.screw(f'ACC_pulleybolt_{i}',PUL,(-150.9,u,w),8,18,NX,step=9.71,motion=CRANK,cat=DAMP+'6',
           blocked=['ACC_cap'],title=f'Pulley hex bolt {i} · M8 × 18')
    lid=union(disc(48.26,5,axis='x',n=64,bevel=.95),
          ring(48.31,45,11,(7.85,0,0),'x',n=64),disc(24.21,18,(-9,0,0),'x',n=6,bevel=2.2),
          *(box((14,25,3),(-5,31,0),r=2,bevel=.43).rotate((t,0,0)) for t in range(0,360,60)))
    lid-=cyl(17.95,22,(-4,0,0),'x',n=6)
    a.add('ACC_cap','Crank pulley dust cover',lid,(AC_BELT-8.4,0,0),'plastic',sub,9.68,NX,128,
        motion=CRANK,cat=DAMP+'9',blocked=[CBELT])


def alt_shell():
    # Front radial windows, a ring of back windows, longitudinal ties,
    # bearing seats and relief slots cut all the way through to the windings.
    core=lathe([(9.11,0),(22,0),(23.8,1.8),(26,5),(49,10),(54,12),
       (60.7,18),(63,23),(63,45),(61,45.5),(61,75),(63,75.7),(63,98),
       (61,103),(50,107),(23,110),(11,110),(11,100),(55.3,97),(55.3,22),
       (17,13),(16.1,16),(9.11,16)],axis='x',n=72)
    cuts=[]
    for i in range(12):
        a=i*30.
        cuts.extend([ring(52,27,24,(9,0,0),'x',n=96,arc=21,angle=a+3),
                     ring(49,23,21,(104,0,0),'x',n=96,arc=18.5,angle=a+4)])
        for j in (0,1):
            for t in (31,87):
                cuts.append(box((19.1,18,10.8),(t,60,0),r=2.,axis='y')
                         .rotate((a+3+j*15,0,0)))
    ties=[]
    for a in range(0,360,90):
        ties.append(disc(4.5,85,(58,62,0),'x',bevel=.95,n=14).rotate((a,0,0)))
        ties.append(segment((3,23,0),(17,62,0),2.66,10).rotate((a,0,0)))
    return union(cut(core,*cuts),*ties)


def alternator(a):
    sub='Valeo 120 A alternator'
    x=-195.
    y,z=ALT
    origin=(x,y,z)
    motion=spin(ALT_R,y,z)
    # The 150 mm idler bolt also carries the upper alternator ear.
    shell=alt_shell().translate(origin)
    feet=[]
    for j,(u,w) in enumerate([DEFLECT,(-188.,30.)],1):
        front=-206. if j==1 else -196.
        back=-130. if j==1 else -94.
        foot=disc(12.,back-front,((back+front)/2,u,w),'x',bevel=1.27,n=22)
        # A hollow slot between front and rear ears, and a pair of gussets.
        for t in (front+10,back-10):
            foot+=hull(disc(10,14,(t,u,w),'x',n=16),
                disc(8,13,(max(t,-171.),y+(u-y)*58.8/hypot(u-y,w-z),z+(w-z)*58.8/hypot(u-y,w-z)),'x',n=16))
        foot-=cyl(5.19,156,(-153,u,w),'x',n=18)
        foot-=cyl(55.29,128,(-141,y,z),'x',n=60)
        feet.append(foot)
        if j==1:
            anchor=hull(disc(12.8,52,(back+26,u,w),'x',n=20),disc(11,23,(-75,-179,155),'x',n=20))
        else:
            anchor=hull(disc(14.,29,(back+14.5,u,w),'x',n=20),
                  disc(11.,24,(-58,-164,146),'x',n=20))
            anchor+=hull(disc(11.,24,(-58,-164,146),'x',n=20),disc(11.,24,(-38,-117,140),'x',n=20))
        machine(a,FIL,[anchor],[cyl(5.17,59,(back+26,u,w),'x',n=20)])
    # Two facing end bells meet at the stator. A rotating assembly cannot
    # be lifted through the smaller journal seats of a closed case.
    ties=[]
    relief=[]
    for u,w in clock_points(62,4):
        ties.append((x+15.5,y+u,z+w))
        relief.extend([cyl(2.65,83,(x+56.4,y+u,z+w),'x',20),
                       cyl(4.76,16,(x+7.5,y+u,z+w),'x',22)])
    body=cut(union(shell,*feet),*relief)
    back,front=body.split_by_plane(X,x+60)
    a.add(ALT_BODY,'Alternator · drive end frame',front,origin,
          'cast',sub,1.551,NX,267,cat=ALTKEY,paint='edge',world=True,blocked=[BELT],
          note='Reconstructed 120 A assembly. Bearing shoulders, casing joint, windings and duct are estimates.')
    rear='ACC_altrear'
    a.add(rear,'Alternator · slip ring end frame',back,(x+60,y,z),'cast',sub,1.585,
          X,102,cat=ALTKEY,paint='edge',world=True,unit_id=ALT_BODY,blocked=[ALT_BODY],
          note='Joint between vented end frames and the four tie screws are reconstructed.')
    for i,pos in enumerate(ties,1):
        a.screw(f'ACC_altcasebolt_{i}',rear,pos,5,80,NX,step=1.581,style='socket',
                sub=sub,unit_id=ALT_BODY,cat=ALTKEY,title=f'Alternator through screw {i}',
                blocked=[ALT_BODY],note='Estimated M5 tie screw in a through boss.')
    a.screw('ACC_alternatorbolt',ALT_BODY,(-196,-188.,30.),10,125,NX,step=1.537,cat=ALTKEY,
         title='Alternator lower bolt · M10 × 125',note='Added from Valeo parts breakdown 07 11 9 900 630.')
    # Laminations, copper hairpins and a coupled claw-pole rotor.
    static=ring(54.57,38.71,39,(60,0,0),'x',n=60)
    coils=[]
    for j in range(18):
        shell=box((59,14,14),(60,46.1,0),r=6.1,axis='y',bevel=1.3)
        shell-=box((44,24,5.42),(60,46.1,0),r=2.04,axis='y')
        coils.append(shell.rotate((j*20.,0,0)))
    a.add('ACC_stator','Stator and copper windings',union(static,*coils),origin,
          'copper',sub,1.558,NX,235,unit_id=ALT_BODY,cat=ALTKEY,blocked=[ALT_BODY],paint='stator')
    rotor=lathe([(0,-42),(7.52,-42),(8.5,-41),(8.5,-2),(9,-2),(9,18),
                 (24,23),(33.8,29),(34,83),(22,94),(10,94),
                 (9.91,111),(0,111)],axis='x',n=46)
    teeth=[]
    for j in range(6):
        teeth.append(ring(37.62,33.36,39,(49,0,0),'x',n=66,arc=22,angle=j*60))
        teeth.append(ring(37.62,33.36,39,(66,0,0),'x',n=66,arc=22,angle=j*60+30))
    a.add('ACC_altrotor','Alternator claw-pole rotor and shaft',union(rotor,*teeth),origin,'steel',sub,
         1.563,NX,252,motion=motion,cat=ALTKEY,unit_id=ALT_BODY,blocked=[ALT_BODY])
    pulley=sheave(ALT_R,6,19.4)
    pulley+=lathe([(8.64,-8),(18,-8),(18.36,-5),(20.2,-3.9),(20.2,4),(16,5),
                  (14.4,7),(14.4,23),(8.64,23)],axis='x',n=48)
    a.add('ACC_altpulley','Alternator pulley · 53.2 mm',pulley,(MAIN_BELT,y,z),'blackbolt',sub,1.56,NX,147,
          cat=ALTKEY,motion=motion,unit_id=ALT_BODY,dims={'[K] OD':53.2},blocked=[ALT_BODY],
          note='BMW Valeo pulley 12 31 7 831 434.')
    a.add('ACC_altnut','Alternator pulley nut',nut(17,9.8,False).rotate(ORIENT[NX]), (MAIN_BELT-8,y,z),
        'zinc',sub,1.559,NX,106,cat=ALTKEY,unit_id=ALT_BODY,motion=motion)
    a.add('ACC_altcap','Alternator pulley cap',disc(18.71,3.81,axis='x',bevel=.86,n=32),
       (MAIN_BELT-20,y,z),'plastic',sub,1.395,NX,82,cat=AUX+'18',motion=motion)
    cover=lathe([(12.4,110),(57.52,110),(58.43,111),(58.43,124),(53.2,128),
        (28,128),(27,129),(0,129),(0,125),(48,125),(54,123),(54,113),(12.4,113)],axis='x',n=54)
    # Cooling inlet and rear regulator. The opening is through to the end bell.
    inlet=[(125,-9,-14),(146,-9,-14),(170,-26,-21),(170,-65,-29)]
    cover=union(cover,pipe(inlet,26.8,18,n=32),box((26,30,14),(134,21,26),r=3,bevel=1.23))
    cover-=pipe([(116,-9,-14),*inlet[1:],(170,-71,-30.24)],23.64,18,n=30)
    cover-=box((22,23,10),(140,21,26),r=2)
    for j in range(7):
        cover-=ring(45,35,12,(126,0,0),'x',n=60,arc=9,angle=j*14+110)
    a.add('ACC_altcover','Alternator regulator and cooling duct',cover,origin,'plastic',sub,1.575,
          X,116,unit_id=ALT_BODY,cat=ALTKEY,blocked=[ALT_BODY])
    terminal=union(disc(6.7,5,(130.5,17,42),'x',n=18),disc(3.98,18,(139,17,42),'x',n=20))
    a.add('ACC_altpost','Alternator output terminal',terminal,origin,'bronze',sub,1.566,
          X,90,unit_id=ALT_BODY,cat=ALTKEY)


def steering(a):
    sub='Hydraulic steering pump'
    y,z=STEER
    key='ACC_steerpulley'
    shaft='ACC_steerhub'
    mot=spin(STEER_R,y,z)
    parts=[lathe([(10.18,-191),(22.1,-191),(24,-189),(24,-182),
           (40.5,-182),(43,-180),(43,-163),(39,-161),(39,-157),(41.5,-155),
           (41.5,-136),(39.5,-134),(39.5,-129),(40.6,-128),(40.6,-118),
           (37.5,-115),(10.18,-115)],(0,y,z),'x',n=56)]
    # Triangular drive flange and the splined pump shaft.
    hub=union(disc(9.84,102,(-166,y,z),'x',n=32),
        hull(*(disc(9.72,8,(-206,y+u,z+w),'x',n=20) for u,w in PS_CIRCLE)),
        disc(11.99,11,(-208.5,y,z),'x',n=26))
    bolts=[]
    for i,(u,w) in enumerate(PS_CIRCLE,1):
        bolts.append(cyl(4.21,22,(-210,y+u,z+w),'x',18))
        a.screw(f'ACC_steerbolt_{i}',key,(-215,y+u,z+w),8,14,NX,sub=sub,step=1.406,
            title=f'Steering pulley bolt {i} · M8 × 14',cat=PS+'3',motion=mot,blocked=[BELT])
    a.add(shaft,'Vane pump shaft and drive flange',cut(hub,*bolts),(-210,y,z),'steel',sub,
        1.482,NX,164,motion=mot,world=True,unit_id=PS_BODY,cat=PS+'1',blocked=[key])
    pulley=sheave(STEER_R,6,53.55).translate((MAIN_BELT,y,z))
    pulley+=lathe([(12.32,-215),(39,-215),(47,-221),(54.3,-221),(54.3,-215.4),
             (48,-215.4),(42,-210),(12.32,-210)],(0,y,z),'x',n=PULLEY_N)
    a.add(key,'Steering pump pulley',cut(pulley,*bolts),(-210,y,z),'powder',sub,
        1.425,NX,147,world=True,motion=mot,cat=PS+'2',blocked=[BELT],
        dims={'outside diameter':2*STEER_R+3},note='Diameter from owner measurement, aftermarket pulley excluded.')
    tools=[]
    # Two long pump bolts to the underside of the filter housing. A
    # third short bolt closes the rear stay around the pressure outlet.
    flanges=[(y-40,z+31),(y+40,z+31)]
    for i,(u,w) in enumerate(flanges,1):
        boss=disc(10.54,58,(-156,u,w),'x',n=22)
        brace=disc(11.,13,(-178.5,y+(u-y)*.66,z+20),'x',n=22)
        parts.extend([boss,hull(brace,disc(10,13,(-178.5,u,w),'x',n=20))])
        tools.append(cyl(4.22,71,(-155,u,w),'x',18))
        anchor=disc(9.46,30,(-112,u,w),'x',n=24)+hull(
              disc(9.46,14,(-104,u,w),'x',n=20),disc(11.55,22,(-76,-187,28),'x',n=20))
        machine(a,FIL,[anchor],[cyl(4.14,27,(-115,u,w),'x',n=18)])
        a.screw(f'ACC_steermount_{i}',PS_BODY,(-185,u,w),8,80,NX,sub=sub,step=1.469,
            title=f'Steering pump mounting bolt {i} · M8 × 80',cat=PS+'4',blocked=[key])
    # Cast-in threaded pressure and return connections.
    for j,xx in enumerate((-141,-166)):
        p=(xx,y-33,z-19)
        parts.extend([disc(12.04,32,(xx,y-37,z-19),'y',n=22),
                      disc(12.7,9,(xx,y-49,z-19),'y',n=6)])
        tools.append(cyl(6.43,42,(xx,y-39,z-19),'y',22))
    # Rear tab and short stay. No fluid reservoir or steering rack.
    tab=(y+14,z+48)
    u,w=tab
    parts.append(hull(disc(8.5,7,(-118.5,u,w),'x',n=20),disc(7,7,(-118.5,y+12,z+23),'x',n=18)))
    tools.append(cyl(4.18,14,(-118,u,w),'x',n=20))
    parts.append(box((14,26,33),(-136,y+28,z-12),r=7,axis='x',bevel=.9))
    tools.append(cyl(10.2,134,(-160,y,z),'x',n=32))
    a.add(PS_BODY,'ZF vane steering pump',cut(union(*parts),*tools),(-127,y,z),'cast',sub,
           1.491,NX,194,cat=PS+'1',world=True,paint='edge',blocked=[key],
           note='The drive flange rotates with the pulley. Pump cartridge internals omitted.')
    a.screw('ACC_steerback',PS_BODY,(-122,u,w),8,20,NX,step=1.475,cat=PS+'5',
         title='Steering pump rear bolt · M8 × 20')
    anchor=hull(disc(9.5,22,(-104,u,w),'x',n=20),disc(13.2,24,(-81,-188,30),'x',n=20))
    machine(a,FIL,[anchor],[cyl(4.24,21,(-108,u,w),'x',n=20),
            cyl(5.23,45,(-79,-188,30),'x',n=22),cyl(12.28,21,(-104.5,-188,30),'x',n=26)])
    a.parts[FIL].blocks.extend([ALT_BODY,PS_BODY])


def roller(a,index,r,w,yz):
    ac=index=='ac'
    fixed=index=='idler'
    x=AC_BELT if ac else MAIN_BELT
    y,z=yz
    p=(x,y,z)
    sub='A/C belt tensioner' if ac else 'Main belt tensioner'
    name={'ac':'A/C tensioning','idler':'Alternator deflection','tension':'Hydraulic tensioning'}[index]
    key='ACC_'+index
    ref=ACB+'2' if ac else AUX+('14' if fixed else '6')
    spindle=key+'bush'
    roller=key+'wheel'
    cover=key+'cap'
    bolt=key+'bolt'
    # Recessed ribs on both faces of the polymer rim.
    blank=union(disc(r,w,axis='x',inner=r-4.1,n=64,bevel=.57),
         disc(17.9,w-4,axis='x',inner=12.13,n=36),ring(r-3.2,17,4,axis='x',n=44))
    ribs=[]
    for j in range(18):
        ribs.append(box((w-5,r-19,2.12),(0,r*.5+7.5,0),r=.72,axis='y').rotate((20*j,0,0)))
    profile=union(blank,*ribs)
    seat=-5
    rear=15. if fixed else 12.5 if ac else 11.4
    bushing=lathe([(5.24,seat),(11.82,seat),(11.82,rear-2.1),(10.61,rear-1),
                   (10.61,rear),(5.24,rear)],axis='x',n=28)
    idler_ratio=-(CRANK_R+PITCH_LINE)/(r+BACK_LINE)
    a.add(roller,name+' roller',profile,p,'plastic',sub,1.446,NX,113,
          motion=spin(r,y,z,idler_ratio),cat=ref,blocked=[CBELT if ac else BELT],
          dims={'OD':2*r,'width':w},fast=[bolt])
    a.add(spindle,name+' roller bearing',bushing,p,'steel',sub,1.447,NX,125,
        cat=ref,unit_id=roller,blocked=[roller])
    cap=lathe([(0,-18.55),(12.46,-18.55),(14.8,-17.14),(15.37,-16.5),(15.37,-w/2-1),
        (11.84,-w/2-1),(11.84,-8.19),(10.33,-8.19),(10.33,-15.9),(0,-15.9)],axis='x',n=38)
    a.add(cover,name+' dust cover',cap,p,'cover',sub,1.379,NX,79,
            cat=ref if ac else AUX+('16' if fixed else '17'),blocked=[CBELT if ac else BELT])
    a.screw(bolt,roller,(x+seat,y,z),10,150 if fixed else 25,NX,
        style='hex' if fixed else 'socket',step=1.415,cat=ref if ac else AUX+('15' if fixed else '7'),
        title=name+' roller bolt',blocked=[cover])
    if fixed:
        a.parts[ALT_BODY].fasteners.append(bolt)
        a.parts[ALT_BODY].blocks.append(roller)
    if index=='tension':
        plate=disc(32,.84,(0,0,0),'x',bevel=.25,inner=11.4,n=40)
        a.add('ACC_mudguard','Tensioner shield',plate,(x+12.05,y,z),'zinc',sub,1.452,
            NX,103,cat=AUX+'19',blocked=[roller])


def tensioner(a):
    sub='Main belt tensioner'
    roller(a,'idler',40,24.,DEFLECT)
    roller(a,'tension',35,23.2,TENSION)
    # Fixed pivot stem, split needle sleeves and rocker.
    cy,cz=-127.,119.
    ty,tz=TENSION
    up=(-147.,84.)
    down=(-114.,14.)
    slot=(-146.,41.)
    tension='ACC_hydraulic'
    m=union(disc(16.71,34,(-183,cy,cz),'x',n=34),
        hull(disc(13.27,17.5,(-199.75,ty,tz),'x',n=22),disc(13,13,(-198,cy,cz),'x',n=22)),
        hull(disc(10,15,(-174.5,*up),'x',n=20),disc(14.,15,(-174.5,cy,cz),'x',n=22)))
    m=cut(m,cyl(12.16,50,(-188,cy,cz),'x',n=28),cyl(5.21,22,(-200,ty,tz),'x',n=20),
          cyl(4.18,24,(-176,*up),'x',n=20))
    a.add(ARM,'Hydraulic tensioner drop arm',m,(-187.5,cy,cz),'cast',sub,1.503,NX,176,
          world=True,cat=AUX+'4',blocked=['ACC_mudguard',tension,'ACC_sleeve_1','ACC_sleeve_2'])
    a.add('ACC_armbush','Drop arm pivot bushing',disc(8.76,35.5,axis='x',inner=4.19,n=26),
        (-183.25,cy,cz),'steel',sub,1.492,NX,138,cat=AUX+'3',blocked=['ACC_mainwasher_1'])
    for j,xx in enumerate((-191.,-174.4),1):
        a.add(f'ACC_sleeve_{j}',f'Needle sleeve {j}',disc(11.98,15.5,axis='x',inner=9,n=26),
            (xx,cy,cz),'bronze',sub,1.499,NX,136,family='ACC_sleeve',
            cat=AUX+'5',blocked=['ACC_armbush'],unit_id=ARM)
    # Triangle carrier against the three machined ears of the filter console.
    row=[(cy,cz),down,slot]
    hubs=[disc(11.45,10,(-160.5,y,z),'x',n=22) for y,z in row]
    raw=union(*(hull(hubs[j-1],hubs[j]) for j in range(3)),
        disc(11.3,17,(-174,*down),'x',n=24),disc(10.64,15,(-172,*slot),'x',n=24))
    holes=[]
    for j,((y,z),length,face) in enumerate(zip(row,(105,50,35),(-201,-197.5,-179.5)),1):
        holes.append(cyl(4.28,49,(-168,y,z),'x',n=18))
        key=f'ACC_mainbolt_{j}'
        a.screw(key,BASEPLATE,(face-1.6,y,z),8,length,NX,sub=sub,step=1.479 if j<3 else 1.505,
           cat=AUX+('11','10','13')[j-1],title=f'Tensioner bolt {j} · M8 × {length}')
        name=f'ACC_mainwasher_{j}'
        a.washer(name,BASEPLATE,(face-.8,y,z),9.1,4.28,1.6,NX,sub=sub,step=1.488 if j<3 else 1.51,
            cat=AUX+'12',blocked=[key],title='Tensioner washer '+str(j))
        # Spacers on the console establish one mounting plane, even when
        # the two lower lugs are carried on webs angled toward the block.
        end=(-76,-145,142) if j==1 else (-80,-164,44)
        foot=hull(disc(11.5,17,(-147,y,z),'x',n=22),disc(10.02,18,end,'x',n=20))
        machine(a,FIL,[foot],[cyl(4.17,65,(-127,y,z),'x',n=18)])
    holes.append(cyl(4.21,12,(-164,*up),'x',n=20))
    a.add(BASEPLATE,'Tensioner carrier plate',cut(raw,*holes),(-155.5,cy,cz),'cast',sub,
          1.521,NX,156,cat=[AUX+'2',AUX+'20'],world=True,blocked=[ARM,tension])
    a.parts[FIL].blocks.append(BASEPLATE)
    # Hydraulic unit. The two eye diameters, barrel and exposed polished
    # piston are distinct components with a telescoping joint.
    p=v((-190,*up))
    q=v((-190,*down))
    d=unit(p-q)
    L=np.linalg.norm(p-q)
    can=union(disc(10.54,15,q,'x',n=24),along(lathe([(0,6),(9,6),(11,9),(11,40),
         (11.9,41),(11.9,45),(9.7,46),(5.91,46),(5.91,14),(0,14)],n=28),d,q))
    stem=union(disc(9.5,16,p,'x',n=24),along(disc(5.66,L-23,(0,0,(L+11)*.5),n=20),d,q))
    can=cut(can,cyl(4.23,22,q,'x',n=20),*(cyl(12.21,10,q+[s*12.5,0,0],'x',n=26) for s in (-1,1)))
    stem-=cyl(4.23,22,p,'x',n=20)
    a.add(tension,'Hydraulic belt tensioner',can,q,'steel',sub,1.489,NX,119,world=True,
          cat=AUX+'8',blocked=['ACC_mainbolt_2'])
    a.add('ACC_rod','Tensioner piston rod',stem,p,'journal',sub,1.49,NX,119,world=True,
          cat=AUX+'8',unit_id=tension)
    a.screw('ACC_eyebolt',tension,p-[8,0,0],8,35,NX,style='socket',step=1.478,cat=AUX+'9',
        title='Damper eye bolt · M8 × 35')


def aircon(a):
    # S54 five-rib compressor. The clutch face, pulley and stationary
    # magnetic coil are separate. The cycle shows an engaged clutch.
    sub='Air conditioning'
    y,z=AIR
    pos=(AC_BELT,y,z)
    m=spin(AIR_R,y,z,(AC_R+PITCH_LINE)/(AIR_R+PITCH_LINE))
    roller(a,'ac',35,22,ACTENS)
    key='ACC_acpulley'
    drive='ACC_clutchface'
    cover=union(disc(33.9,5,(-14,0,0),'x',bevel=.8,n=52),disc(11,9,(-16.3,0,0),'x',n=30),
            disc(7.46,3.4,(-20.7,0,0),'x',n=6))
    for phi in (0,90,180,270):
        cover+=disc(3.85,3.6,(-17.6,24.57,0),'x',n=22).rotate((phi,0,0))
        cover-=ring(28.2,24.6,10,(-14,0,0),'x',n=56,angle=phi+24,arc=42)
    cover+=disc(7.65,42,(8,0,0),'x',n=22)
    a.add(drive,'Magnetic clutch drive plate',cover,pos,'blackbolt',sub,1.579,NX,134,
        motion=m,unit_id=AC_BODY,blocked=[CBELT],note='Clutch engaged for the cycle demonstration.')
    sheave_ring=sheave(AIR_R,5,46)
    sheave_ring+=lathe([(8.14,-11.32),(48,-11.32),(48,10),(45,10),(45,-4),
                        (13,-4),(13,14),(8.14,14)],axis='x',n=64)
    a.add(key,'A/C compressor pulley · 5PK',sheave_ring,pos,'powder',sub,1.586,NX,142,
         motion=m,unit_id=AC_BODY,dims={'outside diameter':110},blocked=[drive])
    a.add('ACC_magnet','A/C clutch field coil',disc(43.8,18,axis='x',bevel=1,inner=16.2,n=48),
          (AC_BELT+5.86,y,z),'steel',sub,1.588,NX,127,unit_id=AC_BODY,blocked=[key])
    case=lathe([(8,-230),(42,-230),(43,-225),(51,-222),(55.5,-218),
            (57,-212),(57,-190),(55.91,-188),(55.91,-183),(57.67,-182),(57.67,-171),
            (56.42,-169),(56.42,-145),(57.9,-143),(57.9,-134),(55.34,-133),
            (55.34,-71),(54,-67),(50,-64),(50,-39),(47,-34),(37,-31),
            (21,-31),(19,-29),(0,-29),(0,-211),(8,-212)],(0,y,z),'x',n=66)
    # Housing through ribs and end-cover bolts.
    ties=[]
    for i,(u,w) in enumerate(clock_points(56.,6,0),1):
        case+=disc(5.6,165,(-126.5,y+u,z+w),'x',n=18)
        ties.extend([cyl(2.83,168,(-127,y+u,z+w),'x',n=16),cyl(4.72,20,(-219,y+u,z+w),'x',n=18)])
        a.screw(f'ACC_accase_{i}',AC_BODY,(-209,y+u,z+w),5,156,NX,style='socket',sub=sub,
            title=f'Compressor case through screw {i}',step=1.569,unit_id=AC_BODY)
    for j,xx in enumerate((-94,-58)):
        case+=box((33,49,23),(xx,y+5,z+54),r=6,bevel=2)
        case+=disc(13.6,9,(xx,y+9,z+67),n=24)
        ties.append(cyl(9.3 if j==0 else 7.4,28,(xx,y+9,z+64),n=20))
        ties.append(cyl(4.18,24,(xx,y-11,z+59),n=20))
    case+=box((24,22,20),(-153,y+33,z+51),r=4.4,bevel=1.23)
    ties.append(box((14.2,15.3,15),(-153,y+33,z+59),r=3))
    ears=[(y-68,z-24),(y-66,z+17),(y-32,z+63)]
    sh=[]
    holes=[]
    anchorpoints=[]
    for j,(u,w) in enumerate(ears,1):
        big=disc(11.82,72,(-176,u,w),'x',n=22)
        case+=hull(big,disc(9.18,66,(-176,y+(u-y)*.73,z+(w-z)*.73),'x',n=22))
        ties.append(cyl(4.29,82,(-175,u,w),'x',n=18))
        pad=disc(11.53,32,(-124,u,w),'x',n=22)
        anchorpoints.append(pad)
        sh.append(pad)
        holes.append(cyl(4.14,24,(-129,u,w),'x',18))
        a.screw(f'ACC_acbolt_{j}',AC_BODY,(-212,u,w),8,90,NX,sub=sub,step=1.567,
              cat=CC+'2',title=f'Compressor mounting bolt {j} · M8 × 90',blocked=[CBELT])
    a.add(AC_BODY,'A/C compressor · 7SBU16C',cut(case,*ties),(-140,y,z),'cast',
           sub,1.577,NX,312,world=True,paint='edge',blocked=[CBELT],
           note='Included per §6, shown unnumbered on the bracket sheet. Exterior case and fittings only.')
    # The support bridges the front sump and the mounting bosses on the side
    # of the block. Its web also carries the independent spring tensioner.
    pads=[]
    for j,(xx,zz) in enumerate([(-29,47),(-29,-22),(24,-22),(52,35),(52,-20)],1):
        yy=108.
        length=50 if j in (1,3) else 30
        thick=length-16
        machine(a,'BLK_block',
             [disc(11.85,19,(xx,98.5,zz),'y',n=20)],
             [cyl(4.16,18,(xx,100,zz),'y',20)])
        sh.append(disc(10.05,thick,(xx,yy+thick*.5,zz),'y',n=20))
        pads.append(disc(9.77,10,(xx,yy+5.1,zz),'y',n=20))
        holes.extend([cyl(4.21,44,(xx,yy+20,zz),'y',18),cyl(7.46,40,(xx,yy+thick+20,zz),'y',22)])
        a.screw(f'ACC_supportbolt_{j}',AC_BASE,(xx,yy+thick,zz),8,length,Y,sub=sub,step=1.639,
             cat=CC+'2',title=f'Compressor carrier bolt {j} · M8 × {length}',blocked=[AC_BODY])
    sh+= [hull(pads[k],pads[j]) for k,j in ((0,1),(1,2),(2,3),(3,4),(4,2),(0,3))]
    sh+= [hull(pads[1],anchorpoints[0]),hull(pads[0],anchorpoints[1]),
         hull(pads[0],anchorpoints[2]),hull(anchorpoints[1],anchorpoints[2]),hull(*anchorpoints[:2])]
    tension='ACC_actension'
    u,w=ACTENS
    hub=(106.,-37.)
    anchor=disc(23.8,33,(-202.5,*hub),'x',n=32,bevel=1.5)
    arm=hull(disc(13.27,15,(-224.8,u,w),'x',n=20),
        disc(13.15,17.3,(-222.,*hub),'x',n=20))
    anchor=union(anchor,arm,disc(16.6,5,(-220,*hub),'x',bevel=.62,n=24))
    bolts=[(81.,-29.),(122.,-55.)]
    mounts=[]
    for j,(cy,cz) in enumerate(bolts,1):
        anchor+=hull(disc(8.45,17,(-194.5,cy,cz),'x',n=18),
                     disc(9,15,(-194.5,*hub),'x',n=18))
        anchor-=cyl(4.25,25,(-194,cy,cz),'x',n=18)
        anchor-=cyl(7.47,15,(-210.5,cy,cz),'x',n=22)
        mounts.append(disc(9.71,53,(-159.5,cy,cz),'x',n=20))
        holes.append(cyl(4.2,26,(-174,cy,cz),'x',18))
        a.screw(f'ACC_actensbolt_{j}',tension,(-203,cy,cz),8,35,NX,sub=sub,
                step=1.613,cat=ACB+'3',title=f'A/C tensioner screw {j} · M8 × 35')
    anchor-=cyl(5.27,22,(-225,u,w),'x',n=20)
    sh.extend([hull(mounts[0],mounts[1]),hull(mounts[1],anchorpoints[0])])
    a.add(tension,'A/C spring tensioner',anchor,(-186,*hub),'cast',sub,1.624,
          NX,127,world=True,blocked=['ACC_acwheel'],cat=ACB+'2')
    # Machined cradle clears the barrel below the three casting lugs.
    holes.extend([cyl(91.75,33,(-132,0,0),'x',n=88),
                  cyl(63.42,149,(-116,y,z),'x',n=66),
                  *(cyl(12.92,60,(-170,u,w),'x',n=24) for u,w in ears)])
    a.add(AC_BASE,'Compressor support casting',cut(union(*sh),*holes),(-29,108,47),'cast',sub,
          1.652,Y,249,world=True,cat=CC+'1',blocked=[AC_BODY,tension])
    a.parts['BLK_block'].blocks.append(AC_BASE)


def construct(a):
    belts(a)
    harmonic(a)
    alternator(a)
    steering(a)
    tensioner(a)
    aircon(a)
