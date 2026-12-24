"""Connectivity checks on the delivered meshes. Not fluid or pressure analysis.

Temporarily plug only known openings, subtract the part from a fixture and
identify enclosed voids by signed volume. A separate outside-air leak changes
the number of voids. Small gauge cubes verify which ports share a region.
Plug sizes are inspection tooling, not manufacturing dimensions or capacities.
"""
from pathlib import Path
from argparse import ArgumentParser
import sys
from scipy.spatial.transform import Rotation
from glb_audit import Asset
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'model'))
from induction import BELL
from exhaust import BANKS, KEYS, probe_positions, Z0, FACE
from interfaces import *


def jackets(z):
    return [box((14,8,4),(x,y,z),r=3.25) for x,y in JACKET]


def head_water():
    endcap=[cyl(14.,4,(519,26,242),'x',n=48),cyl(15,4,(519,-29,242),'x',n=48)]
    gallery=[cyl(13.8,5,(x-16.4,96.4,235.3),'y',n=32) for x in [45.5,136.5,227.5,318.5]]
    head=jackets(BASE+1)+endcap+gallery+[cyl(12.5,4,(x,y+1,z),'y',n=32) for x,y,z in OUTLETS]
    return head


def block_water():
    return jackets(E.deck-1)+[cyl(23.5,7,(182,74,149),'y',48),cyl(8.5,6,(364,75,118),'y',24)]


def head_gas(c):
    x=XS[c-1]
    seals=[cyl(43.5,5,(x,0,BASE+1),n=64),cyl(6.7,11,(x,0,BASE+24),n=24)]
    for side in VALVE_SIDES:
        axis=valve_dir(side)
        s=VALVE_SIDES[side]
        for hand in [-1,1]:
            pos=v(seat(c,side,hand))+v(axis)*47
            seals.append(along(cyl(6.1,6,n=20),axis,pos))
        rx,rz=PORT_SIZE[side]
        seals.append(ellipse(rx+1.7,rz+1.7,5,(x,s*109,PORT_Z[side])))
    return seals


def water():
    p=[
            cyl(23,13,(-37,-134,230),'x',n=44),
            cyl(11,11,(468,-134,230),'x',n=32),
            cyl(7.12,9,(-9.,-158.,230.),'y',n=24),
            *[cyl(12.22,10,(x,y-4,z),'y',n=32) for x,y,z in OUTLETS]]
    return p


def air():
    return [
            *[cyl(27.1,10,(x,-259,BELL),'y',n=32) for x in XS],
            cyl(56,12,(210,-497,248),'y',n=52), cyl(10.18,12,(219,-334,140)),
            cyl(8.4,9,(357,-310,378)),cyl(6.4,7,(311,-331,143)),cyl(4.12,7,(138.6,-486,290),'y')]


def all_gas():
    return [p for c in range(1,7) for p in head_gas(c)]+[cyl(5.34,7,(-32,107,313),'y',n=18)]


def discharge(x):
    return [cyl(WATER_FEED_R+1,4,(x,s*WATER_FEED_Y,WATER_FEED_Z),'x',n=28) for s in (-1,1)]


def pumpcap():
    return discharge(-56)+[cyl(43.45,4,(-126,0,157),'x',n=48)]


def exhaust(bank):
    g=BANKS[bank]
    x=XS[3*bank-3:3*bank]
    caps=[ellipse(22.1,16.48,8,(i,FACE+1.75,Z0)) for i in x]
    caps.append(cyl(28.86,7,g['tail'][-1],'x',40))
    check=[(i,130,Z0) for i in x]+[v(g['tail'][-1])-[14,0,0]]
    for kind,p,d in probe_positions(bank):
        radius=7.1 if kind=='temperature' else 10.24
        caps.append(along(cyl(radius,8,n=24),d,p+unit(d)*38.61))
        check.append(p+unit(d)*29)
    return caps,check


def meshes(asset):
    cache={}
    def get(key):
        if key not in cache:
            q=asset.parts[key]
            p,t=asset.geometry(q['mesh'])
            p=Rotation.from_quat(q['rotation']).apply(p*v(q['scale']))+v(q['translation'])*1000
            mesh=M(mf.Mesh64(p.copy(),t.astype('uint64')))
            if mesh.status()!=mf.Error.NoError:raise ValueError(key)
            cache[key]=mesh
        return cache[key]
    return get


def cavities(body,caps,minimum=10000):
    core=box((2000,2000,2000))-union(body,*caps)
    return [shape for shape in core.decompose() if minimum<shape.volume()<7e9]


