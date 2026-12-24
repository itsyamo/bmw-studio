"""US E46 S54 induction. The air path runs from -Y into the intake face.
The two manifolds share the port coordinates with the head core. All lengths
other than catalogue or cited nominal dimensions are reconstruction values.
"""
from assembly import *
from interfaces import *
import ignition

ITB='07-INT-throttle-bodies:'
MAF='07-INT-air-filter-housing:'
AIR='07-INT-manifold-system:'
IDLE='07-INT-idle-valve-air-line:'
FUEL='08-FUE-injection-rail:'
ACT='07-INT-throttle-actuator:'
FLOW=PORT_Z['intake']
BELL=FLOW+17
PLATE=-192.
OPERATING=251.
RACK='INT_operatingshaft'
BODIES=[f'INT_housing_c{c}' for c in range(1,7)]
RAIL='FUE_injectionrail'
FUEL_Y=-135.
FUEL_Z=316.4
PIPE_Z=390.
VENT_Y=-180.
VENT_Z=370.
BOOT=-227.
NECK=-255.
# Face of the plenum, not the rubber sleeve's tip
WALL=-282.
SPLIT='INT_collector'


def stations(rows,n=44):
    theta=np.arange(n)*2*pi/n
    return skin([np.column_stack((rx*np.cos(theta),np.full(n,y),rz*np.sin(theta)+z))
                 for y,z,rx,rz in rows])


@lru_cache(None)
def housing(bearing):
    # Flatten the last 30 mm into the head's oval outlet. The plate swings
    # inside a cylindrical bore. All upstream seats have an open gas path.
    outer=stations([(-110,FLOW,32,24),(-122,FLOW+2,32,25),
                    (-140,FLOW+10,31,28),(-160,BELL,30,29),
                    (-201,BELL,30,29),(-206,BELL,28.25,28.25),(-227,BELL,28.25,28.25)])
    bore=stations([(-107,FLOW,26.8,18.3),(-110,FLOW,26.8,18.3),(-121,FLOW+2,26.7,19),
                   (-140,FLOW+10,25.6,23.5),(-160,BELL,25,25),
                   (-224,BELL,25,25),(-227,BELL,25.65,25.65),(-229,BELL,25.65,25.65)])
    bosses=[outer,box((65,11.8,48), (0,-115.9,FLOW),r=12,axis='y',bevel=1.1),
            disc(29.55,2.6,(0,-223,BELL),'y',bevel=.65,n=40),
            disc(29.45,3,(0,-206.6,BELL),'y',bevel=.55,n=40),
            cyl(10.8,24,(0,FUEL_Y,318),n=24),disc(11.9,4,(0,FUEL_Y,329),n=24),
            cyl(8.56,24,(15,-162,334),n=20),
            cyl(8.4,60,(0,PLATE,BELL),'x',n=22)]
    tools=[bore,cyl(4.16,93,(0,PLATE,BELL),'x',32),
           cyl(7.47,39,(0,FUEL_Y,319),n=32),
           cyl(7,36,(15,-162,335),n=24),
           ellipse(30.63,22.21,4,(0,-110,FLOW))-ellipse(27.58,18.94,6,(0,-110,FLOW))]
    for u,w in PORT_BOLTS['intake']:
        bosses.append(disc(8.12,15.2,(u,-117.6,FLOW+w),'y',bevel=.65,n=22))
        tools.extend([cyl(3.72,32,(u,-120,FLOW+w),'y',20),
                      cyl(7.31,22,(u,-136.2,FLOW+w),'y',24)])
    for sign in (-1,1):
        bosses.append(disc(9.4,6,(sign*27.2,PLATE,BELL),'x',n=22))
        bosses.append(box((4.4,52,5.1),(sign*28.91,-164.5,BELL-4),r=1.36,bevel=.54))
    if bearing:
        bosses+= [box((12,16,34),(-11,PLATE,269),r=3,axis='x',bevel=1.2),
                  disc(10.5,14,(-11,PLATE,OPERATING),'x',bevel=.85,n=24)]
        tools.append(cyl(5.17,22,(-11,PLATE,OPERATING),'x',24))
    return cut(union(*bosses),*tools)


def sealing_bead():
    # Captured elliptical O-ring. Catalogues give the outside envelope only.
    u=np.arange(48)*2*pi/48
    def cross(vv):
        return np.column_stack(((29.16+1.32*cos(vv))*np.cos(u),np.full(len(u),-111.+.95*sin(vv)),
                                FLOW+(20.58+1.41*cos(vv))*np.sin(u)))
    return skin([cross(2*pi*i/10) for i in range(10)],True)


def plate_set():
    # The split spindle and plate are distinct, including their two holes.
    blade=disc(24.87,1.25,axis='y',bevel=.17,n=64)
    valve=disc(3.99,66,(1.4,0,0),'x',bevel=.25,n=24)
    arm=hull(cyl(6,4.1,(35.1,0,0),'x',20),cyl(4.5,4.1,(35.1,-23,0),'x',16))
    valve+=arm+cyl(2.5,10,(39.32,-23,0),'x',16)
    valve-=box((50.64,1.35,12))
    for s in (-1,1):
        hole=cyl(1.65,18,(s*12,0,0),'y',16)
        valve-=hole
        blade-=hole
    return valve,blade


def throttles(a):
    rubber=sealing_bead()
    spindle,blade=plate_set()
    for c,x in enumerate(XS,1):
        q=BODIES[c-1]
        sub=f'Throttle {c}'
        mounted=c in (1,3,6)
        cat=[1,4,5,6,7,8][c-1]
        point=(x,-110,FLOW)
        shell=housing(mounted)
        a.add(q,f'Individual throttle body {c}',shell.translate((0,110,-FLOW)),point,'cast',sub,
              2.866,NY,265,family='INT_housing_supported' if mounted else 'INT_housing',
              cat=ITB+str(cat),unit_id=RACK,paint='throttle',
              note='Nominal stock 50 mm bore from independent reports. Mounting coordinates and outer casting remain estimates.',
              dims={'plate bore':50,'outlet oval':[53.6,36.6],'body length':117})
        a.add(f'INT_seal_c{c}',f'Intake sealing ring {c}',rubber.translate((0,110,-FLOW)),point,'rubber',
              sub,2.92,NY,135,blocked=[q],cat=ITB+'9',family='INT_seal',flex=True,
              dims={'uncompressed catalogue envelope':[61,44]})
        for j,(px,py,pz) in enumerate(port_holes(x,'intake'),1):
            stud_id=f'INT_stud_c{c}_{j}'
            key=f'INT_nut_c{c}_{j}'
            a.add(stud_id,f'Intake stud {c}.{j} · M7 × 40',stud(7,40),(px,-115,pz),'blackbolt',sub,2.97,
                  NY,98,rot=ORIENT[NY],cat='05-HED-cylinder-head:15',blocked=[q],
                  family='INT_stud',dims={'[K] diameter':7,'[K] length':40})
            a.add(key,f'Throttle flange nut {c}.{j} · M7',nut(7),(px,-125.2,pz),'zinc',sub,2.811,
                  NY,99,rot=ORIENT[NY],cat=ITB+'10',family='INT_nut',dims={'[K] thread':7})
            a.parts[q].fasteners.append(key)
        shaft=f'INT_spindle_c{c}'
        disk=f'INT_butterfly_c{c}'
        axle=(x,PLATE,BELL)
        a.add(shaft,f'Throttle spindle and crank {c}',spindle,axle,'steel',sub,2.871,X,112,
              family='INT_spindle',unit_id=RACK,cat=ITB+str(cat))
        a.add(disk,f'Butterfly plate {c}',blade,axle,'bronze',sub,2.869,NY,128,
              family='INT_butterfly',unit_id=RACK,cat=ITB+str(cat),dims={'outside diameter':49.74})
        for i,s in enumerate((-1,1),1):
            a.screw(f'INT_platescrew_c{c}_{i}',disk,(x+12*s,PLATE-4,BELL),3,8,NY,
                    style='socket',title=f'Throttle plate screw {c}.{i}',mat='blackbolt',step=2.867,unit_id=RACK)
        a.parts[shaft].blocks.append(disk)
    a.log('INT_housing','Throttle bore',50,'Independent S54 measurements and 24h entry list. No BMW bore drawing.')
    a.log('INT_seal','Nominal outside ellipse',[61,44],'BMW 13547831483 catalogue cross-reference. Section reconstructed.')
    a.log('INT_stud','Length and diameter',[40,7],'[K] 05-HED-cylinder-head, callout 15, twelve pieces','exact')


