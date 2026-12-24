"""Publish a parts register and the dimension trail with each checkpoint.

Finished reference geometry is logged separately from tooling (e.g. over-long
boolean cutters). Neither a calculated coordinate nor a catalogue nominal
establishes a measured fit on a production engine.
"""
from collections import defaultdict
import csv
from functools import wraps
import json,sys
from pathlib import Path
from math import floor
import numpy as np
from solids import B,E,D,ROOT,XS,MAIN,MID,BASE,TOP,CAMZ,R,FULL
from assembly import GROUPS, MATERIALS

FIELD=['part_id','feature','value_mm','source','confidence']
KEYS=['part_id','name','quantity','material','group','removal_step','master',
      'quantity_in_engine','subassembly','sequence','removal_direction','removal_distance_mm',
      'blocked_by','fastened_by','catalog','dimension_confidence','notes','service_unit']
OPERATIONS=defaultdict(set)
OWNER={'interfaces':'S54_ROOT','registers':'BLK','bottom':'BLK/ROT','top':'HED','thrust':'HED','bridge':'TIM/VAN','passages':'HED/BLK','skeleton':'DATUM','timing':'TIM/VAN',
       'drives':'TIM/OIL','vanos':'VAN','valves':'HED','cover':'HED','marks':'HED','ignition':'IGN',
       'lubrication':'OIL','induction':'INT/FUE/IGN','inlet_trims':'INT/FUE','exhaust':'EXH','cooling':'COL',
       'pulleys':'ACC/COL','hardware':'HARDWARE','accessories':'ACC','rear':'REA','electrical':'ELE/CCV','vacuum':'INT','assembly':'HARDWARE'}
LABELS={
 'box':'XYZ size, position, corner, axis, edge',
 'cyl':'radius, length, position, axis, segments, end radius',
 'ring':'outer radius, bore radius, width, position, axis, segments, sweep°, start°',
 'disc':'radius, width, position, axis, break, hole radius, segments',
 'torus':'pitch radius, wire radius, position, axis, segments, sides, sweep°, start°',
 'lathe':'profile (radius, axial), position, axis, segments, sweep°, start°',
 'panel':'profile, start, end, axis, fillet','pipe':'centreline, radius, bend, segments, bore radius',
 'segment':'start, end, radius, segments, bore radius','coil':'radius, wire, free height, turns, position',
 'bolt':'nominal thread diameter, length, head form, head height','clock_points':'bolt circle radius, count, start°',
 'skin':'loft stations','round_rect':'width, height, corner radius',
}


def compact(x):
    if isinstance(x,(np.floating,float)):return round(float(x),6)
    if isinstance(x,np.integer):return int(x)
    if isinstance(x,(list,tuple,np.ndarray)):return [compact(k) for k in x]
    if isinstance(x,dict):return {str(k):compact(v) for k,v in x.items()}
    if isinstance(x,(str,int,type(None))):return x
    return str(x)


def joined(row):
    return json.dumps(compact(row),separators=(',',':'),ensure_ascii=False).strip('[]')


def enable_trace():
    OPERATIONS.clear()
    # Trace at each part recipe boundary. Tessellation inside a solid does
    # not change a nominal and would duplicate every primitive in the table.
    import assembly,solids
    def captured(fn,name):
        @wraps(fn)
        def wrapper(*args,**kw):
            frame=sys._getframe(1)
            source=frame.f_globals['__name__']
            if source not in ('solids','manifest','export'):
                tag=source,frame.f_code.co_name,frame.f_lineno,name
                if name=='skin':
                    points=np.asarray(args[0],dtype=float)
                    values=[np.array([points.min(axis=1),points.max(axis=1)]).transpose(1,0,2)]
                else: values=list(args)
                if kw: values.append(kw)
                OPERATIONS[tag].add(joined(values))
            return fn(*args,**kw)
        return wrapper
    for name in LABELS:
        old=getattr(solids,name)
        if hasattr(old,'__wrapped__'):continue
        new=captured(old,name)
        # Analyses may import interfaces or dependent recipes before build().
        # Patch only the local model bindings still pointing to this function.
        # Otherwise a pre-imported star export hides dimensions from the log.
        for module in (solids,assembly,*(sys.modules.get(k) for k in OWNER)):
            if module and vars(module).get(name) is old:setattr(module,name,new)


