"""Cast S54 cover casting, seals, upper trim and oil filler."""
from assembly import *
from interfaces import *

def cover_skin():
    # Arches over the two cam journals plus a raised timing nose.
    profile=[(-107,COVER_Z),(-107,372),(-98,374),(-96,382),(-86,391),
             (-70,396),(-44,396),(-33,LID_Z),(33,LID_Z),(44,396),
             (70,396),(86,391),(96,382),(98,374),(107,372),(107,COVER_Z)]
    inside=[(-92,360),(-92,379),(-83,387),(-69,391),(-44,391),(-31,394),
            (31,394),(44,391),(69,391),(83,387),(92,379),(92,360)]
    body=panel(profile,HED_FRONT,E.headRearX,fillet=2.6)
    body-=panel(inside,HED_FRONT+5,E.headRearX-5,fillet=3)
    # Cast front bulge is hollow for the upper chain span.
    nose=box((57,254,54),(-78,0,COVER_Z+27),r=16,axis='x',bevel=5)
    nose=nose.trim_by_plane(Z,COVER_Z)
    body=(body+nose)-box((46,246,64),(-78,0,384),r=13,axis='x',bevel=3)
    body-=box((62,182,41),(-76,0,365),r=6,axis='x')
    # A cored extension closes over the guide carrier on top of VANOS.
    # Leave a longitudinal mouth above the two-front-bolt flange.
    body=union(body,box((48,34,43.25),(-122,0,396.025),r=4,axis='x',bevel=1.5),
               box((41.5,110,5.7),(-74.2,0,420.5),r=4,bevel=1.25))
    body=cut(body,box((69,29.2,51),(-92.8,0,388.5),r=2,axis='x'),
             box((39.8,99,23.1),(-74.2,0,408.33),r=3,axis='x'),
             box((52,34.5,12),(-124,0,368.4)))
    add,holes=[],[]
    for i,x in enumerate(XS):
        # Uninterrupted thickness around each plug well.
        add.extend([disc(26,12,(x,0,LID_Z-.75),bevel=1.4,n=44),
                    disc(22,9,(x,0,LID_Z-9),bevel=.7,n=44)])
        holes.extend([cyl(16.65,25,(x,0,398),n=44),cyl(20.95,5,(x,0,386.5),n=48)])
        for s in (-1,1):
            add.append(box((5,26,8),(x+s*17,-22,399),r=1.8,bevel=1))
        add.append(box((15,16,10),(x-29.5,0,399),r=4,bevel=1.5))
        holes.append(cyl(3.1,13,(x-29.5,0,401),n=16))
    for x,y in COVER_OUTER:
        if y==0:
            add.append(box((14,27,42.3),(x,y,395.55),r=3.2,bevel=.72))
            holes.extend([cyl(3.76,12,(x,y,379),n=24),cyl(8.08,47,(x,y,405.6),n=28)])
            continue
        elif x==-53:
            # The two raised front corners also carry the coil cover.
            add.append(disc(11.6,20.65,(x,y,COVER_Z+10.325),bevel=.84,n=28))
            holes.extend([cyl(4.79,26,(x,y,COVER_Z+9),n=24),
                          cyl(8.1,32.4,(x,y,403.9),n=28),
                          box((25,34,24),(x,101*np.sign(y),424.9),r=5.6)])
            continue
        else:add.append(disc(9.8,7.7,(x,y,COVER_Z+3.85),bevel=.9,n=24))
        holes+= [cyl(3.82,14,(x,y,COVER_Z+3),n=20),
                 cyl(8.1,55,(x,y,COVER_Z+35.2),n=24)]
    for x,y in TRIM_MOUNTS:
        add.extend([disc(10,16,(x,y,396),bevel=1,n=24),
                    disc(7.86,9,(x,y,405.5),bevel=.7,n=24)])
        holes.append(cyl(3.09,25,(x,y,406),n=16))
    for x,y,r,upper in [(*FILLER,28.7,431.8)]:
        add.append(lathe([(r-1,388),(r+2,389),(r+2,399),(r,402),(r,upper-4),
                          (r+1.6,upper-2.8),(r+1.6,upper-.4),(r+1,upper),
                          (r-4,upper),(r-4,388)],(x,y,0),n=48))
        holes.append(cyl(r-4,58,(x,y,410),n=48))
    for x in (26,163,275,466):
        for sign in (-1,1):
            add.append(box((3.6,59,5.4),(x,sign*56,394.6),r=1.3,axis='x',bevel=.6))
    return cut(union(body,*add),*holes)


