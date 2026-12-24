"""Paired inlet/exhaust valve trains and an inverse-designed cam envelope."""
from assembly import *
from interfaces import *
from motion import lift,rx

def valve_body(side):
    r=VALVE_D[side]/2
    s=STEM_D[side]/2
    end=VALVE_TIP[side]
    lo=SEAT_FACE[side]-SEAT_WIDTH[side]/sqrt(2)
    t=SEAT_WIDTH[side]/sqrt(2)
    edge=[(0,-.97),(r*.52,-.97),(r*.82,-1.3),(r-.22,-1.3),(r,-1.08),(r,-.25),
          (lo,t),(lo-2.3,t+.8),(8.4,3.15),(6.5,4.12),(4.2,6.9),(s+.3,9.5),(s,12),(s,end-7.8)]
    for offset in [6.9,5.56,4.22]:
        edge.extend([(s,end-offset-.5),(s-.35,end-offset-.18),(s-.35,end-offset+.18),(s,end-offset+.5)])
    edge+=[(s,end-.5),(s-.42,end),(0,end)]
    result=lathe(edge,n=fit(72 if FULL else 48,24))
    if side=='exhaust':
        # Enclosed cavity inside the sodium-cooled exhaust stem, not a
        # through-hole and not a second valve.
        result-=lathe([(0,4.4),(1.1,5),(1.27,8),(1.27,end-22),(.8,end-19),(0,end-18)],n=18)
    return result


def valve_seat(side):
    face,w,r=SEAT_FACE[side],SEAT_WIDTH[side]/sqrt(2),SEAT_OUT[side]
    # 15/45/60 degree three-angle cut, with the nominal sealing face at t=0.
    end=face-w-1.65
    return lathe([(face+.023,-.004),(r-.19,-.004-(r-.19-face)*tan(pi/12)),
                  (r,.11),(r,5.65),(r-.25,5.9),(end,5.9),(end,w+1.65*tan(pi/3)),
                  (face-w+.023,w-.004)],n=fit(72 if FULL else 48,24))


def valve_guide():
    length=GUIDE_T1-GUIDE_T0
    return lathe([(3.,0),(4.2,0),(GUIDE_R,6),(GUIDE_R,length-4),
                  (4.7,length-3.25),(4.7,length-.4),(4.3,length),(3.,length)],n=fit(64,24))


def stem_seal():
    return lathe([(4.75,0),(5.9,0),(6.3,.4),(6.3,5),(5.5,5.3),(5.5,8.5),(5.1,9),
                  (3.03,9),(3.03,4.1),(4.75,3.2)],n=fit(24))


def keeper(side,first):
    # Two keyed taper halves grip the three stem grooves.
    r=STEM_D[side]/2
    profile=[(r+.055,-8.18),(4.23,-8.18),(5.58,-2.52),(r+.055,-2.52)]
    for off in [4.22,5.56,6.9]:
        profile.extend([(r+.055,-off+.35),(r-.245,-off+.09),(r-.245,-off-.09),(r+.055,-off-.35)])
    return lathe(profile,n=fit(40,18),arc=177,angle=1.5 if first else 181.5)


def retainer():
    return lathe([(4.1,-9.2),(13.34,-9.2),(13.34,-7.65),(9.2,-6.35),
                  (8.5,-3.45),(8.18,-3.12),(5.5,-3.12)],n=fit(40,24))


def spring_seat():
    return lathe([(6.37,-1.63),(15.94,-1.63),(15.94,.84),(15.64,1.24),(15.19,1.24),
                  (15.19,0),(7.38,0),(7.38,.83),(6.37,.83)],n=36)