def linkage(a):
    sub='Throttle linkage'
    shaft=lathe([(0,-23),(4,-23),(4.96,-22),(4.96,-21),(4.05,-21),(4.05,-19.7),
                 (4.96,-19.7),(4.96,497),(4,498),(0,498)],axis='x',n=24)
    a.add(RACK,'Throttle operating shaft',shaft,(0,PLATE,OPERATING),'steel',sub,
          2.875,NY,296,blocked=BODIES,cat=ITB+'13',dims={'diameter':10})
    a.add('INT_circlip','Operating shaft circlip',ring(7.6,4.35,1.18,axis='x',n=24,arc=309),
          (-20.35,PLATE,OPERATING),'spring',sub,2.864,NX,53,cat=ITB+'14',unit_id=RACK)
    # Seven clamped levers. The seventh is pulled from below by the actuator.
    for i,x in enumerate([u+30 for u in XS]+[289.],1):
        name=f'INT_operatinglever_{i}'
        sign=1 if i<=6 else -1
        lever=hull(cyl(9.3,10,axis='x',n=24),cyl(5,8,(0,-23,0),'x',16))
        lever+=box((10,10,17.4),(0,8.55,0),r=1.4,bevel=.7)
        lever+=cyl(2.5,10.46,(sign*8.46,-23,0),'x',16)
        lever=cut(lever,cyl(5.13,13,axis='x',n=24),cyl(2.66,29,(0,8.55,0),n=16),
                  box((16,12,1),(0,10,0)))
        p=(x,PLATE,OPERATING)
        a.add(name,f'Operating lever {i}',lever,p,'steel',sub,2.858,X,126,cat=ITB+'15',
              family='INT_operatinglever',unit_id=RACK)
        # The driven lever is tucked under throttle four with less tool
        # access above. Its pinch screw is inserted from below.
        pos=(x,PLATE+8.55,OPERATING+12.5*sign)
        up,down=(Z,NZ) if i<=6 else (NZ,Z)
        key=f'INT_pinchbolt_{i}'
        is_fit=i in (1,7)
        a.screw(key,name,pos,5,25,up,step=2.842,unit_id=RACK,cat=ITB+('17' if is_fit else '16'),
                title=('Locating screw ' if is_fit else 'Lever clamp bolt ')+str(i))
        nut_id=f'INT_clampnut_{i}'
        a.add(nut_id,f'Lever lock nut {i}',nut(5,h=3.76),(x,PLATE+8.55,OPERATING-8.7*sign),
              'zinc',sub,2.84,down,36,rot=ORIENT[down],family='INT_clampnut',unit_id=RACK,
              cat=ITB+'18',dims={'[K] diameter':5})
        a.parts[name].fasteners.append(nut_id)
        if i<=6:
            pull=box((6.1,6.7,BELL-OPERATING),(0,0,(BELL-OPERATING)/2),r=2.6)
            for z in (0,BELL-OPERATING):
                pull=union(pull,cyl(5.6,6.3,(0,0,z),'x',16))
                pull-=cyl(2.65,11,(0,0,z),'x',16)
            a.add(f'INT_link_c{i}',f'Butterfly pull rod {i}',pull,(x+10.65,PLATE-23,OPERATING),
                  'plastic',sub,2.82,X,95,unit_id=RACK,cat=ITB+'11',family='INT_link')
    a.log(RACK,'Operating and six spindle lever pitch, drop',[B.pitch,BELL-OPERATING],
          'BMW manual p.25, linked to the modelled spindles and bore pitch. Estimated lever geometry.')


def injector():
    # Axial datum is the nozzle tip, two sealing grooves separated by 48.5.
    # Tapered metal spray end into the machined bore in each throttle housing.
    spindle=lathe([(0,0),(4.1,0),(4.3,.7),(5.9,.7),(6.2,2),(6.2,5.8),(4.59,5.8),
      (4.59,9.21),(6.42,9.21),(6.42,14.5),(7.13,15.4),(8.9,16.1),(8.9,21),
      (9.85,22.2),(9.85,39),(9.1,40.6),(8.75,41.7),(8.75,44),(6.92,45),
      (6.92,48.1),(5.39,48.1),(5.39,50.6),(6.92,50.6),(6.92,53.93),
      (3.68,53.93),(3.68,58.1),(6.72,58.1),(6.72,63),(5.85,64.6),(5.8,65.5),
      (2.5,65.5),(2.5,48),(2.4,47),(2.4,34),(0,32)],n=24)
    # Integral plug is clocked along the rail, behind the two latch grooves.
    tab=box((13,15,14),(0,0,6),r=2.2,bevel=.66)
    tab-=box((9.3,11.4,11),(0,0,12),r=1.45)
    tab+=union(*(box((.86,2.9,6.4),(s*2.62,0,9.1),r=.3) for s in (-1,1)))
    tab=tab.rotate((0,51,0)).translate((8,0,28.5))
    return spindle+tab

def fuel(a):
    sub='Injection rail'
    part=injector()
    # One closed-end rail with six injector sockets and one feed union.
    core=[disc(10.45,537,(0,0,0),'x',.72,n=32)]
    tools=[cyl(8.02,531,(0,0,0),'x',26)]
    clip=box((24,18,1.45),(0,-3,0),r=2.5)
    clip-=box((12.25,20,6),(0,9.5,0))
    clip-=cyl(6.03,6,n=20)
    for s in (-1,1):
        clip+=box((1.3,13,7.2),(s*11.45,-3.8,3.33),r=.63,axis='x')
        clip+=box((2.7,10,1.1),(s*10.7,-3.8,6.55),r=.45)
    lower=torus(5.96,1.31,n=fit(28))
    upper=torus(5.515,1.755,n=28)
    for i,x in enumerate(XS,1):
        # The welded ferrule has two diameters. The clip bears against its lip.
        sx=x-MID
        y=FUEL_Y
        z=FUEL_Z
        core+= [cyl(9.23,17.1,(sx,0,-12.5),n=28),
                disc(10.38,2.43,(sx,0,-20.8),n=28,bevel=.35)]
        tools+=[cyl(7.52,27,(sx,0,-13.5),n=32)]
        valve=f'FUE_injector_c{i}'
        catch=f'FUE_clip_c{i}'
        a.add(valve,f'Fuel injector {i}',part,(x,y,z),'plastic',sub,2.571,Z,184,
              blocked=[RAIL],family='FUE_injector',cat=FUEL+'2',paint='injector',
              rot=(0,0,180 if i>=5 else 0),
              note='Siemens-style body. Seal spacing estimated using replacement fitment, not an OE injector drawing.',
              dims={'seal spacing':48.5,'overall length':65.5})
        a.add(catch,f'Injector retaining clip {i}',clip,(x,y,z+49.42),'spring',sub,2.452,NY,85,cat=FUEL+'5',
              blocked=['INT_airrail'],family='FUE_clip')
        for k,mesh,depth,ref,od,t in [('upper',upper,56,3,7.52,3.51),('lower',lower,7.5,4,9.3,2.62)]:
            a.add(f'FUE_{k}seal_c{i}',f'Injector {k} O-ring {i}',mesh,(x,y,z+depth),'orange' if k=='lower' else 'rubber',
                  sub,2.589,Z,83,unit_id=valve,flex=True,blocked=[valve],cat=FUEL+str(ref),
                  family='FUE_'+k+'seal',dims={'[K] ID':od,'[K] section':t})
        a.parts[BODIES[i-1]].blocks.append(valve)
    for s in (-1,1):
        u=s*(MID+31)
        core.append(box((14.5,5.2,48),(u,0,-27),r=3.4,axis='y',bevel=.82))
        core.append(box((4,8,32),(u+s*5.2,-2.7,-17),r=1.65,axis='x',bevel=.6))
        tools.append(cyl(3.35,24,(u,0,-42),'y',18))
    feed_x=404
    core.extend([disc(9.1,26,(feed_x-MID,0,-16),n=28,bevel=.65),
                 disc(10.75,3,(feed_x-MID,0,-27.5),n=28,bevel=.5)])
    tools.append(cyl(7.56,33,(feed_x-MID,0,-15),n=32))
    pipe_m=cut(union(*core),*tools)
    a.add(RAIL,'Non-return fuel rail',pipe_m,(MID,FUEL_Y,PIPE_Z),'zinc',sub,2.49,Z,206,cat=FUEL+'1',
          blocked=[f'FUE_clip_c{i}' for i in range(1,7)]+['FUE_feedline'],
          note='Single supply, no return line on the rail. The pressure regulator sits off-engine.')
    for i,s in enumerate((-1,1),1):
        px=MID+s*(MID+31)
        boss=box((14.5,17.4,17),(px,-123.68,348),r=4,axis='y',bevel=.9)
        boss+=box((9,11,33),(px,-122,332),r=1.6,bevel=.6)
        boss+=box((25,9,7),(px-5*s,-124,318.2),r=1.6,axis='y')
        boss+=box((10,10,15),(px-13*s,-124,312),r=2,axis='y')
        b=BODIES[0 if s<0 else -1]
        collar=boss-cyl(3.13,24,(px,-123,348),'y',16)
        holder=a.parts[b]
        holder.mesh+=collar.translate(tuple(-v(holder.p)))
        holder.family='INT_housing_end_'+str(i)
        a.screw(f'FUE_railbolt_{i}',RAIL,(px,-137.6,348),6,25,NY,step=2.465,
                title=f'M6 × 25 rail screw {i}',cat=FUEL+'6')
    # Last union and the steel feed make a single pipe assembly.
    end=lathe([(2.87,0),(6.66,0),(6.66,5),(3.7,5),(3.7,9.4),(6.66,9.4),
               (6.66,17),(8.33,17),(8.33,20),(5.98,20),(5.98,23),(2.87,23)],n=28)
    end=end.rotate((180,0,0)).translate((feed_x,FUEL_Y,378))
    tube=pipe([(feed_x,FUEL_Y,356),(feed_x,FUEL_Y,344),(feed_x,-206,345),(478,-206,345),(497,-237,345),(520,-237,345),
               (520,-172,304),(516,-174,192),(482,-180,142),(482,-180,76)],
              5.98,bend=15,n=16,inner=4.25)
    a.add('FUE_feedline','Fuel supply tube',tube+end,(feed_x,FUEL_Y,361),'zinc',sub,2.418,NY,205,
          world=True,cat=FUEL+'7',flex=True,blocked=['FUE_feedspring'])
    a.add('FUE_feedseal','Fuel supply O-ring',torus(5.525,1.765,n=28),(feed_x,FUEL_Y,370.8),
          'rubber',sub,2.431,NZ,86,cat=FUEL+'8',unit_id='FUE_feedline',flex=True,
          dims={'[K] ID':7.52,'[K] section':3.53})
    a.add('FUE_feedspring','Feed retaining fork',ring(11.5,9.48,1.6,n=28,arc=240,angle=60),
          (feed_x,FUEL_Y,365),'spring',sub,2.412,NY,76,cat=FUEL+'5')
    a.log('FUE_injector','Replacement gauge length and seal pitch',[65.5,48.5],
          'KSM Motorsport E46 S54 replacement EV14 dimensional data, transfer to OE body remains estimated.')


