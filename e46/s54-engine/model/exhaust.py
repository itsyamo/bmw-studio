"""Reconstruction of the US 3+3 close-coupled catalyst arrangement.
Each welded housing includes the round-to-oval transitions, collector, shell,
outlet cone and probe bosses. Pipe centre lines are provisional, in mm.
"""
from assembly import *
from interfaces import *
from hardware import machine,hose_band
from scipy.interpolate import CubicSpline

EX='09-EXH-manifold:'
SA='09-EXH-secondary-air-pump:'
O2='09-EXH-oxygen-sensors:'
HEAD_FACE=PORT_Y
SEAL=1.35
FLANGE=8.9
FACE=HEAD_FACE+SEAL
TUBE_R=20.65
WALL=1.55
Z0=PORT_Z['exhaust']
H='EXH_shield'
LABELS={1:'Front',2:'Rear'}
BANKS={
  1:dict(start=(204.,202.,120.),axis=(.783,0,-.622),
     branch=[[(0,186,270),(26,224,215),(93,226,171),(161,209,143)],
             [(92,166,265),(99,184,235),(122,175,179),(160,172,145)],
             [(182,198,272),(190,243,231),(180,237,189),(184,218,153)]],
     tail=[(454,202,-76),(505,207,-86),(583,209,-90),(664,209,-90)]),
  2:dict(start=(428.,316.,141.),axis=(.650,0,-.760),
     branch=[[(273,195,272),(279,254,231),(321,292,187),(383,309,162)],
             [(363,216,268),(361,291,247),(367,341,210),(400,340,170)],
             [(453,235,258),(427,287,218),(415,304,172)]],
     tail=[(621,315,-75),(642,313,-90),(664,313,-90)])
}
KEYS={1:'EXH_header_front',2:'EXH_header_rear'}


def spline(points,d0,d1,n=40):
    data=v(points)
    t=np.r_[0.,np.cumsum(np.linalg.norm(np.diff(data,axis=0),axis=1))]
    return CubicSpline(t,data,bc_type=((1,unit(d0)),(1,unit(d1))))(np.linspace(0,t[-1],n))


def runner(c,bank):
    g=BANKS[bank]
    index=(c-1)%3
    fan=v([(-5,1,-3),(-5,-4,1),(0,4,6)][index])
    return spline([(XS[c-1],138,Z0),*g['branch'][index],v(g['start'])+fan],Y,g['axis'],62 if FULL else 36)


def triangle(depth,lip=0):
    nodes=PORT_BOLTS['exhaust']
    # Face is precisely at y=0, even at the round central boss.
    blank=hull(*(disc(8.55-lip,depth,(x,depth/2,z),'y',bevel=.25,n=20) for x,z in nodes),
               ellipse(25.1-lip,20-lip,depth,(0,depth/2,0)))
    return cut(blank,*(cyl(3.77,depth+2,(x,depth/2,z),'y',18) for x,z in nodes))


def primary_socket(internal):
    # A loft between the head's oval and the tube. The first station meets
    # the head without crushing the gasket into the gas path.
    th=np.arange(40)*2*pi/40
    rr=TUBE_R-WALL if internal else TUBE_R
    a,b=(21,15.4) if internal else (23.55,17.72)
    path=[(110 if internal else FACE,a,b),(120,a,b),(128,(a+rr)/2,(b+rr)/2),
          (137.,rr,rr),(139.9 if internal else 141.6,rr,rr)]
    return skin([np.column_stack((rx*np.cos(th),np.full(len(th),y),rz*np.sin(th))) for y,rx,rz in path])


def outlet_flange():
    # Two raised bolt pads and a rolled locating shoulder.
    flange=hull(disc(34.85,10,axis='x',n=40),*(disc(10.52,10,(0,0,s*43.6),'x',n=20) for s in (-1,1)))
    flange+=disc(30.5,13,(.5,0,0),'x',bevel=.74,n=40)
    return cut(flange,
               *(cyl(5.57,19,(0,0,s*43.6),'x',18) for s in (-1,1)))


