"""Exercise Blender's glTF importer in an empty scene, or check the saved .blend.

blender -b --factory-startup --python-exit-code 1 -P tools/check_import.py -- assets/S54_realtime.glb
blender -b S54_engine.blend --python-exit-code 1 -P tools/check_import.py -- assets/S54_full.glb native
"""
import ast
import json
from pathlib import Path
import struct
import sys
import math

import bpy

args=sys.argv[sys.argv.index('--')+1:]
path=Path(args[0]).resolve()
native='native' in args
with path.open('rb') as f:
    _,_,_,size,_=struct.unpack('<4s4I',f.read(20))
    model=json.loads(f.read(size))
nodes=model['nodes']
if not native:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    result=bpy.ops.import_scene.gltf(filepath=str(path))
    assert result=={'FINISHED'},result
scene=bpy.context.scene
scene.frame_set(1 if native else 0)
assert scene.unit_settings.scale_length==1
objects=scene.objects
parents={nodes[j]['name']:n['name'] for n in nodes for j in n.get('children',[])}
worst_error=0
total=0
drawn=0
matrix_error=0


def same(have,want):
    if isinstance(want,(dict,list)) and isinstance(have,str):
        # Blender stores lists of strings and complex records as text.
        try:have=json.loads(have)
        except ValueError:have=ast.literal_eval(have)
    if isinstance(want,list):
        return len(have)==len(want) and all(same(x,y) for x,y in zip(have,want))
    if isinstance(want,dict):
        return set(have.keys())==set(want) and all(same(have[k],v) for k,v in want.items())
    if isinstance(want,float):
        return math.isclose(have,want,abs_tol=2e-6,rel_tol=1e-6)
    return have==want


for n in nodes:
    name=n['name']
    ob=objects[name]
    assert (ob.parent.name if ob.parent else None)==parents.get(name),name
    if 'mesh' not in n:continue
    total+=1
    assert ob.type=='MESH'
    count=sum(model['accessors'][prim['indices']]['count']//3
              for prim in model['meshes'][n['mesh']]['primitives'])
    assert len(ob.data.polygons)==count,name
    drawn+=count
    for k,v in n['extras'].items():
        assert k in ob and same(ob[k],v),(name,k,str(ob.get(k))[:250],str(v)[:250])
    where=ob.matrix_world.translation
    worst_error=max(worst_error,math.dist(where,n['translation'])*1000)
    # Blender imports the Y-up conversion of glTF meshes into Z-up local
    # space as (x, -z, y). Compare the transformed axes in world space.
    from mathutils import Matrix,Quaternion
    x,y,z,w=n['rotation']
    ref=Quaternion((w,x,y,z)).to_matrix() @ Matrix.Diagonal(n['scale'])
    if not native:ref=ref @ Matrix.Rotation(-math.pi/2,3,'X')
    error=max(max(map(abs,row)) for row in (ref-ob.matrix_world.to_3x3()))
    matrix_error=max(matrix_error,error)
assert worst_error<.001,worst_error
assert matrix_error<1e-5,matrix_error
print('%s %s: %d parts, %d triangles. All hierarchy links and part extras checked.'%
      ('Native' if native else 'Imported',path.name,total,drawn))
print('Peak pivot deviation %.8f mm. Peak basis difference %.8f.'%(worst_error,matrix_error))
if native:
    assert all(obj.data and obj.data.materials for obj in objects if obj.type=='MESH')
    assert any(i.packed_file for i in bpy.data.images)
    assert scene.frame_end==2185
    for frame,z in [(1,184.5),(37,93.5),(73,184.5),(109,93.5),(145,184.5),(169,184.5)]:
        scene.frame_set(frame)
        piston=objects['ROT_piston_c1']
        assert abs(1000*piston.matrix_world.translation.z-z)<.001,(frame,piston.matrix_world.translation.z)
    # A bolt seated in the clutch must not drift into the wall of its hole
    # as the assembly turns between keys. Test fractional frames as well.
    high=0
    for name in ('REA_pressurebolt_1','ROT_wheelbolt_1','COL_fanscrew_3','VAN_sleevebolt_intake_1'):
        setup=next(q for q in nodes if q['name']==name)
        cfg=setup['extras']['motion']
        _,y,z=cfg.get('pivot',(0,0,0))
        x0,y0,z0=[1000*t for t in setup['translation']]
        ratio=cfg.get('ratio',.5 if cfg['kind']=='cam' else 1)
        for f,s in [(1,.5),(17,.25),(81,.75),(124,.5),(144,.25)]:
            theta=math.radians(5*(f+s-1)*ratio)
            si,co=math.sin(theta),math.cos(theta)
            scene.frame_set(f,subframe=s)
            now=objects[name].matrix_world.translation
            ref=(x0,y+(y0-y)*co-(z0-z)*si,z+(z0-z)*co+(y0-y)*si)
            err=math.dist([n*1000 for n in now],ref)
            high=max(high,err)
            assert err<.001,(name,f,s,err)
    print('Native orbit deviation at subframes %.8f mm.'%high)
    scene.frame_set(2185)
    for n in nodes:
        if 'mesh' in n:
            assert bool(max(objects[n['name']].scale)>.0001)==(n['name']=='BLK_block'),n['name']
    print('TDC and BDC correct, bare block at the final frame.')