def spring(side,inner):
    length=SPRING_TOP[side]-SPRING_BASE
    r,wire,turns=(9.04,1.27,6.45) if inner else (13.24,1.72,5.55)
    # Counter-wound, closer coil pitch on the lower end. The spring is
    # generated at fitted length, then scaled only along the local stem.
    t=np.linspace(0,1,int((23 if FULL else 12)*turns)+1)
    a=2*pi*turns*t*(1 if inner else -1)
    z=wire+(length-2*wire)*(.84*t+.16*t*t)
    path=np.column_stack((np.cos(a)*r,np.sin(a)*r,z))
    return pipe(path,wire,n=8 if FULL else 5)


def finger(side):
    """Convex cam pad and radiused shim foot form one continuous lever."""
    s=VALVE_SIDES[side]
    C=pad_center(side)
    D=v(valve_dir(side))
    foot=shim_point(side)+D*TIP_R
    y,z=abs(foot[1]),foot[2]
    start=y-5.35
    bottom=[(y+TIP_R*sin(t),z-TIP_R*cos(t)) for t in np.linspace(-.87,.54,12 if FULL else 8)]
    # Width in the contact band is constant so both cam flanks see the pad.
    lower=[*bottom,(54,334.1),(65,327.4),(80,325.9),(87,324.2)]
    upper=[(87,337.6),(80,336.4),(74,333.8),(68,332.0),(63,332.3),(59.2,334.4)]
    upper+= [(u,C[2]+sqrt(PAD_R**2-(u-PAD_Y)**2)) for u in np.linspace(58.1,start,52 if FULL else 29)]
    # Both profiles run in engine YZ, centered on the follower pivot.
    points=[(s*(u-FINGER_Y),w-FINGER_Z) for u,w in lower+upper]
    lever=panel(points,-5.3,5.3,fillet=.42)
    bush=disc(9.75,12.8,axis='x',bevel=.7,n=40)
    pocket=[(s*(u-FINGER_Y),w-FINGER_Z) for u,w in [(56,334.1),(63,329.95),(68,329.3),(63,331.2),(56,336.6)]]
    return cut(lever+bush,cyl(FINGER_R+.05,18,axis='x',n=fit(48)),
               panel(pocket,-7,-2.9,fillet=.65),panel(pocket,2.9,7,fillet=.65),
               cyl(.85,6,(0,0,8),n=10))


def finger_clip(side):
    """BMW 11 34 004 R11 2106. Two paired retaining forks connected
    by the raised bridge of a single pressed strip (ETK 11_3006/16)."""
    s=VALVE_SIDES[side]
    forks=[]
    for hand in (-1,1):
        xx=hand*VALVE_X
        for k in (-1,1):
            x=xx+k*8.32
            angles=np.linspace(-1.34,2.07,19 if FULL else 13)
            strip=[(s*7.18*cos(t),7.18*sin(t)) for t in angles]
            strip.extend((s*8.43*cos(t),8.43*sin(t)) for t in angles[::-1])
            forks.append(panel(strip,x-1.42,x+1.42,fillet=.24))
            forks.append(box((2.82,1.31,3.13),(x,-s*1.36,9.12),r=.37,bevel=.15))
        forks.append(box((19.4,3.92,1.08),(xx,-s*1.47,10.79),r=.91,bevel=.19))
    profile=[(-10.9,10.28),(-7.2,10.28),(-5.3,14.5),(5.3,14.5),(7.2,10.28),(10.9,10.28),
             (10.9,11.33),(8.1,11.33),(6.15,15.71),(-6.15,15.71),(-8.1,11.33),(-10.9,11.33)]
    front=-1.47*s
    return union(*forks,panel(profile,front-1.73,front+1.73,'y',fillet=.47))


