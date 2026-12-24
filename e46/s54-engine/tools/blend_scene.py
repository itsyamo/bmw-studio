"""Studio rig and physical materials for the native Blender assembly."""
from math import radians, tan
from pathlib import Path
from mathutils import Vector
import bpy
import numpy as np

ROOT=Path(__file__).resolve().parents[1]
STUDIO='Studio lights and cameras'
SHOTS={
    'Inlet': ((-.72,-1,.58),84),
    'Exhaust': ((.79,1,.62),83),
    'Nose': ((-1,.32,.32),73),
    'Top': ((0,-.43,1),94),
    'Flywheel': ((1,-.51,.48),86)
}

# Texture period in millimetres, bump height in micrometres and
# roughness excursion. A casting and a ground bearing are never given
# the same microstructure, even at a distance.
SURFACES={
    'iron':(.87,84,.075), 'head':(.62,42,.075), 'cast':(.72,62,.09),
    'shield':(.4,31,.09), 'hot':(.32,7,.045), 'machined':(.14,2,.03),
    'zinc':(.29,9,.035), 'steel':(.42,11,.05), 'stainless':(.28,6,.04),
    'blackbolt':(.34,8,.035), 'cover':(.37,25,.055), 'powder':(.48,42,.085),
    'rubber':(.38,15,.045), 'hose':(.47,23,.058), 'wire':(.31,9,.04),
    'plastic':(.3,13,.04), 'gasket':(.26,11,.04), 'friction':(.83,59,.1),
    'filter':(.56,32,.09), 'skirt':(.38,9,.055), 'substrate':(.8,21,.15)
}


def connect(tree,source,s,target,t):
    tree.links.new(source.outputs[s],target.inputs[t])


def node(tree,typename,x,y,label=''):
    n=tree.nodes.new(typename)
    n.location=(x,y)
    n.label=label
    return n


def finish(source):
    key=source['name']
    pbr=source['pbrMetallicRoughness']
    col=pbr['baseColorFactor']
    rough=pbr['roughnessFactor']
    metal=pbr['metallicFactor']
    casting=key in ('iron','head','cast','shield')
    polymers=key in ('plastic','rubber','wire','hose','cover','powder')
    if casting:metal=.73 if key=='iron' else .81
    if polymers:rough+=.045
    m=bpy.data.materials.new(key)
    m['description']=source['extras']['description']
    m.diffuse_color=col
    m.roughness=rough
    m.metallic=metal
    m.use_nodes=True
    g=m.node_tree
    bs=g.nodes.get('Principled BSDF')
    bs.location=(360,120)
    g.nodes.get('Material Output').location=(720,140)
    bs.inputs['Base Color'].default_value=col
    bs.inputs['Metallic'].default_value=metal
    bs.inputs['Roughness'].default_value=rough
    if key in ('journal','machined','piston','steel','stainless','bronze'):
        bs.inputs['Anisotropic'].default_value=.31 if key=='journal' else .15
    if key in ('plastic','wire','red','yellow','trumpet','green','nylon'):
        bs.inputs['Coat Weight'].default_value=.105
        bs.inputs['Coat Roughness'].default_value=.31
    if polymers:
        bs.inputs['Specular IOR Level'].default_value=.31
        bs.inputs['Coat Weight'].default_value=.012
    if key in ('enamelred','enamelsilver','darkblue','lightblue'):
        bs.inputs['Coat Weight'].default_value=.38
        bs.inputs['Coat Roughness'].default_value=.22
    if key not in SURFACES:return m
    period,microns,span=SURFACES[key]
    microns=round(microns*(2.15 if casting else 1.86 if polymers else 1.),1)
    coord=node(g,'ShaderNodeTexCoord',-860,-40,'Part coordinates · metres')
    grains=node(g,'ShaderNodeTexNoise',-600,60,'Surface grain · %g mm'%period)
    grains.inputs['Scale'].default_value=1000/period
    grains.inputs['Detail'].default_value=3
    grains.inputs['Roughness'].default_value=.59
    connect(g,coord,'Object',grains,'Vector')
    ramp=node(g,'ShaderNodeMapRange',-272,170,'Gloss variation')
    ramp.inputs['From Min'].default_value=.24
    ramp.inputs['From Max'].default_value=.76
    ramp.inputs['To Min'].default_value=rough-span
    ramp.inputs['To Max'].default_value=rough+span
    connect(g,grains,'Fac',ramp,'Value')
    connect(g,ramp,0,bs,'Roughness')
    bump=node(g,'ShaderNodeBump',-60,-144,'Relief · %g µm'%microns)
    bump.inputs['Strength'].default_value=.9 if casting else .88 if polymers else .64
    bump.inputs['Distance'].default_value=microns/1e6
    connect(g,grains,'Fac',bump,'Height')
    # Fine grain fades below pixel size at typical viewing distances.
    # Keep a second scale for sand mould texture and injection moulding.
    # This follows local part coordinates throughout the animations.
    if casting or polymers or key=='hot':
        period=4.7 if casting else 3.4 if polymers else 6.3
        texture=node(g,'ShaderNodeTexNoise',-600,-390,'Surface texture · %g mm'%period)
        texture.inputs['Scale'].default_value=1000/period
        texture.inputs['Detail'].default_value=4
        texture.inputs['Roughness'].default_value=.62
        connect(g,coord,'Object',texture,'Vector')
        relief=node(g,'ShaderNodeBump',-300,-415,'Longer surface relief')
        relief.inputs['Strength'].default_value=.82
        relief.inputs['Distance'].default_value=(89 if casting else 21 if polymers else 13)/1e6
        connect(g,texture,'Fac',relief,'Height')
        connect(g,relief,'Normal',bump,'Normal')
    connect(g,bump,'Normal',bs,'Normal')
    return m


