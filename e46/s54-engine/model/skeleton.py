"""Stage 1 review. The envelopes are reference geometry, never installed hardware."""
from assembly import *

def construct(a):
    def datum(id,title,m,p,mat,sub,confidence='estimated',**opts):
        return a.add(id,title,m,p,mat,sub,14,Z,200,confidence=confidence,
                     note='Construction guide only. No production fit implied.',**opts)
    mi,ma=E.frontX,E.rearX
    top=box((ma-mi,E.deckWidth,D.deckGauge),((mi+ma)/2,0,E.deck-D.deckGauge/2),
            r=D.gaugeCorner,bevel=D.gaugeBevel)
    top=cut(top,*(cyl(B.bore/2,25,(x,0,E.deck),n=BORE_N) for x in XS))
    datum('BLK_deck_reference','Deck gauge',top,(0,0,E.deck),'cast','Block envelope',world=True)
    for group,x0,x1,width,z0,z1 in [('BLK',mi,ma,E.deckWidth,-E.panDrop,E.deck),
                                    ('HED',E.headFrontX,E.headRearX,E.headWidth,BASE,TOP)]:
        lines=[]
        for z in [z0,z1]:
            for s in (-1,1):
                lines.append(cyl(D.boxStroke,x1-x0,((x0+x1)/2,s*width/2,z),'x',8))
            for x in (x0,x1):
                lines.append(cyl(D.boxStroke,width,(x,0,z),'y',8))
        for x in (x0,x1):
            for s in (-1,1):
                lines.append(cyl(D.boxStroke,z1-z0,(x,s*width/2,(z0+z1)/2),n=8))
        datum(group+'_volume_reference',GROUPS[group]+' outline',union(*lines),
              (0,0,z0),'amber','Outer limits',world=True)
    datum('ROT_axis_crank','Crankshaft axis',cyl(D.axisR,ma-mi,axis='x'),
          ((mi+ma)/2,0,0),'blue','Crank axis','exact')
    for i,x in enumerate(MAIN,1):
        thrust=i==B.thrust
        w=E.thrustBand if thrust else E.mainBand
        datum(f'ROT_main_reference_m{i}',('Thrust' if thrust else 'Main')+f' station {i}',
              disc(B.mainD/2,w,axis='x',bevel=D.edgeBreak),
              (x,0,0),'amber' if thrust else 'steel','Main stations',
              dims={'nominal diameter':B.mainD,'proposed X':x})
    for side,s in [('intake',-1),('exhaust',1)]:
        pos=(MID,s*E.camY,CAMZ)
        rails=[cyl(D.camShaftR,MAIN[-1]-MAIN[0],axis='x')]
        for x in MAIN:
            rails.extend([ring(D.camRingR,D.camRingR-D.camMarker,D.ringWidth,(x-MID,0,0),'x'),
                          cyl(D.camMarker,D.camRingR*2,(x-MID,0,0),'z',8)])
        datum('HED_axis_'+side,side.title()+' cam axis',union(*rails),pos,'amber','Provisional cams')
    low=B.rodLength-R+E.compressionHeight-E.pistonHeight
    tube=ring(B.bore/2+D.boreWall,B.bore/2,E.deck-low,n=BORE_N)
    for c,x in enumerate(XS,1):
        y,z,pz,angle=station(c)
        datum(f'BLK_bore_c{c}',f'Bore {c}',tube,(x,0,(E.deck+low)/2),'guide','Cylinder axes',
              family='BLK_bore',dims={'bore':B.bore,'pitch':B.pitch})
        datum(f'BLK_axis_c{c}',f'Bore axis {c}',cyl(D.axisR,E.deck),(x,0,E.deck/2),
              'blue','Cylinder axes','exact',family='BLK_axis')
        datum(f'ROT_journal_c{c}',f'Crankpin {c}',disc(B.rodD/2,E.rodBand,axis='x'),
              (x,y,z),'journal','Pin centres',family='ROT_crankpin',dims={'nominal diameter':B.rodD})
        datum(f'ROT_wrist_c{c}',f'Wrist pin {c}',disc(B.pinD/2,E.pinLength,axis='x'),
              (x,0,pz),'journal','Pin centres',family='ROT_wrist',dims={'diameter':B.pinD})
        datum(f'ROT_pinlink_c{c}',f'Connecting line {c}',segment((x,y,z),(x,0,pz),D.guideRod),
              (x,y,z),'blue','Pin centres','exact',world=True,family='ROT_pinlink',
              dims={'centre to centre':B.rodLength})
        datum(f'ROT_throw_c{c}',f'Throw {c}',segment((x,0,0),(x,y,z),D.pinLink),
              (x,0,0),'blue','Pin centres','exact',world=True,family='ROT_throw')
        datum(f'ROT_piston_limit_c{c}',f'Piston envelope {c}',ring(B.pistonD/2,B.pistonD/2-1,4,n=BORE_N),
              (x,0,pz+E.compressionHeight-2),'machined','Piston crowns',family='ROT_piston_limit')
