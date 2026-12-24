"""Chain bridge and two independent head joints, TIS 11 31 019 and 11 12 100."""
from assembly import *
from interfaces import *
from hardware import machine
from timing import BODY,CASE,C2,V2

def saddle(a):
    holder='VAN_holder'
    guide='TIM_topguide'
    sub='Upper chain guide'
    # Central cast boss is also the seating surface for the thirteenth
    # M7 cap nut. The two small ears are individually tapped.
    feet=[(-118,s*8.45) for s in (-1,1)]
    tabs=[(-62.45,s*8.45) for s in (-1,1)]
    pads=[box((35,28.7,16),(-128,0,363),r=5.7,bevel=1.3),
          disc(8.3,8,(-138,0,367),bevel=.6,n=24)]
    holes=[cyl(3.61,16,(-138,0,364.5),n=24),cyl(5.78,33,(-149.82,0,362.5),n=24)]
    blanks=[]
    punch=[]
    for x,y in feet:
        pads.append(disc(6.4,9,(x,y,366.5),bevel=.63,n=20))
        holes.append(cyl(3.14,16,(x,y,364.1),n=18))
        blanks.append(disc(5.76,3,(x,y,372.5),bevel=.39,n=24))
        punch.append(cyl(3.32,7,(x,y,372.5),n=20))
    machine(a,BODY,pads,holes)
    # The lower strap must pass between the sprockets underneath the
    # duplex chain. A screw from each pad threads into its turned rear ear.
    blanks.extend([box((13.6,17.5,3),(-117.6,0,372.5),r=2.4,bevel=.4),
            panel([(-116,371),(-106,371),(-98,396.7),(-61.6,396.7),(-61.6,400.5),
                   (-100.95,400.5),(-109.1,374),(-116,374)],-8.6,8.6,'y',fillet=1.14),
            box((11.7,17.5,6.7),(-62.45,0,400.05),r=2.6,bevel=.55)])
    for x,y in tabs:
        blanks.append(disc(5.86,6.7,(x,y,400.05),bevel=.56,n=24))
        punch.append(cyl(3.11,10,(x,y,400.2),n=20))
    a.add(holder,'VANOS chain guide holder',cut(union(*blanks),*punch),(-118,0,371),
          'zinc',sub,5.036,NX,86,world=True,cat=V2+'3',blocked=[guide],
          note='Lift slightly, slide forward from under the chain and lift free. Bend profile estimated.')
    a.parts[BODY].blocks.extend([holder,'VAN_coverstud'])
    face=panel([(-44,417.0),(-42,415.48),(-34,414.87),(34,414.87),(42,415.48),
                (44,417.0),(42,417.42),(-42,417.42)],-90.9,-68.9,fillet=.6)
    blanks=[face,box((1.74,79.6,1.57),(-80,0,418),r=.46,bevel=.35)]
    punch=[]
    for x,y in tabs:
        blanks.extend([disc(5.88,10.2,(x,y,408.5),bevel=.47,n=24),
                       box((5.5,10,13),(x-2.7,y,410),r=1.5,bevel=.44),
                       box((8.3,7,2.46),(-69,y,416.15),r=1.,bevel=.4)])
        punch.extend([cyl(3.24,18,(x,y,410),n=20),cyl(5.68,9,(x,y,418.1),n=24)])
    rail=cut(union(*blanks),*punch)
    a.add(guide,'Upper chain slipper',rail,(-80,0,414.87),'nylon',sub,5.022,Z,115,
          world=True,cat=C2+'4',blocked=['HED_cover'],
          note='Sliding face above the double chain and two reinforced tabs behind it.')
    for i,(x,y) in enumerate(tabs,1):
        a.screw(f'TIM_slipperbolt_{i}',guide,(x,y,413.6),6,30,Z,style='socket',
                step=5.017,blocked=['HED_cover'],title='Guide screw · M6 × 30',cat=C2+'9')
    for i,(x,y) in enumerate(feet,1):
        a.screw(f'VAN_holderbolt_{i}',holder,(x,y,374),6,16,Z,style='hex',
                step=5.032,blocked=[guide],title='Carrier screw · M6 × 16',cat=V2+'14')
    a.log(holder,'Tab to foot offsets X,Z','55.55, 32.4','Estimated from BMW TIS 11 31 019 R11 2141 and R11 2130')
    a.log(guide,'Thread sizes and screw lengths','M6 x 30, M6 x 16','BMW 11_3005 / 09, 11_2994 / 14','exact')

def case_joint(a):
    x=-60.35
    for i,s in enumerate((-1,1),1):
        y=s*81.05
        loc=(x,y)
        machine(a,HEAD,[disc(6.43,15.45,(*loc,225.375),bevel=.72,n=24)],[
                 cyl(3.25,21,(*loc,224),n=20),cyl(5.78,176,(*loc,321.1),n=24)])
        machine(a,'HED_gasket',drill=[cyl(3.58,3,(*loc,217),n=20)])
        machine(a,CASE,[disc(7.78,17.8,(*loc,208.1),bevel=.79,n=24).trim_by_plane(NX,55.52)],
                [cyl(3.15,17,(*loc,210),n=20)])
        key=f'HED_casebolt_{i}'
        a.screw(key,HEAD,(*loc,233.1),6,30,Z,style='socket',step=7.07,
                sub='Head fasteners',title='Head to timing cover · M6 × 30',
                cat='05-HED-attached-parts:9',blocked=['TIM_shortrail'])
