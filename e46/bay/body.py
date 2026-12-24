"""Body-side context for the installed S54 view. These visual approximations
are not counted as S54 engine parts. Vehicle axes in millimetres, X forward.
"""
import math
import numpy as np
from scipy.interpolate import LinearNDInterpolator, NearestNDInterpolator
from scipy.spatial import ConvexHull
from scipy.spatial.transform import Rotation
from scipy.interpolate import CubicSpline

pi=math.pi
X,Y,Z=np.eye(3)
def unit(a):
    return a/np.maximum(1e-9,np.linalg.norm(a,axis=-1,keepdims=True))

def section(dx,dz,r,segments=4):
    # Clockwise viewed in X,Z so the outward cap normal is +Y.
    r=max(.001,min(r,dx*.4999,dz*.4999))
    points=[]
    for i,(sx,sz) in enumerate(((1,1),(-1,1),(-1,-1),(1,-1))):
        for a in np.linspace(i*pi/2,(i+1)*pi/2,segments+1):
            points.append([sx*(dx*.5-r)+r*math.cos(a),sz*(dz*.5-r)+r*math.sin(a)])
    return np.array(points[::-1])

class Model:
    def __init__(self):
        self.meshes=[]
    def surface(self,m,v,t):
        v=np.asarray(v,dtype=float);t=np.asarray(t,dtype=np.int32)
        p=v[t]
        fn=np.cross(p[:,1]-p[:,0],p[:,2]-p[:,0])
        keep=np.linalg.norm(fn,axis=1)>1e-9
        t=t[keep];p=p[keep]
        f=unit(fn[keep])
        n=np.zeros_like(v)
        for j in range(3):
            e=unit(p[:,(j+1)%3]-p[:,j]);q=unit(p[:,(j+2)%3]-p[:,j])
            w=np.arccos(np.clip(np.sum(e*q,axis=1),-1.,1.))
            np.add.at(n,t[:,j],f*w[:,None])
        self.meshes.append((m,v,unit(n),t))
    def loft(self,m,rings):
        a=np.array(rings);count,k,_=a.shape
        v=a.reshape((-1,3))
        u=np.arange((count-1)*k);w=u+1-((u+1)%k==0)*k
        f=np.vstack((np.c_[u,w,u+k],np.c_[w,w+k,u+k]))
        self.surface(m,v,f)
        # Separate the caps for crisp seams.
        for ring in (a[0,::-1],a[-1]):
            l=np.arange(k)
            self.surface(m,np.vstack((ring,ring.mean(axis=0))),np.c_[l,(l+1)%k,np.full(k,k)])
    def box(self,m,c,d,r=3,bevel=1.3,angles=(0.,0.,0.),profile=None):
        u,h,w=d
        b=min(bevel,h*.32,min(u,w)*.22)
        mat=Rotation.from_euler('xyz',angles,degrees=True).as_matrix()
        rings=[]
        for y,edge in ((-h/2,b),(-h/2+b*.36,b*.23),(-h/2+b,0.),(h/2-b,0.),(h/2-b*.36,b*.23),(h/2,b)):
            pt=section(u-edge*2,w-edge*2,max(.2,r-edge),4 if r>4 else 1)
            p=np.c_[pt[:,0],np.full(len(pt),y),pt[:,1]]@mat.T+c
            if profile is not None:p[:,1]+=profile(p[:,0],p[:,2])
            rings.append(p)
        self.loft(m,rings)
    def turn(self,m,p,profile,axis=Y,k=24,phase=0):
        axis=unit(np.array(axis,dtype=float))
        x=unit(np.cross(axis,Z if abs(axis[2])<.92 else Y))
        z=np.cross(axis,x)
        a=np.arange(k)*2*pi/k+phase
        circle=np.cos(a[:,None])*x+np.sin(a[:,None])*z
        self.loft(m,[np.asarray(p)+axis*h+circle*r for h,r in profile])
    def cyl(self,m,p,r,h,axis=Y,k=24,bevel=.8):
        b=min(bevel,h*.25,r*.35)
        self.turn(m,p,[(0,r-b),(b,r),(h-b,r),(h,r-b)],axis,k)
    def hose(self,m,points,r,k=12,smooth=True):
        p=np.array(points,dtype=float)
        if smooth and len(p)>2:
            s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))]
            p=CubicSpline(s,p,bc_type='natural')(np.linspace(0,s[-1],len(p)*4+1))
        d=unit(np.gradient(p,axis=0))
        u=Z if abs(d[0,2])<.86 else Y
        a=np.arange(k)*2*pi/k
        rings=[]
        for q,t in zip(p,d):
            u=unit(u-t*(u@t))
            rings.append(q+r*(np.cos(a[:,None])*u+np.sin(a[:,None])*np.cross(t,u)))
        self.loft(m,rings)
    def bolt(self,p,r=6.8,m='zinc',axis=Y):
        self.cyl(m,p,r*1.42,1.7,axis,k=16)
        self.cyl(m,np.array(p)+axis*1.65,r,5.2,axis,6)
        self.cyl('iron',np.array(p)+axis*6.75,r*.39,.52,axis,6)