def perimeter(height):
    outer=box((576,214,height),(232,0,height/2),r=9)
    outer+=box((55,253,height),(-78,0,height/2),r=5)
    inner=box((565,198,height+5),(232.5,0,height/2),r=8)
    inner+=box((60,244.6,height+5),(-86.7,0,height/2),r=3)
    inner+=box((68,180,height+5),(-82,0,height/2),r=4)
    outer+=union(*(cyl(7.1 if y else 5.6,height,(x,y,height/2),n=20) for x,y in COVER_OUTER if y))
    return cut(outer,inner,*(cyl(11.8,6,(517,s*80,CAMZ-TOP),'x',36) for s in (-1,1)),*(cyl(3.38 if x==-53 else 3.82,height+2,(x,y,height/2),n=20) for x,y in COVER_OUTER))


def trim_skin():
    # A shallow arch over the six bobbins. The paired ribs near the two
    # openings terminate at the rolled edges around the filler and breather.
    radius=14.
    tip=TRIM_Z
    profile=[(-92,403),(-92,413),(-89,421),(-80,427),(-67,tip),(67,tip),(80,427),(89,421),(92,413),(92,403),
             (88.4,403),(88.4,413),(85.5,418.5),(77,423.4),(66,tip-3.5),(-66,tip-3.5),(-77,423.4),
             (-85.5,418.5),(-88.4,413),(-88.4,403)]
    top=panel(profile,-101,514,fillet=1.4)
    body=[top,box((4,169,9),(-99,0,425),r=3,axis='x'),box((4,171,14),(512,0,422),r=3,axis='x')]
    cuts=[box((68,193,32),(-74,0,405.4),r=4,axis='x')]
    for s in (-1,1):
        body.append(hull(disc(10.77,3.7,(-53,s*103,419.85),bevel=.55,n=28),
                         box((24,6,3.7),(-53,s*83,419.85),r=2,bevel=.51)))
        cuts.append(cyl(3.37,12,(-53,s*103,420),n=20))
    for i in range(9):
        y=(i-4)*12
        length=501-(i%2)*3
        body.append(box((length,7,4.5),(218,y,tip+.85),r=3.45,bevel=1.45))
    for x,y,rad in [(*FILLER,33.5),(*BREATHER,22.8)]:
        cuts.extend([cyl(rad+1.8,7,(x,y,tip+3.5),n=60),cyl(rad,29,(x,y,tip-5),n=60)])
    for x,y in TRIM_MOUNTS:
        body.append(disc(10.8,20,(x,y,420),bevel=1,inner=3.32,n=28))
        cuts.extend([cyl(3.34,35,(x,y,421),n=24),cyl(8,14,(x,y,435),n=28)])
    return cut(union(*body),*cuts)


def badge(a):
    # Position and motif documented in 05-HED-head-cover callout 17.
    # Kept as small removable enamel inlays instead of a texture on the lid.
    x=-66.
    y=-24.3
    p=(x,y,TRIM_Z)
    sub='Coil cover'
    s='HED_emblem_'
    for i,mat in enumerate(['lightblue','darkblue','enamelred']):
        mesh=panel([(-9,0),(9,6),(9,11.4),(-9,5.4)],0,1.,'z')
        a.add(s+str(i+1),'Trim emblem · stripe '+str(i+1),mesh.mirror(Y),(x,-y-i*6,TRIM_Z),
              mat,sub,4.082,Z,46,cat='05-HED-head-cover:17',unit_id='HED_trim',
              note='Simplified enamel layout from the supplied cover reference.')
    letter=panel([(-9,0),(9,6),(9,14),(0,16),(9,24),(9,32),(-9,26),(-9,20.4),
                 (2.5,24.2),(-9,14.2),(-9,10.8),(2.5,8),(-9,4.7)],0,1.05,'z')
    a.add(s+'letter','Trim emblem · M',letter.mirror(Y),(x,-y-18,TRIM_Z),'enamelsilver',sub,4.082,Z,50,
          cat='05-HED-head-cover:17',unit_id='HED_trim')