def converter():
    # Reinforcing rolled bands are part of the can, not floating details.
    outside=[(0,-18),(27.4,-18),(29.5,-13),(29.5,24),(30.9,30),(36,36),
      (50.1,53.4),(53.6,57.8),(54.05,64.5),(55.1,66.3),(55.1,69.9),(54.05,71.5),
      (54.05,165.),(55.65,167),(55.65,171),(54.05,172.5),(54.05,182.3),
      (52.97,186),(33.5,203),(29.42,209),(29.42,237),(30.18,239),(29.9,242),
      (29.42,243),(29.42,250),(0,250)]
    inside=[(0,-16),(24.75,-16),(27.75,-12),(27.75,24),(29.35,30),
      (34.5,36),(48.95,54),(51.83,59),(52.4,65),(52.4,182.3),(50.63,185),
      (31.42,202),(27.64,208),(27.4,260),(0,260)]
    # Preserve the relief under the bank-two temperature sender's hex.
    # A different polygon phase on the cone bridges the seating land.
    return lathe(outside,n=fit(56)),lathe(inside,n=fit(56))


@lru_cache(None)
def substrate():
    # Closed channel walls. Cell density is deliberately reduced at both
    # detail levels, since reproducing the real washcoat exceeds a mesh budget.
    outer=disc(50.5,103.5,bevel=.62,n=44)
    size=4.5 if FULL else 6.24
    step=size*1.79
    # Flat sides meet the horizontal direction of the hexagonal lattice.
    tools=[cyl(size*.947,111,n=6).rotate((0,0,30)).translate((step*(i+.5*(j%2)),step*sqrt(3)*.5*j,0))
           for i in range(-9,10) for j in range(-9,10)
           if hypot(step*(i+.5*(j%2)),step*sqrt(3)*.5*j)+size<50.1]
    return cut(outer,*tools)


def probe_positions(bank):
    g=BANKS[bank]
    a=unit(g['axis'])
    origin=v(g['start'])
    # Up-facing normal to the common catalyst axis, leaned to clear the
    # adjacent tube bundle. Bank 2 also has a temperature probe.
    up=np.cross(a,Y)
    for front,angle,t in (('pre',51 if bank==1 else 38,16),('post',-31 if bank==1 else 44,224)):
        axis=up*cos(radians(angle))+v(Y)*sin(radians(angle))
        yield front,origin+a*t,axis
    if bank==2:
        yield 'temperature',origin+a*35,up*.41+v(Y)*.912


def bank_shape(bank):
    g=BANKS[bank]
    start=v(g['start'])
    axis=unit(g['axis'])
    can,inner=converter()
    skin=[along(can,axis,start)]
    cuts=[along(inner,axis,start)]
    for c in range(3*bank-2,3*bank+1):
        x=XS[c-1]
        p=(x,0,Z0)
        path=runner(c,bank)
        bore=pipe(path,TUBE_R-WALL,n=32)
        skin.extend([triangle(FLANGE).translate((x,FACE,Z0)),
             primary_socket(False).translate(p),pipe(path,TUBE_R,n=32),
             # Seam just above each flange.
             ellipse(24.03,18.03,3.2,(x,121.1,Z0),n=36)])
        cuts.extend([primary_socket(True).translate(p),bore])
    # The pressed collector blends the three legs into one cylindrical throat.
    rim=[]
    ports=[]
    for c in range(3*bank-2,3*bank+1):
        # Locate the merge by distance upstream, independent of path
        # tessellation. The centre cone stops inside the rolled collar.
        path=runner(c,bank)[::-1]
        s=np.r_[0.,np.cumsum(np.linalg.norm(np.diff(path,axis=0),axis=1))]
        def station_at(mm):
            return np.array([np.interp(mm,s,t) for t in path.T])
        end=station_at(27.5)
        direction=unit(station_at(23.)-station_at(32.))
        rim.append(along(cyl(TUBE_R+.36,3.8,n=20),direction,end))
        ports.append(along(cyl(TUBE_R-1.96,2.1,n=20),direction,end+direction*1.25))
    skin.append(hull(*rim,along(cyl(29.56,4,n=32),axis,start+axis*5)))
    cuts.append(hull(*ports,along(cyl(27.69,6,n=32),axis,start+axis*5)))
    tube=spline([start+axis*248,*g['tail']],axis,X,37)
    skin.extend([pipe(tube,29.12,n=40),outlet_flange().translate(tuple(tube[-1]))])
    # Continue the same bore through the outlet flange. Two different
    # cylinders ending on the same plane leave slivers along the lip.
    cuts.append(pipe(np.vstack((tube,tube[-1]+v((12,0,0)))),27.26,n=40))
    for kind,center,d in probe_positions(bank):
        d=unit(d)
        hot=kind=='temperature'
        boss=disc(9.6 if hot else 13.34,17,bevel=1,n=24)
        skin.append(along(boss,d,center+33.5*d))
        cuts.append(along(cyl(6.18 if hot else 9.14,35,n=fit(28)),d,center+31*d))
    return cut(union(*skin),*cuts)