def towers(b):
    # Inner wings, top mounts and the pressed steel cross brace.
    for side in (-1,1):
        def P(x,y,z):return np.array([x,y,side*z])
        z=side*586
        b.box('shell',P(1315,465,742),(923,345,41),19,6)
        b.box('shell',P(1272,642,713),(893,246,55),20,6,angles=(side*4.,0.,-6.1))
        b.box('shell',P(1330,753,707),(898,19,48),18,4,angles=(0.,side*-2.,-6.))
        b.box('shell',P(1260,570,630),(817,114,176),38,14)
        b.box('rubber',P(1310,451,628),(701,250,207),85,18)
        b.turn('shell',P(1182,580,586),[(0,167),(38,167),(52,162),(123,151),(184,140),(204,135),(213,126),(221,113),(227,87),(228,63)],k=52)
        b.turn('shell',P(1182,805,586),[(0,105),(6,100),(8,87),(8,71),(13,63)],k=52)
        b.cyl('powder',P(1182,817,586),80,8,k=44)
        b.turn('rubber',P(1182,825,586),[(0,55),(3,56),(7,54),(10,44),(13,42),(15,30)],k=40)
        b.cyl('blackbolt',P(1182,840,586),27,2,k=32)
        for i in range(3):
            a=i*pi*2/3+.08
            pos=P(1182+68*math.sin(a),825,586+68*math.cos(a))
            b.bolt(pos,7.45)
            b.cyl('steel',pos+Y*6.6,3.7,4.7,k=12)
        b.box('powder',P(1182,821,508),(98,11,119),21,3)
        b.box('powder',P(1182,831,492),(88,12,125),18,2.5)
        for j in (-1,1):b.bolt(P(1182+j*28,837,496),8)
        b.hose('rubber',[P(992,753,694),P(1110,762,706),P(1373,734,702),P(1620,722,692),P(1738,648,610)],5.8)
        b.hose('plastic',[P(1012,755,680),P(1180,737,688),P(1458,711,694),P(1588,705,691)],4)
        for x,y in [(1027,787),(1240,767),(1402,752),(1570,734),(1672,723)]:
            b.bolt(P(x,y+11,707),6,'blackbolt')
        b.box('shell',P(1683,490,612),(166,196,168),26,6)
        b.box('plastic',P(1763,611,531),(65,116,367),27,8,angles=(0.,side*-20.,0.))
        b.box('rubber',P(1750,625,482),(48,85,171),16,5,angles=(0.,side*-18.,0.))
    rings=[]
    for z in np.linspace(-462,462,35):
        P=section(48,23,8)
        y=836+22*(1-(z/462)**2)
        # XY contour with normal +Z.
        rings.append(np.c_[P[::-1,0]+1182,P[::-1,1]+y,np.full(len(P),z)])
    b.loft('powder',rings)
    for d in (-1,1):b.hose('powder',[(1182+d*16,850,d*412),(1182+d*23,846,d*443),(1182+d*27,838,d*473)],6)