def controls():
    for tag,source,items in [
        ('B','BMW training pp. 3–8, 12–18',[
            ('BLK_block','bore',B.bore),('BLK_block','bore spacing',B.pitch),('ROT_crankshaft','stroke',B.stroke),
            ('ROT_crankshaft','main journal diameter',B.mainD),('ROT_crankshaft','rod journal diameter',B.rodD),
            ('ROT_rod','centre distance',B.rodLength),('ROT_pin','diameter',B.pinD),('ROT_piston','maximum diameter',B.pistonD),
            ('ROT_main','running clearance limits',B.mainClearance),('ROT_main','end play limits',B.endPlay),
            ('ROT_rings','top, second, oil ring heights',[1.2,1.5,2.0]),('HED_valves','inlet and exhaust face diameters',[35,30.5]),
            ('HED_valves','nominal stem diameter',6),('HED_valves','maximum lift',12),
            ('HED_shim','diameter and operational range',[9,1.72,2.52]),
            ('HED_valves','cold lash intake interval',[.18,.23]),('HED_valves','cold lash exhaust interval',[.28,.33])]),
        ('C','Derived from BMW nominal dimensions',[
            ('BLK_block','cylinder axes X',XS),('BLK_block','bore web',B.pitch-B.bore),
            ('ROT_crankshaft','throw',R),('ROT_pin','height at BDC and TDC',[B.rodLength-R,B.rodLength+R]),
            ('ROT_main','selected diametral clearance',sum(B.mainClearance)/2),
            ('ROT_main','selected axial play',sum(B.endPlay)/2)]),
        ('K','BMW parts key (catalogue sizes only)',[
            ('ROT_rodbolt','diameter and pitch',[10,1.25]),('TIM_seal','ID, OD, width',[48,65,10]),
            ('BLK_rearseal','ID, OD, width',[90,110,12]),('ACC_damperbolt','diameter, pitch, length',[12,1.5,110]),
            ('REA_flywheelbolt','diameter, pitch, length',[12,1.5,50]),('HED_valves','stem diameters intake, exhaust',[5.97,5.95]),
            ('HED_gasket','listed thickness, installed thickness unknown',E.gasket),('HED_headbolt','diameter and length',[11,99])])
    ]:
        for name,label,num in items:yield name,label,joined(num),f'[{tag}] {source}','exact'
    for key,value in vars(E).items():
        if key=='gasket':continue
        source={
            'mainX':'[V] Midpoints only. No measured crank station drawing available',
            'mainBand':'ACL replacement bearing listings','thrustBand':'ACL replacement bearing listings',
            'rodBand':'ACL replacement bearing listings',
            'deck':'Engine catalogue and ZRP table, nominal replacement stack',
            'headHeight':'BMW service dimensions, standard head 146 ± 0.05, not measured on this unit',
            'compressionHeight':'MAHLE 0832200 nominal','pistonHeight':'MAHLE 0832200 nominal','pinLength':'MAHLE 0832200 nominal',
            'panDrop':'BMW p. 6 rear seal photo proportion, referenced to 110 mm seal OD',
            'camY':'BMW p. 12 photograph projection, not a machined coordinate',
            'camAboveHeadFace':'BMW p. 12 photograph projection, not a machined coordinate',
        }.get(key,'BMW pp. 5, 6, 12 casting photographs, approximate envelope')
        yield 'S54_ROOT',key,joined(value),source,'estimated'
    from interfaces import WATER_FEED_Y,WATER_FEED_Z,WATER_FEED_R
    yield 'BLK_block','pump discharge centres ±Y, Z, bore radius',joined((WATER_FEED_Y,WATER_FEED_Z,WATER_FEED_R)), \
        'BMW training cooling diagram for circuit only. Joint face and core route estimated in model/interfaces.py','estimated'
    yield 'S54_ROOT','deck to pan rail',E.deck+abs(E.panDrop), \
        'Estimated assembly stack plus rear-seal photo ratio. Requires a bare block measurement','estimated'
    yield 'HED_head','cam axes relative to bore and block deck, ±Y and Z',joined([E.camY,CAMZ-E.deck]), \
        'BMW p. 12 projection plus catalogue gasket. Requires cam bridge and deck measurements','estimated'
    yield 'ROT_pin','lateral offset',B.pinOffset,'Brief §8 zero-offset convention, measurement pending','estimated'
    if sum(XS):
        for feature,value in vars(D).items():
            yield 'DATUM',feature,value,'Construction guide only, model/datums.json','estimated'


