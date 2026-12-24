"""Twin gerotors, oil routing, two-level wet sump and thermostatic filter."""
from assembly import *
from drives import *
from timing import cut_in,spline
from hardware import machine

DRIVE='04-OIL-pump-drive:'
PAN='04-OIL-pan-dipstick:'
FILTER='04-OIL-filter:'
PUMP='OIL_pump'
PLATE='OIL_pumpcover'
SUMP='OIL_pan'
FILT='OIL_filterhousing'
PUMP_Y,PUMP_Z=PUMP_CENTER
OIL_RATIO=PRIMARY_TEETH/OIL_TEETH
ROTOR_X=-47.9
PUMP_BOLTS=[(-27,-80),(-27,80),(61,80)]
PICKUP=(318.,32.)
DRAIN=(446.,45.)
LEVEL=(384.,-34.)
DIP=(291.,-91.5)
FILTER_X=-89.
FILTER_Y=-214.
FILTER_Z=163.
FILTER_BOTTOM=FILTER_Z+9
FILTER_TOP=FILTER_BOTTOM+112
FILTER_POINTS=[(-33,61),(-8,60),(18,100),(-37,115),(12,157),(-36,186)]
GERO_E=2.85
GERO_N=6


def rotor_contours():
    # Clearance envelope in coordinates rotating with the annulus. A given
    # inner lobe passes through one tooth period in the annulus frame.
    n=GERO_N
    theta=np.linspace(0,2*pi,round((48 if FULL else 23)*n),endpoint=False)
    profile=lambda angle:17.45+3.24*np.cos(n*angle)-.53*np.cos(2*n*angle)
    inner=np.column_stack((np.cos(theta),np.sin(theta)))*profile(theta)[:,None]
    outer_t=np.linspace(0,2*pi,(n+1)*(48 if FULL else 24),endpoint=False)
    outer_r=np.zeros_like(outer_t)
    for a in np.linspace(0,2*pi/n,241):
        # The inner rotor turns about its own centre and that centre traces
        # a small circle in this coordinate system.
        shift=np.exp(-1j*n*a)*GERO_E
        path=profile(theta)*np.exp(1j*(theta+a))-shift
        radii=np.interp(outer_t,np.angle(path),abs(path),period=2*pi)
        outer_r=np.maximum(outer_r,radii)
    outside=np.column_stack((np.cos(outer_t),np.sin(outer_t)))*(outer_r+.28)[:,None]
    return section(inner),section(outside)


def shaft_and_drive(a):
    ratio=OIL_RATIO
    sub='Pump drive'
    y,z=PUMP_CENTER
    pivot=(0,y,z)
    drive={'kind':'spin','ratio':ratio,'pivot':pivot}
    sprocket='OIL_sprocket'
    shaft='OIL_spindle'
    axle=lathe([(0,-76.5),(4.56,-76.5),(5,-75.95),(5,-66.95),(5.65,-66.9),
                (5.65,-57.3),(7.45,-57.3),(7.45,11),(6.75,11.7),(0,11.7)],axis='x',n=40)
    axle+=spline(9.4,-66.9,6.58,5.55,24)
    a.add(shaft,'Oil pump drive spindle',axle,(0,y,z),'steel',sub,10.91,NX,159,cat=DRIVE+'1',
          blocked=[PLATE],motion=drive,unit_id=PUMP)
    teeth=tooth_band(OIL_TEETH,PUMP_PHASE,4.47,pilot=31.5)
    wheel=union(teeth.translate((OIL_X,0,0)),
                lathe([(0,-67),(14,-67),(25,-64.94),(33,-64.94),(33,-60.46),
                       (21,-60.46),(12,-57.55),(0,-57.55)],axis='x',n=72))
    wheel-=spline(14,-69,6.58,5.55,24,0,.13)
    a.add(sprocket,'Oil pump sprocket',wheel.translate((-OIL_X,0,0)),(OIL_X,y,z),'steel',sub,
          10.76,NX,156,cat=DRIVE+'2',motion=drive,blocked=['OIL_chain_001'],paint='edge',
          dims={'tooth count':OIL_TEETH,'drive pitch':PITCH},
          note='Tooth count from the outer profile in the 11411317284 product photograph.')
    nut_id='OIL_nut'
    m=union(disc(9.44,7.9,(-3.95,0,0),'x',n=6,inner=5.1),ring(10,5.1,1,(-.5,0,0),'x',n=24))
    m-=cyl(5.14,11,(-4,0,0),'x',28)
    a.add(nut_id,'M10 × 1 left-hand pump nut',m,(-67,y,z),'zinc',sub,10.59,NX,73,cat=DRIVE+'3',
          motion=drive,blocked=[SUMP],dims={'[K] thread diameter':10,'[K] pitch':1})
    a.parts[sprocket].fasteners.append(nut_id)
    a.log(sprocket,'outer teeth',OIL_TEETH,'Count on the complete silhouette, BimmerWorld part 11411317284')
    a.log(sprocket,'centre Y / Z',f'{y:.5g} / {z:.5g}','Chain pitch closure for the proposed drive-centre angle')
    # Tangent-mounted pad and pivot shoulder on the slack span.
    def shoe(z,off):
        y0,z0=oil_yz(0)
        y1,z1=oil_yz(PUMP_SPAN)
        return (y0+(z-z0)*(y1-y0)/(z1-z0)-off,z)
    yy,zz=shoe(-47.,12.6)
    rail=union(panel([shoe(-30,4.67),shoe(-103,4.82),shoe(-114,10),shoe(-42,18.6)],-68.3,-57.16,fillet=2),
               disc(8.3,11.14,(-62.73,yy,zz),'x',bevel=.6,n=28))
    rail-=cyl(3.72,18,(OIL_X,yy,zz),'x',n=22)
    for t in [-65,-78,-89]:
        rail-=cyl(2.35,19,(OIL_X,*shoe(t,9)),'x',n=18)
    a.add('OIL_tensioner','Oil pump chain tensioner',rail,(OIL_X,yy,zz),'nylon',sub,10.7,NX,89,
          world=True,blocked=['OIL_pinclip'],cat=DRIVE+'13')
    seat=lathe([(0,-70.85),(3,-70.85),(3,-68.4),(3.54,-68.4),(3.54,-56.9),
                (5,-56.9),(5,-55.56),(3.2,-55.56),(3.2,-44.9),(0,-44.9)],(0,yy,zz),'x',22)
    a.add('OIL_tensionpin','Chain tensioner pivot',seat,(-55.56,yy,zz),'steel',sub,10.72,
          NX,16,world=True,blocked=['OIL_tensioner'],cat=DRIVE+'14')
    a.add('OIL_pinclip','Pivot retaining clip',ring(5.2,3.06,1,axis='x',n=fit(22),arc=315),
          (-69.05,yy,zz),'spring',sub,10.69,NX,57,cat=DRIVE+'15',blocked=[SUMP])
    cap='BLK_maincap_m1'
    # The stop meets the thin spring arm rather than passing through the blade.
    pos=(-57.5,-33.3,-28.76)
    arm=panel([(-31.25,-43),(-30.2,-30.4),(-30.2,-27),(-31.7,-24.4),
               (-30.15,-24.4),(-28.9,-26.85),(-28.9,-30.4),(-29.9,-43)],-66.4,-58.8,fillet=.34)
    machine(a,'OIL_tensioner',[arm])
    a.add('OIL_tensiondowel','Tensioner stop pin, 6 × 32',disc(3,32,pos,'x',bevel=.26,n=20),
          (-55.5,*pos[1:]),'steel',sub,10.725,NX,16,world=True,cat=DRIVE+'16',
          dims={'[K] diameter':6,'[K] length':32},blocked=['OIL_tensioner'])
    lug=hull(disc(6.3,13,(-49,yy,zz),'x',bevel=.4,n=24),
             disc(6.75,13,(-49,-28,-36),'x',bevel=.5,n=24))
    lug-=cyl(9.28,27,(-45.5,-46,-47),n=28)
    machine(a,cap,[lug],[cyl(3.34,14,(-49.5,yy,zz),'x',20),
                         cyl(3.13,16,(-48.5,*pos[1:]),'x',20)])
    a.parts[cap].family=cap
    a.parts[cap].blocks.extend(['OIL_tensionpin','OIL_tensiondowel'])
    add_chain(a,True)
    a.parts['OIL_chain_001'].blocks.extend([nut_id,'OIL_tensioner'])
    a.parts['TIM_cranksprocket'].blocks.append('OIL_chain_001')


