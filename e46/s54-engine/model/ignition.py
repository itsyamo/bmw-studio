"""Spark starts at the reference tip, +Z toward the coil."""
from assembly import *
from interfaces import *

def firing_end():
    top=disc(5.97,19,(0,0,9.5),bevel=.25,n=32)-cyl(4.34,9,n=24)
    insulator=lathe([(0,-3),(2.05,-3),(3.5,1),(3.5,5),(0,5)],n=18)
    electrode=cyl(1.05,3,(0,0,-3.15),n=16)
    ground=[pipe([(s*5.04,0,1),(s*5.04,0,-3.7),(s*3.9,0,-4.25),(s*2.55,0,-4.25)],
              .78,bend=1.75,n=8) for s in (-1,1)]
    return union(top,insulator,electrode,*ground)


def plug_shape():
    # The ground straps and the plug used to close the TDC test share one
    # master. Captive gasket and ceramic are finish regions of the service item.
    body=union(firing_end(),disc(8.34,1.42,(0,0,19.71),n=24,bevel=.16),
        lathe([(0,19.1),(7.1,19.1),(7.7,20.3),(7.7,21.15),(7.15,21.6),
               (7.15,23.5),(7.95,24.25),(7.95,25.2),(0,25.2)],n=24),
        disc(16/sqrt(3),6.8,(0,0,28.1),n=6,bevel=.38),
        disc(6.97,2,(0,0,31.61),n=24,bevel=.28))
    profile=[(0,31),(5.15,31),(5.15,40),(4.85,40.8)]
    for i in range(5):
        z=41+1.91*i
        profile.extend([(4.6,z),(5.14,z+.54),(5.14,z+1.12),(4.6,z+1.62)])
    profile.extend([(4.55,53.4),(4.24,53.9),(2.35,53.9),(2.35,56.6),
                    (3.01,57.1),(3.01,60.5),(2.68,61.1),(0,61.1)])
    return body+lathe(profile,n=20)

def coil_pack():
    # Dimensions along the well are absolute Z in the master. The integral
    # elastomer boot has separate inner and outer profiles, with a sprung socket.
    wall=lathe([(6.26,259.3),(8.7,259.3),(9.43,260.5),(9.43,276.1),(10.,277),
      (10.,285),(10.7,285.8),(10.7,297),(10.1,298),(10.1,303.8),
      (11.7,305.3),(12.55,309),(12.55,372.3),(12.1,374),(12.1,382.9),
      (13.28,384),(13.28,392.5),(14.1,393.6),(14.1,400.2),
      (15.5,401.3),(15.5,404.34),(19.66,404.34),(20.12,405.1),
      (20.12,408.6),(18.52,409.54),(15.8,409.54),(14.5,416),
      (11.7,419.5),(0,419.5),(0,288.1),(3.62,288.1),(3.62,280.78),
      (5.6,280.32),(5.6,261.5),(6.26,260)],n=32)
    for z in [269,272.2,275.4]:
        wall+=torus(9.42,.66,(0,0,z),n=24,sides=6)
    wall+=box((3.2,3.,52),(0,12,344),r=1.3)
    wall-=box((9,5,65),(0,15.2,344))
    terminal=box((20.3,28.5,12.8),(0,-15.8,414),r=3,axis='y',bevel=.85)
    terminal-=box((16.7,15,9),(0,-26.5,414),r=2,axis='y')
    pins=[box((.94,7,3.9),(s*5.1,-22.15,414),r=.28,axis='y') for s in [-1,0,1]]
    return union(wall,terminal,*pins,cyl(2.1,26,(0,-13,418),'x',16))

def latch_shape():
    out=box((26.5,24.3,11.8),(0,-16.8,420.5),r=3.7,axis='x',bevel=.88)
    out-=box((22.55,29.5,23),(0,-16.5,412.2),r=1,axis='x')
    out-=cyl(2.21,33,(0,-13,418),'x',18)
    out-=box((12.4,9.6,6),(0,-17,425.4),r=4.5)
    out-=cyl(15.6,17.1,(0,0,422.25),n=32)
    out-=box((28,16.4,7.34),(0,-3.65,426.5),r=1.57,axis='x')
    return out

def construct(a):
    plug,coil,latch=plug_shape(),coil_pack().mirror(Y),latch_shape().mirror(Y)
    cat='08-IGN-coil-spark-plug:'
    step='HED_cover'
    for i,x in enumerate(XS,1):
        s=f'c{i}'
        p='IGN_plug_'+s
        c='IGN_coil_'+s
        k='IGN_latch_'+s
        where=(x,0,PLUG_TIP_Z)
        sub=f'Cylinder {i} · ignition'
        a.add(p,f'Dual-ground spark plug {i}',plug,where,'steel',sub,4.42,Z,290,
              paint='plug',family='IGN_plug',blocked=[c],cat=cat+'3',
              dims={'thread diameter':12,'thread pitch':1.25,'reach':19,'hex across flats':16},
              note='NGK DCPR8EKP, BMW 12 12 0 022 902. Tip, insulator ribs and strap shape reconstructed.')
        a.add(c,f'Pencil coil and boot {i}',coil.translate((0,0,-404.34)),(x,0,404.34),'plastic',sub,4.29,
              Z,265,blocked=['HED_trim',k],family='IGN_coil',paint='bobbin',cat=cat+'1',
              note='Integral silicone boot, spring well, sealed coil and three-pole receptacle.')
        a.add(k,f'Swivel lock {i}',latch.translate((0,-13,-418)),(x,13,418),'plastic',sub,4.18,Z,100,
              family='IGN_latch',blocked=['HED_trim'],cat=cat+'2')
        a.parts[step].blocks.extend([c,p])
        a.log(p,'Thread OD, thread pitch, reach and hex AF',[12,1.25,19,16],'[NGK] 7415 DCPR8EKP specification','exact')
    a.log('IGN_coil','Coil plug seat to cover, coil diameter, terminal height',[404.34-PLUG_SEAT_Z,25.1,419.5],
          'Fitted within the current provisional head envelope. BMW training manual and 08-IGN shape references.')
