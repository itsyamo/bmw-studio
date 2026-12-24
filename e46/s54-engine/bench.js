// Part IDs are shared with model/sequence.py. All transforms and time
// windows come from the second GLB animation, including compressed springs.
const catalogue=[
  ['INT_operatingshaft','Throttle bodies',[-.45,.37,1]],
  ['VAN_housing','Double VANOS',[-.8,.52,1]],
  ['HED_head','Cylinder head',[-.4,.69,1]],
  ['ROT_piston_c*','Piston and rod',[-.66,.28,1]],
  ['OIL_pump','Oil pump',[-1,.46,1]],
  ['ROT_crankshaft','Crankshaft',[.78,.37,1]],
  ['ACC_alternator','Alternator',[1,.38,.72]],
  ['TIM_hub_*','VANOS drive hubs',[-.82,.29,1]],
  ['VAN_solenoidpack','Solenoid pack',[-.55,-.6,1]],
  ['HED_camshaft_*','Camshafts',[-.36,.38,1]],
  ['INT_collector','Intake plenum',[-.55,-.47,1]],
  ['INT_idlebracket','Idle actuator',[-.65,.18,1]],
  ['INT_purge','Tank vent valve',[-.53,-.42,1]],
  ['REA_pressurecover','Pressure plate',[1,.51,1]],
  ['REA_clutch','Clutch disc',[.86,.33,1]],
  ['REA_flywheel','Dual-mass flywheel',[1,.41,1]],
  ['ACC_damper','Crank damper',[-1,.36,1]],
  ['COL_coupling','Viscous fan',[-1,.53,1]],
  ['COL_pump','Water pump',[1,.4,1]],
  ['COL_thermostat','Thermostat',[-.51,.32,1]],
  ['TIM_tensioner','Chain tensioner',[-1,.54,.69]],
  ['TIM_case','Timing cover',[-1,.42,.86]],
  ['ACC_compressor','A/C compressor',[-1,.35,1]],
  ['ELE_starter','Starter motor',[.83,.52,1]],
  ['OIL_mainpickup','Main pickup',[-.72,.48,1]],
  ['OIL_frontpickup','Scavenge pickup',[-.58,-.41,1]],
  ['BLK_rearcarrier','Rear seal carrier',[1,.19,1]],
  ['ROT_rodcap_c*','Rod caps',[-1,.7,1]],
  ['BLK_maincap_m*','Main caps',[-1,.6,1]],
];
const ease=x=>Math.max(0,Math.min(x,1));
const smooth=x=>x*x*(3-2*x);
const blend=(a,b,t)=>a+(b-a)*t;
const words={intake:'Intake',exhaust:'Exhaust'};

export function assemblies(workshop){
  const all=new Map(),families=[];
  const units=new Map();
  for(const p of workshop.order){
    const id=p.data.service_unit;
    if(!units.has(id))units.set(id,[]);
    units.get(id).push(p);
  }
  for(const [mask,title,dir] of catalogue){
    const family={title,dir,units:[]};
    const matches=mask.endsWith('*')?id=>id.startsWith(mask.slice(0,-1)):id=>mask===id;
    for(const [id,parts] of units){
      if(!matches(id))continue;
      const host=workshop.parts.get(id),lift=host?.data.service_actions?.[0];
      if(!lift||lift.stow)continue;
      const times=new Map();
      for(const p of parts)for(const action of p.data.service_actions){
        if(action.start_s<lift.end_s-.00001)continue;
        const k=action.start_s;
        if(!times.has(k))times.set(k,{start:k,end:action.end_s,actions:[],parts:[],instant:false});
        const op=times.get(k);
        if(!op.actions.includes(action.action))op.actions.push(action.action);
        op.parts.push(p);
        if(action.hide_at_start)op.instant=true;
      }
      const ops=[...times.values()].sort((a,b)=>a.start-b.start);
      if(!ops.length)continue;
      // Freeze the last component on screen instead of ending on a blank bench.
      const tail=id.split('_').at(-1);
      const variant=words[tail]||(/^c\d$/.test(tail)?'Cylinder '+tail[1]:/^m\d$/.test(tail)?'Main '+tail[1]:'');
      const set={id,parts,ops,host,family,variant,startsAt:lift.start_s,endsAt:ops.at(-1).end};
      family.units.push(set);all.set(id,set);
    }
    if(family.units.length){
      family.units.sort((a,b)=>a.variant.localeCompare(b.variant));
      family.image='assets/bench/'+family.units[0].id+'.webp';
      families.push(family);
    }
  }
  return {all,families};
}