def cowl(b):
    b.box('gap',(883,554,0),(60,570,1480),22,9)
    b.box('plastic',(880,812,0),(120,129,1325),37,4)
    b.box('plastic',(914,848,0),(128,62,1090),28,7)
    b.box('rubber',(924,878,0),(135,12,1080),19,3)
    for i in (-1,0,1):b.bolt((952,884,i*405),7,'blackbolt')
    for y in (823,839,854):
        b.hose('rubber',[(917,y-36,-661),(931,y,-548),(990,y,-355),(1006,y+15,0),(990,y,355),(931,y,548),(917,y-36,661)],7)
    for z in [-425,-255,0,255,425]:
        b.box('plastic',(988+17*(1-abs(z)/425),842, z),(17,62,21),6,3)
    for side in (-1,1):
        b.box('shell',(970,606,side*608),(180,389,221),38,6)
        b.box('plastic',(972,772,side*585),(224,31,245),32,7,angles=(0.,side*5.,0.))
        b.box('gap',(967,792,side*579),(191,16,208),26,4)
        b.hose('rubber',[(876,846,side*709),(936,837,side*698),(1012,815,side*655),(1041,806,side*572),(1013,826,side*457),(992,866,side*409)],10)
    # Driver side brake reservoir and passenger side electrical box.
    b.box('fluid',(951,823,-566),(119,56,91),20,7,angles=(0.,8.,0.))
    b.box('fluid',(950,826,-567),(125,6,100),19,1)
    b.cyl('rubber',(973,849,-574),30,15)
    b.cyl('yellow',(973,864,-574),23,1.6)
    b.cyl('rubber',(973,865,-574),16,1.3)
    b.box('plastic',(953,809,579),(184,42,185),22,5)
    for i in range(5):b.box('plastic',(956,830,515+i*33),(157,5,7),3,1)
    b.box('red',(1055,819,445),(40,40,52),5,3)
    b.box('powder',(1064,768,438),(61,81,73),8,4)


