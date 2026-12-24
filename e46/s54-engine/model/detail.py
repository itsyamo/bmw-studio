"""Clean Boolean intersections once per master, before fit or export tests."""
import io
import os
import struct
import subprocess
from solids import WEB, ROOT, M, mf, np


def budget(q):
    # Do not decimate the bores, running and sliding fits, or cam envelope.
    key=q.name
    if key.startswith(('ROT_', 'BLK_block','TIM_case','BLK_maincap','HED_head',
        'HED_camshaft','HED_camcap','HED_flange','HED_guide','HED_seat',
        'HED_finger','HED_followershaft','HED_valve','HED_keeper',
        'OIL_pump','OIL_mainpickup','OIL_pickupseal','OIL_transfer',
        'EXH_header','EXH_gasket','EXH_airseal','EXH_airvalve','EXH_prelead',
        'EXH_temperature','EXH_preprobe','ELE_starterlug','ELE_harness','ELE_preplug')):
        return 0.
    if q.material in ('spring','rubber','gasket','wire','hose'):
        return .165
    return .216


def reduce_web(source):
    """Only collapse towards the inside of each original closed surface."""
    project=ROOT/'tools'/'reduce'
    dll=project/'bin/Release/net8.0/Reduce.dll'
    if not dll.exists() or any(p.stat().st_mtime>dll.stat().st_mtime
                               for p in project.glob('*.*') if p.is_file()):
        subprocess.run(['dotnet','build',str(project),'-c','Release','--nologo','-v:q'],
                       env={**os.environ,'DOTNET_CLI_TELEMETRY_OPTOUT':'1'},check=True)
    payload=io.BytesIO()
    payload.write(struct.pack('<i',len(source)))
    coords=[]
    for mesh,limit in source:
        raw=mesh.to_mesh64()
        p=raw.vert_properties[:,:3].copy()
        t=raw.tri_verts
        coords.append(p)
        payload.write(struct.pack('<ddiii',limit,.94,3,len(p),len(t)))
        payload.write(p.astype('<f8',copy=False).tobytes())
        payload.write(t.astype('<i4').tobytes())
    results=io.BytesIO(subprocess.check_output(['dotnet',str(dll)],input=payload.getvalue()))
    for p,(mesh,_) in zip(coords,source):
        n,=struct.unpack('<i',results.read(4))
        t=np.frombuffer(results.read(12*n),dtype='<i4').astype(np.uint64).reshape(-1,3)
        if n==mesh.num_tri():
            yield mesh
            continue
        simplified=M(mf.Mesh64(p,t))
        assert simplified.status()==mf.Error.NoError, simplified.status()
        yield simplified
    assert not results.read(1)


def prepare(engine):
    # Eliminate near-collinear fragments left along Boolean intersection
    # curves. The tolerance is in millimetres, close to the precision of
    # the float32 coordinates used by the public viewer.
    copies={}
    for part in engine.parts.values():
        source=part.mesh
        if source not in copies:
            # Coincident seating planes at the pump, transfer tube, return
            # rail and accessory casings must survive even sub-micron cleanup.
            preserve=part.name.startswith(('BLK_block','TIM_case','ACC_altcover','ACC_altrear','HED_head',
                'INT_mount','INT_support','COL_return','COL_outletseal','OIL_returnbolt',
                'OIL_transfer','OIL_pump','OIL_mainpickup','EXH_airseal','EXH_airvalve',
                'EXH_temperature','EXH_header','EXH_gasket'))
            cleanup=(WEB and not preserve) or part.name in ('COL_stathousing','VAN_pressureline','ELE_harness')
            copies[source]=source.simplify(.00025) if cleanup else source
        part.mesh=copies[source]
    if WEB:
        # A shared mesh must honour its tightest fit, including all uses
        # in other subassemblies.
        uses={}
        for q in engine.parts.values():
            uses[q.mesh]=min(budget(q),uses.get(q.mesh,1.))
        limits={m:d for m,d in uses.items() if d}
        if not limits:return
        adjusted=dict(zip(limits,reduce_web(list(limits.items())),strict=True))
        for q in engine.parts.values():
            q.mesh=adjusted.get(q.mesh,q.mesh)