// Time is local to one unit. Strip out unrelated releases and leave a
// short dwell either side of each move. Honor the STEP scale tracks.
export class Bench {
  constructor(workshop,unit){
    this.w=workshop;
    this.unit=unit;
    this.ops=unit.ops;
    this.length=this.ops.length;
    this.duration=Math.max(5400,this.length*1680);
    this.trackLength=workshop.clips[1].duration;
    workshop.only=p=>p.data.service_unit===unit.id;
    this.frames=this.measure();
    this.apply(0);
  }
  opAt(t){return Math.min(this.length-1,Math.floor(t*this.length));}
  instant(i,u){
    const op=this.ops[i];
    return (op.start+(op.end-op.start)*u)/this.trackLength;
  }
  apply(t){
    const i=this.opAt(t),op=this.ops[i];
    const raw=t*this.length-i;
    const u=op.instant?blend(.001,.034,smooth(ease((raw-.35)/.4))):blend(.001,.956,smooth(ease((raw-.08)/.8)));
    const value=this.instant(i,u);
    this.w.applyClip(1,value);
    this.source=value;
    return i;
  }
  measure(){
    const {w,ops,unit}=this;
    const {camera:c,orbit}=w;
    c.up.set(0,1,0);
    c.position.set(...unit.family.dir).normalize().multiplyScalar(6);
    c.lookAt(0,0,0);c.updateMatrixWorld(true);
    const inv=c.matrixWorldInverse.clone(),cameraToWorld=c.matrixWorld.clone();
    const states=[];
    const get=t=>{
      w.applyClip(1,t);
      return w.bounds(unit.parts,inv);
    };
    const vector=c.position.clone();
    for(let i=0;i<ops.length;i++){
      const b=get(this.instant(i,.001));
      if(!ops[i].instant)b.union(get(this.instant(i,.956)));
      if(!b.isEmpty())states.push(b);
    }
    if(!states.length)throw Error('No visible components in '+unit.id);
    this.vector=vector;
    // The envelope covers the entire travel, not only the seated position.
    // Two neighboring actions overlap in the frame for a smooth handoff.
    const frames=states.map((box,i)=>{
      const b=box.clone();
      if(i)b.union(states[i-1]);
      if(i+1<states.length)b.union(states[i+1]);
      const center=b.getCenter(orbit.target.clone()).applyMatrix4(cameraToWorld);
      const size=b.getSize(orbit.target.clone());
      return {center,size};
    });
    return frames;
  }
  follow(t){
    const {w,frames,vector}=this;
    const {camera:c,orbit,width,height}=w;
    const at=Math.max(0,Math.min(frames.length-1,t*this.length-.5));
    const a=frames[Math.floor(at)],b=frames[Math.ceil(at)];
    const f=smooth(at%1);
    orbit.target.copy(a.center).lerp(b.center,f);
    c.position.copy(orbit.target).add(vector);c.up.set(0,1,0);c.zoom=1;
    const h=blend(a.size.y,b.size.y,f),x=blend(a.size.x,b.size.x,f);
    const freeX=Math.max(.74,1-(width<630?56:106)/width);
    const freeY=Math.max(.64,1-(height<390?72:112)/height);
    w.orthoH=Math.max(.058,h/freeY,x*height/width/freeX)*1.09;
    w.projection();orbit.update();w.dirty();
  }
}