def front(b):
    # Cooling stack and fan shroud, then reinforcements, catch and seals.
    b.box('gap',(1260,235,0),(1150,36,1468),45,6)
    b.box('iron',(1817,468,0),(44,437,829),15,5)
    b.box('rubber',(1814,689,0),(60,55,818),11,4)
    for i in range(48):b.box('iron',(1804,295+i*7,0),(18,2,828),1,.35)
    for s in (-1,1):
        b.box('plastic',(1803,469,s*443),(94,432,66),16,4)
        b.box('plastic',(1828,632,s*362),(98,117,91),9,3)
        b.box('powder',(1787,697,s*403),(115,30,47),9,3)
        b.bolt((1784,712,s*405))
        b.box('plastic',(1726,514,s*362),(109,365,44),16,4)
        b.box('powder',(1857,554,s*304),(158,207,41),12,4)
        b.box('plastic',(1807,704,s*466),(63,14,270),9,3,angles=(0.,s*-21.,0.))
        b.box('rubber',(1806,713,s*469),(58,6,243),4,1,angles=(0.,s*-21.,0.))
        for offset in (376,555):b.bolt((1805-(offset-466)*.37,715,s*offset),7,'blackbolt')
        b.box('label',(1799,716.1,s*487),(33,1.5,107),2,.3,angles=(0.,s*-21.,0.))
        for k in range(4):b.box('iron',(1792+4*k,717.1,s*(474+3*k)),(2,.6,54+6*k),1,.1,angles=(0.,s*-21.,0.))
        b.box('yellow',(1785,717.1,s*523),(21,1,15),2,.2)
    b.box('powder',(1868,663,0),(98,100,699),24,7)
    b.box('rubber',(1911,682,0),(57,54,622),16,4)
    b.hose('rubber',[(1792,705,-601),(1880,714,-373),(1939,712,0),(1880,714,373),(1792,705,601)],8)
    for s in (-1,1):
        b.box('blackbolt',(1901,697,s*309),(87,40,72),9,4)
        b.box('gap',(1908,716,s*309),(43,5,20),4,1)
        b.bolt((1894,716,s*269),6)
        b.bolt((1894,716,s*351),6)
    # The installed fresh-air guide meets the forward scoop on the engine.
    rings=[]
    for z,x,y,a,d in [(-346,1773,743,18,32),(-308,1780,748,26,37),(-266,1792,745,44,38),
                     (-195,1808,738,79,39),(-149,1823,732,110,41),(-120,1823,728,116,45),
                     (-97,1811,725,144,51),(-34,1790,722,201,52),(105,1794,719,198,54),
                     (196,1796,718,184,52),(205,1796,718,169,46)]:
        p=section(a,d,14)[::-1]
        rings.append(np.c_[x+p[:,0],y+p[:,1],np.full(len(p),z)])
    b.loft('plastic',rings)
    for z,y in ((-116,749),(36,746),(163,744)):
        b.cyl('rubber',(1855,y,z),10,3)
        b.cyl('blackbolt',(1855,y+3,z),6,2)
    for i in range(2):
        b.hose('plastic',[(1781+31*i,724,204),(1781+31*i,746,184),(1782+30*i,749,154)],2.8)
    b.box('powder',(1871,596,0),(47,174,427),33,6)
    b.box('rubber',(1884,572,0),(41,107,423),17,4)
    # Front condenser core and retaining channels behind the kidney openings.
    b.box('iron',(1917,607,0),(16,153,484),11,3)
    b.box('gap',(1927,607,0),(5,137,453),7,2)
    for y in np.arange(548,673,5):
        b.box('alloy',(1931,y,0),(3,2,443),.75,.32)
    for z in range(-208,225,28):
        b.box('blackbolt',(1933,607,z),(2,136,3),1,.34)
    for s in (-1,1):
        b.box('plastic',(1830,676,s*345),(68,51,54),10,4)
        for k in range(4):b.box('rubber',(1848-k*10,698,s*354),(4,11,49),2,.5)
        b.box('powder',(1922,618,s*239),(43,138,22),5,2)
        b.hose('rubber',[(1940,544,s*242),(1946,641,s*242),(1942,681,s*197),(1941,689,s*121),(1942,694,s*14)],6.5)
    b.box('powder',(1941,610,0),(24,165,21),7,2)
    b.box('zinc',(1932,705,0),(63,17,68),7,2)
    b.box('gap',(1934,714,0),(36,2,17),4,1)
    b.bolt((1954,714,23),4,'blackbolt')
    b.bolt((1954,714,-23),4,'blackbolt')
    # Fan supply and coolant hoses, crimped sleeves and two retained loom runs.
    b.hose('hose',[(1580,618,-52),(1657,594,-128),(1733,581,-253),(1770,595,-349),(1800,654,-361)],23,18)
    b.hose('hose',[(1555,553,194),(1576,507,277),(1671,490,337),(1721,482,387),(1798,502,394)],23,18)
    b.hose('wire',[(1794,607,388),(1753,626,452),(1674,630,524),(1547,626,648),(1412,651,684)],8)
    b.hose('wire',[(1796,553,387),(1710,575,366),(1700,655,337),(1686,700,314),(1670,716,241)],5)
    # Factory coolant and washer service points.
    b.turn('plastic',(1538,513,563),[(0,58),(92,69),(111,74),(182,70),(191,67),(204,32)])
    b.cyl('plastic',(1538,702,563),71,6)
    b.cyl('rubber',(1538,720,563),36,19,k=32)
    for i in range(16):
        a=pi*i/8
        b.cyl('rubber',(1538+35*math.cos(a),722,563+35*math.sin(a)),2.,15,k=6)
    b.cyl('label',(1538,739,563),21,.7)
    b.cyl('rubber',(1538,739.6,563),18,.55)
    b.box('blackbolt',(1572,672,555),(236,42,113),40,6,angles=(0.,-4.,0.))
    b.hose('hose',[(1538,678,562),(1476,697,571),(1426,691,550),(1391,668,520)],13)
    b.hose('hose',[(1537,672,593),(1612,690,605),(1714,688,588),(1768,692,432),(1787,678,378)],8)
    b.turn('plastic',(1676,602,490),[(0,65),(53,67),(55,75),(60,75),(68,67),(93,53)])
    b.box('plastic',(1677,695,490),(107,16,123),34,4)
    b.cyl('blackbolt',(1676,704,490),45,4)
    b.cyl('fluid',(1740,609,648),34,83)
    b.cyl('rubber',(1740,690,648),36,12)
    b.cyl('fluid',(1740,702,648),27,1)
    # Raised filter ID plate. The small lines are schematic, with no fake VIN.
    b.box('blackbolt',(1528,730,-505),(56,1,122),2,.2,angles=(4.,0.,0.))
    for i in range(5):
        for z in (-474,-532):
            h=731.-(z+505)*math.tan(math.radians(4))
            b.box('label',(1512+i*7,h,z),(1.8,.62,45-(i%3)*6),.4,.1,angles=(4.,0.,0.))
    b.box('label',(1544,731,-505),(3,.9,105),.8,.1,angles=(4.,0.,0.))
    # Oil filler grip, fine lettering strokes and spring clips on the filter seam.
    b.box('blackbolt',(1345,831.3,56),(43,5,9),4,1,angles=(4.,0.,0.))
    for side in (-1,1):
        for x in (1432,1580):
            z=-511+side*96
            b.box('steel',(x,661.-(z+505)*.070,z),(24,34,3),1,.6,angles=(4.,0.,0.))
    for x in (1268,1327,1389):
        b.hose('wire',[(x,655,318),(x+11,691,349),(x-136,742,367),(1047,757,428),(1037,757,586)],3.6)

