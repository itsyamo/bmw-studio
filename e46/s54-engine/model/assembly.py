"""Part registry and mechanical hierarchy. No part geometry is flattened at export."""
from collections import Counter, defaultdict
from dataclasses import dataclass, field
from functools import lru_cache
from math import floor
from solids import *

# sRGB, metallic, roughness, description. All colours describe rebuilt surfaces.
MATERIALS={
    'iron': ('454b50', .64, .57, 'cast iron'),
    'head': ('b3b8be', .58, .46, 'cast aluminum'),
    'cast': ('949ca2', .63, .51, 'cast aluminum casting'),
    'machined': ('d3d8df', .80, .29, 'machined aluminum'),
    'steel': ('7c858f', .86, .34, 'forged steel'),
    'journal': ('dae0e5', .93, .18, 'ground steel'),
    'spring': ('6d7075', .86, .29, 'spring steel'),
    'stainless': ('c5b9aa', .87, .31, 'stainless steel'),
    'hot': ('ab9985', .9, .35, 'stainless exhaust tube'),
    'shield': ('d2d0c8', .77, .42, 'aluminized heat shield'),
    'ceramic': ('edece5', .02, .24, 'ceramic'),
    'skirt': ('575d66', .49, .53, 'graphite-coated piston skirt'),
    'piston': ('d0d3d9', .76, .32, 'cast aluminum, graphite coated skirt'),
    'bronze': ('ce9f60', .78, .33, 'bronze'),
    'copper': ('c8774a', .78, .34, 'copper'),
    'zinc': ('c1c4c3', .86, .30, 'zinc plated steel'),
    'blackbolt': ('474b52', .78, .30, 'black oxide steel'),
    'plastic': ('24282e', .04, .43, 'moulded black plastic'),
    'cover': ('34373a', .17, .46, 'satin black engine cover'),
    'rubber': ('191d21', .02, .66, 'rubber'),
    'hose': ('292e33', .04, .59, 'reinforced rubber hose'),
    'gasket': ('475052', .22, .55, 'gasket'),
    'mls': ('8a8982', .71, .4, 'multi-layer steel gasket'),
    'red': ('bb2721', .05, .37, 'red polymer'),
    'yellow': ('e7ac35', .05, .39, 'yellow polymer'),
    'orange': ('cd6d24', .07, .49, 'oil-resistant elastomer'),
    'trumpet': ('c3843f',.025,.43,'moulded intake trumpet polymer'),
    'nylon': ('bf8e5c', .03, .43, 'chain guide polymer'),
    'filter': ('d7b171', .0, .83, 'pleated filter paper'),
    'friction': ('584f46', .17, .72, 'organic friction lining'),
    'wire': ('272b30', .02, .52, 'insulated wiring'),
    'blue': ('2473d6', .38, .3, 'construction blue'),
    'guide': ('7998bb', .12, .3, 'transparent reference envelope'),
    'amber': ('d69140', .55, .32, 'provisional guide'),
}
GROUPS={
    'BLK':'Block', 'ROT':'Rotating assembly', 'TIM':'Timing drive',
    'OIL':'Lubrication', 'HED':'Cylinder head', 'VAN':'Double VANOS',
    'INT':'Induction', 'FUE':'Fuel', 'IGN':'Ignition', 'EXH':'Exhaust',
    'COL':'Cooling', 'ACC':'Front accessories', 'REA':'Flywheel and clutch',
    'ELE':'Electrical', 'CCV':'Crankcase ventilation',
}
PHASES=[
    'Harness, belts and accessories','Intake and fuel','Exhaust manifolds',
    'Ignition and covers','VANOS and sprockets','Camshafts','Head fasteners',
    'Head and valvetrain','Clutch and front drive','Sump and pump',
    'Timing case and chain','Pistons and rods','Crankshaft and bearings','Bare block',
]
# Euler XYZ, applied in local space. +Z points out of a fastener head.
ORIENT={Z:xyz,NZ:(180,0,0),X:(0,90,0),NX:(0,-90,0),Y:(-90,0,0),NY:(90,0,0)}
master_bolt=lru_cache(None)(bolt)
master_ring=lru_cache(None)(ring)


@lru_cache(None)
def oriented_bolt(d,length,style,head,rot):
    return master_bolt(d,length,style,head).rotate(rot)


