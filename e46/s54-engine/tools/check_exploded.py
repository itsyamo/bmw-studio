"""Check the final, 100% diagram layouts at zero crank angle.
Unchanged relative poses were checked in the assembled model. The diagram
slider is a visual interpolation. Use the teardown for real release paths.
"""
from argparse import ArgumentParser
import json
from pathlib import Path
import subprocess
import numpy as np
from check_passages import meshes,Asset
from check import aabb_pairs,EPS

ROOT=Path(__file__).resolve().parents[1]
OFFSETS=r"""import {deploy} from './explosion.js';
import fs from 'node:fs';
const data=JSON.parse(fs.readFileSync(0,'utf8'));
class Vector {
  set(x,y,z){this.x=x;this.y=y;this.z=z;return this;}
  multiplyScalar(t){return this.set(t*this.x,t*this.y,t*this.z);}
}
const w={order:data.map(data=>({data,shift:new Vector()}))};
function pose(group){
  deploy(w,1,group);
  return Object.fromEntries(w.order.map(({data,shift:v})=>[data.part_id,[v.x*1000,v.y*1000,v.z*1000]]));
}
process.stdout.write(JSON.stringify([pose('individual'),pose('')]));
"""


def examine(a):
    parts=meshes(a)
    src=json.dumps([p['extras'] for p in a.parts.values()])
    local,whole=json.loads(subprocess.check_output(
        ['node','--input-type=module','-e',OFFSETS],input=src.encode(),cwd=ROOT))
    for name,mapping in (('groups',local),('overview',whole)):
        keys=list(mapping)
        assert set(keys)==set(a.parts)
        bounds=[parts(k).translate(tuple(mapping[k])).bounding_box() for k in keys]
        violations=[]
        for i,j in aabb_pairs(bounds):
            k,h=keys[i],keys[j]
            if name=='groups' and k[:3]!=h[:3]:continue
            delta=np.subtract(mapping[k],mapping[h])
            if np.linalg.norm(delta)<1e-7:continue
            volume=(parts(k).translate(tuple(delta))^parts(h)).volume()
            if volume>EPS:violations.append((k,h,volume))
        print(a.path.name,name,len(violations),'new crossings')
        assert not violations,violations[:12]


if __name__=='__main__':
    ap=ArgumentParser()
    ap.add_argument('models',type=Path,nargs='+')
    for file in ap.parse_args().models:examine(Asset(file))