def airrail(a):
    name='INT_airrail'
    sub='Idle air rail'
    path=[cyl(10.87,521,(MID,VENT_Y,VENT_Z),'x',32),
          disc(11.73,5,(-31,VENT_Y,VENT_Z),'x',bevel=.65,n=28),
          disc(11.73,5,(486,VENT_Y,VENT_Z),'x',bevel=.65,n=28),
          cyl(10.74,23,(136.5,-196,VENT_Z),'y',24),
          disc(11.72,3,(136.5,-204,VENT_Z),'y',bevel=.4,n=24)]
    cuts=[cyl(8.7,512,(MID,VENT_Y,VENT_Z),'x',28),cyl(8.35,32,(136.5,-195,VENT_Z),'y',24)]
    plug=lathe([(4.36,0),(6.12,0),(6.33,1.2),(6.33,3.1),(5,3.1),(5,5.6),(6.3,5.6),
        (6.3,9),(7.81,9),(7.81,12.35),(6.3,12.35),(6.3,16.1),(5,16.1),(5,18.6),
        (6.3,18.6),(6.3,20.6),(6.02,21.7),(4.36,21.7)],n=22)
    oring=torus(5.92,.83,n=22,sides=7)
    for i,x in enumerate(XS,1):
        px=x+15
        # Six independent O-ringed couplers, downstream of the plates.
        route=[(px,-162,349.38),(px,-162,357.4),(px,-173,364.9),(px,-180,368)]
        path.append(pipe(route,8.2,bend=5,n=18))
        path.append(disc(8.84,2.35,(px,-162,350.56),bevel=.34,n=20))
        cuts.append(pipe(route,4.9,bend=5,n=18))
        cuts.append(cyl(7.02,11.2,(px,-162,354.87),n=24))
        tube=f'INT_idlejet_c{i}'
        a.add(tube,f'Idle air connector {i}',plug,(px,-162,337),'plastic',sub,2.391,
              Z,114,blocked=[name],cat=IDLE+'14',family='INT_idlejet')
        for k,offset in enumerate((4.36,17.36),1):
            a.add(f'INT_idleoring_c{i}_{k}',f'Air balance seal {i}.{k}',oring,(px,-162,337+offset),
                  'rubber',sub,2.393,Z,56,unit_id=tube,cat=IDLE+'13',blocked=[tube],
                  family='INT_idleoring',flex=True)
        a.parts[BODIES[i-1]].blocks.append(tube)
    for i,c in enumerate((2,5),1):
        x=XS[c-1]-11
        # The rail fasteners are accessible from the plenum side. An
        # upright folded ear keeps the head clear of the air gallery.
        pos=(x,-198.,344.7)
        ear=box((15,5.48,18),(x,-195.26,346.7),r=3.74,axis='y',bevel=.72)
        path.append(ear)
        path.append(hull(box((14,5.48,5),(x,-195.26,355.4),r=1.2,axis='y',bevel=.58),
                         box((13,6,6),(x,-185,363),r=2,axis='y',bevel=.6)))
        cuts.append(cyl(3.27,11,(x,-195,344.7),'y',n=18))
        q=a.parts[BODIES[c-1]]
        pad=hull(disc(7.52,21,(x,-181.95,344.7),'y',.75,n=24),
                 box((12.4,17,4.4),(x,-180,333.4),r=1.6,bevel=.62))
        hole=cyl(3.15,21.6,(x,-182.65,344.7),'y',n=20)
        q.mesh=(q.mesh+pad.translate(tuple(-v(q.p))))-hole.translate(tuple(-v(q.p)))
        q.family='INT_housing_pad'
        a.screw(f'INT_railbolt_{i}',name,pos,6,25,NY,sub=sub,step=2.343,
                title=f'Air rail mounting bolt {i}',cat=IDLE+'16')
    a.add(name,'Additional air distribution pipe',cut(union(*path),*cuts),(MID,VENT_Y,VENT_Z),
          'cast',sub,2.378,Z,138,cat=IDLE+'15',world=True,
          note='Bypass air enters this gallery through the elbow and flows to the six individual housings.')


def position_switch(a,id,origin,host,sub,step,code):
    # Front-facing rotary pickup, keyed to its spindle. Locally +X goes into the boss.
    dom=disc(13.35,5,(-2.5,0,0),'x',n=24)
    dom+=box((10,21,18),(-5,0,8),r=5,axis='x',bevel=.83)
    dom+=box((10,28,13),(-5,0,16),r=3.2,axis='x',bevel=.83)
    dom+=box((9,15,12),(-5,0,25),r=2,bevel=.62)
    dom-=box((6.7,12,10),(-5,0,30),r=1.7)
    for j in (-1,0,1):dom+=box((.94,1.26,4.8),(-5,j*3.07,26.69),r=.19)
    dom-=cyl(4.21,22,(-1.5,0,0),'x',20)
    for j,sy in enumerate((-1,1),1):
        dom-=cyl(2.1,16,(-6,sy*9.3,15),'x',14)
        a.screw(f'{id}bolt_{j}',id,tuple(v(origin)+[-10,sy*9.3,15]),4,16,NX,
            title=f'Position switch screw {j}',step=step-.006,sub=sub,style='socket',mat='blackbolt',
            cat=code+('3' if code==ITB else '4'),
            note='M4 × 2,5 in the parts key is ambiguous. M4 was retained, axial length is an estimate.')
    a.add(id,'Throttle position switch' if code==ITB else 'Actuator position switch',dom,origin,'plastic',
          sub,step,NX,61,cat=code+('2' if code==ITB else '3'),family='INT_rotaryswitch')
    a.parts[host].blocks.append(id)


