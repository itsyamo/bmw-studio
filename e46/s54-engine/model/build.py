"""Deterministic staged exports. All model dimensions are millimetres."""
from time import perf_counter
from argparse import ArgumentParser
import importlib
import os
from assembly import Assembly,ROOT,FULL
from export import GLB

STAGES={1:['skeleton'],2:['bottom'],3:['top'],4:['timing','lubrication'],
        5:['induction','exhaust','cooling','inlet_trims'],6:['accessories','rear','electrical','vacuum'],7:[]}


def assemble(stage=7,trace=False):
    if trace:
        import manifest
        manifest.enable_trace()
    engine=Assembly(stage)
    start=perf_counter()
    for i in ([1] if stage==1 else range(2,stage+1)):
        for module in STAGES[i]:
            print(f'  {module}',flush=True)
            importlib.import_module(module).construct(engine)
            print(f'    {len(engine.parts)} parts  {perf_counter()-start:.2f}s',flush=True)
    if stage>=2:
        from registers import install
        install(engine)
        from catalog import annotate
        annotate(engine)
        from service import align
        align(engine)
        from detail import prepare
        prepare(engine)
    return engine


def build(stage,docs=True,anim=True):
    import manifest
    start=perf_counter()
    detailed=FULL and stage==7
    asm=assemble(stage,trace=docs and not detailed)
    target=ROOT/('assets/S54_full.glb' if detailed else 'assets/S54_realtime.glb' if stage==7
                 else f'review/stage-{stage}.glb')
    glb=GLB(asm).build(animations=anim)
    glb.save(target)
    if docs and not detailed:
        manifest.write(asm,glb)
    print(f'Complete in {perf_counter()-start:.1f}s',flush=True)
    return asm


if __name__=='__main__':
    ap=ArgumentParser()
    ap.add_argument('stage',nargs='?',default=7,choices=range(1,8),type=int)
    ap.add_argument('--draft',action='store_true',help='Skip review documents')
    ap.add_argument('--static',action='store_true',help='Geometry test only')
    opts=ap.parse_args()
    build(opts.stage,not opts.draft,not opts.static)
