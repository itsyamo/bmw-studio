"""Air-side shields, fuel feed brackets and EVAP service fittings."""
from hardware import *
from induction import ITB,FUEL,SPLIT,RACK,BODIES


def fuel_tabs(a):
    # BMW TIS 11 12 100 R11 2226, 2227. Upper tab goes to the coolant
    # collector. The lower fix is into the intake-side wall of the block.
    feed='FUE_feedline'
    sub='Fuel feed'
    tabs=[]
    for i,(x,y,z) in enumerate([(443.,-165.,216.),(458.,-109.,109.)],1):
        if i==1:
            boss=hull(disc(7.78,16,(x,-157,z),'y',.82,n=22),
                      disc(6.12,4,(x,-143,225),'y',.66,n=22))
            machine(a,'COL_return',[boss],[cyl(3.16,16,(x,-159,z),'y',20),
                                           cyl(10.2,35,(x,-134,230),'x',36)])
            a.parts['COL_return'].blocks.append(feed)
            anchor=box((10,3.04,11),(513.4,-166.48,z),r=2.15,axis='y',bevel=.49)
            sleeve=ring(7.56,5.79,12,(516.26,-173.5,z),n=24)
        else:
            saddle(a,x,y,z,6,51,14)
            anchor=box((5.5,13,11.8),(476,-170,109),r=2.38,axis='y',bevel=.54)
            sleeve=ring(7.52,5.82,12,(482,-180,109),n=24)
        foot=disc(7.45,2.91,(x,y-1.48,z),'y',.5,n=24)
        if i==1:
            brace=hull(foot,anchor)
        else:
            landing=box((20,2.91,12),(465,y-1.48,z),r=1.35,axis='y',bevel=.38)
            brace=union(foot,landing,hull(anchor,box((3.,5,12),(473,y-3,z),r=1.33,axis='y')))
        tab=union(brace,sleeve)
        tabs.append(cut(tab,cyl(3.24,12,(x,y-2,z),'y',20),cyl(5.69,21,
                     (516.26,-173.5,z) if i==1 else (482,-180,z),n=22)))
        a.screw(f'FUE_feedbolt_{i}',feed,(x,y-2.982,z),6,14,NY,step=2.406,
                title='Fuel supply line screw · '+('coolant rail' if i==1 else 'block'),
                cat=FUEL+'9',sub=sub).distance=21
    machine(a,feed,tabs)
    a.parts[feed].note='Upper and lower formed brackets per TIS R11 2226–27. Ends at the engine-side coupling.'
    a.parts[feed].direction=NZ


def construct(a):
    fuel_tabs(a)
    linkage_cover(a)
    purge_valve(a)