def actuators(a):
    sub='Electronic throttle drive'
    # The front pickup sits above the edge of the oil filter cover.
    h=a.parts[BODIES[0]]
    flange=box((10.6,29,22),(-26.7,PLATE,BELL+8.5),axis='x',r=4,bevel=.62)
    flange+=disc(10.21,7,(-28.45,PLATE,BELL),'x',n=22)
    flange-=cyl(25.15,43,(0,PLATE,BELL),'y',44)
    h.mesh+=flange.translate(tuple(-v(h.p)))
    for y,z,r,l in [(0,0,4.15,26),(-9.3,15,2.16,14),(9.3,15,2.16,14)]:
        h.mesh-=cyl(r,l,v((-32,PLATE+y,BELL+z))-h.p,'x',24)
    position_switch(a,'INT_switch',(-32,PLATE,BELL),h.name,'Throttle 1',2.795,ITB)
    # Motor and sector box under the rear cylinders.
    key='INT_motor'
    sx,sy,sz=290.,PLATE,148.
    body=union(disc(27.2,93,(77,-1,0),'x',.96,n=36),
        disc(29.3,7.4,(34,-1,0),'x',.83,n=30),disc(28.38,6.3,(120.5,-1,0),'x',.8,n=30),
        box((31,73,70),(15.5,3,1),axis='x',r=16,bevel=2.4),
        box((27,29,31),(108.2,10,24),axis='x',r=6,bevel=1.12),
        box((20,21,12),(108,10,41),r=2.4,bevel=.65),
        *(box((114,4,5.4),(65,sign*23,22),axis='x',r=1.8) for sign in (-1,1)))
    body-=box((16,17,13),(108,10,46),r=2)
    for x,y in [(s,t) for s in [103,108,113] for t in [7,13]]:
        body+=cyl(.87,6,(x,y,41.5),n=8)
    for dy in (-9.3,9.3):
        body-=cyl(2.19,10,(2,dy,15),'x',14)
    body-=cyl(4.12,20,(4,0,0),'x',20)
    for s in (-1,1):
        for r in (-1,1):
            body+=disc(4.1,4.5,(1,25*s,26*r),'x',.55,n=6)
    a.add(key,'Electronic throttle actuator',body,(sx,sy,sz),'cast',sub,2.742,NY,260,
          paint='motor',cat=ACT+'1',blocked=['INT_mainrod'])
    position_switch(a,'INT_pot',(sx,sy,sz),key,sub,2.685,ACT)
    lever=union(hull(cyl(6,5.8,(0,-22,0),'x',16),cyl(5,5.8,(0,-9.1,0),'x',16)),
                cyl(2.45,17,(6.5,-23,0),'x',16),cyl(3.45,27,(10.8,0,0),'x',16))
    lever+=box((4.7,15.4,5.5),(0,-5,0),r=2,axis='x')
    a.add('INT_mainlever','Actuator output crank',lever,(269,sy,sz),'steel',sub,2.701,NX,78,
          cat=ACT+'1',blocked=['INT_mainrod','INT_pot'])
    a.parts[key].blocks.append('INT_mainlever')
    # Primary adjustable tie link. Ball eyes enclose the upper and lower pins.
    rod=lathe([(0,4),(2.63,4),(2.63,24),(4.37,24),(4.37,36),(5.4,37),
                (5.4,65),(4.3,67),(3.28,67),(3.28,98.9),(0,98.9)],n=14)
    for zz in (0,OPERATING-sz):
        rod+=disc(6.5,7,(0,0,zz),'x',n=20)
        rod-=cyl(2.67,12,(0,0,zz),'x',16)
    a.add('INT_mainrod','Adjustable throttle pull rod',rod,(279.6,sy-23,sz),'zinc',sub,2.662,NY,134,
          cat=ITB+'12')
    a.parts[RACK].blocks.append(key)


def brackets(a):
    from hardware import saddle,machine
    sub='Electronic throttle drive'
    key='INT_motorbracket'
    # Webbed bridge from two deck-side bosses to the three drive ears.
    back=[box((114,6,68),(353,-99,149),r=11,axis='y',bevel=1.4)]
    slots=[box((58,15,33),(350,-98,149),r=12,axis='y')]
    slots.append(box((36,17,89),(414,-99,146),r=6,axis='y'))
    for i,(x,z) in enumerate(((306,171),(383,172)),1):
        saddle(a,x,-96,z,8,54,20)
        slots.extend([cyl(4.22,16,(x,-101,z),'y',18),cyl(7.55,21,(x,-112.5,z),'y',20)])
        a.screw(f'INT_motorbasebolt_{i}',key,(x,-102,z),8,22,NY,step=2.764,
                sub=sub,title=f'Throttle carrier bolt {i}')
    for i,(x,z) in enumerate(((305,190),(305,104),(383,109)),1):
        # Counterpart on the motor casing. The through screw faces out.
        foot=box((16,10,29),(x,-169,z+(9 if z<120 else -9)),r=5,axis='y',bevel=.72)
        bore=cyl(3.24,20,(x,-169,z),'y',18)
        machine(a,'INT_motor',[foot],[bore])
        a.screw(f'INT_motorbolt_{i}','INT_motor',(x,-174,z),6,22,NY,step=2.732,
                title=f'M6 × 22 actuator bolt {i}',cat=ACT+'2')
        back+=[disc(8.73,23,(x,-152.50,z),'y',.7,n=20),
               hull(box((7,7,10),(x,-148,z),r=2),box((7,7,38),(x,-102,149),r=2))]
        slots.extend([cyl(3.14,18,(x,-157,z),'y',16),foot])
    a.add(key,'Throttle actuator carrier',cut(union(*back),*slots,a.parts['INT_motor'].placed()),(353,-96,149),
          'cast',sub,2.784,NY,256,blocked=['INT_motor'],cat=ACT+'1',world=True)