@lru_cache(None)
def lobe_profile(side):
    """Find the largest cam inside the moving pad envelope. The profile is
    not an ellipse. Sample a complete rotation and intersect every radial
    half-line with the circle of each contact pad in the cam frame."""
    s=VALVE_SIDES[side]
    P=finger_center(side)
    Q=pad_center(side)
    C=v((0,s*E.camY,CAMZ))
    f=arm_parameters(side)
    spin=np.arange(0,720,.5)
    center=360+(130 if side=='intake' else -83)
    radius=[]
    centers=[]
    for theta in spin:
        height=lift(1,side,theta)
        delta=finger_angle(height,f)
        mid=P+rx(Q-P,delta)
        centers.append(rx(mid-C,-theta/2)[1:])
        gap=np.clip((abs(theta-center)-130)/15,0,1)
        radius.append(PAD_R+.004+(LASH[side]-.004)*(.5-.5*cos(pi*gap)))
    centers=np.asarray(centers)
    # Oversample, then retain extra points near the lobe's high-curvature
    # nose. Uniform angular tessellation can miss the moving contact here.
    a=np.linspace(0,2*pi,3072 if FULL else 1536,endpoint=False)
    direction=np.stack([np.cos(a),np.sin(a)],axis=1)
    proj=direction@centers.T
    det=proj**2-(centers**2).sum(axis=1)+np.array(radius)**2
    cross=np.where((det>0)&(proj>0),proj-np.sqrt(np.maximum(det,0)),1e6)
    dist=cross.min(axis=1)
    if dist.min()<=CAM_BASE_R or dist.max()>28:raise ValueError((side,dist.min(),dist.max()))
    if WEB:
        # An ordinary symmetric chord tolerance may bridge a concave ramp,
        # increasing lift. Be stricter on that side of the contact envelope.
        return envelope_chords(direction*dist[:,None])
    from shapely.geometry import Polygon
    contour=Polygon(direction*dist[:,None]).simplify(.0013 if FULL else .0045)
    return [tuple(row) for row in list(contour.exterior.coords)[:-1]]


def envelope_chords(points,inside=.015,outside=.0015):
    # Points are ordered counter-clockwise. Measure excursion on both
    # sides of each proposed chord, keeping the four quadrants independent.
    p=np.vstack([points,points[0]])
    result=[]
    def keep(a,b):
        if b-a>1:
            u=p[b]-p[a]
            dist=(p[a+1:b]-p[a])@v((-u[1],u[0])) / np.linalg.norm(u)
            error=np.maximum(dist/outside,-dist/inside)
            worst=int(error.argmax())
            if error[worst]>1.:
                at=a+1+worst
                keep(a,at)
                keep(at,b)
                return
        result.append(tuple(p[a]))
    stride=len(points)//4
    for i in range(4):keep(i*stride,(i+1)*stride)
    return result


def lobe(side):
    profile=lobe_profile(side)
    # The central narrow band is relieved for the oil groove. The two
    # flanks are rigidly connected at the heel and by the hollow shaft.
    relief=[(y*.96,z*.96) for y,z in profile]
    return union(panel(profile,-6.6,-.56),panel(relief,-.57,.57),panel(profile,.56,6.6))


def camshaft(side):
    # Hollow blank with seven journals. Bearing 1 is the thrust location.
    u0,u1=CAM_FRONT,CAM_REAR
    core=[cyl(CAM_BASE_R,u1-u0,((u1+u0)/2,0,0),'x',40),
          disc(23,7,(u0+3.5,0,0),'x',bevel=.6,n=56),
          disc(10,23,(u1-11.5,0,0),'x',bevel=.44,n=40)]
    drains=[cyl(4.8,u1-u0+4,((u1+u0)/2,0,0),'x',32),
            cyl(8.05,22,(u1-10,0,0),'x',fit(32))]
    for y,z in clock_points(17.9,6,30):
        drains.append(cyl(3.18,9,(u0+3.5,y,z),'x',16))
    form=lobe(side)
    for c,x in enumerate(XS,1):
        # Fire order shifts the lobe relative to the reference of cylinder 1.
        fire=B.firing.index(c)*120
        for which in (-1,1):
            xx=x+which*VALVE_X
            core.append(form.rotate((-fire/2,0,0)).translate((xx,0,0)))
            drains.append(cyl(.82,49,(xx,0,0),'z',10))
    for i,x in enumerate(CAM_BEARINGS):
        width=CAM_WIDTH[i]
        if i==0:
            core.extend([disc(17.9,1.35,(x+s*(10.275+.675),0,0),'x',bevel=.28,n=56) for s in [-1,1]])
            width+=.17
        core.append(cyl(CAM_RADII[i],width,(x,0,0),'x',fit(64)))
        drains.append(cyl(1.22,34,(x,0,0),'z',12))
    return cut(union(*core),*drains)