def pump(a):
    sub='Oil pump'
    y,z=PUMP_CENTER
    cy=y+GERO_E
    x0=-48
    forms=[disc(36,65,(-15.5,cy,z),'x',bevel=1.6,n=56),
           box((52,46,52),(-15,2,z),r=9,axis='x',bevel=2),
           disc(11,63,(-22.5,-23,z-17),'y',bevel=.72,n=28)]
    drills=[cyl(27.22,52,(-25,cy,z),'x',n=60),cyl(7.61,21,(3,y,z),'x',n=44),
            cyl(7.2,52,(-22.5,-33,z-17),'y',n=32),
            cyl(7.94,1.57,(-22.5,-53.26,z-17),'y',n=32)]
    cover=[disc(35.8,7,(-51.5,cy,z),'x',bevel=1,n=56),
           box((7,44,51),(-51.5,2,z),r=8,axis='x',bevel=1)]
    ctools=[cyl(7.6,12,(-51,y,z),'x',44)]
    coverbolts=[]
    for i,(yy,zz) in enumerate(clock_points(30.6,6,30)):
        if i in [2,3]:continue
        yy+=cy;zz+=z
        forms.append(disc(6.22,26,(-35,yy,zz),'x',bevel=.4,n=20))
        cover.append(disc(6.2,7,(-51.5,yy,zz),'x',bevel=.4,n=20))
        ctools.extend([cyl(2.69,12,(-51,yy,zz),'x',16),cyl(4.73,4,(-55,yy,zz),'x',22)])
        drills.append(cyl(2.62,13,(-43,yy,zz),'x',16))
        coverbolts.append((-53,yy,zz))
    # The casting bridges the pan opening. The bolts engage bosses inside
    # the rail, independent of the smaller perimeter bolts.
    for i,(x,yy) in enumerate(PUMP_BOLTS):
        base=(x,yy,-75)
        forms.extend([disc(10.4,29.9,base,bevel=.8,n=26),
                      hull(cyl(8,10,(x,yy,-76),n=16),
                           cyl(8,10,(min(x,8),61 if yy>0 else -9,z+18),n=16))])
        drills.extend([cyl(4.3,64,(x,yy,-75),n=20),cyl(7.43,73,(x,yy,-126.45),n=24)])
        register=hull(disc(10.47,22,(x,yy,-49),bevel=.93,n=22),
                      disc(9.68,21,(x,yy*1.18,-49.5),bevel=.91,n=22))
        machine(a,'BLK_block',[register],[cyl(4.15,21,(x,yy,-52),n=20)])
    forms.extend([box((65,17,22),(-15,1,z+28),r=5,bevel=1.4),
                  disc(15.5,18,(14,36,z),'x',bevel=.75,n=fit(36)),
                  disc(11.55,24,(11,0,z),'x',bevel=.8,n=26)])
    # Intake from the large rear pick-up, and discharge to the smaller
    # scavenge return. The front strainer enters the side of the housing.
    drills.extend([cyl(12.2,23,(14,36,z),'x',n=fit(32)),cyl(7.35,34,(9,0,z),'x',n=28),
                   cyl(8.1,32,(-28,-14,z+3.9),'y',n=24),
                   cyl(4.2,42,(-37,14,z),'y',n=20),cyl(4.68,33,(-6,13,z+10),'y',n=24)])
    raw=cut(union(*forms),*drills)
    a.add(PUMP,'Supply and scavenge oil pump',raw,(0,cy,z),'cast',sub,10.88,NZ,204,cat=DRIVE+'1',
          world=True,paint='edge',blocked=['OIL_sprocket','OIL_mainpickup','OIL_transfer','OIL_frontpickup'],
          note='Two driven inner rotors and two eccentric annuli. Reconstructed gerotor profiles and cast bridge.')
    a.add(PLATE,'Pump end plate',cut(union(*cover),*ctools),(x0,cy,z),'cast',sub,10.9,NX,95,
          world=True,blocked=[PUMP],unit_id=PUMP,cat=DRIVE+'1')
    for i,pos in enumerate(coverbolts,1):
        a.screw(f'OIL_pumpcoverbolt_{i}',PLATE,pos,5,16,NX,step=10.89,unit_id=PUMP,
                style='socket',title=f'Pump end plate screw {i}',cat=DRIVE+'1',
                note='Housing fastener, estimated. Callouts 6 and 17 are instead the transfer and suction flanges.')
    for i,(x,yy) in enumerate(PUMP_BOLTS,1):
        a.screw(f'OIL_pumpbolt_{i}',PUMP,(x,yy,-89.95),8,45,NZ,step=10.85,style='socket',
                title='Pump bridge bolt '+str(i),cat=DRIVE+'4',blocked=['OIL_sprocket'])
    master,annulus=rotor_contours()
    for j,(title,x,depth) in enumerate([('scavenge',-47.9,15),('supply',-24.82,24.7)]):
        inner=turn(M.extrude(master,depth),'x')-cyl(7.57,depth+2,(depth/2,0,0),'x',n=44)
        ringrotor=cyl(27.06,depth,(depth/2,0,0),'x',n=60)-turn(M.extrude(annulus,depth+1),'x').translate((-.5,0,0))
        # Cross sections use x,y before the turn about Y, putting the
        # reference lobe along -Z. Roll it back onto the eccentric axis.
        for label,m,yy,ratio in [('inner',inner,y,OIL_RATIO),('outer',ringrotor,cy,OIL_RATIO*GERO_N/(GERO_N+1))]:
            a.add(f'OIL_{title}_{label}',title.title()+' '+label+' rotor',m.rotate((90,0,0)),
                  (x,yy,z),'steel',sub,10.92+j*.02,NX,128,unit_id=PUMP,blocked=[PLATE],cat=DRIVE+'1',
                  motion={'kind':'spin','ratio':ratio},paint='edge',
                  dims={'lobes':GERO_N+(label=='outer'),'eccentricity':GERO_E})
    divider=disc(27.1,7.85,axis='x',inner=11.01,bevel=.3,n=64)
    divider-=union(*(cyl(2.12,10,(0,t*18,0),'x',18) for t in [-1,1]))
    a.add('OIL_divider','Pump chamber divider',divider,(-28.87,cy,z),'cast',sub,10.93,NX,100,
          cat=DRIVE+'1',unit_id=PUMP,blocked=['OIL_scavenge_outer','OIL_scavenge_inner'])
    # Exploded control valve in BMW TIS R11 0786. The stem, spring,
    # hollow sleeve, O-ring and internal circlip seat independently.
    piston=lathe([(0,-39.72),(2.85,-39.72),(3.19,-39.38),(3.19,-25),
                  (6.67,-25),(7.01,-24.56),(7.01,-20.72),(5.51,-20.16),
                  (5.51,-14),(7.01,-13.52),(7.01,-8.5),(6.68,-8.05),(0,-8.05)],
                 (0,25,0),axis='y',n=32)
    a.add('OIL_regulator','Oil pressure control plunger',piston,(-22.5,-25,z-17),'journal',sub,10.95,NY,
          86,cat=DRIVE+'1',unit_id=PUMP,blocked=['OIL_regulatorspring'])
    a.add('OIL_regulatorspring','Pressure control spring',coil(4.88,.69,22.79,8,axis='y'),
          (-22.5,-47.89,z-17),'spring',sub,10.94,NY,71,unit_id=PUMP,blocked=['OIL_regulatorplug'],
          flex=True,cat=DRIVE+'1')
    sleeve=lathe([(0,0),(6.62,0),(7.03,.3),(7.03,1.08),(5.58,1.08),(5.58,2.86),
                  (7.03,2.86),(7.03,10.42),(6.69,10.8),(6.03,10.8),(5.9,10.5),
                  (5.9,4.68),(5.56,4.4),(0,4.4)],axis='y',n=32)
    a.add('OIL_regulatorplug','Oil relief sleeve',sleeve,(-22.5,-52.39,z-17),'steel',sub,
          10.93,NY,65,unit_id=PUMP,blocked=['OIL_regulatorclip'],cat=DRIVE+'1')
    a.add('OIL_regulatorseal','Relief sleeve O-ring',torus(6.37,.72,axis='y',n=28),
          (-22.5,-50.42,z-17),'rubber',sub,10.935,NY,65,flex=True,unit_id=PUMP,
          blocked=['OIL_regulatorplug'],cat=DRIVE+'1')
    a.add('OIL_regulatorclip','Relief sleeve circlip',ring(7.76,6.16,1.3,axis='y',n=32,arc=327,angle=5),
          (-22.5,-53.26,z-17),'spring',sub,10.925,NY,60,flex=True,unit_id=PUMP,
          blocked=[PUMP],cat=DRIVE+'1',note='BMW R11 0786 internal clip. Contraction for release is implicit.')
    a.log(PUMP,'pressure / scavenge chamber width','24.7 / 15','Proposed two-cavity housing per BMW training p. 10')
    a.log(PUMP,'rotor lobe counts','6 / 7','Estimated conjugate profile. The annulus envelope is derived over one lobe period.')

