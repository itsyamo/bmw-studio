"""Render the packed Blender file. Command line options follow --."""
from pathlib import Path
import sys
import bpy

args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
opts=dict(x.split('=',1) for x in args)
scene=bpy.context.scene
width=int(opts.get('width',1680))
height=int(opts.get('height',1180))
scene.render.resolution_x=width
scene.render.resolution_y=height
scene.cycles.samples=int(opts.get('samples',72))
scene.render.use_persistent_data=True
scene.render.image_settings.file_format='PNG'
# Omit local scene paths from the public image metadata.
scene.render.use_stamp_filename=False
if 'exposure' in opts:scene.view_settings.exposure=float(opts['exposure'])
if opts.get('gpu','1')=='1':
    pref=bpy.context.preferences.addons['cycles'].preferences
    for mode in ['OPTIX','CUDA','HIP','METAL','ONEAPI']:
        try:
            pref.compute_device_type=mode
            pref.get_devices()
        except (TypeError,RuntimeError):continue
        if any(q.type==mode for q in pref.devices):
            for q in pref.devices:q.use=q.type==mode
            scene.cycles.device='GPU'
            print('Using',mode,flush=True)
            break
out=Path(opts.get('out',str(Path(bpy.data.filepath).parent/'review')))
out.mkdir(parents=True,exist_ok=True)
for shot in opts.get('shots','Inlet,Exhaust').split(','):
    scene.camera=bpy.data.objects['Camera · '+shot]
    scene.render.filepath=str(out/('S54-'+shot.lower()+'.png'))
    bpy.ops.render.render(write_still=True)
