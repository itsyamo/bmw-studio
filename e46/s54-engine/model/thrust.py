"""The common cam thrust flange. BMW TIS R11 2158, R11 2061 and R11 2065
show two separate joints. Only the head end of the dowelled joint receives
the five horizontal M8 screws. The top bearing half sits on four M7 studs.
"""
from assembly import *
from interfaces import *
from hardware import machine

CAT='05-HED-cylinder-head:'
UPPER='HED_flange_upper'
LOWER='HED_flange_lower'
SUB='Cam bearings'

def front_support(a):
    x=CAM_BEARINGS[0]
    p=v((x,0,CAMZ))
    w=CAM_WIDTH[0]/2
    face=x-w
    back=x+w
    halves=(-1,1)
    studs=(-78.8,-40.1,40.1,78.8)
    # Gasket on the central feed. The arc beneath each branch clears the
    # first pair of head screws, reached only with the lower flange removed.
    pillars=[(-91.35,-5.75),(0,-11),(91.35,-5.75),(-65,-40),(65,-40)]
    plate=panel([(-87,0),(87,0),(87,-15),(76,-18),(72,-29),(73,-38),
           (67,-48),(61,-49),(39,-39),(29,-39),(21,-57),(14,-60),
           (10,-73),(-10,-73),(-14,-60),(-21,-57),(-29,-39),(-39,-39),
           (-61,-49),(-67,-48),(-73,-38),(-72,-29),(-76,-18),(-87,-15)],
           -5.,w,fillet=4.7)
    shape=[plate,
           box((20.4,174,19.6),(0,0,6.7),r=3.8,axis='x',bevel=.8),
           disc(12,19.8,(.3,0,-65),'x',n=32)]
    holes=[]
    for s in halves:
        y=s*E.camY
        shape.append(disc(22.4,20.4,(0,y,0),'x',bevel=.6,n=56))
        holes.append(cyl(14.025,27,(0,y,0),'x',fit(64)))
        # Rear clearance for the first two spring assemblies.
        side='intake' if s<0 else 'exhaust'
        holes.append(along(cyl(16.24,76,n=40),valve_dir(side),v(from_seat(1,side,-1,94))-p))
        holes.append(cyl(7.48,26,(0,s*FINGER_Y,FINGER_Z-CAMZ),'x',36))
        for y0,z0,y1,z1 in [(0,-11,46,-3),(0,-11,65,-40),(0,-47,53,-23),
                             (65,-40,56,-17),(0,-65,17,-37),(0,-28,16,-10)]:
            shape.append(hull(*(disc(2.08,10.1,(-3,s*y,z),'x',n=16,bevel=.43)
                                for y,z in [(y0,z0),(y1,z1)])))
        shape.append(box((16.6,12,34),(0,s*15.4,-38),r=4,axis='x',bevel=.64))
    for y in studs:
        shape.append(disc(7.84,43.1,(0,y,-5.05),bevel=.75,n=24))
        holes.extend([cyl(3.65,49,(0,y,-4.25),n=20),cyl(7.6,11,(0,y,22),n=26)])
    # Upper and lower dowels are bored through for their respective studs.
    for y in (-40.1,40.1):
        holes.append(cyl(4.34,9.54,(0,y,0),n=24))
    holes.extend([cyl(4.22,16,(3,0,-65),'x',24),
                  cyl(1.85,28,(-3,0,-65),'x',20)])
    pads,cores=[],[]
    for i,(y,z) in enumerate(pillars,1):
        seat=-14.2 if i in (1,3) else -w
        shape.append(disc(7.48 if i in (1,3) else 8.23,w-seat,((w+seat)*.5,y,z),'x',bevel=.64,n=fit(28)))
        holes.append(cyl(4.19,38,(0,y,z),'x',22))
        if i>3:holes.append(cyl(5.32,6,(w-2.8,y,z),'x',24))
        depth=35+seat-w
        cz=CAMZ+z
        # The cast extension behind the flange carries the threads.
        if i in (1,3):
            pads.append(hull(*(disc(5.31,depth+1.52,(back+(depth+1.52)*.5,y,t),
                             'x',bevel=.59,n=24) for t in (cz,cz+6.48))))
        else:pads.append(disc(8.04,depth+1.52,(back+(depth+1.52)*.5,y,cz),'x',bevel=.75,n=24))
        cores.append(cyl(4.13,depth+1.1,(back+depth*.5,y,cz),'x',22))
        if i>3:cores.append(cyl(5.32,5.7,(back+2.6,y,cz),'x',24))
    pads.append(box((10.2,16,57),(back+5.1,0,CAMZ-33),r=4,axis='x',bevel=.68))
    # Expose the mating face and the two dowel pockets. The drilled core
    # remains continuous through the central feed seal into the gallery.
    relief=[box((40.2,149.2,102),(back-20.1,0,CAMZ-5)),
            box((40.2,44,83),(back-20.1,0,CAMZ-45),r=6,axis='x'),
            box((40.2,198.3,54),(back-20.1,0,CAMZ-.5),r=5,axis='x')]
    machine(a,HEAD,drill=relief)
    cores.extend([cyl(4.22,5.26,(back+2.15,0,CAMZ-65),'x',24),
                  cyl(1.82,25,(back+11,0,CAMZ-65),'x',20)])
    machine(a,HEAD,pads,cores)
    top,base=cut(union(*shape),*holes).split_by_plane(Z,0)
    a.add(UPPER,'Upper cam thrust flange',top,p,'machined',SUB,6.32,Z,237,cat=CAT+'1',
          dims={'[B] guide bearing width':20.4,'diameter of seat':28.05},
          note='Matched with the head. Four flange nuts retain the common upper cap.')
    cams=['HED_camshaft_intake','HED_camshaft_exhaust']
    a.add(LOWER,'Lower cam thrust flange',base,p,'machined',SUB,6.88,NX,230,cat=CAT+'1',
          blocked=cams,note='Matched with the head. The five screws are accessed from the timing end.')
    for i,y in enumerate(studs,1):
        name=f'HED_thrustnut_{i}'
        post=f'HED_thruststud_{i}'
        a.add(name,f'Thrust flange nut {i}',nut(7),(x,y,CAMZ+16.5),'zinc',SUB,6.15,
              Z,86,cat=CAT+'12',family='HED_camnut',dims={'[K] thread':7})
        a.parts[UPPER].fasteners.append(name)
        a.add(post,f'Thrust stud {i} · M7 × 50',stud(7,50),(x,y,CAMZ-.4),'blackbolt',SUB,6.34,
              Z,86,cat=CAT+'11',family='HED_camstud_50',blocked=[UPPER],
              dims={'[K] diameter':7,'[K] length':50})
        a.parts[LOWER].blocks.append(post)
        if i in (2,3):
            key=f'HED_thrustsleeve_{i-1}'
            a.add(key,f'Thrust cap locating sleeve {i-1}',master_ring(4.25,3.58,9,n=24),
                  (x,y,CAMZ),'steel',SUB,6.35,Z,78,cat=CAT+'19',family='HED_thrustsleeve',
                  blocked=[UPPER,post],dims={'[K] outside diameter':8.5,'[K] height':9})
            a.parts[LOWER].blocks.append(key)
    for i,(y,z) in enumerate(pillars,1):
        xx=x-14.2 if i in (1,3) else face
        a.screw(f'HED_bridgebolt_{i}',LOWER,(xx,y,CAMZ+z),8,35,NX,style='socket',
                step=6.84,blocked=cams,cat=CAT+'4',title=f'Front thrust screw {i} · M8 × 35')
        if i>3:
            key=f'HED_bridgedowel_{i-3}'
            a.add(key,f'Thrust flange dowel {i-3}',master_ring(5.25,4.12,10,n=24),(back,y,CAMZ+z),
                  'steel',SUB,6.914,NX,50,rot=ORIENT[NX],family='HED_bridgedowel',
                  cat=CAT+'5',blocked=[LOWER],dims={'[K] outside diameter':10.5,'height':10})
            a.parts[HEAD].blocks.append(key)
    a.add('HED_bridgeseal','Thrust flange feed seal',master_ring(4.05,1.75,7.7,n=24),
          (back,0,CAMZ-65),'rubber',SUB,6.94,NX,55,rot=ORIENT[NX],cat=CAT+'6',
          blocked=[LOWER],flex=True,dims={'[K] ring dimensions':(8.1,3.5,7.7)},
          note='Outer, inner and axial interpretation of the catalogue triple is provisional.')
    a.log(LOWER,'Five horizontal screw coordinates relative to cam plane Y,Z',pillars,
          'BMW TIS 11 12 100 figures R11 2061 and R11 2065, reconstructed from the photos')
    a.log(UPPER,'M7 stud stations across the flange Y',studs,
          'BMW TIS 11 31 019 figure R11 2158. Four positions verified, spacing estimated.')