def pickup_bell(r,p,n=44):
    # Formed bell mouth and machined lip. Lower face is open.
    return lathe([(r*.44,25),(r*.52,25),(r*.52,18),(r*.63,14),(r*.93,6),
                  (r,5),(r,1),(r*.96,0),(r*.91,0),(r*.91,4),
                  (r*.62,12.4),(r*.44,16)],p,n=n)


def strainer(a,owner,p,r,no):
    # Wire support lattice as actual through-openings in the pickup plate.
    name=owner+'_screen'
    disk=cyl(.897*r,1,n=40)
    disk=cut(disk,*(box((3.92,3.92,3),(x,y,0)) for x in np.arange(-5,6)*5 for y in np.arange(-5,6)*5
                    if hypot(x,y)<.89*r-3.2))
    a.add(name,'Pickup strainer · '+no,disk,p,'stainless','Oil pickups',10.56,NZ,75,
          blocked=[owner],cat=DRIVE+('8' if no=='rear' else '1'),unit_id=owner)


def pickups(a):
    sub='Oil pickups'
    y,z=PUMP_CENTER
    pickup='OIL_mainpickup'
    transfer='OIL_transfer'
    small='OIL_frontpickup'
    # The two small and large circuits terminate separately in the rear sump.
    p=(361,32,-222.)
    r=25.
    body=pipe([(15,36,z),(52,36,z),(102,32,-108),(292,32,-108),
               (361,32,-151),(361,32,-199)],12,bend=26,n=fit(24),inner=10.24)
    flange=disc(14.9,4,(25,36,z),'x',bevel=.52,inner=10.25,n=fit(36))
    body=union(body,flange,pickup_bell(r,p))
    body-=ring(14.5,10.98,2.75,(19.5,36,z),'x',fit(32))
    # A single clamping ear retains the O-ring spigot. The two smaller
    # ears on the transfer pipe carry their own pair of M5 fasteners.
    def pipe_ear(form,owner,key,cy,socket_y,socket_z,face,position):
        idx=17 if owner==pickup else 6
        c=(socket_y,socket_z)
        h=face-23
        x=23+h/2
        ear=hull(disc(5.51,h,(x,*c),'x',.48,n=20),
                 disc(4.1,h,(x,(cy*2+socket_y*3)/5,(z*2+socket_z*3)/5),'x',.48,n=20))
        # Ream after casting the ear so that no tab enters either oilway.
        form=cut(form+ear,cyl(2.67,7,(x,*c),'x',18),
                 cyl(10.24 if idx==17 else 5.45,8,(x,cy,z),'x',24 if idx==17 else 20))
        pad=hull(disc(5.94,16,(15,*c),'x',.72,n=22),
                 disc(4.03,16,(15,(cy+socket_y)/2,(z+socket_z)/2),'x',.72,n=18))
        machine(a,PUMP,[pad],[cyl(2.62,15.1,(16,*c),'x',18),
                cyl(12.2 if idx==17 else 7.35,22,(14,cy,z),'x',fit(32 if idx==17 else 28))])
        a.screw(key,owner,(face,*c),5,16,X,style='socket',step=10.45,
                sub=sub,cat=DRIVE+str(idx),title=position+' flange screw · M5 × 16',
                blocked=['OIL_sprocket'])
        return form
    body=pipe_ear(body,pickup,'OIL_pickupbolt',36,53.5,z+9.1,27,'Suction')
    a.add(pickup,'Main supply pickup',body,(23,36,z),'cast',sub,10.51,X,160,
          world=True,cat=DRIVE+'8',blocked=[SUMP],
          note='Large intake from the rear reservoir to the supply stage.')
    a.add('OIL_pickupseal','Supply joint O-ring',torus(11.58,.54,axis='x',n=fit(36)),
          (19.5,36,z),'rubber',sub,10.57,X,69,flex=True,cat=DRIVE+'9',blocked=[pickup])
    strainer(a,pickup,(361,32,p[2]+1.45),r,'rear')
    return_pipe=pipe([(14,0,z),(49,0,z),(101,-7,-106),(278,-7,-106),
                      (321,-7,-126),(321,-7,-176)],7.12,bend=17,n=20,inner=5.45)
    return_pipe+=disc(10.2,3,(24.5,0,z),'x',bevel=.4,inner=5.47,n=24)
    for j,yy in enumerate((-13.3,13.3),1):
        return_pipe=pipe_ear(return_pipe,transfer,f'OIL_returnbolt_{j}',0,yy,z,26,'Return')
    a.add(transfer,'Scavenge transfer pipe',return_pipe,(23,0,z),'steel',sub,10.494,X,159,
          world=True,cat=DRIVE+'7',blocked=[SUMP],
          note='Transfers oil from the shallow front sump into the deeper rear sump.')
    tip=(-28.,-72.,-168.)
    end=pipe([(-28,-14,z+3.9),(-28,-72,z+3.9),(-28,-72,-145)],7.84,bend=14,n=20,inner=6.1)
    end=union(end,pickup_bell(16,tip,32),disc(8.4,3,(-28,-22.5,z+3.9),'y',inner=6.2,n=28))
    a.add(small,'Front scavenge pickup',end,(-28,-21,z+3.9),'cast',sub,10.53,NY,101,cat=DRIVE+'1',
          world=True,blocked=[SUMP])
    strainer(a,small,(-28,-72,tip[2]+1.4),16,'front')
    # BMW TIS 11 21 531 R11 2255. Both feet are trapped between a main
    # cap and the bolt heads. The two stamped hangers have different slots.
    for i,station in enumerate([3,5],1):
        x=MAIN[station-1]
        key=f'OIL_strap_{i}'
        cap=f'BLK_maincap_m{station}'
        slots='vertical' if i==1 else 'horizontal'
        y=28.4
        height=-80 if i==1 else -86
        root=-97.2 if i==1 else -114.2
        profiles=[]
        bolts=[]
        for s,side in [(-1,'intake'),(1,'exhaust')]:
            xx=s*46
            tab=hull(disc(9.54,1.82,(x,xx,-36.95),bevel=.25,n=24),
                     box((15.6,3,1.82),(x,s*36.15,-36.95),r=.97,bevel=.23))
            tab-=cyl(5.35,6,(x,xx,-37),n=22)
            profiles.extend([tab,box((15.6,1.83,35.41),(x,s*35.54,-53.93),r=.75,bevel=.25)])
            capbolt=f'BLK_capbolt_m{station}_{side}'
            a.parts[capbolt].p=(x,xx,-37.91)
            bolts.append(capbolt)
        profiles.append(box((15.6,72,1.88),(x,0,-71.28),r=.85,bevel=.24))
        lug=hull(disc(7.65,2.28,(x+6.6,y,height),'x',.27,n=22),
                 box((2.28,15.3,2.82),(x+6.6,y,-71.2),axis='x',r=.95,bevel=.21))
        spans=[(y,height+t) if i==1 else (y+t,height) for t in [-1.38,1.38]]
        lug-=hull(*(cyl(3.31,4,(x+6.6,*p),'x',20) for p in spans))
        bracket=union(*profiles,lug)
        a.add(key,f'Oil pipe support · main {station}, {slots} slot',bracket,(x,0,-36.04),'zinc',sub,
              13.32,NZ,123,world=True,blocked=[pickup,transfer],fast=bolts,
              cat=DRIVE+('10' if i==1 else '18'),note='BMW TIS 11 21 531 R11 2255. Bend radii and drop are estimates.')
        a.parts[cap].blocks.append(key)
        prefix=f'OIL_strapbolt_{i}'
        area=hull(disc(6.36,14.3,(x+15.03,y,height),'x',.64,n=20),
                  disc(6,8,(x+11.9,y,root),'x',.48,n=20))
        machine(a,pickup,[area],[cyl(3.13,15.15,(x+14.25,y,height),'x',20)])
        a.screw(prefix,key,(x+5.46,y,height),6,16,NX,step=10.468,
                title=f'Pickup support bolt · main {station}',cat=DRIVE+'11',blocked=[SUMP])
        a.parts[pickup].fasteners.append(prefix)
    a.parts[pickup].blocks.append(transfer)