def idle_system(a):
    from hardware import saddle,hose_band
    sub='Idle speed control'
    key='INT_idlevalve'
    x,y,z=136.5,-192.,155.
    drum=lathe([(0,-93),(12,-93),(16,-89),(19.5,-84),(20.7,-83),(20.7,-79),
             (19.89,-77),(19.89,-25),(20.7,-23),(20.7,-21),(15.8,-18),(13,-17),
             (13,10),(11,12),(0,12)],axis='x',n=32)
    terminal=box((21,24,18),(-96,0,0),r=4.5,axis='x',bevel=1)
    terminal-=box((16,20,14),(-104,0,0),r=2,axis='x')
    for j in (-1,0,1):terminal+=box((9,.86,3.22),(-100.2,6*j,0),r=.39,axis='x')
    valve=union(drum,terminal,disc(10.93,68,bevel=.74,n=24),
                *(disc(11.41,2.5,(0,0,sg*31.1),n=24) for sg in [-1,1]))
    valve-=cyl(8.56,78,n=24)
    valve-=cyl(10.2,43,(-29,0,0),'x',n=24)
    a.add(key,'T-type idle regulating valve',valve,(x,y,z),'cast',sub,2.724,NX,166,cat=IDLE+'1',
          blocked=['INT_idleout','INT_idlein','INT_idlerubber'],paint='icv')
    a.add('INT_idlerubber','Idle valve isolation sleeve',disc(24.34,31,axis='x',inner=20.03,n=36),
          (81,y,z),'rubber',sub,2.71,NX,121,flex=True,cat=IDLE+'2',blocked=['INT_idlebracket'])
    holder=ring(26.98,24.55,29,(81,y,z),'x',40)
    holder+=box((27,5.5,61),(81,-164,175),r=4,axis='y',bevel=.93)
    holder+=box((27,7,6),(81,-165,155),r=1)
    holder-=cyl(24.55,34,(81,y,z),'x',40)
    # The two M6 studs on the coolant return pass through this upper ear.
    # The one shorter set screw goes into the support lower down.
    saddle(a,81,-161.25,196,6,54,14)
    holder+=hull(box((19,3.65,11),(81,-163.8,195),r=3,axis='y',bevel=.72),
                 box((33,3.6,15),(45.5,-153.95,231),r=4,axis='y',bevel=.71))
    holder=cut(holder,cyl(8.16,12,(81,-155.25,196),'y',n=24),
               cyl(3.22,14,(81,-164,196),'y',18),
               cyl(6.31,12,(81,-172.75,196),'y',20))
    a.screw('INT_idlebolt_1','INT_idlebracket',(81,-166.75,196),6,12,NY,
            sub=sub,step=2.676,title='Idle actuator support screw',cat=IDLE+'4')
    for i,xx in enumerate((35.9,55.1),1):
        holder-=cyl(3.25,17,(xx,-155,231),'y',n=20)
        holder-=cyl(6.25,17,(xx,-164.25,231),'y',n=22)
        name=f'INT_idlenut_{i}'
        a.add(name,'Idle support flanged nut '+str(i),nut(6),(xx,-155.75,231),'zinc',
              sub,2.675,NY,23,rot=ORIENT[NY],cat=IDLE+'5',family='INT_idlenut',dims={'[K] diameter':6})
        a.attachment['INT_idlebracket'].append(name)
    a.add('INT_idlebracket','Clamping band and idle valve support',holder,(81,-161.25,196),
          'steel',sub,2.695,NY,128,world=True,cat=IDLE+'3')
    # Elastomer joins, formed elbow and supply from the underside of the collector.
    hose='INT_idleout'
    p0=(x,-207.5,VENT_Z)
    a.add(hose,'Air rail hose',ring(13.72,11.86,22,axis='y'),p0,'hose',sub,
          2.285,NY,108,cat=IDLE+'11',flex=True)
    a.parts['INT_airrail'].blocks.append(hose)
    elbow=[(x,-211,VENT_Z),(x,-239,VENT_Z),(x,-239,227),(x,-192,216),(x,-192,189.15)]
    a.add('INT_idlebend','Formed idle air pipe',pipe(elbow,10.72,bend=23.6,n=20,inner=8.26),
          elbow[0],'plastic',sub,2.312,NY,152,world=True,cat=IDLE+'10',blocked=[hose,'INT_idlecoupler'])
    a.add('INT_idlecoupler','Lower idle air hose',ring(14.2,11.55,29,n=24),(x,y,189),
          'hose',sub,2.286,NY,89,cat=IDLE+'9',flex=True)
    supply=[(x,y,139),(x,y,102),(208,y,94),(219,-226,103),(219,-334,110),(219,-334,129.9)]
    a.add('INT_idlein','Idle air supply elbow',pipe(supply,14.06,bend=23,n=22,inner=11.64),
          supply[0],'hose',sub,2.273,NY,193,world=True,cat=IDLE+'6',flex=True)
    for i,(where,axis,r,owner) in enumerate([((x,-200.5,VENT_Z),'y',13.86,hose),
         ((x,-214.2,VENT_Z),'y',13.86,hose),((x,y,180),'z',14.31,'INT_idlecoupler'),
         ((x,y,198),'z',14.31,'INT_idlecoupler'),((x,y,129.4),'z',14.21,'INT_idlein')],1):
        k=f'INT_idleband_{i}'
        a.add(k,f'Air hose clamp {i}',hose_band(r,6.45,axis),where,'stainless',sub,
              2.246,NY,98,cat=IDLE+('7' if i>4 else '8'),flex=True,family='INT_idleband')
        a.parts[owner].fasteners.append(k)
    quick=lathe([(8.44,-14.5),(11.28,-14.5),(11.28,-3.1),(14.39,-3.1),
                 (14.39,11.2),(15.63,12.7),(15.63,17.8),(11.47,17.8),(11.47,1.45),
                 (8.44,1.45)],n=32)
    for side in (-1,1):
        quick+=box((3.82,12,13),(side*14.91,0,8),r=2.1,axis='x',bevel=.63)
        for j in range(4):
            quick+=box((1.54,7.2,1),(side*16.82,0,4+j*2.3),r=.39,bevel=.26)
    a.add('INT_quickrelease','Idle hose quick-release connector',quick,(219,-334,133.12),'plastic',
          sub,2.28,NZ,71,cat=IDLE+'12',blocked=['INT_idlein'])


def rounded_contour(poly,steps=2):
    pts=v(poly)
    for j in range(steps):
        b=np.roll(pts,-1,axis=0)
        pts=np.stack((.78*pts+.22*b,.22*pts+.78*b),axis=1).reshape(-1,pts.shape[-1])
    return pts


def air_chamber(inset=0.,lip=False):
    # One-piece stock plastic collector. The rolled end panels, six shallow
    # crown flutes and relieved underside are independent of the six throats.
    rows=[]
    lo,hi=-51+inset,506-inset
    xx=[lo,lo+1.9,lo+6,lo+12]
    xx+=sorted(set([p for x in XS for p in (x-29,x-18,x,x+18,x+29)]+MAIN[1:-1]))
    xx+=[hi-12,hi-6,hi-1.9,hi]
    for x in xx:
        easing=max(0.,(abs(x-MID)-135)/148)
        edge=min(x-lo,hi-x)
        roll=max(0.,12.-sqrt(max(0.,144.-(12.-min(12.,edge))**2)))
        flow=.5+.5*cos(2*pi*x/B.pitch)
        f=inset+roll
        y0=WALL-f
        y1=-461+f+easing*62
        upper=358-f+flow*6.2
        # Roll into the underside without crossing the adjacent shoulder.
        # Carry the wall allowance round the lower bend as well as the lid.
        rise=roll+easing*96
        lower=163+inset+min(56.,rise)+14*(1-np.exp(-max(0,rise-56)/14))
        outline=[(y0,268+easing*6),(y0,345-f),(y0-5,upper),(y0-26,upper+1.5),
                 (-337,upper+1.1),(-371,upper-3.1),(-390+6*easing,upper-8.4),
                 (y1-2,323-f-easing*19),(y1-3,305-f-easing*16),
                 (y1-4,max(223+easing*45,lower+24)),(y1+7,lower+18),(y1+33,lower),
                 (-344,lower-2),(-317,lower+3),(-304-inset,lower+15),
                 (-299-inset,254+inset*.65),(y0,266)]
        outline=rounded_contour(outline)
        if lip:
            outline[:,0]=(outline[:,0]+365)*1.027-365
            outline[:,1]=np.clip(outline[:,1],272.5,276.3)
        rows.append(np.column_stack((np.full(len(outline),x),outline)))
    return skin(rows)


@lru_cache(None)
def snapband():
    # Interlocking ear clamp. The tab sits over a relieved window in the
    # opposing end. Keep its small profile clear of the actuating levers.
    wrap=ring(32.29,31.5,7.1,axis='y',n=fit(48),arc=347,angle=-83.5)
    tongue=box((13.7,7.1,.94),(0,0,32.32),r=.6,bevel=.26)
    for s in (-1,1):
        tongue+=box((1.7,6.7,3.43),(s*5.4,0,33.37),r=.52,bevel=.29)
        tongue+=box((3.24,6.7,1.03),(s*4.52,0,34.71),r=.49,bevel=.25)
    tongue+=box((4.11,4.7,1.48),(-1.86,0,33.23),r=.6,bevel=.35)
    tongue-=box((2.2,3.32,2.82),(1.51,0,32.17),r=.52)
    return union(wrap,tongue)