def headers(a):
    gasket=triangle(SEAL,.49)-ellipse(21.48,15.98,6)
    for bank in [1,2]:
        key=KEYS[bank]
        sub=f'Bank {bank} · cylinders {3*bank-2}–{3*bank}'
        g=BANKS[bank]
        a.add(key,LABELS[bank]+' manifold with integral catalyst',bank_shape(bank),
              (XS[3*bank-2],FACE,Z0),'hot',sub,3.63 if bank==1 else 3.51,
              Y,351,world=True,cat=EX+str(bank),paint='header',
              note='US production layout. Three welded primaries per bank. Cat axis, pipe diameters, flanges and bends estimated.',
              dims={'nominal tube OD':2*TUBE_R,'wall':WALL,'flange':FLANGE,'tube OD after catalyst':58.24})
        axis=unit(g['axis'])
        pos=v(g['start'])+axis*120
        m=substrate()
        a.add(f'EXH_monolith_b{bank}',f'Catalyst substrate {bank}',along(m,axis),pos,'substrate',sub,
              3.74,axis,195,unit_id=key,cat=EX+str(bank),blocked=[key],family='EXH_monolith',
              note='Ceramic matrix with intentionally enlarged open channels. Carried inside the welded converter on removal.')
        a.add(f'EXH_mat_b{bank}',f'Catalyst retaining mat {bank}',along(ring(52.14,50.61,104,n=48),axis),
              pos,'ceramic',sub,3.75,axis,198,unit_id=key,blocked=[key],cat=EX+str(bank),family='EXH_mat')
        for c in range(3*bank-2,3*bank+1):
            x=XS[c-1]
            gasket_id=f'EXH_gasket_c{c}'
            a.add(gasket_id,f'Exhaust manifold gasket {c}',gasket,(x,HEAD_FACE,Z0),'mls',sub,3.81,Y,124,
                family='EXH_gasket',cat=EX+'4',blocked=[key],dims={'thickness':SEAL})
            route=runner(c,bank)
            a.log(key,f'Primary {c}, estimated centre-line mm to merge',
                  round(28+np.linalg.norm(np.diff(route,axis=0),axis=1).sum(),2),'Training p. 27 pipe topology, fitted to estimated gas ports')
            for j,(px,y,pz) in enumerate(port_holes(x,'exhaust'),1):
                nut_id=f'EXH_nut_c{c}_{j}'
                a.add(nut_id,f'Exhaust flange nut {c}.{j}',nut(7),(px,FACE+FLANGE,pz),'copper',sub,
                     3.414,Y,113,rot=ORIENT[Y],family='EXH_nut',cat=EX+'5')
                a.parts[key].fasteners.append(nut_id)
                a.add(f'EXH_stud_c{c}_{j}',f'M7 × 30 exhaust stud {c}.{j}',stud(7,30),(px,112,pz),
                      'blackbolt',sub,3.851,Y,99,rot=ORIENT[Y],family='EXH_stud',
                      blocked=[gasket_id],cat='05-HED-cylinder-head:8',dims={'[K] diameter':7,'[K] length':30})
    a.parts[KEYS[1]].blocks.append(KEYS[2])