PAN_Z=-60.78
BOTTOM=-236.
def sump_outline(inset):
    # Longitudinal profile includes the bridge over the front subframe.
    i=inset
    raw=[(-103+i,-60),(523-i,-60),(523-i,-104),(513-i,-164),(503-i,-211),
         (477-i,BOTTOM+i),(336+i,BOTTOM+i),(301+i,-205),(277+i,-153),
         (257+i,-128+i),(141-i,-128+i),(112-i,-162+i),(88-i,-182+i),
         (-71+i,-182+i),(-97+i,-151),(-103+i,-103)]
    raw[0]=(-103+i,-55 if inset else PAN_Z)
    raw[1]=(523-i,-55 if inset else PAN_Z)
    return raw


def sump(a):
    sub='Oil sump'
    shell=panel(sump_outline(0),-98,98,axis='y',fillet=9)
    core=panel(sump_outline(5),-92.8,92.8,axis='y',fillet=8)
    # Locally broaden the rear oil volume. The sealing flange follows
    # the pan rails irrespective of the width of the lower reservoir.
    outer=[shell,box((627,232,7.3),(210,0,PAN_Z-3.65),r=13,bevel=1.05),
           box((167,228,109),(404,0,-171.5),r=24,axis='x',bevel=15),
           box((192,215,76),(403,0,-137),r=12,bevel=6),
           box((183,194,12),(408,0,-230),r=12,bevel=2)]
    core=union(core,box((156,217,99),(404,0,-171.5),r=18,axis='x',bevel=10),
               box((180,205,65),(403,0,-137),r=11,bevel=4),
               box((601,194,34),(208,0,-61),r=12,bevel=3))
    # Wall stock around the access wells. A continuous aluminium sleeve
    # separates every screw and socket channel from the wet interior.
    core=cut(core,*(cyl(11.84,204,(x,y,-158),n=24) for x,y in PAN_HOLES if x>275))
    drainx,drainy=DRAIN
    lx,ly=LEVEL
    outer+= [disc(16,12,(drainx,drainy,-235),bevel=1.75,n=32),
             disc(43,12,(lx,ly,-235),bevel=2.,n=56)]
    drill=[core,cyl(6.1,19,(drainx,drainy,-234),n=fit(28)),cyl(24.85,19,(lx,ly,-233),n=48)]
    sensor_holes=[(lx+x,ly+y) for x,y in clock_points(33.8,3,90)]
    for x,y in sensor_holes:
        outer.append(disc(7.63,20,(x,y,-231),n=24))
        drill.append(cyl(3.18,24,(x,y,-232),n=20))
    for x,y in PAN_HOLES:
        outer.append(disc(8.5,8.45,(x,y,PAN_Z-4.225),bevel=.48,n=20))
        # Two long rear screws pass through deep cast chimneys.
        h=75 if x==510 else 0
        if h:
            outer.extend([disc(9.65,77,(x,y,-105.73),bevel=1.11,n=24),
                          box((16,18,74),(x,y*.907,-104.6),r=4.7,bevel=1.02)])
        drill.extend([cyl(3.32,27+h,(x,y,-67-h/2),n=18),
                      cyl(7.09,176-h,(x,y,-157.23-h/2),n=20)])
        # Cast gussets with a shallow round foot at the wall.
        reach=36 if x<275 else 48
        outer.append(panel([(y*.84,-64),(y*1.008,-64),(y*.864,-64-reach)],
                            x-2,x+2,fillet=1.1))
    for side in (-1,1):
        for x,z,h in [(30,-115,95),(370,-168,112),(450,-168,112)]:
            yy=(97 if x<200 else 113)*side
            outer.append(box((4,8,h),(x,yy,z),r=1.3,bevel=.92))
        # A stiffening bead around the rear sumps.
        for z in (-157,-171,-185):
            outer.append(box((146,6,4),(404,side*113,z),r=1.35,bevel=.81))
    for y in (-67,-34,0,34,67):
        outer.append(box((137,5,8),(-2,y,-181),r=2,bevel=1.3))
    # Side inspection plate and a separate dipstick boss.
    sx,sy,sz=73,-104,-131
    sideholes=[(sx+x,sz+z) for x,z in clock_points(25.5,3,90)]
    outer.append(disc(32,13,(sx,sy+6.5,sz),'y',bevel=1.4,n=48))
    drill+=[cyl(18.5,25,(sx,sy+5,sz),'y',32),*(cyl(3.16,19,(x,-99,z),'y',18) for x,z in sideholes)]
    sump_tube=(288,-95,-100)
    outer.append(disc(16.2,28,sump_tube,'y',bevel=1.2,n=32))
    drill.extend([cyl(9.06,38,(288,-93,-100),'y',n=28),cyl(12.76,11,(288,-106.2,-100),'y',32)])
    outer=union(*outer)
    body=cut(outer,*drill)
    a.add(SUMP,'Twin-sump oil pan',body,(207.5,0,PAN_Z),'cast',sub,10.34,NZ,265,
          cat=PAN+'1',world=True,paint='faces',blocked=['OIL_pangasket_dip'],
          note='Shallow front well, subframe relief and deep rear sump. Estimated longitudinal section.')
    rim=cut(box((622,230,.78),(208,0,-60.39),r=13),
            box((605,193,3),(210,0,-60.39),r=12),*(cyl(3.3,3,(x,y,-60),n=18) for x,y in PAN_HOLES))
    a.add('OIL_pangasket','Steel sump gasket',rim,(210,0,-60),'mls',sub,10.39,NZ,103,
          cat=PAN+'5',world=True,blocked=[SUMP],flex=True)
    for i,(x,y) in enumerate(PAN_HOLES,1):
        l=(95 if x==510 else 16 if i in (1,2,3) else 25 if i in (4,25,26) else 20)
        a.screw(f'OIL_panbolt_{i:02d}',SUMP,(x,y,PAN_Z-8.45-(75 if l==95 else 0)),6,l,NZ,step=10.29,
                title=f'M6 × {l} sump flange screw {i}',cat=PAN+{16:'8',25:'9',20:'10',95:'11'}[l])
    a.parts['TIM_case'].blocks.append('OIL_pangasket')
    # Thermal level probe, sensor gasket and mount.
    sensor='OIL_levelsensor'
    probe=union(disc(40.5,6,(0,0,-3),bevel=1.7,n=52),disc(22.6,16,(0,0,-5),bevel=1.1,n=40),
                disc(8.75,76,(0,0,40),bevel=1,n=26),disc(6.2,29,(0,0,91),n=24),
                box((29,34,14),(19,0,-13),r=3.4,bevel=1.4))
    probe=cut(probe,box((16,24,7),(30,0,-13),r=2.4,axis='x'),
              *(cyl(3.41,24,(x-lx,y-ly,-6),n=18) for x,y in sensor_holes),
              *(cyl(5.51,18,(x-lx,y-ly,-15),n=20) for x,y in sensor_holes))
    a.add(sensor,'Thermal oil level sensor',probe,(lx,ly,-242.5),'plastic',sub,10.19,NZ,174,
          cat=PAN+'12')
    for i,(x,y) in enumerate(sensor_holes,1):
        a.screw(f'OIL_levelbolt_{i}',sensor,(x,y,-248.5),6,25,NZ,step=10.15,cat=PAN+'14',
                title='Level sensor screw '+str(i))
    a.add('OIL_levelseal','Level sensor gasket',ring(29.8,24.9,1.5,n=48),(lx,ly,-241.75),
          'rubber',sub,10.22,NZ,104,cat=PAN+'13',blocked=[sensor])
    a.screw('OIL_drainplug',SUMP,(drainx,drainy,-242.5),12,12,NZ,step=10.07,cat=PAN+'3',
            title='M12 × 1.5 oil drain plug')
    a.add('OIL_drainseal','Drain plug sealing ring',ring(8.5,6.12,1.5,n=32),(drainx,drainy,-241.75),
          'copper',sub,10.09,NZ,72,blocked=['OIL_drainplug'],cat=PAN+'4')
    window='OIL_inspection'
    for name,mat,d,l,order,title,tag in [(window,'machined',5,-108,10.16,'Sump inspection cover','6'),
          (window+'seal','gasket',1.5,-104.75,10.18,'Sump inspection gasket','7')]:
        plate=disc(31,d,(sx,l,sz),'y',bevel=.58,inner=(18 if mat=='gasket' else 0),n=44)
        plate=cut(plate,*(cyl(3.29,17,(x,l,z),'y',18) for x,z in sideholes))
        a.add(name,title,plate,(sx,l+d/2,sz),mat,sub,order,NY,125,cat=PAN+tag,world=True,
              blocked=[window] if mat=='gasket' else [])
    for i,(x,z) in enumerate(sideholes,1):
        a.screw(f'OIL_inspectionbolt_{i}',window,(x,-110.5,z),6,16,NY,step=10.12,cat=PAN+'8')
    a.parts[SUMP].blocks.extend(['OIL_levelseal','OIL_drainseal','OIL_inspectionseal'])
    a.log(SUMP,'front and rear floor Z','-182 / -236','Estimated around pump and pick-up lengths. BMW training pp. 9–10 identifies the two sumps.')

