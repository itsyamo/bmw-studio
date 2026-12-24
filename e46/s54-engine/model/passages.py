"""Cylinder-head returns, oil supply and closures.

The count of screened ports is documented. The cores are a design study,
not copied factory drill coordinates. Keep pressure, gravity drain, exhaust,
fresh charge and coolant volumes separate.
"""
from assembly import *
from interfaces import *
from hardware import machine

CAST='05-HED-cylinder-head:'
ATT='05-HED-attached-parts:'
SUB='Head galleries'
FLOOR=BASE+82

def return_cores():
    drains=[]
    for (x,y),cx in zip(DRAINS,MAIN[1:-1]):
        drains.append(pipe([(cx,0,FLOOR-3),(cx,0,257.5),(cx,-26,254),
                            (x,-45,249.3),(x,y,248.5),(x,y,BASE-1)],3.85,bend=6,n=20))
    return drains

def return_castings():
    walls=[]
    cores=[]
    for x,y in DRAINS:
        stem=[(x,y,221),(x,y,187),(x,-67,143),(x,-77.6,113),
              (x,-77.6,79),(x-4.6,-57,49)]
        walls.extend([pipe(stem[:-1]+[(x,-70,65)],6.34,bend=9,n=18),
                      disc(8.67,14,(x,y,E.deck-7),bevel=.94,n=24)])
        cores.append(pipe(stem,3.85,bend=9,n=20))
    for x,y in GALLERY:
        # Continue each pressure feed through the head gasket to the
        # main oilway on the exhaust side of the block.
        cores.append(pipe([(x,y,222),(x,y,102),(x,63.5,91)],2.58,bend=5,n=16))
    return walls,cores

def feed_cores():
    pressure=[cyl(2.58,496,(247,96,306.1),'x',20)]
    for x,y in GALLERY:
        pressure.append(pipe([(x,y,BASE-1),(x,y,221.7),(x,85,223.65),
            (x,85,266),(x,96,280),(x,96,306.1)],2.39,bend=3,n=16))
    for x in CAM_BEARINGS[1:]:
        pressure.extend([pipe([(x,96,306.1),(x,96,FINGER_Z),(x,87,FINGER_Z)],1.5,bend=2,n=14),
                         pipe([(x,87,FINGER_Z),(x,72.73,FINGER_Z),(x,72.73,342.5),
                               (x,71.2,348.2)],1.01,bend=2,n=14)])
    return pressure


def strainer():
    # The 9 mm shim cannot pass between the radial ribs. Continuous rim,
    # open bottom and an interference lip just below the seating shoulder.
    rim=lathe([(6.15,-6.2),(6.99,-6.2),(7.27,-5.86),(7.27,-4.6),
               (7.17,-4.4),(7.17,0),(8.71,0),(8.71,1.1),(8.34,1.47),
               (6.46,1.47),(6.15,1.1)],n=28)
    ribs=[box((13.1,.94,2.3),(0,0,-.82),r=.39,bevel=.11).rotate((0,0,k*60)) for k in range(3)]
    return union(rim,disc(1.75,2.67,(0,0,-.76),bevel=.25,n=10),*ribs)

def blank(diameter,length):
    r=diameter/2
    key={14:3.46,16:4.04,24:5.77,26:6.93}[diameter]
    shell=lathe([(0,-length),(r-.83,-length),(r,-length+.83),
                 (r,-.64),(r-.69,0),(key+.59,0),(key+.23,-.28),(0,-.28)],n=32)
    return shell-cyl(key,length-.9,(0,0,1.45-length/2),n=6)