def oxygen_probe():
    # A terminal cone, a threaded shank, sealing face and 22 mm hex.
    # Ports in the guard leave a physical gap around the ceramic.
    body=union(disc(12.85,2,(0,0,1),n=24,bevel=.28),
        disc(22/sqrt(3),10.8,(0,0,7.2),n=6,bevel=.55),
        lathe([(0,-13),(8.25,-13),(8.96,-12.1),(8.96,1),(9.8,2),
            (10.24,7.8),(10.24,14.5),(9.3,16),(9.3,27.55),(9.9,28.01),
            (9.9,29.8),(9.1,30.46),(9.1,34),(8.6,34.75),(8.6,36.21),
            (7.7,37),(6.44,37.6),(5.8,39.5),(5.8,49.7),(5.1,51),
            (4.2,51),(4.15,56.5),(0,56.5)],n=24))
    guard=disc(5.89,16.81,(0,0,-20),n=24,bevel=1.4)-cyl(4.84,18,(0,0,-18.7),n=24)
    for i in range(4):
        guard-=box((1.65,15.,7.4),(0,0,-21),r=.78,axis='y').rotate((0,0,i*45))
    return union(guard,cyl(2.87,12,(0,0,-18),n=18),body)


def thermocouple():
    return union(disc(8.97,10,(0,0,5),n=6),disc(3.1,34,(0,0,-19),n=14),
            disc(5.94,12,(0,0,-4),n=18),disc(4.92,20,(0,0,18),n=18),
            disc(4,12,(0,0,32),n=14))


# Cable centreline nominal. The last section runs back along the upper
# carrier. The free end slides to retain each individual catalogue length.
LEADS={
    (1,'pre'):(840,[(258,306,177),(227,339,273),(245,292,382),(170,269,416),(120.07802,219,427),(105,144,409),(154,128,397),(190,128,397),(224,129,409),(258,128,397),(435,128,397),(451,128,408)],1),
    (1,'post'):(1075,[(455,138,77),(513,152,138),(614,182,147),(612,223,252),(501,231,225),(483,225,268),(529,221,325),(557,200,373),(543,166,425),(470,145,430)],-1),
    (2,'pre'):(750,[(518,401,233),(580,353,308),(491,245,371),(425,218,390),(387,144,426.8),(337.8689,127,417),(290.48471,152,421),(311.48471,169,407),(407,161,408)],1),
    (2,'post'):(935,[(659,397,56),(674,357,138),(648,273,246),(603,152,313),(533,126,368),(476,125,382),(251,125,382),(243,149,387),(208,149,387),(190,125,382)],-1),
    (2,'temperature'):(625,[(506,438,175),(539,427,262),(529,296,356),(515,165,378),(466,155,386)],-1)
}

def lead_path(bank,kind,origin,d):
    n,anchors,sign=LEADS[bank,kind]
    route=[origin,origin+d*13,*anchors]
    end=v(anchors[-1])
    def trace(x):
        path=smooth_path([*route,end+[x*sign,0,0]],24,6)
        return path,np.linalg.norm(np.diff(path,axis=0),axis=1).sum()
    reach=abs(trace(235)[1]-n-235)
    for _ in range(7):
        path,length=trace(reach)
        reach+=n-length
    if abs(length-n)>.06:raise ValueError((kind,length,n))
    return path,length