def dipstick(a):
    tube='OIL_dipsticktube'
    stick='OIL_dipstick'
    sub='Oil gauge'
    curve=[(288,-83,-100),(288,-132,-100),(260,-148,-79),(240,-174,-38),
           (193,-272,9),(158,-320,36),(123,-406,88),(92,-467,129),
           (92,-483,177),(92,-483,285)]
    tip,base=curve[-1],curve[0]
    vec=tuple(unit(v(tip)-curve[-2]))
    sealing=(288,-103.73,-100)
    a.add('OIL_pangasket_dip','Guide tube seal · 15 × 5',torus(10,2.5,axis='y',n=32,sides=12),sealing,'rubber',
          sub,2.301,NY,102,flex=True,cat=PAN+'21',blocked=[tube],
          dims={'[K] bore':15,'[K] section diameter':5})
    bore=pipe(curve,5.55,13,18,inner=4.2)
    collar=lathe([(4.32,-120.5),(6.87,-120.5),(7.2,-119.9),(7.2,-110.6),
                  (10.4,-110.6),(10.4,-106.5),(7.34,-106.5),(7.34,-100.85),
                  (8.73,-100.85),(8.73,-95),(4.32,-95)],(288,0,-100),'y',n=32)
    lip=along(lathe([(4.25,-26),(6.31,-26),(8.52,-23),(8.52,-3),(9.3,-3),(9.3,0),(4.25,0)],n=24),vec,tip)
    bore=union(bore,lip,collar)-cyl(6.82,24.9,(92,-483,275),n=28)
    a.add(tube,'Dipstick guide tube',bore,base,'steel',sub,2.297,NY,258,
          world=True,cat=PAN+'17',blocked=[stick],
          note='The upper mounting ear unbolts from the outboard wall of the stock air collector.')
    dip=pipe([(353,-66,-190),(326,-48,-128),(301,-53,-100),(288,-67,-100),*curve],1.9,13,12)
    end=lathe([(0,-21),(4.6,-21),(5.98,-19),(5.98,-17.1),(4.41,-17.1),
          (4.41,-14.43),(5.98,-14.43),(5.98,-10),(4.41,-10),(4.41,-7.32),
          (5.98,-7.32),(5.98,.78),(0,.78)],n=26)
    dip+=along(end,vec,tip)
    a.add(stick,'Flexible oil dipstick',dip,tip,'steel',sub,1.23,vec,512,world=True,
          cat=PAN+'15',flex=True,blocked=['OIL_handle'])
    handle=union(lathe([(0,.78),(7.1,.78),(8.2,2),(8.2,13),(7.5,15),(5,18),(5,21),(0,21)],n=32),
                 torus(14.5,4.75,(0,0,33),'y',n=40,sides=12))
    a.add('OIL_handle','Dipstick pull loop',along(handle,vec),tip,'red',sub,1.21,vec,289,
          cat=PAN+'15',unit_id=stick)
    for i,h in enumerate([-8.66,-15.76],1):
        a.add(f'OIL_stickseal_{i}',f'Dipstick O-ring {i} · 9 × 2.2',torus(5.6,1.1,n=28),
              v(tip)+v(vec)*h,'rubber',sub,1.22,vec,99,flex=True,cat=PAN+'16',
              unit_id=stick,family='OIL_stickseal',blocked=['OIL_handle'],
              dims={'[K] bore':9,'[K] section diameter':2.2})