def linkage_cover(a):
    """Paired rear shield with pull-up upper half, BMW R11 2222."""
    body=BODIES[5]
    lower='INT_guardbase'
    top='INT_guardlid'
    sub='Linkage guard'
    substep=2.643
    # The fourth wall is intentionally open to the housing. Deep pillars
    # over the foot keep the main lever and its two lateral pins clear.
    shelf=panel([(445,-203),(458,-224),(501,-229),(511,-222),(511,-169),
                 (504,-168),(455,-174),(445,-183)],225.3,228.6,'z',3.75)
    cutouts=[box((13,9,8),(467,-204,227),r=2.56),
             panel([(479,-214),(499,-218),(499,-199)],222,230,'z',2.38),
             panel([(478,-207),(495,-190),(478,-181)],222,230,'z',2.34)]
    base=union(shelf,
        box((3.13,61,51),(509.36,-198,250.92),r=5,axis='x',bevel=.71),
        box((16.5,3.54,47),(502,-227,250),r=3.5,axis='y',bevel=.57),
        box((6.72,4.7,49),(507,-169.94,250),r=1.64,axis='y',bevel=.84),
        box((11,64,5),(505,-198,274.3),r=1.75,axis='x',bevel=.73),
        *(box((4.8,3,39),(511,-212+27.7*i,251),r=1.06,axis='x',bevel=.41) for i in range(2)))
    for sy in (-218.,-177.):
        base+=panel([(486,228),(510,228),(510,241),(500,241)],sy-1.5,sy+1.5,'y',1.2)
    base-=box((7.04,55,15),(504.22,-198,275.9),r=1.6,bevel=.51)
    fix=[(453.,-189.),(462.,-216.),(470.,-177.)]
    cheeks=[]
    cores=[]
    studs=[]
    for i,(x,y) in enumerate(fix,1):
        name=f'INT_guardstud_{i}'
        studs.append(name)
        cutouts.append(cyl(3.29,13,(x,y,228),n=20))
        cheeks.append(disc(6.47,11.5,(x,y,234.42),bevel=.71,n=20))
        cores.append(cyl(3.15,12.2,(x,y,233.7),n=20))
        a.add(name,f'Linkage guard stud {i}',stud(6,22),(x,y,228),'zinc',sub,
              2.794,NZ,36,rot=ORIENT[NZ],cat=ITB+'8',unit_id=RACK,
              dims={'diameter':6,'length':22},blocked=[lower],
              note='Estimated stud on the cylinder 6 throttle casting.')
        key=f'INT_guardnut_{i}'
        a.add(key,f'Lower cover flanged nut {i}',nut(6),(x,y,225.3),'zinc',sub,2.628,
              NZ,21,rot=ORIENT[NZ],cat=ITB+'21',family='INT_guardnut',dims={'[K] diameter':6})
        a.attachment[lower].append(key)
    pads=[hull(cheeks[j],disc(6.1,6,(x,y,278.5),bevel=.72,n=22)) for j,(x,y) in
          enumerate([(455,-177),(460,-200.4),(467,-176)])]
    # Shaft crosses the middle of the rear support casting.
    machine(a,body,pads,cores+[cyl(5.32,56,(460,-192,251),'x',24)])
    a.add(lower,'Lower linkage guard and cable retainer',cut(base,*cutouts),
          (462,-191,228.6),'plastic',sub,substep,NZ,55,world=True,cat=ITB+'20',
          blocked=[top,'FUE_feedline'],note='A three-stud shelf protects the rear operating lever. Retention points estimated.')
    a.parts[RACK].blocks.append(lower)
    # The removable top slides into the two channels on the lower cover.
    shape=panel([(-224,255),(-224,309),(-220,318),(-210,324),(-191,328),
                 (-177,326),(-173.1,316),(-173.1,252),(-181,244),(-213,244)],
                501.72,504.66,fillet=4.4)
    shape+=box((4.42,46.4,4.61),(503.93,-198,274.2),r=1.54,axis='x',bevel=.52)
    for y in (-211.,-183.):
        shape+=box((3.7,3.04,44),(505.28,y,301.2),r=1.22,axis='x',bevel=.59)
        shape+=box((3.51,3.01,21),(505.28,y,257.32),r=1.21,axis='x',bevel=.54)
    shape+=hull(disc(2.18,4.45,(504.31,-219,315),'x',n=18),
                disc(2.18,4.45,(504.31,-191,325),'x',n=18))
    a.add(top,'Upper throttle linkage cover',shape,(501.72,-198,275),'plastic',sub,
          1.007,Z,139,world=True,cat=ITB+'19',note='Lifts upward before the engine harness. BMW R11 2222.')


# Coordinates for the connector on the lower edge of the vent solenoid.
PURGE_SOCKET=(222.,-424.,104.)