def probes(a):
    master=oxygen_probe()
    sub='Emission controls'
    for bank in (1,2):
        for kind,p,d in probe_positions(bank):
            d=unit(d)
            therm=kind=='temperature'
            point=p+d*(42.066 if therm else 42.012)
            label=f'Bank {bank} '+('exhaust temperature' if therm else kind+'-catalyst oxygen')
            key=f'EXH_{kind}probe_b{bank}'
            lead=f'EXH_{kind}lead_b{bank}'
            ref=[] if therm or (bank,kind) in [(2,'pre'),(1,'post')] else O2+('1' if kind=='pre' else '2')
            length,_,sense=LEADS[bank,kind]
            a.add(key,label+' sensor',along(thermocouple() if therm else master,d),point,
                  'stainless',sub,3.28 if therm else 3.31,d,124,blocked=[lead],cat=ref,
                  family='EXH_temperature' if therm else 'EXH_oxygen',
                  dims={'thread':12} if therm else {'thread':18,'pitch':1.5,'hex':22},
                  note='Sensor boss angle estimated. Cable length from US catalyst diagram.' if not therm else 'US exhaust gas temperature probe on bank 2.')
            a.parts[KEYS[bank]].blocks.append(key)
            path,L=lead_path(bank,kind,point+d*(38 if therm else 56.5),d)
            plugname=f'EXH_{kind}plug_b{bank}'
            a.add(lead,label+' cable',pipe(path,2.56 if therm else 3.03,n=10),path[0],'wire',sub,
                  1.075,NY,244,world=True,flex=True,blocked=[plugname],cat=ref,
                  dims={'route arc length':round(L,3)},note='Cable route estimated to the catalogue length. The engine-side harness disconnects at the plug.')
            if not therm:a.log(lead,'Cable length',length,'[K] US 11_3017 catalogue, lambda probes 1–4','exact')
            conn=lathe([(0,0),(5.65,0),(6.1,2),(6.1,8),(8.28,9),(8.28,13),(9.16,13),
               (9.16,16),(8.32,16),(8.32,26),(7.93,28),(6.51,28),(6.51,20),(0,20)],n=22)
            conn+=box((4.2,3.45,12),(0,8.2,20),r=.85)
            for s1 in [-1,1]:
                for s2 in [-1,1]:
                    conn+=cyl(.72,6,(s1*2.45,s2*2.45,22.51),n=8)
            a.add(plugname,label+' connector',conn,path[-1],'plastic',sub,1.057,
                  (sense,0,0),46,rot=ORIENT[(sense,0,0)],family='EXH_probeconnector',
                  paint='sensorplug'+str(bank),cat=ref)


def shield(a):
    # One pressed cover over both sets of primaries, with three folds, a
    # longitudinal bead, countersunk side tabs and lead relief.
    sub='Manifold heat protection'
    profile=[(105,316),(111,323),(160,327),(188,320),(197,299),(198.4,299.6),
             (189.3,321.4),(160.2,328.8),(110.5,324.65),(104.42,317)]
    plate=panel(profile,-25,501,fillet=.46)-box((48,116,52),(-21,146,332),r=6)
    holes=[box((66,130,69),(218,181,340),r=5)]
    for i,xx in enumerate((55,136.5,318.5,409.5),1):
        # The inner shelf is mounted above the exhaust flange bosses.
        d=8 if i in (1,4) else 6
        plate+=box((29,2.9,24),(xx,105.45,312),r=4,axis='y',bevel=.64)
        holes.append(cyl(d/2+.24,11,(xx,105.8,311),'y',16))
        key=f'EXH_shieldscrew_{i}'
        pos=(xx,106.9,311)
        a.screw(key,H,pos,d,14,Y,sub=sub,step=3.085,cat=EX+('6' if d==8 else '7'),
                title=f'Heat shield fastener {i} · M{d} × 14')
        boss=disc(d*.99,14,(xx,97,311),'y',bevel=.8,n=22)
        machine(a,HEAD,[boss],[cyl(d*.5+.14,16,(xx,98,311),'y',18)])
    for i in range(6):
        x=XS[i]
        for s in (-1,1):
            if x==0 and s<0:continue
            # Small swage lines parallel to gas flow.
            plate+=segment((x+s*13,117,324.75),(x+s*13,156,328.19),1.3,10)
    a.add(H,'Formed exhaust manifold heat shield',cut(plate,*holes),(-25,110,324),'shield',sub,3.139,
          Y,310,world=True,cat=EX+'3')
    for key in KEYS.values():a.parts[key].blocks.append(H)