def filter_element():
    count=68
    # One radial ribbon with return bends, between two bonded end discs.
    tip=[]
    for i in range(count*2):
        r=40.5 if i%2 else 19.9
        t=pi*i/count
        tip.append([r*cos(t),r*sin(t)])
    star=section(tip)
    pleats=M.extrude(star-star.offset(-.74,quality=6),105.8).translate((0,0,2.1))
    center=ring(15.36,14,108,(0,0,55),n=48)
    caps=[disc(40.5,2.32,(0,0,t),bevel=.32,inner=14,n=64) for t in [1.16,108.84]]
    return union(pleats,center,*caps)


def filter_system(a):
    sub='Oil filter'
    x,y,z=FILTER_X,FILTER_Y,FILTER_Z
    bottom=FILTER_BOTTOM
    top=FILTER_TOP
    # Machine a land on the intake side. Keep the cooler connections
    # separate so the filter barrel can be disassembled and sectioned.
    block=a.parts['BLK_block']
    pad=box((79,31,144),(-14,-76.5,123),r=13,axis='y',bevel=2)
    # Existing timing-case bores and oilway through the new mounting pad.
    pad=cut(pad,*(cyl(3.16,19,(-46.5,yy,zz),'x',20) for yy,zz in CASE_BOLTS if yy<0),
            cyl(4.7,99,(-15,-63.5,91),'x',28),cyl(6.05,10,(-51,-63.5,91),'x',24),
            cyl(2.61,16,(-55,-73,54),'x',24),*block_feed(-1),
            cyl(5.65,42,(-45.5,-58,E.deck-20),n=20))
    pad=cut(pad,cyl(84.4,120,(0,0,0),'x',96),
            panel([(-94,-64),(94,-64),(94,0),(87,26),(73,59),
                   (45,75),(-45,75),(-73,59),(-87,26),(-94,0)],-11.75,11.75,fillet=4))
    block.mesh+=pad.translate(tuple(-v(block.p)))
    bolt_holes=[cyl(4.2,22,(u,-83,t),'y',n=20) for u,t in FILTER_POINTS]
    galleries=[cyl(6.6,35,(-15,-78,t),'y',n=20) for t in (87,136)]
    cut_in(a,'BLK_block',*bolt_holes,*galleries,box((82,14,148),(-14,-99,123),r=13,axis='y'))
    forms=[box((76,22,144),(-14,-104,123),r=14,axis='y',bevel=2),
           hull(box((44,17,67),(-11,-113,142),r=8,axis='y'),
                box((40,28,26),(-62,-169,161),r=7,axis='x')),
           box((59,51,28),(-61,-152,162),r=7,bevel=2),
           disc(25,64,(-23,-149,157),'y',bevel=1.2,n=44)]
    # Filter basin and central riser. A large O-ring seals under the ribbed lid.
    cup=lathe([(0,0),(39,0),(44,4),(46.6,22),(47,105),(50,114),
               (50.7,114.6),(50.7,121),(46.9,121),(46.9,120),(43.9,120),
               (43.9,108),(42.44,14),(39,9),(12.5,9),(12.5,96),(0,96)],(x,y,z),n=84)
    forms+= [cup,disc(14,44,(-28,-168,186),'y',bevel=1.4,n=32),
             box((47,56,33),(-20,-151,169),r=4.5,bevel=1.8)]
    # A stepped bore at the foot of the oil riser seats the small seal
    # on the end of the long central cover screw.
    forms.append(disc(10.46,25,(-6.5,-161,155),'x',bevel=.77,n=28))
    tools=[cyl(5.23,140,(x,y,248.2),n=32),cyl(3.82,33,(x,y,165),n=28),
           cyl(6.15,16,(-1,-161,155),'x',n=28),cyl(4.73,18,(-12,-161,155),'x',n=22),
           cyl(11.1,46,(-23,-162,157),'y',n=30),cyl(6.11,25,(-28,-179,186),'y',n=24),
           cyl(8.,32,(-9,-156,171),'y',n=24)]
    # Three lengths of M8 hex bolts serve casting bosses of different depths.
    hardware=[]
    for i,(u,t) in enumerate(FILTER_POINTS,1):
        l=100 if i==1 else 65 if i in (4,5) else 50
        face=-92-l+15
        forms.append(disc(9.3,-93-face,(u,(face-93)/2,t),'y',bevel=.66,n=24))
        tools.extend([cyl(4.32,l+8,(u,face+l/2,t),'y',20),
                      cyl(7.86,80,(u,face-40,t),'y',24)])
        hardware.append((i,(u,face,t),l))
    for t in (87,136):
        tools.append(cyl(6.53,19,(-15,-99,t),'y',n=24))
    for u in [-112,-78]:
        forms.append(disc(12.6,41,(u,-209,149),'y',bevel=.91,n=32))
        forms.append(box((23,19,19),(u,-190,156),r=5,bevel=1.5))
        tools.append(cyl(8.8,39,(u,-214,149),'y',n=32))
    tools.extend([cyl(2.8,66,(x,y,240),'x',n=16),
                  cyl(5.8,99,(-66,-189,153),'x',n=24)])
    tools.append(ring(41.18,13.6,111,(x,y,bottom+55.5),n=84))
    raw=cut(union(*forms),*tools)
    a.add(FILT,'Oil filter and cooler housing',raw,(-14,-93,123),'cast',sub,1.93,NY,234,
          cat=FILTER+'1',world=True,paint='faces',blocked=['OIL_element','OIL_thermostat','OIL_pressureswitch'])
    for i,p,l in hardware:
        a.screw(f'OIL_filterbolt_{i}',FILT,p,8,l,NY,step=1.89,cat=FILTER+('11' if l==100 else '10' if l==65 else '9'),
                title=f'Filter console bolt {i}')
    gasket=box((76,1,144),(-14,-92.5,123),r=14,axis='y')
    gasket=cut(gasket,box((31,4,28),(-14,-92.5,164),r=6,axis='y'),
               *(cyl(4.28,4,(u,-92.5,t),'y',20) for u,t in FILTER_POINTS),*galleries)
    a.add('OIL_filtergasket','Filter console gasket',gasket,(-14,-92,123),'gasket',sub,1.96,NY,120,
          cat=FILTER+'8',world=True,flex=True,blocked=[FILT])
    element='OIL_element'
    lid='OIL_filtercap'
    a.add(element,'Pleated oil filter cartridge',filter_element(),(x,y,bottom),'filter',sub,1.78,Z,189,
          cat=FILTER+'2',blocked=[lid],dims={'outer diameter':81,'height':110,'inner diameter':28},
          note='MANN HU 926/4 x substitute envelope. Pleat count estimated.')
    lidbody=lathe([(5.2,0),(43.85,0),(44,3),(49.9,3),(51,4.2),(51,7.2),
                   (49,8.3),(42,7.35),(15,9.25),(11.7,10.8),(11.7,11.75),(5.2,11.75)],n=80)
    ribs=[panel([(8,9),(44,7),(45,7.4),(36,9.3),(12,13),(8,11)],-1.25,1.25,fillet=.48).rotate((0,0,t))
          for t in range(0,360,45)]
    lidbody=union(lidbody,*ribs)-cyl(9,8,(0,0,15.75),n=32)
    a.add(lid,'Ribbed oil filter cover',lidbody,(x,y,top),'machined',sub,1.73,Z,114,cat=FILTER+'4')
    lid_seal=lathe([(47.28+2.67*cos(t),1.44*sin(t)) for t in np.arange(12)*pi/6],n=80)
    a.add('OIL_filterseal','91 × 4 filter cover seal',lid_seal,(x,y,top+1.5),
          'rubber',sub,1.76,Z,107,cat=FILTER+'3',flex=True,blocked=[lid],
          note='Free size per catalogue. Section represented under compression.')
    stud_base=top+13.25
    bolt=a.screw('OIL_filterstud',lid,(x,y,stud_base),10,126,Z,step=1.63,cat=FILTER+'5',
                 title='Through-bolt for the filter lid',
                 note='Estimate from the cartridge and A10 washer. The small O-ring seats in the lower register.')
    # Preserve the flange and hex head on the master. Turn down the pilot,
    # leaving a positive shoulder above and below the separate elastomer.
    bolt.mesh-=lathe([(1.95,-127),(1.95,-126),(3.5,-125.26),(3.5,-123.5),
                       (2.18,-123.5),(2.18,-121.62),(3.5,-121.62),(3.5,-119),
                       (5.91,-118.35),(6.01,-118.35),(6.01,-127)],n=28)
    a.add('OIL_studseal','Filter screw O-ring · 4.5 × 1.5',torus(3,.75,n=28),
          (x,y,stud_base-122.55),'rubber',sub,1.647,Z,148,flex=True,cat=FILTER+'7',
          blocked=['OIL_filterstud'],unit_id='OIL_filterstud',dims={'[K] ID':4.5,'[K] section':1.5})
    a.screw('OIL_filterplug',FILT,(6,-161,155),12,12,X,step=1.805,cat=FILTER+'14',
            title='Oil gallery closure · M12 × 1.5 × 12',
            note='Cross-drill access location estimated from the filter housing diagram.').distance=14
    a.washer('OIL_filterwasher',lid,(x,y,top+12.5),7,5.11,1.5,Z,step=1.67,cat=FILTER+'6',
             title='Filter retaining bolt washer',blocked=['OIL_filterstud'])
    stat='OIL_thermostat'
    cartridge=lathe([(0,0),(12,0),(12.6,1),(12.6,5),(10.9,5),(10.9,14),(6.2,14),
                     (6.2,31),(10.6,31),(10.6,38),(8.7,40),(0,40)],axis='y',n=36)
    a.add(stat,'95 °C oil cooler thermostat',cartridge,(-23,-186,157),'bronze',
          sub,1.81,NY,129,cat=FILTER+'1')
    for i,u in enumerate([-112,-78],1):
        fitting=union(disc(11.7,9,(0,-4.5,0),'y',bevel=.77,n=6,inner=5.2),
                      disc(8.6,10,(0,4.75,0),'y',inner=5.3,n=32))
        a.add(f'OIL_coolerport_{i}','Cooler '+('supply' if i==1 else 'return')+' union',fitting,
              (u,-229.5,149),'zinc',sub,1.58,NY,95,cat=FILTER+'1',family='OIL_coolerport')
        a.parts[FILT].blocks.append(f'OIL_coolerport_{i}')
    switch=union(disc(5.94,11,(0,5.5,0),'y',n=28),disc(10.5,9,(0,-4.5,0),'y',n=6))
    a.add('OIL_pressureswitch','M12 × 1.5 pressure switch',switch,(-28,-191.5,186),'zinc',sub,
          1.56,NY,85,cat=FILTER+'12',blocked=['OIL_senderplug'])
    a.add('OIL_senderplug','Oil switch insulator',disc(7.34,14,axis='y',bevel=.9,n=22),(-28,-207.5,186),
          'plastic',sub,1.54,NY,84,cat=FILTER+'12')
    a.add('OIL_switchwasher','Pressure switch sealing ring',ring(8.5,6.15,1.5,axis='y',n=28),(-28,-190.75,186),
          'copper',sub,1.57,NY,110,blocked=['OIL_pressureswitch'],cat=FILTER+'13')
    a.log(element,'outside × inside × height','81 × 28 × 110','MANN HU 926/4 x product sheet, proposed interchangeable cartridge')
    a.log(stat,'oil thermostat temperature, °C',95,'[B] BMW training p. 9','exact')