def purge_valve(a):
    """BMW S54 training p25, TIS R11 2020 and the US 13_0912 plate.
    The vapour inlet is on the formed idle outlet, downstream of the
    regulator. The opposite hose stops at the vehicle-side break.
    """
    sub='Tank ventilation'
    x,y,z=238.,-424.,126.
    pos=(x,y,z)
    valve='INT_purge'
    clamp='INT_purgeholder'
    pipes=['INT_purgeout','INT_purgefeed']
    elbow='INT_idlebend'
    pump=union(disc(15.8,46,axis='x',n=32),disc(18.4,8,(13,0,0),'x',n=32),
               box((15,13,12),(-16,0,-16),r=3.12,bevel=.86),
               disc(11,5,(-22,0,0),'x',n=24),disc(10.25,4.5,(22,0,0),'x',n=24),
               cyl(5.46,86,axis='x',n=24))
    for s in (-1,1):
        for e in (29,39):
            pump+=disc(5.86,2.3,(s*e,0,0),'x',.58,n=24)
    pump-=cyl(3.61,90,axis='x',n=20)
    a.add(valve,'Fuel tank vent valve',pump,pos,'plastic',sub,
          2.278,NY,106,blocked=pipes,
          note='Mounting beneath the plenum per R11 2020. Valve body, spigots and electrical connector estimated.')
    # Moulded slide at the bottom of the collector. Circular rubber hanger
    # slides forwards off the open rail with the vent valve still inside.
    rail=union(box((6.23,28.16,12),(x,y,158.66),r=1.1,axis='y',bevel=.55),
               box((11.52,28.16,3.27),(x,y,152.67),r=.74,axis='y',bevel=.42),
               box((16,4.15,12.6),(x,y+14,156.6),r=1.38,axis='y',bevel=.66))
    machine(a,SPLIT,[rail])
    mount=ring(19.78,15.9,14.62,axis='x',n=32)
    for s in [-1,1]:
        mount+=disc(20.54,2.53,(s*5.75,0,0),'x',.57,inner=17,n=32)
    mount+=box((16,21.8,12),(0,0,24.8),r=2,axis='y',bevel=.62)
    mount-=box((6.64,29,9),(0,0,31.3),r=.54,axis='y')
    mount-=box((11.89,29,3.64),(0,0,26.67),r=.82,axis='y')
    a.add(clamp,'Purge valve hanger ring',mount,pos,'rubber',sub,2.279,X,49,unit_id=valve,
          blocked=[valve],note='13901433601 mounting ring. Slide and slot dimensions estimated.')
    a.parts[SPLIT].blocks.append(valve)
    # Hollow branch on the vertical run immediately above the idle valve.
    machine(a,elbow,[disc(5.68,23,(154,-239,250),'x',.65,n=24),
                     disc(6.1,2,(162,-239,250),'x',.42,n=24)],
                    [cyl(3.72,36,(153,-239,250),'x',n=20)])
    routes=[[(212,-424,126),(162,-424,126),(134,-404,133),(126,-373,140),
             (120,-298,149),(135,-268,169),(181,-260,183),(185,-239,210),
             (185,-239,250),(151,-239,250)],
            [(264,-424,126),(300,-424,126),(304,-424,83),(318,-455,67),(399,-457,52),
             (452,-418,51),(506,-409,53),(534,-409,53)]]
    for i,(k,points) in enumerate(zip(pipes,routes)):
        start=points[0]
        line=pipe(points,7.38,bend=16,n=fit(18),inner=6.21)
        if i:
            end=(527,-409,53)
            line+=disc(9.73,15,end,'x',.8,inner=6.33,n=24)
            for d in (-4,4):
                line+=disc(10.5,1.96,(527+d,-409,53),'x',.38,inner=7.5,n=24)
        clip=f'INT_purgeband_{i+1}'
        a.add(clip,f'Tank vent line clamp {i+1}',hose_band(7.53,6.21,'x'),
              (x+(-1 if not i else 1)*33.55,y,z),'stainless',sub,2.252,NY,62,flex=True,
              family='INT_purgeband',dims={'clamp range':[12.8,15.3]},
              note='BMW 13_0912 vent line clamp 16121180240, rated for a 12.8–15.3 mm hose.')
        a.add(k,['Purge valve to idle air pipe','Tank vent feed with coupling'][i],line,
              start,'hose',sub,2.263,NY,113,world=True,flex=True,fast=[clip],
              note='The vent pipes are estimated centreline paths. Reference is the BMW intake system illustration, 11410044.')
    a.parts[elbow].blocks.append(pipes[0])