def rocker_bar(side):
    lo,hi=-36,508.7
    p=(lo+hi)/2
    holes=[cyl(2.9,hi-lo+3,(p,0,0),'x',24)]
    if side=='intake':
        # Shallow external ID groove between cylinders five and six.
        holes.append(ring(8,6.58,1.8,(399,0,0),'x',48))
    else:
        holes.append(cyl(5.08,12,(lo+5,0,0),'x',24))
    for x in XS:
        holes.extend(cyl(.98,18,(x+s*VALVE_X,0,0),n=10) for s in [-1,1])
    holes.append(cyl(5.06,18,(500.5,0,0),n=24))
    if side=='exhaust':
        holes+=[cyl(1.55,18,(x,0,0),'y',12) for x in CAM_BEARINGS[1:]]
    return cut(disc(FINGER_R,hi-lo,(p,0,0),'x',bevel=.6,n=fit(48)),*holes)


def sensor_wheel(side):
    # Turned-up tabs on a pressed carrier. Exhaust omits one of eight stations.
    lug=[]
    count=6 if side=='intake' else 7
    for i in range(count):
        a=360*i/(6 if count==6 else 8)
        lug.append(union(box((2,8,9),(1,0,17.8),r=1,axis='x'),
                         box((11.6,8,1.8),(5.8,0,21.7),r=.7)).rotate((a,0,0)))
    return union(disc(15,2,(1,0,0),'x',bevel=.3,inner=8.24),*lug)


def install_camshaft(a,side):
    s=VALVE_SIDES[side]
    intake=s==-1
    tag='E' if intake else 'A'
    sub=side.title()+' cam'
    mount=(0,s*E.camY,CAMZ)
    id='HED_camshaft_'+side
    mov={'kind':'cam','side':side,'pivot':mount}
    cat='05-HED-camshafts-valvetrain:'
    a.add(id,side.title()+' camshaft',camshaft(side),mount,'iron',sub,6.71,Z,430,
          motion=mov,cat=cat+('1' if intake else '2'),paint='cam',
          blocked=['HED_flange_upper',*[f'HED_camcap_{tag}{j}' for j in range(2,8)]],
          dims={'[B] valve lift':12,'guide bearing width':CAM_WIDTH[0],
                'bore Ø':9.6,'height over head face':E.camAboveHeadFace},
          note='Hollow iron shaft. Oil grooves and cross drillings. Inverse-designed lobe profile, estimated timing law.')
    wheel='HED_camwheel_'+side
    a.add(wheel,side.title()+' impulse wheel',sensor_wheel(side),(CAM_REAR,*mount[1:]),'steel',sub,6.78,X,130,
          cat=cat+('15' if intake else '13'),motion=mov,blocked=[id],unit_id=id,
          note='Six timing tabs.' if intake else 'Seven tabs and a missing station.')
    b=master_bolt(16,16,'hex')-cyl(3.2,35,n=20)
    fastener='HED_camwheelbolt_'+side
    a.add(fastener,'M16 × 1.5 hollow bolt · '+side,b.rotate((0,90,0)),
          (CAM_REAR+2,*mount[1:]),'zinc',sub,6.75,X,96,cat=cat+'14',motion=mov,unit_id=id,
          blocked=[id],dims={'[K] thread':16,'[K] pitch':1.5})
    a.parts[wheel].fasteners.append(fastener)