def collector(a):
    from hardware import hose_band,saddle
    volume=air_chamber(3.85)
    outer=air_chamber()
    # A mould seam around the equator follows the real contour of the box.
    bead=(box((558.4,190,3.7),(MID,-372,274.4),r=18)^
          outer.scale((1.008,1.024,1)).translate((-MID*.008,372*.024,0)))
    shell=(outer+bead)-volume
    funnels=[]
    holes=[]
    # The radius increases toward the free end. Both the flare and its
    # rolled lip live inside the collector, not in the rubber joiner.
    horn=lathe([(25.15,-255),(25.36,-317),(25.93,-349),(26.95,-363),
        (28.49,-372),(30.25,-376),(33.38,-379.6),(37.9,-381.7),(39.2,-382.1),
        (40.25,-381.58),(40.85,-380.47),(40.47,-378.89),(39.42,-378.3),
        (36,-377.24),(33.4,-375.15),(31.1,-370.85),(29.2,-357),
        (28.66,-329),(28.55,-280),(29.14,-271),(28.48,-269),(28.48,-260.9),
        (29.52,-259.8),(29.52,-257.1),(28.5,-255.28),(27.85,-255)],axis='y',n=64 if FULL else 40)
    for x in XS:
        funnels.append(horn.translate((x,0,BELL)))
        holes.append(cyl(26.25,50,(x,WALL,BELL),'y',48))
    # Feed from the flexible elbow, idle inlet, brake servo and crankcase ports.
    mouth=(210.,-477.,248.)
    neck=disc(57.55,58,mouth,'y',bevel=1.32,n=56)
    neck+=disc(59.36,4.8,(210,-500.2,248),'y',bevel=.9,n=56)
    neck-=cyl(54.2,108,(210,-472,248),'y',52)
    holes.append(cyl(54.2,121,(210,-463,248),'y',52))
    # The collector is perforated only where a pipe passes through it.
    bosses=[neck,disc(11.28,42,(219,-334,156),bevel=.73,n=24),
            disc(9.5,36,(357,-310,365),bevel=.83,n=24)]
    holes.extend([cyl(8.65,62,(219,-334,156),n=22),
                  cyl(7,49,(357,-310,365),n=22)])
    # Two blind moulded sockets and steel saddle lower down. SMG fluid
    # reservoir cap belongs to another collector variant.
    feet=[(155,-335),(365,-335)]
    for x,y in feet:
        bosses.append(disc(13.4,37,(x,y,164),bevel=1.1,n=24))
        holes.append(cyl(3.25,20,(x,y,150.5),n=18))
    skin_m=cut(union(shell,*bosses),*holes)
    shape=union(skin_m,*funnels)
    sub='Air collector'
    a.add(SPLIT,'Air collector and six internal velocity stacks',shape,(MID,WALL,BELL),'plastic',sub,
          2.313,NY,381,world=True,cat=AIR+'1',paint='collector',
          blocked=['INT_idlein','INT_quickrelease','INT_flexduct']+[f'INT_plenumband_c{i}' for i in range(1,7)],
          note='One moulded manifold. Section the plenum to see all six open trumpets. Manual transmission variant.',
          dims={'head port to trumpet lip projected':382.1-PORT_Y,'trumpet mouth OD':81.7,
                'internal flare length beyond wall':382.1+WALL,'shell nominal':3.85})
    a.log(SPLIT,'Gross chamber envelope before bellmouths and spigots (mm³)',
          round(volume.volume(),1),'Computed from provisional wall profile. No BMW plenum capacity sheet.')
    # Different engagement lengths on the two lips. Clamps are service items.
    sleeve=lathe([(29.86,-271),(31.27,-271),(31.31,-253),(31.96,-251.7),
            (31.96,-246.8),(31.15,-245.6),(31.15,-236),(32.55,-234.8),
            (32.55,-231.1),(31.36,-229.75),(31.36,-209.2),(29,-209.2),
            (28.61,-220.85),(29.92,-221.26),(29.92,-225),(28.67,-225.3),
            (28.67,-227.06),(25.22,-227.22),(25.22,-254.73),(29.30,-254.96),
            (29.96,-256.05),(29.96,-256.55),(29.85,-260.45),(28.88,-261.3),
            (28.88,-268.2),(29.86,-269.4)],axis='y',n=44)
    sy=-239
    for c,x in enumerate(XS,1):
        name=f'INT_sleeve_c{c}'
        a.add(name,f'Throttle connecting sleeve {c}',sleeve.translate((0,-sy,0)),(x,sy,BELL),
              'rubber',sub,2.335,NY,148,cat=AIR+'2',blocked=[SPLIT],flex=True,family='INT_sleeve')
        for side,y,num in [('plenum',-265,3),('throttle',-215,15)]:
            key=f'INT_{side}band_c{c}'
            band=snapband()
            a.add(key,f'{side.capitalize()} band {c}',band,(x,y,BELL),
                  'stainless',sub,2.232,NY,118,cat=AIR+str(num),flex=True,
                  family='INT_'+side+'band',dims={'[K] clamp diameter' if num==15 else 'clamp diameter':63})
            a.parts[name].fasteners.append(key)
        a.parts[BODIES[c-1]].blocks.append(name)
    web=[]
    for i,(x,y) in enumerate(feet,1):
        studbase=union(disc(12.64,19,bevel=1.3),disc(3.,43.5,(0,0,-.5),bevel=.35,n=16))
        a.add(f'INT_mount_{i}',f'Collector isolation mount {i}',studbase,(x,y,136),'rubber',sub,
              2.328,NZ,128,unit_id=SPLIT,blocked=[SPLIT],cat=AIR+'4',paint='mount',family='INT_mount')
        a.add(f'INT_mountnut_{i}',f'Collector support nut {i}',nut(6),(x,y,122.5),
              'zinc',sub,2.227,NZ,98,rot=ORIENT[NZ],cat=AIR+'14',family='INT_mountnut')
        a.parts[SPLIT].fasteners.append(f'INT_mountnut_{i}')
        tab=box((37,47,4),(x,y-5,124.5),r=8,bevel=.58)-cyl(3.22,9,(x,y,124.5),n=16)
        web+=[tab]
    # The bracket goes around the dipstick and idle hose.
    web+=[box((233,15,4),(260,-360.6,124.5),r=6,bevel=.7),
          box((220,4,16),(261,-366,131),r=4,axis='y',bevel=.62)]
    for j,x in enumerate((248,430),1):
        saddle(a,x,-98,79,8,66,20)
        brace=pipe([(x,-100,90),(x,-136,90),(x,-168,72),(x,-244,79),(x,-327,99),
                    (min(x,368),-360,124.5)],5.6,bend=17,n=16)
        tab=box((32,4,36),(x,-100,79),r=4,axis='y',bevel=.7)
        # Dog-leg over the head for the mounting screw.
        body=union(tab,brace,box((9,19,18),(x,-110,84),r=2.8))
        body-=cyl(4.26,23,(x,-106,79),'y',18)
        body-=cyl(7.7,29,(x,-116.5,79),'y',20)
        if j==1:
            a.screw('INT_supportbolt_1','INT_support',(x,-102,79),8,16,NY,
                step=2.728,sub=sub,title='Collector bracket screw',cat=AIR+'13')
        else:
            # One M8 screw is catalogued. A short cast pilot supports the other end.
            from hardware import machine
            machine(a,'BLK_block',[disc(4.14,9.4,(x,-98.7,79),'y',.55,n=20),
                                    disc(5.7,4,(x,-96,79),'y',.31,n=22)])
        web+=[body]
    a.add('INT_support','Collector support bridge',union(*web),(339,-98,79),'steel',sub,
          2.737,NY,319,world=True,cat=AIR+'10',blocked=[SPLIT])


BOX_X=-78.
BOX_Y=-604.
BOX_Z=193.
BOX_TOP='INT_filterlid'
BOX_LOW='INT_silencer'
DUCT='INT_flexduct'


def flex_duct():
    # Parallel cross sections, transitioning from the collector mouth to
    # a smaller round MAF end. Separate inner surface and raised bellows.
    route=[]
    for y,ro,ri in [(-481,63.54,60.44),(-482,63.71,60.44),(-494,63.71,60.44),
                   (-495,65.52,60.44),(-498,65.52,60.44),(-499,63.4,60.44),(-507,63.4,60.44),
                   (-510,61.32,55.2),(-519,60.,55.2)]:
        route.append(((210,y,248),(1,0,0),ro,ri))
    for t in np.linspace(0,pi/2,19)[1:]:
        u=t*2/pi
        route.append(((125+85*cos(t),-519-85*sin(t),248),(cos(t),-sin(t),0),
                     60-11*u+1.8*sin(13*t)**2,55.2-11*u))
    for x,ro,ri in [(123,49.5,44.2),(120,51.4,44.2),(118,51.4,44.2),(116,49.6,44.2),
                   (114,49.6,46.36),(111,49.6,46.36),(109.5,51.54,46.36),(107,51.54,46.36),
                   (105,49.58,46.36),(94,49.58,46.36),(93,49.26,46.36)]:
        route.append(((x,BOX_Y,248),(0,-1,0),ro,ri))
    def row(entry,index):
        pos,direction,*r=entry
        angle=np.arange(60 if FULL else 40)*2*pi/(60 if FULL else 40)
        return v(pos)+r[index]*(np.outer(np.cos(angle),direction)+np.outer(np.sin(angle),Z))
    return skin([row(q,0) for q in route]+[row(q,1) for q in route[::-1]],True)


def air_boot(a):
    from hardware import hose_band
    sub='Intake bellows'
    a.add(DUCT,'Air duct and reducer',flex_duct(),(210,-481,248),'hose',sub,2.156,NY,196,cat=AIR+'5',
          blocked=['INT_bigband','INT_smallband'],world=True,flex=True)
    a.add('INT_bigseat','Collector duct seal',ring(60.10,59.56,21,axis='y',n=64),
          (210,-494,248),'rubber',sub,2.17,NY,86,cat=AIR+'6',blocked=[DUCT],flex=True)
    a.add('INT_smallseat','Air meter boot seal',ring(46.2,44.89,18,axis='x',n=64),
          (103,BOX_Y,248),'rubber',sub,2.17,X,86,cat=AIR+'9',blocked=[DUCT],flex=True)
    for which,pos,axis,r,num,scope in [('big',(210,-488,248),'y',63.97,7,[120,140]),('small',(99,BOX_Y,248),'x',49.79,8,[95,102])]:
        a.add(f'INT_{which}band','Air duct band · '+str(scope[0])+'–'+str(scope[1])+' mm',
              hose_band(r,9.6,axis),pos,'stainless',sub,2.144,NY,112,cat=AIR+str(num),flex=True,
              dims={'[K] clamp range':scope})