def bonnet(b,car):
    hood=car['hood']
    q=hood[(hood[:,1]>640)&(hood[:,0]<2000)]
    sky=LinearNDInterpolator(q[:,[0,2]],q[:,1])
    fallback=NearestNDInterpolator(q[:,[0,2]],q[:,1])
    def surface(x,z):
        y=sky(x,z)
        return np.where(np.isnan(y),fallback(x,z),y)
    def P(x,z,d):return np.array([x,float(surface(x,z))-d,z])
    # Insulating pad, its hem, pockets, cross ribs and perimeter seal.
    # Follow the bonnet bulge across its width as well as along its length.
    # A flat strip between the swollen sides can foul the cam cover.
    spans=[(1006,456),(1017,535),(1040,586),(1100,604),(1190,609),(1310,597),
           (1440,584),(1560,559),(1670,525),(1735,476),(1789,409),(1822,336),(1845,248),(1850,135)]
    xs=np.unique(np.r_[np.linspace(1006,1850,42),np.array(spans)[:,0]])
    x=np.tile(xs[:,None],(1,53))
    width=np.interp(xs,*np.array(spans).T)
    z=np.linspace(-1.,1.,53)*width[:,None]
    y=surface(x,z)
    def skin(d):return np.stack((x,y-d,z),axis=2).reshape(-1,3)
    nx,nz=x.shape
    index=np.arange(nx*nz).reshape(x.shape)
    a=index[:-1,:-1].ravel()
    f=np.vstack((np.c_[a,a+1,a+nz],np.c_[a+1,a+nz+1,a+nz]))
    b.surface('lid_insulation',skin(3.3),f)
    b.surface('lid_insulation',skin(13),f[:,::-1])
    edge=np.r_[index[0,:-1],index[:-1,-1],index[-1,:0:-1],index[:0:-1,0]]
    k=np.arange(len(edge));l=(k+1)%len(k)
    b.surface('lid_insulation',np.vstack((skin(13)[edge],skin(3.3)[edge])),
              np.vstack((np.c_[k,l,k+len(k)],np.c_[l,l+len(k),k+len(k)])))
    for s in (-1,1):
        b.hose('lid_shell',[P(x,s*z,9) for x,z in [(931,623),(1156,637),(1420,641),(1671,612),(1833,535),(1900,370),(1911,170),(1915,0)]],7)
        b.hose('lid_insulation',[P(x,s*z,13) for x,z in [(1101,470),(1206,410),(1437,266),(1615,119),(1710,0)]],8)
        b.hose('lid_insulation',[P(x,s*z,13) for x,z in [(1334,536),(1460,450),(1590,313),(1699,150)]],6)
        b.hose('lid_rubber',[P(x,s*z,15) for x,z in [(997,672),(1235,690),(1517,650),(1713,610),(1834,559)]],5.2)
        for x,z in [(1068,520),(1239,121),(1490,474),(1607,83),(1709,335),(1162,404)]:
            b.cyl('lid_blackbolt',P(x,s*z,23),9,7,k=20)
        b.box('lid_powder',P(1498,s*656,16),(94,18,35),9,3,angles=(s*-9.,0.,-8.))
        b.cyl('lid_zinc',P(1498,s*660,38),8,19)
        b.hose('lid_zinc',[P(1910,s*292,4),P(1910,s*293,21),P(1910,s*328,21),P(1910,s*329,4)],5)
        b.hose('lid_shell',[P(907,s*709,18),P(995,s*683,29),P(1096,s*658,19)],14)
    b.hose('lid_rubber',[P(1015,z,18) for z in np.linspace(-592,592,12)],9)
    # Two cylinders are transformed onto each pair of moving shock anchors.
    b.cyl('rod',(0,0,0),5,1000,k=18)
    b.cyl('ram',(0,0,0),10.4,1000,k=22)

def surround(car):
    fixed=Model()
    towers(fixed)
    cowl(fixed)
    front(fixed)
    bonnet(fixed,car)
    return fixed.meshes