def secondary_valve(a):
    sub='Secondary air injection'
    key='EXH_airvalve'
    x,z=-32.,313.
    # The branch is cast into the exhaust side. A small rifle-drilled
    # passage connects all six ports upstream of the catalysts.
    lands=[disc(5.12,495,(214,81.5,294.32),'x',n=18),
           disc(9.8,33,(x,95,z),'y',n=24),
           box((47,17,16),(x,103,z),r=6,axis='y',bevel=.6),
           segment((x,81.5,294),(x,90,z-1),6.7)]
    drill=[cyl(3.36,490,(214,81.5,294.32),'x',16),
           pipe([(x,81.5,294),(x,87,z),(x,117,z)],4.05,6,n=18),
           *(segment((xx,81.5,295),(xx,74,281),2.11,12) for xx in XS)]
    h0=111.5
    def flange(t):
        m=hull(disc(13.2,t,(0,t/2,0),'y',n=22),
                 *(disc(7.8,t,(s*17,t/2,0),'y',n=18) for s in [-1,1]))
        return cut(m,cyl(6,20,axis='y',n=20),*(cyl(3.29,22,(s*17,0,0),'y',18) for s in [-1,1]))
    for i,s in enumerate((-1,1),1):
        pos=(x+s*17,h0,z)
        drill.append(cyl(3.14,20,(pos[0],103,z),'y',18))
        a.add(f'EXH_airstud_{i}','Secondary air valve stud '+str(i),stud(6,30),pos,
            'blackbolt',sub,3.076,Y,94,rot=ORIENT[Y],family='EXH_airstud',blocked=['EXH_airseal'],
              cat='05-HED-cylinder-head:9',dims={'[K] thread Ø':6,'[K] length':30})
        a.add(f'EXH_airnut_{i}',f'Secondary air valve nut {i} · M6',nut(6),(pos[0],h0+8,z),
            'zinc',sub,3.036,Y,88,rot=ORIENT[Y],family='EXH_airnut',cat=SA+'6')
    machine(a,HEAD,lands,drill)
    a.add('EXH_airseal','Secondary air valve gasket',flange(1),(x,h0,z),'mls',sub,
              3.071,Y,103,cat=SA+'5',blocked=[key])
    chamber=lathe([(0,-21),(13,-21),(15,-19),(15.2,-17),(18.7,-16),(19,-13),
                  (17.7,-11),(17.7,8),(20,9),(23.8,10.1),(23.8,13),(21.7,14.4),
                  (17,17),(11,18),(0,18)],(x,163,352),n=36)
    tube=[(x,116,z),(x,146,z),(x,163,326),(x,163,342)]
    nipple=lathe([(0,-43),(10.7,-43),(11,-42),(11,-38),(9.73,-36),
             (9.73,-29),(11.15,-28),(11.15,-26),(10,-25),(10,-12),(0,-12)],(x,163,351),'x',26)
    m=union(flange(7).translate((x,h0+1,z)),pipe(tube,9.94,12,n=24),chamber,nipple)
    m=cut(m,pipe([(x,111,z),*tube[1:]],6.02,12,n=22),cyl(6.91,42,(x-28,163,351),'x',24),
            cyl(12.25,14,(x,163,351),n=28))
    a.add(key,'Pressure-operated secondary air valve',m,(x,h0+1,z),'cast',sub,3.058,Y,189,
          world=True,cat=SA+'4',fast=['EXH_airnut_1','EXH_airnut_2'],blocked=['EXH_airhose'],
          note='Gallery and diaphragm case reconstructed. No vacuum actuator on this variant.')
    a.parts[H].blocks.append(key)