def construct(a):
    shaft_and_drive(a)
    pump(a)
    pickups(a)
    sump(a)
    dipstick(a)
    tube_mount(a)
    filter_system(a)


def tube_mount(a):
    # Lower ear over the pan bore. Layout of the guide tube varies by
    # production date. This uses the service bracket from 00083409.
    from hardware import machine
    sub='Oil gauge'
    key='OIL_tubebracket'
    x,z=311.,-86.
    machine(a,SUMP,[disc(8.72,16,(x,-104,z),'y',.68,n=22)],
            [cyl(3.17,17,(x,-105.5,z),'y',20)])
    a.add('OIL_tubestud','Tube bracket stud · M6 × 28',stud(6,28),(x,-111,z),
          'steel',sub,10.272,NY,82,rot=ORIENT[NY],cat=PAN+'2',blocked=[key],
          dims={'[K] thread diameter':6,'[K] length':28})
    a.add('OIL_tubewasher','Dipstick tube thrust washer',ring(12,7.5,1.4,axis='y',n=32),
          (288,-111.3,-100),'zinc',sub,2.289,NY,90,blocked=[key],cat=PAN+'20')
    tab=hull(disc(11.86,2.35,(288,-113.175,-100),'y',.35,n=26),
             disc(8,2.35,(x,-113.175,z),'y',.32,n=22))
    # An open, forked end allows the retainer to slide past the drain fitting.
    tab=cut(tab,cyl(7.49,8,(288,-113,-100),'y',30),cyl(3.17,7,(x,-113,z),'y',18),
            box((17,7,14.98),(279.5,-113,-100)))
    a.add(key,'Dipstick tube support',tab,(x,-112,z),'zinc',sub,2.285,NY,102,
          world=True,cat=PAN+'18',fast=['OIL_tubenut'])
    a.add('OIL_tubenut','Tube bracket nut · M6',nut(6,flange=False),(x,-114.35,z),'zinc',
          sub,2.268,NY,70,rot=ORIENT[NY],cat=PAN+'19')
    a.parts['OIL_dipsticktube'].blocks.append('OIL_tubewasher')
    a.parts[SUMP].blocks.append('OIL_tubestud')
    a.log('OIL_pan','pan screws by length [16,20,25,95]',[6,20,6,2],
          '[K] US 11_2990. Includes three inspection and three level screws. Placement estimated.')
