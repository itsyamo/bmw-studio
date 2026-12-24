"""Finish regions assigned to triangle sets of one closed, welded master."""
import numpy as np
from interfaces import *

def masks(part,p,n):
    x,y,z=p.T
    nx,ny,nz=n.T
    style=part.paint
    if style=='crank':
        # Journals end at the cheeks. Only radial faces get the ground finish.
        keep=(x<MAIN[0]-10.7)|(x>MAIN[-1]+10.7)
        for j,xx in enumerate(MAIN,1):
            keep|=(np.abs(x-xx)<((E.thrustBand+PLAY)/2 if j==6 else 10.7))
        for xx in XS:keep|=np.abs(x-xx)<ROD_SLOT/2
        yield 'journal',keep&(abs(nx)<.2)
        yield 'machined',abs(nx)>.999
    elif style=='rod':
        yield 'bronze',np.hypot(y,z-B.rodLength)<10.67
        yield 'journal',(abs(nx)>.998)&(z<28)
    elif style=='piston':
        yield 'skirt',(z<12.9)&(np.hypot(x,y)>42.9)
        yield 'machined',z>13.2
    elif style=='block':
        x=x+MID
        z=z+E.deck
        yield 'machined',(z>E.deck-.04)|(z<-E.panDrop+.04)
        keep=np.zeros(len(x),dtype=bool)
        for xx in XS:
            keep|=(np.abs(np.hypot(x-xx,y)-B.bore/2)<.055)&(z>60)
        yield 'steel',keep|((np.hypot(y,z)<SADDLE+.05)&(z>=0))
    elif style=='cap':
        yield 'steel',(z>-.01)|(np.hypot(y,z)<SADDLE+.04)
    elif style=='head':
        yield 'machined',(abs(nz)>.998)&((z<.1)|(z>E.headHeight-.1))
        yield 'machined',(abs(ny)>.998)&(abs(y)>E.headWidth/2-.1)
    elif style=='cam':
        yield 'journal',(abs(nx)<.33)&(np.hypot(y,z)>9.5)
    elif style=='faces':
        yield 'machined',abs(nz)>.999
    elif style=='edge':
        yield 'machined',abs(nx)>.999

    elif style=='plug':
        yield 'ceramic',(z>32.57)&(z<53.91)
        yield 'bronze',(z>19)&(z<20.5)
        yield 'journal',(z>53.9)|(z<0)
    elif style=='bobbin':
        yield 'rubber',(z<305-404.34)|((z>382-404.34)&(z<5.01))
        yield 'copper',(abs(x)<5.86)&(z>7.6)&(z<12.1)&(y>18.8)&(y<26)

    elif style=='collector':
        # ID and OD of the trumpet are one continuous collector surface.
        # The outer beaded mouth, plenum shell and ports stay black.
        d=np.abs((x+MID+B.pitch/2)%B.pitch-B.pitch/2)
        d=np.hypot(d,z)
        flare=np.interp(-y,[0,45,65,75,87,96,98,100.2],[29,29,29.2,29.4,31.6,36.6,41.3,41.4])
        yield 'trumpet',(y<-6)&(y>-100.4)&(d<flare+.48)&(d>24.5)&(abs(x)<MID+42)

    elif style=='throttle':
        yield 'machined',(abs(ny)>.999)|(np.hypot(x,z-17)<25.16)&(y<-48)

    elif style=='injector':
        yield 'steel',(z<14.4)|(z>44)
        yield 'zinc',(z>1.3)&(z<5.75)

    elif style=='motor':
        yield 'steel',(x>37)&(x<118)
        yield 'plastic',(z>26)&(x>85)

    elif style=='icv':
        yield 'plastic',(x<-86)|(x>-20)
        yield 'steel',(x<-25)&(x>-83)

    elif style=='mount':
        yield 'zinc',abs(z)>9.51

    elif style=='paper':
        yield 'orange',(abs(x)>111.98)|(abs(y)>79.98)
    elif style=='probe':
        yield 'zinc',(z>19.32)&(abs(x)<1.27)
        yield 'steel',z<-34

    elif style=='header':
        yield 'stainless',y<11
        yield 'steel',x>(657-part.p[0])
        yield 'machined',(y<9.6)&(abs(ny)>.999)

    elif style.startswith('sensorplug'):
        yield 'green' if style.endswith('1') else 'yellow',(z>12.98)&(z<16.01)
        yield 'zinc',(z>20)&(np.hypot(x,y)<5.)

    elif style=='tempsensor':
        yield 'plastic',z>9.92
        yield 'copper',(z>14)&(abs(x)<3.65)&(abs(y)<1.75)

    elif style=='stator':
        yield 'iron',(x>40.48)&(x<79.52)

    elif style=='pilot':
        yield 'rubber',(np.hypot(y,z)>10.13)&(np.hypot(y,z)<13.57)
    elif style=='dmf':
        radius=np.hypot(y,z)
        yield 'journal',(abs(x)<.04)&(radius>73.9)&(radius<=120.51)
        yield 'machined',(abs(nx)>.998)&(x>-7)
        yield 'steel',radius<62

    elif style=='insulator':
        yield 'zinc',(z>-.03)|(z<-69.97)
        yield 'blackbolt',(z<-51.3)|(z>-5.3)
    elif style=='starter':
        yield 'blackbolt',(x>-169.5)&(x<-53)
        yield 'zinc',x<-168
        yield 'machined',x>=-1
    elif style=='relay':
        yield 'copper',x<-108.92
        yield 'plastic',x<-87.3
    elif style=='clutch_cover':
        yield 'steel',x<3.28

    elif style=='knock':
        yield 'zinc',(np.hypot(x,z)<8.16)&(y<-15.48)
        yield 'copper',(abs(x)<4.92)&(z>19.45)&(abs(y+8)<.67)
    elif style=='pulse':
        yield 'steel',z<-26.4

    elif style=='vapor':
        yield 'plastic',((z<16)&(y>-23))|((z<-39)&(y<-234))

    elif style=='drain':
        yield 'zinc',(z>-9.1)|((x>17.2)&(z<-61.77)&(y<=4.1))

    elif style=='bodyplug':
        yield 'copper',(abs(x)<23.5)&(abs(z)<8.5)&(y<-47.7)
        yield 'rubber',y>0.2