def closures(a):
    bosses,holes=[],[]
    # Housing diameter, working thread, recessed plug and opposing
    # pilot drill. A larger counterbore leaves a machined sealing land.
    pluglist=[
        (2,26,8.0, (HED_FRONT,17,244),NX),
        (2,26,8.0, (520,26,242),X),
        *((16 if i%2 else 17,16 if i%2 else 14,10,(x,-101,285),NY)
          for i,x in enumerate(MAIN[1:-1])),
        *((18,24,10.2,(x-16.4,98.2,235.3),Y) for x in [45.5,136.5,227.5,318.5])]
    meshes={}
    for i,(call,d,length,face,axis) in enumerate(pluglist,1):
        P=v(face)
        N=v(axis)
        if call!=2:
            radius=d/2+2.7
            bosses.append(along(disc(radius,14.6,(0,0,-7.3),n=32,bevel=1.04),N,P))
            holes.append(along(cyl(d/2+1.08,16,(0,0,8),n=32),N,P))
        depth=length+.61
        holes.append(along(cyl(d/2+.11,depth+.9,(0,0,.45-depth/2),n=32),N,P))
        if call==18:
            holes.append(along(cyl(6.84,27,(0,0,-14),n=24),N,P))
        if call in [16,17]:
            # Small cores on the induction side. Leave a web behind the
            # threads and keep these out of the intake runner.
            holes.append(along(cyl(d*.21,16,(0,0,-9),n=20),N,P))
        if call==2 and axis==X:
            holes.append(pipe([(517,26,242),(513.5,26,242),(513.5,19,242),(513.5,-67,242),
                              (512,-72,235.65),(484,-72,235.65)],4.4,bend=5,n=16))
        if d not in meshes:meshes[d]=blank(d,length)
        a.add(f'HED_plug_{i:02d}',f'Head screw plug {i} · M{d} × 1.5',meshes[d],P-N*.22,
              'zinc',SUB,8.31,axis,83,rot=ORIENT[axis],cat=CAST+str(call),
              family=f'HED_plug_M{d}',unit_id=HEAD,blocked=[HEAD],
              dims={'[K] thread Ø':d,'[K] pitch':1.5,'length':length},
              note='Catalogue thread. Hex socket, thread length, seat and drill route are estimated.')
    lid=lathe([(0,-5.4),(13.07,-5.4),(13.99,-4.5),(13.99,0),(12.78,0),
               (12.78,-3.4),(12.32,-3.98),(0,-3.98)],n=40)
    for j,(face,direction) in enumerate([((HED_FRONT,-17,244),NX),((520,-29,242),X),((520,0,281),X)],1):
        holes.append(along(cyl(14.061,7,(0,0,-2.5),n=40),direction,face))
        holes.append(along(cyl(11.57,17,(0,0,-9),n=32),direction,face))
        a.add(f'HED_coreplug_{j}',f'Pressed cover {j} · Ø28',lid,v(face)-v(direction)*.21,
              'zinc',SUB,8.32,direction,74,rot=ORIENT[direction],cat=CAST+'3',family='HED_coreplug',
              blocked=[HEAD],unit_id=HEAD,dims={'[K] OD':28,'depth':5.4})
    machine(a,HEAD,bosses,holes)

def support(a):
    xyz=(520,0,314)
    profile=[(-25,3),(-23,-6),(24,-6),(26,3),(18,9),(3,9),
             (3,32),(10,38),(7,46),(-9,50),(-15,41),(-12,33),(-12,10)]
    shape=panel(profile,0,2.9,fillet=3.1)
    tab=box((10,14,3.1),(6.5,-1,45),axis='z',r=2.5,bevel=.4)
    shape=cut(shape+tab,cyl(2.7,6,(6.2,-1,45),n=20))
    keys=[]
    fast=[]
    for i,y in enumerate([-18,18],1):
        name=f'HED_supportbolt_{i}'
        fast.append(name)
        shape-=cyl(3.29,6,(1,y,0),'x',16)
        keys.append(cyl(3.17,12,(515,y,314),'x',16))
        a.screw(name,'HED_support',(522.9,y,314),6,12,X,step=8.17,sub=SUB,cat=ATT+'13',unit_id=HEAD,
                title='Rear support bolt · M6 × 12',blocked=[HEAD])
    machine(a,HEAD,drill=keys)
    a.add('HED_support','Rear support plate',shape,xyz,'zinc',SUB,8.19,X,99,unit_id=HEAD,
          cat=ATT+'12',fast=fast,note='Fold and top cable eye reconstructed from the parts view.')

def construct(a):
    return_bores=return_cores()
    screens=strainer()
    for i,cx in enumerate(MAIN[1:-1],1):
        return_bores.append(cyl(7.36,8.79,(cx,0,FLOOR-3.8),n=28))
        a.add(f'HED_strainer_{i}',f'Oil return strainer {i}',screens,(cx,0,FLOOR),
              'plastic',SUB,8.113,Z,88,blocked=[HEAD],family='HED_strainer',cat=CAST+'14',unit_id=HEAD,
              note='One of five inserts that stop valve adjustment plates entering the oil returns.',
              dims={'seat diameter':14.72,'flange diameter':17.42})
    machine(a,HEAD,drill=return_bores+feed_cores())
    closures(a)
    support(a)
    a.log('HED_strainer','Oil return count',5,'BMW 11_2991, FCP Euro 11127836328','exact')
    a.log(HEAD,'Oil return centers at the deck',DRAINS,'Proposed cast passages to clear coolant and intake cores')
    a.log(HEAD,'Pressurised supply at the deck',GALLERY,'Proposed feeds through the right rail into the exhaust shaft')
    a.log('HED_followershaft','Front open / shut, rear pin location, intake identification groove',
          'open / plugged, X 500.5, X 399','BMW TIS 11 33 545 pages 2 and 3. Positions provisional.')
    a.log('HED_clip','Number of paired spring bridges',12,'BMW 11_3006/16 and TIS 11 34 004 R11 2106','exact')