def write_csv(filename,head,rows):
    with filename.open('w',encoding='utf-8',newline='') as stream:
        writer=csv.writer(stream)
        writer.writerow(head)
        writer.writerows(rows)


def write(asm,glb):
    final=asm.stage==7
    folder=ROOT if final else ROOT/'review'
    prefix='S54_' if final else f'stage-{asm.stage}-'
    entries=[]
    from catalog import dimensional_records
    catalog_rows,fasteners=dimensional_records(asm.parts.values())
    log=list(controls())+asm.logs+catalog_rows
    for p in asm.parts.values():
        meta=p.metadata()
        entries.append([p.name,p.title,1,meta['material'],p.group,floor(p.order),p.family,p.quantity,p.sub,p.sequence,
            joined(p.direction),p.distance,' '.join(meta['blocked_by']),' '.join(p.fasteners),' '.join(p.catalog),p.confidence,p.note,p.service])
        src='Parametric mesh from '+p.family+' | '+p.sub
        extras=glb.nodes[glb.ids[p.name]]['extras']
        if not np.allclose(extras['pivot_mm'],p.p,atol=1e-7,rtol=0):
            log.append((p.name,'seated pivot XYZ',joined(p.p),src,p.confidence))
        if p.waypoints:
            log.append((p.name,'withdrawal offsets XYZ by waypoint',joined(p.waypoints),
                        'Illustrative model/service.py sequence, not BMW service clearance','estimated'))
        log.extend([(p.name,'pivot XYZ at cycle start',joined(extras['pivot_mm']),src,p.confidence),
                    (p.name,'local mesh bounds min XYZ, max XYZ',joined(p.mesh.bounding_box()),src,'estimated'),
                    (p.name,'display extraction length',p.distance,'Animation envelope, not BMW service clearance','estimated')])
        for k,val in p.dims.items():
            grade='exact' if k.startswith(('[B]','[C]','[K]')) else p.confidence
            matching=fasteners.get(p.name,{}).get(k)
            if matching:
                log.append((p.name,k,joined(val),'[K] '+' '.join(matching),'exact'))
            else:
                log.append((p.name,k,joined(val),(' '.join(p.catalog) or src),grade))
    for (module,fn,line,name),values in sorted(OPERATIONS.items()):
        title=OWNER.get(module,module)
        ref=f'model/{module}.py:{line} {fn} — recipe or cutter. See tagged nominal rows for controlled sizes'
        for value in sorted(values):
            log.append((title,name+' | '+LABELS[name],value,ref,'estimated'))
    write_csv(folder/(prefix+'dimension_log.csv'),FIELD,log)
    write_csv(folder/(prefix+'parts.csv'),KEYS,entries)
    if final:
        from catalog import reconcile
        reconcile(asm,folder/'S54_callouts.csv')
    print(f'  {len(log):,} dimension and tooling records',flush=True)