def rig(scene):
    coll=bpy.data.collections.new(STUDIO)
    scene.collection.children.link(coll)
    def add_object(name,model):
        o=bpy.data.objects.new(name,model)
        coll.objects.link(o)
        o.hide_select=True
        return o
    world=bpy.data.worlds.new('Softbox reflections')
    scene.world=world
    world.use_nodes=True
    tree=world.node_tree
    light=tree.nodes.get('Background')
    light.inputs['Strength'].default_value=.22
    env=node(tree,'ShaderNodeTexEnvironment',-390,130,'Greg Zaal · Studio Small 02 · CC0')
    env.image=bpy.data.images.load(str(ROOT.parents[1]/'lighting'/'studio.hdr'))
    env.image.pack()
    connect(tree,env,'Color',light,'Color')
    origin=Vector((.163,-.084,.12))
    for name,loc,power,w,h,color in [
            ('Inlet softbox',(-.88,-1.53,1.66),62,1.2,.51,(1,.938,.86)),
            ('Fan fill',(-1.63,.37,.8),28,.44,1.72,(.80,.90,1.)),
            ('Rear strip',(1.02,1.13,1.46),104,1.9,.18,(.74,.865,1.)),
            ('Crown',( .82,-.27,2.01),22,.72,1.15,(1,.96,.91))]:
        data=bpy.data.lights.new(name,'AREA')
        data.energy=power
        data.shape='RECTANGLE'
        data.size=w
        data.size_y=h
        data.color=color
        ob=add_object(name,data)
        ob.location=loc
        ob.rotation_euler=(origin-ob.location).to_track_quat('-Z','Y').to_euler()
    mesh=bpy.data.meshes.new('Studio floor')
    depth=-.286
    mesh.from_pydata([(-50,-50,depth),(50,-50,depth),(50,50,depth),(-50,50,depth)],[],[(0,1,2,3)])
    floor=add_object('Graphite sweep',mesh)
    m=finish({'name':'Backdrop','pbrMetallicRoughness':dict(baseColorFactor=(.009,.012,.017,1),
              metallicFactor=.03,roughnessFactor=.51),'extras':{'description':'charcoal sweep'}})
    mesh.materials.append(m)
    # Reference geometry and lighting stay out of the working viewport.
    floor.display_type='WIRE'
    cameras={}
    for shot,(direction,lens) in SHOTS.items():
        data=bpy.data.cameras.new('S54 · '+shot)
        data.lens=lens
        data.clip_start=.01
        data.clip_end=80
        data.display_size=.059
        cam=add_object('Camera · '+shot,data)
        cameras[shot]=cam
    return cameras


def frame(scene,cam,cloud,direction,margin=1.13):
    # Solve the perspective frustum against the real model, including
    # the wiring. This composition is independent of the display aspect.
    axis=Vector(direction).normalized()
    attitude=(-axis).to_track_quat('-Z','Y')
    proj=np.asarray(attitude.to_matrix())
    p=cloud @ proj
    focus=np.mean(np.asarray([p.min(0),p.max(0)]),axis=0)
    tan_x=tan(cam.data.angle_x/2)
    tan_y=tan_x*scene.render.resolution_y/scene.render.resolution_x
    for _ in range(5):
        d=p-focus
        depth=max(np.max(abs(d[:,0])*margin/tan_x+d[:,2]),
                  np.max(abs(d[:,1])*margin/tan_y+d[:,2]))
        screen=d[:,:2]/(depth-d[:,2:3])
        focus[:2]+=depth*(screen.min(0)+screen.max(0))*.5
    cam.rotation_euler=attitude.to_euler()
    cam.location=Vector(proj@focus)+axis*depth
    cam.data.dof.focus_distance=depth
    return cam


def settings(scene,width=1680,height=1180):
    scene.render.engine='CYCLES'
    scene.render.resolution_percentage=100
    scene.render.resolution_x=width
    scene.render.resolution_y=height
    scene.render.fps=24
    scene.render.image_settings.file_format='PNG'
    scene.render.image_settings.color_mode='RGB'
    scene.render.image_settings.color_depth='8'
    scene.cycles.samples=72
    scene.cycles.max_bounces=7
    scene.cycles.diffuse_bounces=3
    scene.cycles.glossy_bounces=4
    scene.cycles.use_denoising=True
    scene.cycles.use_adaptive_sampling=True
    scene.cycles.adaptive_threshold=.012
    scene.view_settings.view_transform='AgX'
    scene.view_settings.look='AgX - Medium High Contrast'
    scene.view_settings.exposure=-.36
    scene.unit_settings.system='METRIC'
    scene.unit_settings.length_unit='MILLIMETERS'