def test(asset):
    get=meshes(asset)
    voids={}
    def probe(name,key,caps,points,index=0,count=1):
        pockets=cavities(get(key),caps)
        assert len(pockets)==count,(name,'voids',len(pockets),count)
        region=sorted(pockets,key=lambda m:m.bounding_box()[1])[index]
        for c in points:
            cube=box((1,1,1),c)
            reached=(region^cube).volume()
            assert reached>.99999,(name,c,reached)
        voids[name]=region
        print('%-24s %2d gauges   closed'%(name,len(points)))
    for bank in (1,2):
        probe('Catalyst bank '+str(bank),KEYS[bank],*exhaust(bank))
    probe('Plenum','INT_collector',air(),
        [(x,-272,BELL) for x in XS]+[(210,-484,248),(219,-334,152),
        (357,-310,370),(311,-331,149),(138.6,-478,290)])
    probe('Return rail','COL_return',water(),
        [(-23,-134,230),(457,-134,230),(-9,-150,230)]+[(x,y-10,z) for x,y,z in OUTLETS])
    probe('Head water jacket','HED_head',head_water(),
        [(x,y,BASE+5) for x,y in JACKET]+[(x,y+8,z) for x,y,z in OUTLETS])
    # Each port enters a chamber. With the seats open the secondary
    # air gallery connects the six exhaust branches.
    probe('Ports and secondary air','HED_head',all_gas(),
        [(x,0,BASE+5) for x in XS]+[(x,s*100,PORT_Z[side])
          for x in XS for side,s in VALVE_SIDES.items()]+[(-32,94,313)])
    for i,s in enumerate((-1,1)):
        probe('Block jacket '+('inlet' if i==0 else 'exhaust'),'BLK_block',
            block_water()+discharge(-54),[(x,y,E.deck-5) for x,y in JACKET if np.sign(y)==s]
            +[(-49,s*WATER_FEED_Y,WATER_FEED_Z)],index=i,count=2)
    probe('Pump discharge','TIM_case',pumpcap(),
        [(-61,s*WATER_FEED_Y,WATER_FEED_Z) for s in (-1,1)]+[(-112,0,157)])
    # Verify the separate gaskets and both joint faces leave the feeds
    # open, not just the ends of the cavities inside each casting.
    for s,side in [(-1,'intake'),(1,'exhaust')]:
        pin=cyl(6.5,9,(-55,s*WATER_FEED_Y,WATER_FEED_Z),'x',24)
        for key in ('BLK_block','TIM_case','TIM_casegasket_'+side):
            assert (pin^get(key)).volume()<.00001,(side,key)
    for x,y in JACKET:
        test_pin=box((2,2,5),(x,y,E.deck))
        for key in ('BLK_block','HED_gasket','HED_head'):
            assert (test_pin^get(key)).volume()<.00001,(x,y,key)
    print('24 deck openings and two timing-cover feeds line up across the gaskets.')
    return voids


def export(cores,source,out):
    """A separate overlay, never counted as components of the engine."""
    from types import SimpleNamespace
    from export import GLB,MATERIALS
    mapping=[
        ('volute','Pump discharge','TIM_case','21bdd5'),
        ('inlet','Block jacket inlet','BLK_block','43bfef'),
        ('exhaust','Block jacket exhaust','BLK_block','1377d5'),
        ('head','Head water jacket','HED_head','48d8b1'),
        ('return','Return rail','COL_return','96d964'),
        ('plenum','Plenum','INT_collector','51baf7'),
        ('ports','Ports and secondary air','HED_head','ea8956'),
        ('bank1','Catalyst bank 1',KEYS[1],'ef6935'),
        ('bank2','Catalyst bank 2',KEYS[2],'fcb445')]
    assert set(cores)=={item[1] for item in mapping}
    g=GLB(SimpleNamespace(parts=cores))
    root=g.node('S54_PASSAGES',rotation=[-sqrt(.5),0,0,sqrt(.5)],extras=dict(
        source=source.name,description='Capped regions of the bare casting meshes. No flow or capacity model.'))
    for key,title,host,tint in mapping:
        name='Region_'+key
        MATERIALS[name]=(tint,.22,.28,title)
        q=SimpleNamespace(name=name,family=name,paint='',material=name,mesh=cores[title])
        g.node(name,root,mesh=g.mesh(q),extras=dict(code=key,host=host,title=title))
    g.save(out)


if __name__=='__main__':
    ap=ArgumentParser()
    ap.add_argument('model',nargs='+',type=Path)
    ap.add_argument('--export',type=Path,help='Write web overlay from the first model')
    args=ap.parse_args()
    for i,glb in enumerate(args.model):
        print(glb)
        cores=test(Asset(glb))
        if not i and args.export:export(cores,glb,args.export)
