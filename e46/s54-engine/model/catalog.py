"""Single physical item, multiple callouts. The original diagrams stay private."""
from collections import defaultdict
from pathlib import Path
from solids import ROOT
import csv

REPEAT={
    '12-ELE-sensors':{
        3:['HED_camsensor_intake'],4:['HED_sensororing_intake','HED_sensororing_exhaust'],
        8:['HED_camsensor_exhaust'],9:['OIL_pressureswitch'],10:['OIL_levelsensor'],11:['OIL_levelseal']},
    '10-COL-water-hoses':{13:['COL_pipeoring_1','COL_pipeoring_2']},
    '01-BLK-engine-block':{
        3:['TIM_railpin_2'],4:['TIM_pinoilring_1'],6:['TIM_railpin_1'],
        7:['OIL_tensiondowel'],8:['OIL_tensionpin']},
}
ALTERNATES={
    '07-INT-vacuum-control-2':'Using vacuum-control-1 throughout. Alternate vacuum plumbing is excluded.',
    '12-CCV-oil-separator-2':'Using oil-separator-1 throughout. The second breather layout is excluded.'
}
EXCLUDE={
    **{'07-INT-manifold-system:'+str(i):'Hydraulic reservoir hardware for S793A SMG only. Manual collector per ETK 11_3012.'
       for i in (11,12,16,17)},
    '12-REA-engine-mounts:8':'Alternate heat disc absent in ETK 22_0064 for BL93 USA October 2003. Shields 6 and 7 are fitted.',
    '01-BLK-mounting-parts:16':'Block service gasket kit. Installed gaskets are counted once in their assemblies.',
    '05-HED-attached-parts:20':'Head service gasket kit. Installed seals and gaskets have their own entries.',
    '05-HED-camshafts-valvetrain:20':'Workshop shim assortment. Only the 24 installed valve shims are fitted.',
    '12-ELE-sensors:12':'Alternate oil sensor fixing. This sump uses the three M6 × 25 screws on the oil pan sheet, callout 14.',
    **{'12-REA-clutch:'+str(i):'Release gear carried by the gearbox. The brief ends at the clutch on the engine stand.'
       for i in (3,5,6,7)},
}

def annotate(assembly):
    for sheet,items in REPEAT.items():
        for number,ids in items.items():
            for name in ids:
                if name in assembly.parts:
                    refs=assembly.parts[name].catalog
                    tag=f'{sheet}:{number}'
                    if tag not in refs:refs.append(tag)

def reconcile(assembly,path):
    """Every numbered position has at least one node or an explicit disposition.

    Do not reproduce the supplier's parts list or artwork in the public bundle.
    A callout is not a quantity. A kit can expand to many nodes, and the same
    installed item may appear on two sheets.
    """
    used=defaultdict(list)
    for q in assembly.parts.values():
        for tag in q.catalog:used[tag].append(q.name)
    with (ROOT/'S54-schematics'/'parts-key.csv').open(encoding='utf-8-sig') as f:
        positions=dict.fromkeys(row['diagram']+':'+row['callout'] for row in csv.DictReader(f))
    unknown=set(used)-set(positions)
    if unknown:raise ValueError('Unexpected callout '+str(sorted(unknown)))
    rows=[]
    for key in positions:
        sheet,n=key.split(':',1)
        note=EXCLUDE.get(key,ALTERNATES.get(sheet,''))
        nodes=used.get(key,())
        if note and nodes:raise ValueError('Alternative fitted in error '+key)
        if not nodes and not note:raise ValueError('Callout without a disposition '+key)
        status='included' if nodes else 'omitted'
        if nodes and int(n) in REPEAT.get(sheet,{}):
            note='Cross-reference to the same installed part on another sheet.'
        rows.append([sheet,n,status,len(nodes),' '.join(nodes),note])
    with Path(path).open('w',encoding='utf-8',newline='') as f:
        writer=csv.writer(f)
        writer.writerow(['diagram','callout','status','node_count','part_ids','reason'])
        writer.writerows(rows)
    print(f'  {len(positions)} positions, {len(used)} mapped, {len(positions)-len(used)} explicitly omitted')


def sizes():
    """Extract dimensional notation. Never copy the supplier table into the viewer."""
    import re
    result=defaultdict(set)
    with (ROOT/'S54-schematics'/'parts-key.csv').open(encoding='utf-8-sig') as f:
        for row in csv.DictReader(f):
            raw=row['description'].upper().strip().replace(',','.')
            size=re.split(r'\s+(?:8\.8|10\.9|ZNS)',raw)[0].replace(' ','')
            if not size or not re.search(r'\d',size):continue
            # Skip engine codes, connector counts, cylinder assignments,
            # pressure, temperature, trade designations and electric ratings.
            if re.search(r'(?:ZYL|GRAD|POL\.|KOHM|NGK|BAR|326S4|120A)',size):continue
            size=re.sub(r'^(?:BOSCH/|AM(?=\d))',lambda m:'M' if m[0]=='AM' else '',size)
            size=re.split(r'-(?:U\d|Z|AL|CU|ST|8-|10\.9|8\.8|PHR)',size)[0]
            if not size:continue
            key=row['diagram']+':'+row['callout']
            result[key].add(size)
    return result


def check_lengths(parts,dimensions):
    """Check an M-thread fastener against the union of its applicable sheets.

    Do not interpret a fine thread pitch such as M10x1.25 as bolt length.
    A cross-listed screw can have incompatible sizes on two sheets. In
    that case require an explicit explanation for the installed choice.
    """
    import re
    def bolt(size):
        match=re.fullmatch(r'M(\d+)(?:X([\d.]+))?(?:X([\d.]+))?(?:-LH|MM)?',size)
        if not match:return None
        diameter,value,last=match.groups()
        depth=last or (value if value and float(value)>3 else None)
        return int(diameter),float(depth) if depth else None
    verified={}
    for q in parts:
        if 'thread diameter' not in q.dims:continue
        choices={tag:options for tag in q.catalog if
                 (options:=[t for size in sorted(dimensions[tag]) if (t:=bolt(size))])}
        if not choices:continue
        d,l=q.dims['thread diameter'],q.dims['length under head']
        matches={tag for tag,options in choices.items() if any(
            a==d and (b is None or b==l) for a,b in options)}
        if not matches:raise ValueError(f'No matching catalogue size for {q.name}, M{d}x{l}, {choices}')
        if len(choices)!=len(matches) and not q.note:
            raise ValueError(f'Undocumented catalogue split for {q.name}, {choices}')
        verified[q.name]={'thread diameter':sorted(matches),'length under head':sorted(
            tag for tag in matches if (d,l) in choices[tag])}
    return verified


def dimensional_records(parts):
    dimensions=sizes()
    tags=defaultdict(list)
    for q in parts:
        for tag in q.catalog:tags[tag].append(q)
    checks=check_lengths(parts,dimensions)
    rows=[]
    for tag,used in sorted(tags.items()):
        if not dimensions[tag]:continue
        for value in sorted(dimensions[tag]):
            feature='Listed size or service alternative'
            if 'PKX' in value:feature='Listed belt ribs and nominal path'
            elif 'X' in value and value.startswith('M'):feature='Listed thread and length or pitch'
            elif value.startswith('L'):feature='Listed length or clamp range'
            elif value.startswith('D='):feature='Listed diameter'
            rows.append((used[0].name,feature,value,'[K] '+tag+
                ' · Catalogue notation only. See per-part rows for fitted size.','exact'))
    print(f'  {len(checks)} threaded fasteners matched to dimensional callouts',flush=True)
    return rows,checks