def secondary_air(a):
    secondary_valve(a)
    sub='Secondary air injection'
    key='EXH_airpump'
    support='EXH_airbracket'
    # Chassis-side items occupy the approximate installed position.
    x,y,z=-66,366,253
    pump=lathe([(0,-98),(33,-98),(38.6,-94),(38.6,-22),(43,-16),
          (61,-15),(63.2,-12),(63.2,-8.2),(61.8,-7.1),(61.8,1),
          (63.2,2),(63.2,6),(61.7,6),(61.7,12),(63,14),(63,17),
          (60.1,19),(57,20),(56.5,36),(55,39),(47,42),(0,42)],n=48)
    for ang in range(0,360,45):
        pump+=box((6,11,26),(61,0,1),r=1.65,axis='x',bevel=.4).rotate((0,0,ang))
        pump+=box((4,4,61),(38.64,0,-54),r=1).rotate((0,0,ang))
    pump+=box((80,85,18),(-10,-8,39),r=11,bevel=3)
    pump+=box((32,21,38),(-1,41,-44),r=4,bevel=1.3)
    pump-=box((23,19,29),(-1,45,-44),r=3)
    for s in (-1,1):
        pump+=box((3.8,12,1.3),(6*s,41,-44))
    pump+=lathe([(0,-87),(11,-87),(11,-84),(10.5,-82),(10.5,-72),
           (13,-68),(14,-65),(16,-51),(0,-51)],(0,-26,1),'x',26)
    pump-=cyl(8.4,38,(-78,-26,1),'x',22)
    feet=list(clock_points(51,3,44))
    for i,(dx,dy) in enumerate(feet,1):
        pump+=disc(8.72,12,(dx,dy,-20),n=18)
        pump-=cyl(3.13,13,(dx,dy,-21),n=16)
        a.add(f'EXH_airisolator_{i}',f'Air pump isolation mount {i}',
            lathe([(3.13,-14),(9.42,-14),(10,-13),(10,-9.5),(7.95,-9.5),(7.95,-6.5),
                   (10,-6.5),(10,-1),(9,0),(3.13,0)],n=26),
            (x+dx,y+dy,z-26),'rubber',sub,1.29,NZ,95,cat=SA+'8',family='EXH_airisolator',
            blocked=[key],flex=True)
        a.screw(f'EXH_airbolt_{i}',key,(x+dx,y+dy,z-40),6,22,NZ,sub=sub,step=1.242,
                cat=SA+'2',title=f'Secondary air isolation bolt {i}')
    a.add(key,'Electric secondary air pump',pump.translate((0,0,26)),(x,y,z-26),'plastic',sub,1.274,Z,242,
        cat=SA+'1',blocked=['EXH_airhose'],note='Body-mounted. Vehicle and power supply excluded.')
    # A formed cradle with a motor opening, three isolated mounting holes
    # and one folded tab for the vehicle attachment.
    blank=hull(*(disc(14,3,(u,w,0),n=18) for u,w in feet),
                disc(53,3,n=48),disc(17,3,(83,38,0),n=18),disc(13,3,(47,75,0),n=18))
    base=cut(blank,cyl(41.92,10,n=40),*(cyl(8.1,8,(u,w,0),n=18) for u,w in feet),
             box((36,30,9),(-1,44,0),r=6),cyl(6,10,(47,75,0),n=18),cyl(9,9,(65,28,0),n=18))
    base+=box((3,24,36),(91,38,15),r=2.7,axis='x')
    base+=box((29,24,3),(104,38,32),r=5)
    base-=box((10.6,10.6,10),(106,38,32),r=1.35)
    a.add(support,'Formed secondary air pump cradle',base,(x,y,z-34),
          'powder',sub,1.34,Y,183,blocked=[key],cat=SA+'7')
    ins=union(box((10,10,14),(0,0,-7),r=1),box((13.6,13.6,2.4),(0,0,1.2),r=2))-cyl(3.26,39,n=14)
    a.add('EXH_airinsert','Secondary air mounting insert',ins,(x+106,y+38,z-.5),
        'plastic',sub,1.317,Z,61,cat=SA+'9',blocked=['EXH_airscrew'])
    a.screw('EXH_airscrew',support,(x+106,y+38,z+1.9),6.3,22,step=1.302,cat=SA+'10')
    # A ribbed push connector at both ends of a hollow reinforced air line.
    route=[(-153,y-26,z+1),(-203,y-26,z+1),(-221,287,278),(-187,188,335),(-130,163,351),(-75,163,351)]
    hose=pipe(route,11.04,40,n=24,inner=8.47)
    conn=lathe([(8.8,-1.3),(12.7,-1.3),(13,0),(13,3.4),(14.54,4.3),
          (14.54,8),(13,8),(13,12),(15,12),(15,14.5),(13,15),(11.25,15),(11.25,0),(8.8,0)],axis='x',n=28)
    for i in (0,-1):
        hose+=conn.translate(route[i])
    a.add('EXH_airhose','Secondary air pressure hose',hose,route[0],'hose',sub,1.216,
          NX,221,cat=SA+'3',flex=True,world=True)