def construct(a):
    core='HED_cover'
    trim='HED_trim'
    profile='HED_coverseal'
    sub='Head cover'
    skin='Coil cover'
    cat='05-HED-head-cover:'
    a.add(core,'Cam cover casting',cover_skin(),(MID,0,COVER_Z),'head',sub,4.79,Z,264,
          world=True,blocked=[trim],cat=cat+'1')
    a.add(profile,'Cam cover perimeter seal',perimeter(HED_COVER_SEAL).translate((0,0,TOP)),(MID,0,TOP),'gasket',
          sub,4.85,Z,268,world=True,blocked=[core],cat=cat+'13',flex=True)
    a.add(trim,'Ribbed coil cover',trim_skin(),(MID,0,410),'cover',skin,4.08,Z,215,world=True,
          blocked=['HED_oilcap'],cat=cat+'4')
    badge(a)
    for c,x in enumerate(XS,1):
        a.add(f'HED_plugseal_c{c}',f'Plug well seal {c}',master_ring(20.8,16.76,3.35,n=44),
              (x,0,PLUG_WELL_Z+1.675),'rubber',sub,4.86,Z,155,cat=cat+'14',
              family='HED_plugseal',blocked=[core],flex=True)
    # Beisan service sequence and US BMW 11_2995. Thirteen M7 caps bear
    # on washers. The two front corners carry a shoulder, spacer and cap.
    topcap=nut(6,5.52)+disc(5.17,2.68,(0,0,6.51),bevel=1)
    covercap=nut(7,8.3)+disc(5.94,3.32,(0,0,8.14),bevel=1.18,n=22)
    corner=lathe([(0,-9.66),(3.16,-9.66),(3.16,-17.23),(4.22,-17.23),(4.51,-16.9),(4.51,0),(7.04,0),(7.42,.45),
             (7.42,1.74),(6.44,2.15),(5.26,2.15),(5.26,19.3),(5.79,19.8),
             (5.79,20.3),(3,20.3),(3,33.61),(2.61,34),(0,34)],n=20)
    corner+=disc(5.76,6.45,(0,0,5.33),n=6)
    for i,(x,y) in enumerate(COVER_OUTER,1):
        name=f'HED_coverbolt_{i:02d}'
        pad=f'HED_grommet_{i:02d}'
        if x==-53:
            foot=lathe([(0,-14),(3.12,-14),(3.5,-13.55),(3.5,0),(3,0),
                        (3,17.53),(2.64,18),(0,18)],n=20)
            a.add(f'HED_cornerpost_{i}','Cam cover stud · M7/6 × 32',foot,(x,y,TOP),'steel',sub,
                  4.895,Z,105,blocked=[profile],family='HED_cornerpost',cat='05-HED-cylinder-head:7',
                  dims={'[K] body thread':7,'[K] tip thread':6,'[K] overall length':32})
            cap=f'HED_trimnut_{4+i}'
            spacer=f'HED_trimspacer_{i}'
            a.add(cap,'Front coil cover nut '+str(i),topcap,(x,y,421.7),
                  'zinc',skin,4.046,Z,97,cat=cat+'15',family='HED_trimnut')
            a.parts[trim].fasteners.append(cap)
            a.add(spacer,'Front coil cover spacer '+str(i),master_ring(9,3.2,5,n=28),
                  (x,y,415.5),'zinc',skin,4.141,Z,92,cat=cat+'16',family='HED_trimspacer',
                  dims={'[K] bore':6.4,'[K] outside diameter':18,'[K] height':5},blocked=[trim])
            a.add(name,'Front corner stud · M6 × 34',corner,(x,y,392.7),'zinc',sub,
                  4.52,Z,102,cat=cat+'11',family='HED_cornerstud',blocked=[spacer],
                  dims={'[K] diameter':6,'[K] upper length':34},
                  note='Shoulder profile and location of the cap thread are estimates.')
            a.add(pad,'Front corner stud grommet '+str(i),master_ring(7.73,4.62,5,n=24),
                  (x,y,390.2),'rubber',sub,4.65,Z,85,cat=cat+'12',blocked=[name],family='HED_cornerseal')
        else:
            z=COVER_Z+7.7 if y else 382.1
            pin=f'HED_headstud_{i:02d}' if y else 'VAN_coverstud'
            washer=f'HED_sealwasher_{i:02d}'
            a.add(name,f'Cam cover cap nut {i-2} · M7',covercap,(x,y,z+5),'zinc',
                  sub,4.52,Z,82,cat=cat+'8',family='HED_covercap',dims={'[K] diameter':7})
            if y:
                a.add(pin,f'Cam cover stud {i-2} · M7',stud(7,32),(x,y,z-5.1),'steel',
                      sub,4.895,Z,105,blocked=[profile],family='HED_headstud',cat='05-HED-cylinder-head:1',
                      dims={'[K] thread diameter':7,'assumed post length':32})
            else:
                a.add(pin,'VANOS cover stud · M7 × 32',stud(7,32),(x,y,z-5.1),'steel',
                      'Adjustment unit',4.895,Z,105,blocked=['HED_noseseal'],cat='06-VAN-vanos-unit:8',
                      dims={'[K] thread diameter':7,'[K] length':32})
            a.washer(washer,core,(x,y,z+4.4),7.17,3.73,1.2,Z,
                     step=4.57,cat=cat+'9',blocked=[name])
            a.add(pad,f'Cam cover grommet {i-2}',master_ring(7.43,3.74,3.8,n=20),
                  (x,y,z+1.9),'rubber',sub,4.65,Z,87,blocked=[washer],
                  family='HED_grommet',cat=cat+'10')
        a.parts[core].blocks.append(pad)
        a.parts[core].fasteners.append(name)
    a.add('HED_noseseal','Front bridge support seal',master_ring(5.48,3.78,HED_COVER_SEAL,n=24),
          (-138,0,371+HED_COVER_SEAL/2),'rubber',sub,4.852,Z,116,cat=cat+'13',
          flex=True,blocked=[core],note='Center seal at front bridge of the cam cover is provisional.')
    a.parts[HEAD].blocks.append('HED_noseseal')
    for i,(x,y) in enumerate(TRIM_MOUNTS,1):
        nut_id=f'HED_trimnut_{i}'
        bolt_id=f'HED_trimstud_{i}'
        a.add(nut_id,f'Coil cover cap nut {i}',topcap,
              (x,y,428),'zinc',skin,4.046,Z,98,cat=cat+'15',family='HED_trimnut')
        length=30 if i<=2 else 25
        a.add(bolt_id,f'Coil cover stud {i} · M6 × {length}',stud(6,length),
              (x,y,432.8-length/2),'steel',skin,4.27,Z,102,cat=cat+('3' if i<=2 else '2'),
              family='HED_trimstud_'+str(length),blocked=[trim],dims={'[K] diameter':6,'[K] length':length})
        a.parts[trim].fasteners.append(nut_id)
        a.parts[core].blocks.append(bolt_id)
    filler=union(disc(30,12,(0,0,7.8),bevel=2,n=48),
                 disc(23.9,11,(0,0,-2.9),bevel=1.5),
                 box((53,12.5,10),(0,0,16),r=4,bevel=1.8))
    for y,z in clock_points(29,8):
        filler+=disc(3.35,11,(y,z,7.6),bevel=1.6,n=14)
    a.add('HED_oilcap','Oil filler cap',filler,(*FILLER,431.8),'plastic',skin,4.02,Z,119,
          cat=cat+'7')
    a.add('HED_fillerseal','Oil filler cap seal',master_ring(28,24.4,1.8),(*FILLER,432.7),
          'rubber',skin,4.03,Z,135,cat=cat+'7',unit_id='HED_oilcap',blocked=['HED_oilcap'])
    for i,(label,(x,y),ro,ri) in enumerate([('filler',FILLER,33.5,30.7),('breather',BREATHER,22.8,21.62)]):
        seal=lathe([(ri,426.1),(ro-.58,425.73),(ro-.35,426.24),(ro-.35,430.78),
                    (ro-.76,431.41),(ri+.21,431.35),(ri,430.49)],n=52)
        a.add('HED_trimseal_'+label,label.capitalize()+' trim seal',seal.translate((0,0,-427.5)),
              (x,y,427.5),'rubber',skin,4.094,Z,109,cat=cat+str(5+i),flex=True,
              unit_id=trim,blocked=[trim],note='Separate oil and ventilation opening seals. Profile estimated.')
    a.parts[HEAD].blocks.append(profile)