@dataclass
class Part:
    name: str
    title: str
    mesh: M
    p: tuple
    material: str
    sub: str
    order: float
    direction: tuple
    distance: float
    rot: tuple
    family: str
    blocks: list
    fasteners: list
    motion: dict
    confidence: str
    note: str
    flexible: bool
    catalog: list
    service: str
    dims: dict
    paint: str
    sequence: int = 0
    quantity: int = 1
    waypoints: tuple = ()
    stow_order: float = 0
    stops: tuple = ()
    group: str = field(init=False)

    def __post_init__(self):
        self.group=self.name.split('_')[0]

    def placed(self):
        return placed(self.mesh,self.p,self.rot)

    def metadata(self):
        return dict(part_id=self.name, display_name=self.title, group=self.group,
                    subassembly=self.sub, master=self.family, quantity_in_engine=self.quantity,
                    material=MATERIALS[self.material][3], finish=self.material,
                    removal_step=floor(self.order), sequence=self.sequence,
                    removal_direction=self.direction, removal_distance_mm=self.distance,
                    blocked_by=list(dict.fromkeys(self.blocks+self.fasteners)),
                    fastened_by=self.fasteners, dimension_confidence=self.confidence,
                    notes=self.note, flexible=self.flexible, catalog=self.catalog,
                    service_unit=self.service, motion=self.motion, pivot_mm=self.p,
                    dimensions_mm=self.dims, withdrawal_path_mm=self.waypoints,
                    path_time_fractions=self.stops,
                    **({'slack_at':self.stow_order} if self.stow_order else {}))


class Assembly:
    def __init__(self,stage):
        self.stage=stage
        self.parts={}
        self.logs=[]
        self.attachment=defaultdict(list)
        self.references={}
        self.measures={}

    def add(self,name,title,mesh,p,mat,sub,step,direction=Z,distance=320,
            *,rot=xyz,family=None,blocked=(),fast=(),motion=None,confidence='estimated',
            note='',flex=False,cat=(),unit_id='',dims=None,paint='',world=False):
        if name in self.parts: raise KeyError('duplicate part '+name)
        if name.split('_')[0] not in GROUPS: raise KeyError('unknown group '+name)
        if mat not in MATERIALS: raise KeyError(mat)
        if world:
            if tuple(rot)!=xyz: raise ValueError('world-coordinate part cannot also rotate')
            mesh=mesh.translate(tuple(-v(p)))
        if isinstance(cat,str): cat=[cat]
        self.parts[name]=q=Part(name,title,mesh,tuple(float(x) for x in p),mat,sub,float(step),
            tuple(unit(direction)),float(distance),tuple(rot),family or name,list(blocked),list(fast),
            motion or {},confidence,note,flex,list(cat),unit_id or name,dims or {},paint)
        return q

    def screw(self,name,owner,pos,d,length,axis=Z,*,style='hex',mat='zinc',step=None,
              sub=None,title=None,cat=(),family=None,motion=None,rot=None,head=None,**opts):
        host=self.parts.get(owner)
        sub=sub or host.sub
        step=step if step is not None else host.order-.01
        attitude=rot or ORIENT[tuple(axis)]
        mesh=master_bolt(d,length,style,head)
        if motion and (attitude[1] or attitude[2]):
            mesh=oriented_bolt(d,length,style,head,tuple(attitude))
            attitude=xyz
        q=self.add(name,title or f'M{d:g} × {length:g} {style} bolt',mesh,
            pos,mat,sub,step,axis,max(80,length+45),rot=attitude,
            family=family or name.split('_')[0]+f'_{style}_M{d:g}x{length:g}',
            motion=motion,cat=cat,dims={'thread diameter':d,'length under head':length},**opts)
        self.attachment[owner].append(name)
        return q

    def washer(self,name,owner,pos,ro,ri,depth,axis=Z,*,step=None,mat='zinc',
               sub=None,title='Flat washer',cat=(),family=None,rot=None,**opts):
        host=self.parts.get(owner)
        q=self.add(name,title,master_ring(ro,ri,depth),pos,mat,sub or host.sub,
            step if step is not None else host.order-.005,axis,100,rot=rot or ORIENT[tuple(axis)],
            cat=cat,family=family or name.split('_')[0]+f'_washer_{ro:g}_{ri:g}_{depth:g}',
            dims={'outer diameter':2*ro,'inner diameter':2*ri,'thickness':depth},**opts)
        self.attachment[owner].append(name)
        return q

    def log(self,name,feature,value,source,confidence='estimated'):
        self.logs.append((name,feature,value,source,confidence))

    def finish(self):
        counts=Counter(p.family for p in self.parts.values())
        ordered=sorted(self.parts.values(),key=lambda q:q.order)
        for i,q in enumerate(ordered):
            q.sequence=i+1
            q.quantity=counts[q.family]
            q.fasteners=list(dict.fromkeys(q.fasteners+self.attachment[q.name]))
            for dep in q.blocks+q.fasteners:
                if dep not in self.parts or self.parts[dep].sequence==0 or dep==q.name:
                    raise ValueError(f'Removal dependency {dep} must precede {q.name}')
        return ordered


# Enamel on the supplied three-colour emblem, and the black cylinder-head
# cover. Distinct from moulded trim and from the clean bare aluminium.
MATERIALS.update({
    'powder':('25292b',.38,.5,'black wrinkle finish'),
    'lightblue':('189cdb',.09,.31,'light blue enamel'),
    'darkblue':('153b88',.09,.31,'blue enamel'),
    'enamelred':('c5202e',.09,.31,'red enamel'),
    'enamelsilver':('e0e5eb',.75,.23,'satin emblem'),
})

MATERIALS.update({
    'substrate':('a69983',.04,.78,'ceramic catalyst substrate'),
    'green':('306f50',.07,.4,'green connector polymer')
})