def valve_stack(a,side):
    s=VALVE_SIDES[side]
    it=side=='intake'
    cat='05-HED-camshafts-valvetrain:'
    axis=valve_dir(side)
    inward=tuple(-v(axis))
    rot=valve_rot(side)
    end=VALVE_TIP[side]
    upper=SPRING_TOP[side]
    shim=SHIM_H[side]
    sub=side.title()+' followers'
    shaft='HED_followershaft_'+side
    lock='HED_locatingbolt_'+side
    a.add(shaft,side.title()+' follower shaft',rocker_bar(side),(0,s*FINGER_Y,FINGER_Z),
          'journal',sub,8.28,NX,682,blocked=['HED_accessseal_'+side,*([] if it else ['HED_feedplug_exhaust'])],
          cat=cat+('3' if it else '4'),
          unit_id=HEAD,dims={'OD':2*FINGER_R,'ID':5.8},
          note='Open front end. Identifying groove between cylinders 5 and 6.' if it else
               'Closed at the front. Transverse feeds to the cam journals.')
    screw=disc(5,15,(0,0,-7.5),n=24)-cyl(2.9,6,(0,0,-2.3),n=6)
    a.add(lock,'M10 × 1 shaft locator · '+side,screw,(500.5,s*FINGER_Y,FINGER_Z+9),
          'blackbolt',sub,8.18,Z,88,unit_id=HEAD,family='HED_locatingbolt',cat=cat+'18',
          blocked=['HED_clip_'+side+'_c6'],dims={'[K] thread Ø':10,'[K] pitch':1,'length':15})
    a.parts[shaft].fasteners.append(lock)
    if not it:
        screw=disc(5,9,(0,0,-4.5),n=24)-cyl(2.8,6,(0,0,-2.4),n=6)
        a.add('HED_feedplug_exhaust','Exhaust shaft gallery plug · M10 × 1',screw,
              (-36,s*FINGER_Y,FINGER_Z),'steel',sub,8.24,NX,92,rot=ORIENT[NX],
              cat=cat+'5',unit_id=HEAD,blocked=[HEAD],dims={'[K] thread Ø':10,'[K] pitch':1})
    access='HED_accessplug_'+side
    screw=union(disc(8,10.6,(0,0,-4.7),bevel=.58,n=36),disc(10,6,(0,0,3),n=36))
    screw-=cyl(4.62,7,(0,0,3.5),n=6)
    a.add(access,side.title()+' shaft access plug · M16 × 1.5',screw,
          (521.5,s*FINGER_Y,FINGER_Z),'steel',sub,8.2,X,115,rot=ORIENT[X],family='HED_accessplug',
          cat='05-HED-attached-parts:14',unit_id=HEAD,dims={'[K] thread Ø':16,'[K] pitch':1.5,'thread length':10},
          blocked=[lock,'HED_camsensor_'+side],
          note='Rear service access if a shaft binds. Both shafts slide out through the front.')
    a.add('HED_accessseal_'+side,side.title()+' access plug seal',
          master_ring(10,8.065,1.5,n=fit(36)),(520.75,s*FINGER_Y,FINGER_Z),'machined',sub,8.21,X,106,
          cat='05-HED-attached-parts:15',rot=ORIENT[X],blocked=[access],unit_id=HEAD,
          family='HED_accessseal',dims={'[K] ID':16,'[K] OD':20,'thickness':1.5})
    master={
        'valve':valve_body(side),'seat':valve_seat(side),'guide':valve_guide(),'seal':stem_seal(),
        'lowerseat':spring_seat(),'inner':spring(side,True),'outer':spring(side,False),
        'retainer':retainer(),'keeper1':keeper(side,True),'keeper2':keeper(side,False),
        'shim':disc(4.5,shim,bevel=.12,n=28),'finger':finger(side),'clip':finger_clip(side)
    }
    for c,x in enumerate(XS,1):
        clip=f'HED_clip_{side}_c{c}'
        a.add(clip,f'Paired follower spring clip · {side} {c}',master['clip'],(x,s*FINGER_Y,FINGER_Z),
              'spring',f'Cylinder {c} · {side}',8.16,Z,90,
              blocked=[f'HED_shim_{side}_c{c}_{endname}' for endname in ['front','rear']],
              family='HED_clip_'+side,cat=cat+'16',unit_id=HEAD,flex=True,
              note='One pressed bridge retains two followers. Twelve clips, twenty-four forks.')
        for which,pair in [(-1,'front'),(1,'rear')]:
            xx=x+which*VALVE_X
            suffix=f'_{side}_c{c}_{pair}'
            label=f' · {side} {c} {pair}'
            sub=f'Cylinder {c} · {side}'
            unit=lambda kind:'HED_'+kind+suffix
            center=lambda height:from_seat(c,side,which,height)
            moving={'kind':'valve','c':c,'side':side,'axis':axis}
            bounce={'kind':'spring','c':c,'side':side,'length':upper-SPRING_BASE}
            def attach(key,title,h,mat,order,ref,block=(),drive=None,distance=108,down=False,**kwargs):
                base_key=key.replace('keeper1','keeper').replace('keeper2','keeper')
                family='HED_'+base_key+('_'+side if key in ('valve','seat','inner','outer','keeper1','keeper2','shim') else '')
                if family.startswith('HED_keeper_'):family='HED_keeper'
                a.add(unit(key),title+label,master[key],center(h),mat,sub,order,inward if down else axis,distance,
                      rot=rot,unit_id=HEAD,motion=drive,blocked=[unit(n) for n in block],
                      family=family,cat=cat+str(ref) if ref else '05-HED-cylinder-head:1',**kwargs)
            attach('valve','Valve',0,'steel' if it else 'hot',8.8,6 if it else 7,['keeper1','keeper2'],moving,184,True,
                   dims={'[B] face Ø':VALVE_D[side],'[K] stem Ø':STEM_D[side],'length':VALVE_LENGTH[side]},
                   note='Solid stem.' if it else 'Sodium-cooled hollow stem, internal cavity shape estimated.')
            attach('seat','Valve seat',0,'steel',8.91,None,['valve'],down=True,
                   dims={'seat face Ø':2*SEAT_FACE[side],'face width':SEAT_WIDTH[side]})
            attach('guide','Valve guide',GUIDE_T0,'bronze',8.89,None,['valve','seal'],
                   dims={'nominal ID':6,'OD':GUIDE_R*2})
            attach('seal','Stem seal',GUIDE_T1-3.18,'orange',8.72,10,['inner','outer'])
            attach('lowerseat','Lower spring seat',SPRING_BASE,'steel',8.73,8,['inner','outer'])
            for name in ['inner','outer']:
                attach(name,name.title()+' valve spring',SPRING_BASE,'spring',8.65,9,['retainer'],bounce,flex=True,
                       dims={'fitted length':upper-SPRING_BASE})
            attach('retainer','Spring retainer',end,'steel',8.6,11,['keeper1','keeper2'],moving)
            for j in [1,2]:
                attach(f'keeper{j}',f'Keeper {j}',end,'blackbolt',8.53,12,['shim'],moving,44)
            attach('shim','Valve shim',end+shim/2,'journal',8.14,19,[],moving,58,
                   dims={'[B] diameter':9,'thickness':shim,'[B] cold lash midpoint':LASH[side]})
            a.add(unit('finger'),'Finger follower'+label,master['finger'],(xx,s*FINGER_Y,FINGER_Z),
                  'steel',sub,8.37,Z,124,blocked=[clip,shaft],family='HED_finger_'+side,
                  unit_id=HEAD,motion={'kind':'finger','side':side,'c':c,'arm':arm_parameters(side)},cat=cat+'17',
                  note='Cam pad and shim foot rock about the hollow shaft.')
            a.parts[unit('shim')].blocks.append(HEAD)
