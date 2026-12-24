"""Verify that the stored clip hits the tested poses, including cam offsets.

The numerical sweep runs on double precision source solids. Check all of its
target transforms against the actual serialized animation at the test grid.
Cubic tangents between circular keys get an independent test in glb_audit.py.
"""
import argparse
import os
from pathlib import Path
import sys
import numpy as np
from scipy.spatial.transform import Rotation
from glb_audit import Asset

ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'model'))
PHASES=((130,83),(70,128),(70,83),(130,128))


def compare(a,asm):
    from motion import transform
    data={}
    clip=a.g['animations'][0]
    for ch in clip['channels']:
        node=a.nodes[ch['target']['node']]
        k=node['name']
        prop=ch['target']['path']
        s=clip['samplers'][ch['sampler']]
        times=a.acc(s['input']).ravel().astype(float)
        poses=a.acc(s['output']).astype(float)
        if s.get('interpolation')=='CUBICSPLINE':
            a.circular(k,times,poses)
            poses=poses[1::3]
        if prop=='translation':poses*=1000
        assert len(times)==len(poses)
        degree=np.rint(times*120).astype(int)
        assert np.max(abs(times*120-degree))<.00005
        assert np.all(np.diff(degree)>0)
        data.setdefault(k,{})[prop]=(degree,poses)

    assert set(a.parts)==set(asm.parts)
    peak=np.zeros(3)
    samples=0
    checks=0
    for k,node in a.parts.items():
        q=asm.parts[k]
        if not q.motion:continue
        raw=node['extras']['motion']
        side=raw.get('side')
        if side:assert side in ('intake','exhaust')
        timesteps=np.arange(0,721,5)
        for phase in (PHASES if side else PHASES[:1]):
            offset=130-phase[0] if side=='intake' else phase[1]-83 if side else 0
            degrees=(timesteps+offset)%720 if offset else timesteps
            channels=data.get(k,{})
            def read(name):
                if name not in channels:
                    return np.tile(np.asarray(node[name])*(1000 if name=='translation' else 1),(len(degrees),1))
                grid,values=channels[name]
                idx=np.searchsorted(grid,degrees)
                assert np.array_equal(grid[idx],degrees),(k,name)
                return values[idx]
            p,r,s=map(read,['translation','rotation','scale'])
            if raw.get('travel'):p[:,0]=node['translation'][0]*1000+offset*raw['travel']/2
            expected=np.array([np.hstack(transform(q,float(t),phase)) for t in timesteps])
            target=Rotation.from_euler('xyz',expected[:,3:6],degrees=True)
            err=(target.inv()*Rotation.from_quat(r)).magnitude()
            measured=np.array([np.max(np.linalg.norm(p-expected[:,:3],axis=1)),np.max(np.degrees(err)),np.max(abs(s-expected[:,6:]))])
            assert np.all(measured<[.00010,.00002,.000001]),(k,phase,measured)
            peak=np.maximum(peak,measured)
            samples+=len(degrees)
        checks+=1
    print(f'{a.path.name} · {checks} moving nodes, {samples:,} pose checks (shared when independent of cam spread)')
    print('Peak difference in mm, degrees and scale',peak)
    print('Circular translation, peak error between sample points in mm',a.orbit_error)


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('path',type=Path)
    args=parser.parse_args()
    os.environ['S54_DETAIL']='full' if 'full' in args.path.name else 'web'
    from build import assemble
    model=Asset(args.path)
    compare(model,assemble(model.nodes[0]['extras']['stage']))