def lead_supports(a):
    sub='Emission controls'
    for i,x in enumerate((272,419),1):
        key=f'EXH_leadholder_{i}'
        # L-section holder with a slotted base and a detachable comb.
        base=box((19,14,26),(0,116,356),r=3.9,axis='y',bevel=.42)
        base+=box((19,8,43),(0,113.5,385),r=3.4,axis='y',bevel=.4)
        base+=box((19,44,4),(0,134,370),r=2.3,bevel=.4)
        base-=cyl(3.34,30,(0,114,356),'y',n=18)
        machine(a,HEAD,[disc(7.4,13,(x,102.5,356),'y',n=20)],
            [cyl(3.25,14,(x,102,356),'y',18)])
        a.add(key,'Oxygen sensor lead carrier '+str(i),base.translate((0,-109,-356)),(x,109,356),
              'plastic',sub,1.178,Y,102,cat=O2+'4',family='EXH_leadholder')
        a.screw(f'EXH_leadscrew_{i}',key,(x,123,356),6.3,16,Y,
                step=1.125,cat=O2+'5',title='Cable carrier screw '+str(i))
        # Threaded post captive to the plastic carrier. The bracket and
        # stud are modelled as one insert-moulded unit.
        part=a.parts[key]
        part.mesh+=cyl(2.92,14,(0,40,17.9),n=16)
        clip=box((11.5,43,4),(0,139,374),r=2)
        clip+=box((11.5,3.1,50),(0,135,400),r=1.33,axis='x')
        for j,y,z in [(1,125,382),(2,128,397),(3,127,417)]:
            rim=ring(5.52,3.55,10,(0,y,z),'x',n=20,arc=293,angle=237)
            clip+=rim+box((9,136-y-4,3.35),(0,(y+4+136)/2,z),r=.82)
        clip-=cyl(3.17,9,(0,149,374),n=18)
        name=f'EXH_leadclip_{i}'
        a.add(name,f'Lambda cable clip {i}',clip.translate((0,-149,-372)),(x,149,372),
              'plastic',sub,1.106,Z,91,cat=O2+'3',family='EXH_leadclip',flex=True,fast=[f'EXH_leadnut_{i}'])
        a.add(f'EXH_leadnut_{i}',f'Cable clip retaining nut {i} · M6',nut(6),
             (x,149,376),'plastic',sub,1.051,Z,78,cat=O2+'6',family='EXH_leadnut')
        part.blocks.append(name)


def construct(a):
    headers(a)
    probes(a)
    shield(a)
    secondary_air(a)
    lead_supports(a)
