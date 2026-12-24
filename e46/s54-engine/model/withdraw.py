"""Export engine solids and synchronized extraction paths in mm to the
continuous separating-axis tester. The inputs are always local files.
The nominal meshes used here have not been rounded to float32 by glTF.
"""
from argparse import ArgumentParser
from struct import pack
from pathlib import Path
from time import perf_counter
import numpy as np
from check import ROOT,assemble,placed
from sequence import Program
from collections import Counter
from math import floor


def travel_samples(event):
    """Relative translations, rotations and explicit flexible movement."""
    origin,attitude,scale=event.begin
    keys=event.samples
    if event.part.name=='BLK_block':return [],'fixed'
    if len(keys)<2 or any(not np.allclose(s,scale) for _,_,_,s in keys):return [],'flex'
    result=[]
    angular=False
    for t,p,r,s in keys:
        delta=r-attitude
        if np.linalg.norm(delta)>1e-6:angular=True
        if np.linalg.norm(delta[1:])>1e-6:raise ValueError(event.part.name+' does not rotate about X')
        result.append((t,*(p-origin),np.deg2rad(delta[0])))
    return result,'angular' if angular else 'linear'


def generate(asm,path):
    prog=Program(asm.finish())
    start=perf_counter()
    ranks={v:i for i,v in enumerate(sorted(prog.steps))}
    since=Counter()
    flags=Counter()
    chunks=0
    def write(s,f):
        b=s.encode('utf8')
        f.write(pack('<i',len(b)))
        f.write(b)
    with path.open('wb') as f:
        f.write(pack('<ii',3,sum(len(x) for x in prog.steps.values())))
        for at in sorted(prog.steps):
            for event in prog.steps[at]:
                part=event.part
                pos,rot,scale=event.begin
                q=part.mesh if tuple(scale)==(1,1,1) else part.mesh.scale(tuple(scale))
                m=placed(q,pos,rot).to_mesh64()
                vertices=m.vert_properties[:,:3]
                tris=m.tri_verts
                samples,flag=travel_samples(event)
                flags[flag]+=1
                for s in [part.name,event.host,part.family,flag]:write(s,f)
                f.write(pack('<iiiddiii',since[part.name],ranks[at],floor(at),at,part.order,
                             len(samples),len(vertices),len(tris)))
                since[part.name]=ranks[at]+1
                f.write(pack('<ddd',*pos))
                f.write(np.asarray(samples,dtype='<f8').tobytes())
                f.write(np.asarray(vertices,dtype='<f8').tobytes())
                f.write(np.asarray(tris,dtype='<i4').tobytes())
                chunks+=len(tris)
    assert set(since)==set(asm.parts)
    print(f'{len(since)} parts in {len(ranks)} simultaneous releases, {chunks:,} faces, {perf_counter()-start:.1f}s',flush=True)
    print(dict(flags))
    return flags


if __name__=='__main__':
    ap=ArgumentParser()
    ap.add_argument('--stage',type=int,default=7)
    ap.add_argument('--output',type=Path,default=ROOT/'work'/'paths.bin')
    opts=ap.parse_args()
    opts.output.parent.mkdir(exist_ok=True,parents=True)
    generate(assemble(opts.stage),opts.output)