def filter_shape():
    # 243 x 178 x 58 mm nominal MANN element, folded paper overmoulded
    # into its flexible outer seal. One service part, multiple finishes.
    rim=box((243,178,10.1),(0,0,-5.05),r=9,bevel=1.8)-box((225,160,13),(0,0,-5),r=4)
    rim+=box((233,167,8.9),(0,0,-10),r=6)-box((224,160,24),(0,0,-10),r=3)
    folds=[]
    for i in range(85 if FULL else 59):
        folds.append((-114.5+229*i/(84 if FULL else 58),-3.5 if i%2==0 else -58))
    path=folds+[(x,z+.95) for x,z in folds[::-1]]
    element=panel(path,-81,81,'y')
    ends=union(*(box((229,3,51.5),(0,s*80,-31.75),r=2,axis='y') for s in (-1,1)))
    return union(rim,element,ends)


def silencer(a):
    sub='Air filter housing'
    x,y,z=BOX_X,BOX_Y,BOX_Z
    filter_key='INT_filterelement'
    a.add(filter_key,'Pleated air filter',filter_shape(),(x,y,z),'filter',sub,2.205,Z,198,
          blocked=[BOX_TOP],cat=MAF+'2',paint='paper',
          note='MANN-FILTER C 25 114 cross-reference to BMW 13 72 1 730 946. Fold count estimated.',
          dims={'length':243,'width':178,'height':58})
    a.log(filter_key,'Length, width and height',[243,178,58],
          'MANN-FILTER C 25 114 dimensional specification for the S54 and OE 13721730946','exact')
    # The filter rests on a ledge. The lid closes over the flange, leaving
    # a continuous clean-air cavity leading to the hot-film probe.
    base=hull(box((246,184,9),(x,y,172.5),r=17,bevel=2),
              box((243,176,11),(x,y,133),r=9,bevel=2.2),
              box((208,155,30),(x-8,y,79),r=19,bevel=5))
    base+=box((261,195,17),(x,y,184.5),r=12,bevel=2)
    base-=hull(box((236,173,28),(x,y,175),r=11),box((198,145,27),(x-8,y,82),r=14))
    base-=box((244.4,179.4,23),(x,y,194.2),r=9)
    base-=box((234.3,168.3,18),(x,y,178.3),r=5)
    base-=box((231.1,165.1,54),(x,y,158),r=5)
    # Lower round branch and raised rectangular inlet.
    base+=disc(34.8,54,(x-56,y-82,109),'y',bevel=1.4,n=32)
    base-=cyl(31.23,106,(x-56,y-82,109),'y',n=32)
    base+=box((43,109,47),(-194,y+17,113),r=13,axis='x',bevel=2)
    base-=box((79,101,39),(-195,y+17,113),r=9,axis='x')
    base-=box((231.1,165.1,52),(x,y,158.9),r=3.1)
    top=hull(box((245,181,13),(x,y,200),r=14,bevel=2.1),
             box((208,147,18),(x+5,y+3,302),r=24,bevel=6))
    top+=box((261,195,9),(x,y,197.5),r=12,bevel=2)
    void=hull(box((229,166,12),(x,y,193.8),r=12),
              box((200,139,18),(x+5,y+3,298),r=22,bevel=5.2))
    ribs=[]
    for k in (-1,1):
        for i in range(10):
            px=x-91+i*20.6
            pts=[(y+k*72,203),(y+k*96,203),(y+k*91,229),(y+k*72,297)]
            ribs.append(panel(pts,px-1.51,px+1.51,'x',.9))
        for i in range(6):
            py=y-57+i*22.8
            if k==1 and abs(py-y)<51:continue
            pts=[(x+k*90,203),(x+k*125,203),(x+k*116,239),(x+k*95,281)]
            ribs.append(panel(pts,py-1.58,py+1.58,'y',.9))
    throat=disc(44.7,104,(56,y,248),'x',bevel=1.1,n=60)
    # Recessed O-ringed probe boss on the upper half of the outlet.
    pad=box((32,52,10),(70,y,295),r=8,bevel=1.5)
    top=union(top,*ribs,throat,pad,cyl(11.8,16,(70,y,291),n=24))
    top=cut(top,void,cyl(40.5,145,(55,y,248),'x',60),cyl(9.22,28,(70,y,292),n=28))
    for sign in [-1,1]:
        top-=cyl(2.14,15,(70,y+sign*18,294),n=16)
    # Service clamps use the two 42 mm catalogue springs, not a welded lid.
    for i,sign in enumerate((-1,1),1):
        p=(x+sign*76,y-98,193)
        profile=[(0,-16),(-5,-13),(-7,0),(-11,8),(-8,14),(-1,15),(-1,13.3),
                 (-7,12.5),(-8.5,8),(-5.3,.6),(-3.2,-12.1),(0,-14)]
        tab=panel(profile,-7,7,'x',.31)
        k=f'INT_lidclip_{i}'
        a.add(k,f'Filter housing clip {i}',tab,p,'spring',sub,2.115,NY,92,cat=MAF+'8',
              family='INT_lidclip',dims={'[K] developed length':42})
        turn=disc(4.48,21,(p[0],p[1]+3.8,174.8),'x',bevel=.59,n=20)
        base+=turn
    a.add(BOX_TOP,'Ribbed airbox lid and outlet',top,(x,y,z),'plastic',sub,2.182,Z,235,world=True,
          cat=MAF+'1',blocked=['INT_lidclip_1','INT_lidclip_2','INT_maf','INT_smallseat'])
    a.add(BOX_LOW,'Lower intake silencer',base,(x,y,z),'plastic',sub,2.214,NY,312,world=True,
          cat=MAF+'1',blocked=[filter_key,'INT_snorkel'])
    # Meter, sensing blade and collar share one physical housing.
    probe=union(box((21.9,52,5),(0,0,2.5),r=6.5,bevel=1.15),
                cyl(8.2,12,(0,0,-5.5),n=fit(24)),
                box((11.5,15,28),(0,0,16),r=3,bevel=1),
                box((9.1,10.7,52),(0,0,-31),r=2.4,bevel=.85))
    probe-=box((21,5,19),(0,0,-42),r=2,axis='x')
    probe-=box((7,11.6,13),(0,0,25.8),r=1.5)
    for k in range(5):
        probe+=box((2.45,.51,8),(0,(k-2)*2.1,22),r=.21)
    for s in (-1,1):probe-=cyl(2.17,12,(0,s*18,1),n=14)
    a.add('INT_maf','Hot-film air mass meter',probe,(70,y,300),'plastic',sub,2.122,Z,119,cat=MAF+'3',paint='probe')
    a.add('INT_mafseal','Air mass meter O-ring',torus(8.68,.43,n=fit(24)),(70,y,296),'rubber',sub,2.13,
          Z,63,cat=MAF+'4',blocked=['INT_maf'],flex=True)
    for i,s in enumerate((-1,1),1):
        a.screw(f'INT_mafscrew_{i}','INT_maf',(70,y+s*18,305),4,12,
                style='torx',mat='blackbolt',title=f'Meter screw {i}',cat=MAF+'5')


def rounded_section(w,h,r,segments=5):
    steps=np.linspace(0,pi/2,segments)
    out=[]
    for j,(sx,sy) in enumerate([(1,1),(-1,1),(-1,-1),(1,-1)]):
        for a in steps+j*pi/2:
            out.append((sx*(w/2-r)+r*cos(a),sy*(h/2-r)+r*sin(a)))
    return v(out)


def rectangular_tube(sections,wall=2.7):
    def row(entry,t):
        center,d1,d2,w,h,r=entry
        p=rounded_section(w-2*t,h-2*t,max(.5,r-t))
        return v(center)+np.outer(p[:,0],d1)+np.outer(p[:,1],d2)
    return skin([row(s,0) for s in sections]+[row(s,wall) for s in sections[::-1]],True)


