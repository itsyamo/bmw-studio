"""Build a single editable Z-up assembly from the exported part masters.
Run in Blender background mode. No plug-ins, scripts or drivers are needed
to edit or play the saved file. The source GLBs remain independent.
"""
from pathlib import Path
import sys, json, gc, time, math
import bpy
from mathutils import Quaternion,Vector
import numpy as np
sys.path.insert(0,str(Path(__file__).resolve().parent))
from glb_audit import Asset
from blend_scene import ROOT, SHOTS, settings, rig, frame, finish

START=time.monotonic()
FPS=24
RELEASE=169


def log(*args):
    print('%5.1fs'%(time.monotonic()-START),*args,flush=True)


def mesh_data(a,index,materials):
    master=a.g['meshes'][index]
    prim=master['primitives']
    attr=prim[0]['attributes']
    p=a.acc(attr['POSITION'])
    n=a.acc(attr['NORMAL'])
    # Preserve sharp, split normals as per-loop data while sharing every
    # coincident position on the solid. This leaves no open shading seams.
    _,keep,remap=np.unique(p.view('V12').ravel(),return_index=True,return_inverse=True)
    corners=np.concatenate([a.acc(part['indices']).ravel() for part in prim])
    nv=len(keep)
    nf=len(corners)//3
    m=bpy.data.meshes.new(master['name'])
    m.vertices.add(nv)
    m.vertices.foreach_set('co',p[keep].ravel())
    m.loops.add(len(corners))
    m.loops.foreach_set('vertex_index',remap.ravel()[corners].astype('i4'))
    m.polygons.add(nf)
    m.polygons.foreach_set('loop_start',np.arange(0,len(corners),3,dtype='i4'))
    m.polygons.foreach_set('use_smooth',np.ones(nf,dtype=bool))
    for part in prim:m.materials.append(materials[part['material']])
    labels=np.concatenate([np.full(len(a.acc(q['indices']))//3,i,dtype='i4') for i,q in enumerate(prim)])
    m.polygons.foreach_set('material_index',labels)
    m.update(calc_edges=True)
    if m.validate(verbose=False,clean_customdata=False):
        raise ValueError('Blender changed the mesh for '+master['name'])
    m.normals_split_custom_set(n[corners].tolist())
    return m,p[keep]


def annotate(ob,extras):
    for key,value in extras.items():
        if isinstance(value,(float,str,int,bool)):
            ob[key]=value
        elif value and isinstance(value,list) and all(isinstance(x,(int,float)) for x in value):
            ob[key]=list(map(float,value))
        else:
            ob[key]=json.dumps(value,separators=(',',':'),ensure_ascii=False)


def workspace(scene,cam,root):
    # A useful default framed view in the modeler's Layout workspace.
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type=='VIEW_3D':
                space=area.spaces.active
                space.region_3d.view_location=Vector((.16,-.1,.105))
                space.region_3d.view_distance=1.84
                space.region_3d.view_rotation=cam.rotation_euler.to_quaternion()
                space.lens=54
                space.clip_start=.001
                space.clip_end=40
                space.overlay.show_extras=False
                space.overlay.show_floor=False
                space.overlay.show_axis_x=False
                space.overlay.show_axis_y=False
                space.overlay.show_relationship_lines=False
                space.shading.light='STUDIO'
                space.shading.color_type='MATERIAL'
                space.shading.show_cavity=True
                space.shading.cavity_type='WORLD'
            if area.type=='OUTLINER':area.spaces.active.show_restrict_column_render=True
    bpy.context.view_layer.objects.active=root


def build(a,scene):
    materials=[finish(m) for m in a.g['materials']]
    objects={}
    cache={}
    cloud=[]
    def add(i,parent,collection):
        n=a.nodes[i]
        k=n['name']
        if 'mesh' not in n:
            folder=bpy.data.collections.new(k if parent is None else k+' · '+n['extras']['display_name']
                if parent.name=='S54_ROOT' else k)
            collection.children.link(folder)
            collection=folder
            data=None
        else:
            mid=n['mesh']
            if mid not in cache:cache[mid]=mesh_data(a,mid,materials)
            data,p=cache[mid]
        ob=bpy.data.objects.new(k,data)
        assert ob.name==k,(k,ob.name)
        objects[i]=ob
        collection.objects.link(ob)
        ob.parent=parent
        ob.rotation_mode='QUATERNION'
        if data is not None:
            ob.location=n['translation']
            x,y,z,w=n['rotation']
            rot=Quaternion((w,x,y,z))
            ob.rotation_quaternion=rot
            ob.scale=n['scale']
            # Thin the framing point set only. The editable meshes keep
            # every vertex and every face.
            sample=p[::max(1,len(p)//900)]
            cloud.append(sample@np.asarray(rot.to_matrix().transposed())+n['translation']
                         if n['scale']==[1,1,1] else
                         (sample*n['scale'])@np.asarray(rot.to_matrix().transposed())+n['translation'])
        else:
            ob.empty_display_type='PLAIN_AXES'
            ob.empty_display_size=.018 if parent else .065
        annotate(ob,n.get('extras',{}))
        for c in n.get('children',[]):add(c,ob,collection)
    # glTF's root only changes Z-up source axes to glTF Y-up. In Blender
    # the native Z-up transform is identity, including the child pivots.
    add(0,None,scene.collection)
    log(len(objects),'objects,',len(cache),'welded mesh masters')
    pos=np.concatenate(cloud)
    del cache,cloud
    return objects,pos


def animate(a,scene,objects):
    mode=bpy.types.Keyframe.bl_rna.properties['interpolation'].enum_items
    linear,step=mode['LINEAR'].value,mode['CONSTANT'].value
    series={}
    tangents={}
    smooth=mode['BEZIER'].value
    for clip,start in zip(a.g['animations'],(1,RELEASE)):
        for c in clip['channels']:
            target=c['target']
            sample=clip['samplers'][c['sampler']]
            prop=target['path'];i=target['node']
            times=start+FPS*a.acc(sample['input']).ravel().astype(float)
            values=a.acc(sample['output'])
            interpolation=step if sample['interpolation']=='STEP' else linear
            if sample['interpolation']=='CUBICSPLINE':
                assert prop=='translation' and start==1
                # Convert per-second glTF derivatives into per-frame slopes.
                tangents[i,prop]=values[0::3].astype(float)/FPS
                assert np.array_equal(values[0::3],values[2::3])
                values=values[1::3]
                interpolation=smooth
            series.setdefault((i,prop),{})[start]=(times,values,interpolation)
    props=dict(translation='location',scale='scale',rotation='rotation_quaternion')
    curves=0
    for (i,prop),stages in series.items():
        ob=objects[i]
        if not ob.animation_data:
            ob.animation_data_create()
            action=bpy.data.actions.new('S54 · '+ob.name)
            ob.animation_data.action=action
        else:action=ob.animation_data.action
        # A one-second hold separates the independent clips. A chain
        # link need not return to its starting location after two turns.
        # Cut at the reset instead of tweening it through the crank gear.
        rest=np.asarray(a.nodes[i][prop])
        keys=[]
        if 1 in stages:
            t,val,kind=stages[1]
            kinds=np.full(len(t),kind,dtype='i4')
            kinds[-1]=step
            keys.append((t,val,kinds))
        if RELEASE not in stages or stages[RELEASE][0][0]>RELEASE+.0001:
            keys.append(([float(RELEASE)],rest.reshape(1,-1),[step]))
        if RELEASE in stages:
            t,val,kind=stages[RELEASE]
            keys.append((t,val,np.full(len(t),kind,dtype='i4')))
        t,val,kinds=[np.concatenate(col) for col in zip(*keys)]
        assert np.all(np.diff(t)>0),ob.name
        if prop=='rotation':
            val=val[:,[3,0,1,2]]
            sign=np.where(np.sum(val[1:]*val[:-1],axis=1)<0,-1,1)
            val[1:]*=np.cumprod(sign)[:,None]
        for j,u in enumerate(val.T):
            if np.ptp(u)<1e-9:continue
            f=action.fcurve_ensure_for_datablock(ob,props[prop],index=j)
            f.keyframe_points.add(len(t))
            f.keyframe_points.foreach_set('co',np.column_stack((t,u)).astype('f4').ravel())
            f.keyframe_points.foreach_set('interpolation',kinds.astype('i4'))
            if (i,prop) in tangents:
                slopes=tangents[i,prop][:,j]
                last=len(slopes)-1
                for index,slope in enumerate(slopes):
                    key=f.keyframe_points[index]
                    key.handle_left_type='FREE'
                    key.handle_right_type='FREE'
                    dx=(t[index]-t[index-1])/3 if index else 1/3
                    key.handle_left=(t[index]-dx,u[index]-dx*slope)
                    dx=(t[index+1]-t[index])/3 if index<last else 1/3
                    key.handle_right=(t[index]+dx,u[index]+dx*slope)
            f.update()
            curves+=1
    scene.frame_start=1
    scene.frame_end=RELEASE+84*FPS
    scene.timeline_markers.new('720° cycle',frame=1)
    scene.timeline_markers.new('End cycle',frame=145)
    for j,name in enumerate(a.nodes[0]['extras']['phases']):
        scene.timeline_markers.new('%02d · %s'%(j+1,name),frame=RELEASE+j*6*FPS)
    log(curves,'curves. End frame',scene.frame_end)


def main():
    args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
    options=dict(x.split('=',1) for x in args)
    src=ROOT/'assets'/options.get('src','S54_full.glb')
    target=Path(options.get('out',str(ROOT/'S54_engine.blend')))
    a=Asset(src)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene=bpy.context.scene
    scene.name='S54B32 · E46 M3'
    settings(scene)
    objects,cloud=build(a,scene)
    cameras=rig(scene)
    for shot,cam in cameras.items():frame(scene,cam,cloud,SHOTS[shot][0],1.145)
    scene.camera=cameras['Inlet']
    del cloud
    animate(a,scene,objects)
    bpy.context.view_layer.update()
    workspace(scene,scene.camera,objects[0])
    note=bpy.data.texts.new('START HERE')
    note.write('''S54B32    /    US E46 M3 · 6MT
All 1,891 mechanical nodes have part_id custom properties. Collections group
parts by system. Parent empties at the crank datum carry each subassembly.
Positive X points to the flywheel, positive Y to the exhaust and Z to the head.
The engine is one-to-one scale. Blender units are metres displayed in mm.

Frames 1–145 play the 720° cycle. Frame 169 starts the 14-stage teardown,
with a timeline marker every six seconds. Frame 2185 leaves the bare block.
Hold parts on the bench or inspect individual release moves in the web tool.
To change the shape of one instance alone, use Object > Relations > Make
Single User > Object & Data. Split normals are stored per face corner.
The studio collection can be disabled independently of the 15 groups.
Studio Small 02 by Greg Zaal / Poly Haven, CC0, is packed in this file.

This is a mesh reconstruction with provisional dimensions. Refer to the
dimension log, callout table and ACCEPTANCE.md before interpreting a fit.
''')
    for file in ('S54_parts.csv','S54_callouts.csv','S54_dimension_log.csv'):
        text=bpy.data.texts.new(file)
        text.write((ROOT/file).read_text(encoding='utf-8'))
    log('Validating transforms')
    for index in (1,73,145,RELEASE):
        scene.frame_set(index)
        if index in (1,RELEASE):
            for i,o in objects.items():
                if o.type!='MESH':continue
                assert (o.matrix_world.translation-Vector(a.nodes[i]['translation'])).length<.000002,(o.name,index)
                assert max(abs(o.scale[j]-a.nodes[i]['scale'][j]) for j in range(3))<1e-5,(o.name,index)
                x,y,z,w=a.nodes[i]['rotation']
                assert abs(o.rotation_quaternion.dot(Quaternion((w,x,y,z))))>.999998,(o.name,index)
    scene.frame_set(scene.frame_end)
    assert [o.name for o in objects.values() if o.type=='MESH' and max(o.scale)>.5]==['BLK_block']
    scene.frame_set(1)
    del a,objects
    gc.collect()
    # Keep the packed HDR portable. Clear the factory browser's fixed-width
    # directory buffer before replacing a machine-specific Documents folder.
    for image in bpy.data.images:
        if image.name=='studio.hdr':
            image.filepath_raw='//../../lighting/studio.hdr'
            for packed in image.packed_files:
                packed.filepath=image.filepath_raw
    for screen in bpy.data.screens:
        for area in screen.areas:
            for space in area.spaces:
                if space.type=='FILE_BROWSER' and space.params:
                    space.params.directory=b'/'*512
                    space.params.directory=b'//'
    log('Saving',target)
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(target),compress=True,relative_remap=False)
    log('Complete')


if __name__=='__main__':main()