def snorkel(a):
    from hardware import machine
    sub='Cold air inlet'
    # Rounded duct rises at the leading edge of the filter, turning into
    # the suction hood. The flexible joint separates the two plastic parts.
    sections=[((-215.52,-587,113),Y,Z,108,46,12)]
    for slope in np.linspace(.02,pi/2,9):
        sections.append(((-219-42*sin(slope),-587,155-42*cos(slope)),Y,(sin(slope),0,cos(slope)),108,46,12))
    for z in [192,230,268]:
        sections.append(((-261,-587,z),Y,X,108,49,12))
    for slope in np.linspace(.08,pi/2,12):
        sections.append(((-261,-519-68*cos(slope),268+68*sin(slope)),
                         (0,cos(slope),-sin(slope)),X,108-57*sin(slope),49+15*sin(slope),12))
    sections.append(((-261,-502,336),NZ,X,50.5,65,11))
    elbow=rectangular_tube(sections)
    a.add('INT_snorkel','Formed airbox inlet',elbow,sections[0][0],'plastic',sub,2.114,NX,172,world=True,
          blocked=['INT_scoop'],cat=MAF+'12')
    # A shallow shell with a radiused, open forward-facing mouth. The hood
    # is included up to its body-side mounting ears, without the radiator.
    outer=hull(box((65,32,50),(-261,-486,336),r=11,axis='y',bevel=2),
               box((91,214,42),(-281,-347,341),r=13,bevel=5),
               box((47,237,31),(-301,-342,345),r=11,bevel=4))
    cavity=hull(box((59.4,36,44.4),(-261,-489,336),r=8.2,axis='y'),
                box((86,208,36),(-281,-347,341),r=11,bevel=3),
                box((46,229,25),(-308,-342,345),r=9,bevel=2))
    scoop=outer-cavity
    for i,vy in enumerate((-438,-246,-374,-310),1):
        o=(-220,vy,341)
        foot=box((43,25,4),(-229,vy,339),r=8,bevel=1)
        foot-=cyl(6.15,8,o,n=20)
        scoop+=foot
        a.add(f'INT_pushriv_{i}',f'Inlet expanding rivet {i}',
              union(disc(7.15,2.5,(0,0,3.65),bevel=.56,n=20),
                    disc(3.96,14,(0,0,-3.74),bevel=.43,n=16),
                    cyl(3,3,(0,0,4.25),n=16)),o,'plastic',sub,2.041,Z,68,
              family='INT_pushriv',cat=MAF+'15')
        grommet=lathe([(4.11,-6),(8.2,-6),(8.2,-4.02),(6,-4.02),(6,0),(8.2,0),
                        (8.2,2.37),(4.11,2.37)],n=24)
        a.add(f'INT_grommet_{i}',f'Inlet grommet {i}',grommet,o,'rubber',sub,2.058,Z,72,flex=True,
              family='INT_grommet',cat=MAF+'14',blocked=[f'INT_pushriv_{i}'])
    a.add('INT_scoop','Front air suction hood',scoop,(-261,-502,336),'plastic',sub,
          2.084,NX,138,world=True,cat=MAF+'13',blocked=[f'INT_grommet_{i}' for i in range(1,5)])
    for i,vy in enumerate((-655,-552),1):
        x=72
        toe=box((53,33,6.5),(51,vy,178.5),r=9,bevel=1.6)
        toe+=disc(14,6.5,(x,vy,178.5),bevel=1.3,n=20)
        toe-=cyl(9.24,16,(x,vy,177),n=20)
        toe=toe.trim_by_plane(X,45)
        machine(a,BOX_LOW,[toe])
        isolator=lathe([(5.07,-6.22),(11.34,-6.22),(11.34,-3.3),(9.,-3.3),
                      (9.,3.3),(11.34,3.3),(11.34,6.22),(5.07,6.22)],n=24)
        a.add(f'INT_airmount_{i}',f'Airbox mounting bush {i}',isolator,(x,vy,178.5),
              'rubber',sub,2.211,Z,98,flex=True,family='INT_airmount',cat=MAF+'6')
        a.add(f'INT_airsleeve_{i}',f'Airbox support sleeve {i}',ring(4.91,3.23,12.62,n=18),
              (x,vy,178.5),'zinc',sub,2.208,Z,75,family='INT_airsleeve',cat=MAF+'7',
              blocked=[f'INT_airbolt_{i}'])
        a.screw(f'INT_airbolt_{i}',BOX_LOW,(x,vy,184.81),6,25,Z,
                title=f'Filter housing bolt {i}',step=2.2,cat=MAF+'9')
        # Folded M6 speed nut. The body-side mounting panel is outside
        # this powertrain assembly. Leave its gap between the spring leaves.
        cage=union(box((16.1,18.8,1.14),(0,0,-.57),r=2.4,bevel=.23),
                   box((16.1,18.8,1.16),(0,0,-3.89),r=2.4,bevel=.23),
                   box((1.13,13.8,4.34),(-7.47,0,-2.23),r=.52,bevel=.19),
                   disc(5.1,4.7,(0,0,-6.24),bevel=.53,n=20))
        cage=cut(cage,cyl(3.21,12,(0,0,-4.5),n=22),cyl(4.12,3,(0,0,-.38),n=20))
        a.add(f'INT_cagenut_{i}',f'Airbox captive nut {i} · M6',cage,(x,vy,172.11),'zinc',sub,2.21,
              NZ,59,family='INT_cagenut',cat=MAF+'10',blocked=[f'INT_airbolt_{i}'],
              note='Body-side panel omitted. The two spring leaves retain a clearance for it.')
        a.parts[BOX_LOW].blocks.extend([f'INT_airmount_{i}',f'INT_airsleeve_{i}',f'INT_cagenut_{i}'])
    # Rubber cradle below the forward airbox locating blade.
    post=(-143.,-562.,63.86)
    machine(a,BOX_LOW,[box((32,8.6,18),(-143,-562,60),r=2.4,bevel=1.06)])
    foot=box((58,22,17.55),(0,0,-8.775),r=6.3,bevel=1.46)
    foot-=box((33.2,9.74,15),(0,0,-5.8),r=2.45,bevel=.7)
    for s in (-1,1):foot-=cyl(2.88,20,(22.5*s,0,-9),n=18)
    a.add('INT_airpad','Silencer support cradle',foot,post,'rubber',sub,2.209,
          NZ,73,cat=MAF+'11',flex=True)
    a.parts[BOX_LOW].blocks.append('INT_airpad')


def construct(a):
    ignition.construct(a)
    throttles(a)
    linkage(a)
    fuel(a)
    airrail(a)
    actuators(a)
    brackets(a)
    idle_system(a)
    collector(a)
    stick_support(a)
    air_boot(a)
    silencer(a)
    snorkel(a)


def stick_support(a):
    from hardware import machine
    # The stock tube passes to the near side of the intake boot. A welded
    # ear is secured by a cap nut to a threaded insert in the plenum.
    x,y,z=122.,-481.45,257.
    sub='Oil gauge'
    tube='OIL_dipsticktube'
    # Same rubber bobbin as the lower pair, with the fixed stud pointing
    # out toward the guide tube. Exact placement of this third mount is open.
    pad=disc(14.15,15.5,(x,-453.14,z),'y',1.04,n=28)
    machine(a,SPLIT,[pad],[cyl(13.15,17,(x,-469.39,z),'y',n=28),cyl(3.18,19,(x,-455,z),'y',n=18)])
    a.add('INT_stickpost','Guide tube isolator',a.parts['INT_mount_1'].mesh,
          (x,-470.48,z),'rubber','Air collector',2.317,NY,72,rot=ORIENT[NY],cat=AIR+'4',
          unit_id=SPLIT,blocked=[SPLIT],paint='mount',family='INT_mount',
          note='Third mount assigned to the guide tube, based on the two lower support nuts and BMW R11 2016.')
    ear=hull(disc(8.36,2.8,(x,y,z),'y',.38,n=24),disc(6.11,2.8,(96,y,251),'y',.38,n=20))
    ear+=ring(8.2,5.26,11,(92,-483,251),n=24)
    ear-=cyl(3.18,9,(x,y,z),'y',18)
    machine(a,tube,[ear],[cyl(4.18,21,(92,-483,251),n=20)])
    nut_id='OIL_dipcap'
    a.add(nut_id,'Plenum dipstick cap nut · M6',nut(6,9.32)+disc(5.12,2.67,(0,0,10.54),bevel=.94),
          (x,y-1.4,z),'zinc',sub,2.262,NY,88,rot=ORIENT[NY],cat='04-OIL-pan-dipstick:22')
    a.parts[tube].fasteners.append(nut_id)
    a.parts[SPLIT].blocks.append(tube)
