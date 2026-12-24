import { callouts } from './callouts.js';
import { Timing } from './timing.js';
import { Passages } from './passages.js';
import { Workshop } from './renderer.js';
import { Bench, assemblies } from './bench.js';
import { follow, stages, activeCue } from './director.js';

const by=id=>document.getElementById(id);
const ui=Object.fromEntries([...document.querySelectorAll('[id]')].map(el=>[el.id,el]));
const params=new URLSearchParams(location.search);
const capture=params.has('capture');
let annotate,timing,recording=false;
const stage=Number(params.get('stage'));
const editions=['assets/S54_realtime.glb','assets/S54_full.glb'];
const url=stage>=1&&stage<7&&Number.isInteger(stage)?`review/stage-${stage}.glb`:editions[Number(params.get('detail')==='full')];
// The installed mesh carries its own datums, including the early stage files.
// A free slider position must never report itself as a named cylinder or bearing.
const stations=new Map(),mm=n=>Number(n.toFixed(2));
function buildStations({spec:s,envelope:e}){
  const group=label=>{
    const menu=document.createElement('optgroup');
    menu.label=label;ui.plane.append(menu);
    return (id,title,axis,depth,estimate=false)=>{
      const entry={id,title,axis,depth:mm(depth),estimate};
      stations.set(id,entry);
      const opt=new Option(title,id);
      opt.title=description(entry);
      menu.append(opt);
    };
  };
  const description=q=>q.title+' · '+q.axis.toUpperCase()+' = '+q.depth+' mm'+(q.estimate?' (estimated)':'');
  ui.plane.replaceChildren();
  const length=group('Along the block');
  length('y','Bore line','y',0);
  length('inlet','Intake cam','y',-e.camY,true);
  length('outlet','Exhaust cam','y',e.camY,true);
  const cross=group('Through a cylinder');
  for(let i=0;i<s.cylinders;i++)cross(i?'bore'+(i+1):'x','Cylinder '+(i+1),'x',i*s.pitch);
  const main=group('Main journals · estimated');
  e.mainX.forEach((x,i)=>main('main'+(i+1),'Main '+(i+1),'x',x,true));
  const level=group('Horizontal');
  level('cams','Cam axes','z',e.deck+e.gasket+e.camAboveHeadFace,true);
  level('z','Block deck','z',e.deck,true);
  level('crank','Crank axis','z',0);
  level('sump','Pan rail','z',-e.panDrop,true);
  const custom=new Option('Manual cut','custom');
  custom.disabled=true;custom.hidden=true;
  ui.plane.add(custom);
}
function showStation(){
  const entry=[...stations.values()].find(a=>a.axis===axis&&a.depth===mm(depth));
  const label=entry?.title||({x:'Cross cut',y:'Long cut',z:'Horizontal'})[axis];
  ui.plane.lastElementChild.textContent=label;
  ui.plane.value=entry?.id||'custom';
  const value=mm(depth)+' mm';
  const title=label+' · '+axis.toUpperCase()+' = '+value+(entry?.estimate?' (estimated position)':'');
  ui.measure.textContent=(entry?.estimate?'≈':'')+value;
  ui.measure.title=ui.plane.title=title;
  ui.amount.setAttribute('aria-valuetext',title);
}
const signs={x:1,y:1,z:-1};
const icons={
  visible:'<path d="M2 12Q12 -2 22 12Q12 26 2 12Z"/><circle cx="12" cy="12" r="3"/>',
  hidden:'<path d="m3 3 18 18M9 6q7-2 13 6l-3 4M5 8l-3 4q5 7 13 6"/>',
  play:'<path d="M7 4v16l13-8z"/>',pause:'<path d="M6 5h4v14H6zM14 5h4v14h-4z"/>',
};
const icon=k=>`<svg viewBox="0 0 24 24" aria-hidden="true">${icons[k]}</svg>`;
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const pressed=(el,b)=>el.setAttribute('aria-pressed',String(b));
const int=n=>n.toLocaleString('en-US');
let workshop,ready=false,requested=false,playing=false,previous=0,time=0,playhead=0;
let currentView='iso',mode='assembled',amount=1,axis='y',depth=0,flip=1;
let service=false,selected=null,isolating=false,priorHit,timer,canvasDown,frame=0;
let vanos={intake:130,exhaust:83};
const expanded=new Set();
let routes,routeState=null,routeTicket=0;
let bench=null,benches,teardownState=null,lastBench=null;
let cues=[],guided=false,cueIndex=-1,benchState=null,watched=null;
const fire=[1,5,3,6,2,4];
const part=id=>workshop.parts.get(id);
const group=code=>workshop.order.filter(p=>p.data.group===code);

function toast(message){
  clearTimeout(timer);
  ui.notice.textContent=message;
  ui.notice.hidden=false;
  timer=setTimeout(()=>ui.notice.hidden=true,3600);
}
function refresh(){
  if(!ready||requested||recording)return;
  requested=true;
  requestAnimationFrame(paint);
}
function paint(t){
  requested=false;
  if(recording)return;
  if(playing){
    const duration=bench?.duration||(service?84000:6000);
    const delta=previous?Math.min(100,t-previous):0;
    let pos=playhead+delta*Number(ui.rate.value)/duration;
    if(pos>=1&&service){pos=1;play(false);}
    seek(service?pos:pos%1);
    previous=t;
    if(playing)refresh();
  }
  workshop.draw();
  frame++;
  updateAxis();annotate?.();
}
function updateAxis(){
  if(capture||!ui.axis.clientWidth)return;
  const colors={x:'#2165af',y:'#bd5143',z:'#53825c'};
  ui.axis.innerHTML=`<svg viewBox="0 0 80 80">${workshop.axes().map(({axis,x,y})=>
    `<path d="M40,40 L${40+x*24},${40+y*24}" stroke="${colors[axis]}" stroke-width="2.5"/>
     <text x="${40+x*33}" y="${44+y*33}" fill="${colors[axis]}" stroke="none" text-anchor="middle" style="font:650 10px Inter">${axis.toUpperCase()}</text>`).join('')}</svg>`;
}
function releaseWatch(){
  ui.inspection.hidden=true;
  if(watched){workshop.highlight(null);watched=null;ui.notice.hidden=true;}
}
function tracking(want){
  if(want)releaseWatch();
  guided=!!(want&&service);
  pressed(ui.tracking,guided);
  if(guided){
    currentView=ui.angles.value='guided';
    trackAssembly();
  }else if(currentView==='guided')currentView=ui.angles.value='custom';
}
function view(name='iso',parts,padding=1){
  if(name==='guided'&&service){tracking(true);return;}
  if(guided)tracking(false);
  if(name==='guided')name='iso';
  ui.angles.value=currentView=name;
  workshop.fit(name,parts??workshop.passages?.parts,padding);
}
function updateVisibility(){
  workshop.applyClip(service?1:0,playhead,vanos);
  const count=workshop.order.filter(p=>p.node.visible).length;
  ui.count.textContent=`${int(count)} of ${int(workshop.parts.size)} visible`;
}
function flowUi(on){
  document.body.classList.toggle('in-passages',on);
  ui.flowPanel.hidden=ui.flowStrip.hidden=!on;
  ui.tooltip.hidden=true;
  ui.assemblies.setAttribute('aria-pressed',String(!on));
  workshop.resize();
}
function openTiming(){
  if(!timing)return;
  if(timing.saved){closeTiming();return;}
  leavePassages();
  if(service)switchClip(false);
  play(false);
  if(document.body.classList.contains('expanded'))ui.expand.click();
  timing.mount({mode,axis,sign:flip,depth,amount,group:workshop.focusGroup,...takeCamera(),
    selected,only:workshop.only,sliders:!ui.vanos.hidden,flags:workshop.order.map(p=>[p.hidden,p.removed])});
}
function closeTiming(){
  if(!timing?.saved)return;
  const saved=timing.unmount();
  setMode(saved.mode,{...saved,fit:false});
  seek(playhead);
  returnCamera(saved);
}
async function openPassages(code){
  closeTiming();
  if(!routes)return;
  if(routeState){
    if(code)routes.select(code);
    return;
  }
  const ticket=++routeTicket;
  ui.flowEntry.setAttribute('aria-busy','true');
  try{await routes.load();}
  catch(e){
    if(ticket===routeTicket)toast('Passages could not load. You can keep exploring the engine and try again.');
    return;
  }finally{ui.flowEntry.removeAttribute('aria-busy');}
  if(ticket!==routeTicket)return;
  if(service)switchClip(false);
  play(false);
  routeState={mode,axis,sign:flip,depth,amount,group:workshop.focusGroup,...takeCamera()};
  mode='passages';
  workshop.cut(null);
  workshop.setExploded(0);
  ui.extra.hidden=true;
  for(const b of ui.mode.children)pressed(b,b.dataset.mode===mode);
  flowUi(true);
  routes.open();
  if(code&&routes.key!==code)routes.select(code);
}
function leavePassages(restore=true){
  routeTicket++;
  if(!routeState)return;
  const saved=routeState;
  routeState=null;
  routes.close();
  flowUi(false);
  currentView=ui.angles.value=saved.currentView;
  if(restore){
    setMode(saved.mode,{...saved,fit:false});
    returnCamera(saved);
  }
}
function seeHost(key){
  leavePassages(false);
  setMode('assembled',{fit:false});
  deselect();
  ui.query.value='';
  document.body.classList.remove('expanded');
  pressed(ui.expand,false);
  select(part(key),true);
  operate('solo');
}
function setMode(next,options={}){
  closeTiming();
  if(next==='passages')return openPassages();
  leavePassages(false);
  if(next!=='assembled'&&service)switchClip(false);
  mode=next;
  if(options.axis)axis=options.axis;
  flip=options.sign??signs[axis];
  depth=options.depth??stations.get(axis).depth;
  amount=options.amount??amount;
  for(const b of ui.mode.children)pressed(b,b.dataset.mode===mode);
  const cut=mode==='section';
  ui.extra.hidden=mode==='assembled';
  ui.breakdown.hidden=mode!=='exploded';
  ui.breakdown.value=options.group||'';
  ui.cutFinish.hidden=ui.flip.hidden=ui.plane.hidden=!cut;
  Object.assign(ui.amount,cut?{min:axis==='x'?-300:-450,max:axis==='x'?700:500,step:.05,value:depth}:{min:0,max:100,step:1,value:Math.round(amount*100)});
  ui.amount.setAttribute('aria-label',cut?'Cut position, millimeters':'Exploded distance');
  if(cut)showStation();
  else{
    ui.measure.textContent=Math.round(amount*100)+'%';
    ui.measure.removeAttribute('title');
    ui.amount.removeAttribute('aria-valuetext');
  }
  workshop.cut(cut?axis:null,depth,flip);
  workshop.setExploded(mode==='exploded'?amount:0,mode==='exploded'?ui.breakdown.value:'');
  updateVisibility();
  if(options.fit!==false)view(options.camera||currentView);
}
function play(next){
  if(!workshop.clips.length||(next&&routeState))return;
  if(next&&playhead>=1)seek(0);
  if(next&&watched&&guided)trackAssembly();
  playing=next;
  ui.play.innerHTML=icon(playing?'pause':'play');
  ui.play.setAttribute('aria-label',playing?'Pause':'Play');
  previous=0;refresh();
}
function seek(t){
  playhead=Math.max(0,Math.min(1,t));
  if(bench){seekBench(playhead);return;}
  time=playhead*(service?14:720);
  ui.time.value=time;
  if(service){
    const step=Math.min(14,Math.floor(time)+1);
    ui.clock.textContent=playhead===1?'End':`${step}/14`;
    for(const b of ui.tree.querySelectorAll('.step')){
      const i=Number(b.dataset.step);
      b.setAttribute('aria-current',String(i===step));
      b.classList.toggle('done',i<step||playhead===1);
    }
    const title=playhead===1?'Bare block':workshop.meta.phases[step-1];
    if(ui.count.textContent!==title){
      ui.count.textContent=title;
      ui.tree.querySelector('[aria-current="true"]')?.scrollIntoView({block:'nearest'});
    }
    if(cues.length){
      const index=activeCue(cues,playhead*workshop.clips[1].duration);
      if(cueIndex!==index){
        releaseWatch();
        cueIndex=index;
        ui.operation.value=String(index);
        ui.operation.title=cues[index].title;
        ui.previousOp.disabled=!index;
        ui.nextOp.disabled=index===cues.length-1;
      }
    }
  }else{
    ui.clock.textContent=`${Math.round(time)}°`;
    const at=Math.floor(time/120)%6;
    [...ui.firing.children].forEach((b,i)=>pressed(b,at===i));
    const stroke=['Power','Exhaust','Intake','Compression'][Math.floor(time/180)%4];
    ui.motionText.textContent=`Cyl. 1 · ${stroke}`;
  }
  workshop.applyClip(service?1:0,playhead,vanos);
  timing?.draw(time,vanos);
  if(service&&guided)follow(workshop,time);
}

function trackAssembly(){
  if(bench)bench.follow(playhead);else follow(workshop,time);
}
function takeCamera(){
  const {camera,orbit,orthoH,width,height}=workshop;
  return {currentView,guided,position:camera.position.clone(),up:camera.up.clone(),
    zoom:camera.zoom,target:orbit.target.clone(),orthoH,width,height};
}
function returnCamera(saved){
  const {camera,orbit}=workshop;
  currentView=ui.angles.value=saved.currentView;
  camera.position.copy(saved.position);camera.up.copy(saved.up);camera.zoom=saved.zoom;
  orbit.target.copy(saved.target);workshop.orthoH=saved.orthoH;
  workshop.projection();orbit.update();
  if((saved.width!==workshop.width||saved.height!==workshop.height)&&currentView!=='custom')view(currentView);
  refresh();
}
function inspection(p){
  const box=ui.inspection;
  if(!p){releaseWatch();return;}
  play(false);releaseWatch();
  watched=p;workshop.highlight(p);
  const d=p.data;
  box.querySelector('b').textContent=d.display_name;
  box.querySelector('span').textContent=d.material;
  box.querySelector('[data-act=bench]').hidden=!!bench||!benches.all.has(d.service_unit);
  box.hidden=false;
}
function listBenches(){
  const active=bench.unit.family;
  ui.tree.innerHTML=benches.families.map(f=>{
    const unit=f.units[0];
    return `<button class="bench-card" data-bench="${unit.id}" aria-current="${f===active}">
      <img alt="" src="${f.image}" width="78" height="52">
      <span><b>${esc(f.title)}</b><small>${unit.parts.length} parts &nbsp;·&nbsp; ${unit.ops.length} moves</small></span>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg></button>`;
  }).join('');
  ui.unit.replaceChildren(...active.units.map(u=>new Option(u.variant,u.id)));
  ui.unit.value=bench.unit.id;ui.unitRow.hidden=active.units.length===1;
  ui.operation.replaceChildren(...bench.ops.map((op,i)=>new Option(
    `${String(i+1).padStart(2,'0')}  /  ${op.actions[0]}`,String(i))));
  ui.count.textContent=active.title;
  ui.showAll.textContent='Full teardown';
}
function showBench(id,fromPart=null){
  closeTiming();
  leavePassages();
  if(!benches?.all.size)return;
  const fromClip=service&&!bench;
  const inProgress=fromClip&&Array.from(benches.all.values()).find(unit=>
    unit.startsAt<=playhead*workshop.clips[1].duration&&unit.endsAt>playhead*workshop.clips[1].duration);
  const unit=benches.all.get(id)||inProgress||benches.all.get(lastBench)||benches.families[0].units[0];
  const scroll=bench?ui.tree.scrollTop:0;
  if(!service)switchClip(true);
  play(false);
  if(!bench)teardownState={playhead,tree:ui.tree.scrollTop,watched,camera:takeCamera(),inspecting:!ui.inspection.hidden};
  releaseWatch();
  bench=new Bench(workshop,unit);
  lastBench=unit.id;
  document.body.classList.add('on-bench');
  pressed(ui.removal,false);pressed(ui.workbench,true);
  ui.clip.value='bench';
  ui.time.max=bench.length;ui.time.step=.001;ui.time.setAttribute('aria-label','Bench progress');
  listBenches();
  ui.tree.scrollTop=scroll;
  ui.tree.querySelector('[aria-current="true"]')?.scrollIntoView({block:'nearest'});
  cueIndex=-1;
  guided=false;
  const motion=!matchMedia('(prefers-reduced-motion: reduce)').matches;
  const source=fromPart?unit.ops.findIndex(op=>op.parts.includes(fromPart)):inProgress===unit?
    unit.ops.findIndex(op=>op.start<=teardownState.playhead*workshop.clips[1].duration&&op.end>teardownState.playhead*workshop.clips[1].duration):-1;
  seek(source>=0?(source+(bench.ops[source].instant?.1:.43))/bench.length:0);
  if(motion)tracking(true);
  else{
    tracking(false);bench.follow(playhead);
    currentView=ui.angles.value='custom';
  }
  if(source>=0&&fromPart?.node.visible)inspection(fromPart);
  if(fromPart&&!unit.parts.includes(fromPart))releaseWatch();
}
function returning(){
  if(!bench)return;
  const saved=teardownState;
  play(false);releaseWatch();tracking(false);
  workshop.only=null;bench=null;teardownState=null;
  ui.unitRow.hidden=true;
  document.body.classList.remove('on-bench');
  ui.showAll.textContent='Parts list';
  ui.clip.value='service';
  pressed(ui.workbench,false);pressed(ui.removal,true);
  ui.time.max=14;ui.time.setAttribute('aria-label','Disassembly progress');
  cues=stages(workshop,ui.operation);
  renderSteps();cueIndex=-1;
  seek(saved.playhead);ui.tree.scrollTop=saved.tree;
  tracking(saved.camera.guided);returnCamera(saved.camera);
  if(saved.watched?.node.visible){
    if(saved.inspecting)inspection(saved.watched);
    else{watched=saved.watched;workshop.highlight(watched);}
  }
}
function seekBench(t){
  time=t*bench.length;ui.time.value=time;
  const i=bench.apply(t);
  if(watched&&!watched.node.visible)releaseWatch();
  if(cueIndex!==i){
    cueIndex=i;
    ui.operation.value=String(i);
    ui.operation.title=bench.ops[i].actions.join(' · ');
    ui.previousOp.disabled=!i;
    ui.nextOp.disabled=i===bench.length-1;
  }
  ui.clock.textContent=t===1?'End':`${i+1}/${bench.length}`;
  if(guided)bench.follow(t);
}

function focusWatch(){
  workshop.fit('custom',[watched],1.68);
  // Keep neighboring parts in shot, even for a thin snap ring.
  workshop.orthoH=Math.max(workshop.orthoH,.153*Math.max(1,workshop.height/workshop.width));
  workshop.projection();workshop.dirty();
}
function jumpAction(i,watch=null){
  if(bench){
    const op=bench.ops[i];if(!op)return;
    play(false);releaseWatch();seek((i+(op.instant?.14:.4))/bench.length);return;
  }
  const cue=cues[i];
  if(!cue)return;
  play(false);
  releaseWatch();
  const f=cue.immediate?.006:cue.units.size===1?.32:.24;
  seek((cue.start+f*(cue.end-cue.start))/workshop.clips[1].duration);
  if(watch?.node.visible){
    watched=watch;
    workshop.highlight(watch);
    if(guided)focusWatch();
    toast(watch.data.display_name);
  }
}
function switchClip(want){
  closeTiming();
  leavePassages();
  if(bench)returning();
  if(want===service)return;
  play(false);
  if(want){
    benchState={playhead,mode,depth,axis,sign:flip,amount,group:workshop.focusGroup,selected,isolating,...takeCamera(),
      only:workshop.only,tree:ui.tree.scrollTop,detail:ui.details.scrollTop,
      flags:workshop.order.map(p=>[p.hidden,p.removed])};
    setMode('assembled');
    deselect();
    workshop.only=null;
    for(const p of workshop.order){p.removed=false;p.hidden=false;}
  }
  releaseWatch();
  service=want;
  document.body.classList.toggle('servicing',service);
  ui.angles.querySelector('[value=guided]').hidden=!service;
  ui.serviceRow.hidden=!service||!cues.length;
  ui.showAll.textContent=service?'Parts list':'Show all';
  ui.clip.value=service?'service':'cycle';
  pressed(ui.removal,service);pressed(ui.assemblies,!service);
  ui.search.hidden=ui.cycleRow.hidden=service;
  ui.vanos.hidden=true;
  ui.settings.setAttribute('aria-expanded','false');
  ui.time.max=service?14:720;
  ui.time.step=service?.001:1;
  ui.time.setAttribute('aria-label',service?'Disassembly progress':'Crank angle');
  if(!service&&benchState){
    const saved=benchState;
    benchState=null;
    tracking(false);
    workshop.order.forEach((p,i)=>{[p.hidden,p.removed]=saved.flags[i];});
    workshop.only=saved.only;
    isolating=saved.isolating;
    currentView=ui.angles.value=saved.currentView;
    setMode(saved.mode,{axis:saved.axis,sign:saved.sign,amount:saved.amount,group:saved.group,depth:saved.depth,fit:false});
    seek(saved.playhead);
    if(saved.selected)select(saved.selected);else tree();
    ui.tree.scrollTop=saved.tree;ui.details.scrollTop=saved.detail;
    returnCamera(saved);
    return;
  }
  seek(0);
  if(service)renderSteps();else tree();
  ui.tree.scrollTop=0;
  if(service&&cues.length&&!matchMedia('(prefers-reduced-motion: reduce)').matches)tracking(true);
  else view('iso',undefined,service?1.25:1);
}
function renderSteps(){
  ui.tree.innerHTML=workshop.meta.phases.map((title,i)=>`<button class="step" data-step="${i+1}" aria-current="${i===0}">
    <b>${String(i+1).padStart(2,'0')}</b>${esc(title)}<span class="num">${workshop.order.filter(p=>p.data.removal_step===i+1).length}</span></button>`).join('');
}
function eye(id,label,visible){
  const text=esc(`${visible?'Hide':'Show'} ${label}`);
  return `<button class="eye" data-eye="${id}" aria-label="${text}" title="${text}">${icon(visible?'visible':'hidden')}</button>`;
}
function tree(){
  if(service)return;
  const q=ui.query.value.trim().toLowerCase();
  const entries=[];
  for(const key of workshop.groups){
    const title=workshop.meta.groups[key];
    const matches=group(key).filter(p=>!q||p.search.includes(q));
    if(!matches.length)continue;
    const open=!!q||expanded.has(key);
    const visible=matches.some(p=>p.node.visible);
    let rows='',sub='';
    if(open)for(const p of matches.sort((a,b)=>a.data.subassembly.localeCompare(b.data.subassembly)||a.index-b.index)){
      const d=p.data;
      if(sub!==d.subassembly){
        sub=d.subassembly;
        rows+=`<div class="sub">${esc(sub)}</div>`;
      }
      rows+=`<div class="row ${p===selected?'selected':''} ${p.node.visible?'':'dim'}">
        <button data-part="${d.part_id}"><i style="--mat:#${p.color}"></i>${esc(d.display_name)}</button>
        ${eye(d.part_id,d.display_name,p.node.visible)}</div>`;
    }
    entries.push(`<section class="group ${open?'open':''}">
      <div class="summary ${visible?'':'dim'}">
        <button data-group="${key}" aria-expanded="${open}"><span class="code">${key}</span>${esc(title)}<span class="num">${matches.length}</span></button>
        ${eye(key,title,visible)}
      </div>${rows}</section>`);
  }
  ui.tree.innerHTML=entries.join('')||'<p class="empty">No matching parts. Try a part name, assembly code or cylinder number.</p>';
  updateVisibility();
}
function deselect(){
  if(isolating){
    workshop.only=null;
    isolating=false;
    updateVisibility();
    view(currentView);
  }
  selected=null;workshop.highlight(null);
  ui.details.hidden=true;
}
function select(p,scroll=false){
  if(timing?.saved){if(!p)return;closeTiming();play(false);}
  if(service){inspection(p);return;}
  if(p&&workshop.focusGroup&&p.data.group!==workshop.focusGroup){
    setMode('exploded',{group:p.data.group});
  }
  if(!p){deselect();tree();return;}
  if(isolating&&selected!==p)deselect();
  selected=p;
  const d=p.data;
  expanded.add(d.group);
  workshop.highlight(p);
  const rows=[
    ['Assembly',workshop.meta.groups[d.group]],['Material',d.material],
    ['Quantity',d.quantity_in_engine],['Removal',`Step ${d.removal_step} · ${d.removal_distance_mm} mm`],
    ['Dimensions',d.dimension_confidence],...Object.entries(d.dimensions_mm||{}).map(([name,value])=>[name,`${value} mm`]),
  ];
  const blockers=d.blocked_by.filter(id=>!part(id)?.removed);
  const core=routes&&({BLK_block:'inlet',HED_head:'ports',COL_return:'return',TIM_case:'volute',INT_collector:'plenum',EXH_header_front:'bank1',EXH_header_rear:'bank2'})[d.part_id];
  ui.details.hidden=false;
  ui.details.innerHTML=`<button class="close" data-op="close" aria-label="Deselect part">×</button>
    <h2>${esc(d.display_name)}</h2><code>${esc(d.part_id)}</code>
    <div class="tools"><button class="solid" data-op="solo">${isolating?'Show assembly':'Isolate'}</button>
      <button data-op="focus">Focus</button><button data-op="remove">${p.removed?'Refit':'Remove'}</button></div>
    <div class="action-set">${core?`<button class="show-action" data-core="${core}">See passages</button>`:''}${d.service_actions?.length?'<button class="show-action" data-op="watch">Show in teardown →</button>':''}
    ${benches?.all.has(d.service_unit)?'<button class="show-action" data-op="bench">Open on bench</button>':''}</div>
    <dl>${rows.map(([k,v])=>`<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
    ${d.notes?`<p>${esc(d.notes)}</p>`:''}
    ${d.catalog?.length?`<p>${esc(d.catalog.join(' · '))}</p>`:''}
    ${blockers.length?`<p>Remove first (${blockers.length})</p><div class="tools"><button data-next="${blockers[0]}">${esc(part(blockers[0]).data.display_name)} →</button></div>`:''}`;
  ui.details.scrollTop=0;tree();
  if(scroll)ui.tree.querySelector('.selected')?.scrollIntoView({block:'nearest'});
}
function operate(op){
  const p=selected;if(!p)return;
  if(op==='close'){select(null);return;}
  if(op==='bench'){showBench(p.data.service_unit,p);return;}
  if(op==='watch'){
    const actions=p.data.service_actions||[];
    const cue=actions.find(a=>a.unit===p.data.part_id&&a.stow)||actions.at(-1);
    if(cue){
      switchClip(true);
      jumpAction(activeCue(cues,cue.start_s),p);
      ui.tree.querySelector('[aria-current="true"]')?.scrollIntoView({block:'nearest'});
    }
    return;
  }
  if(op==='solo'){
    isolating=!isolating;
    p.hidden=false;p.removed=false;
    workshop.only=isolating?x=>x===p:null;
    if(mode!=='assembled')setMode('assembled',{fit:false});
    updateVisibility();view(currentView);
  }else if(op==='focus'){
    p.hidden=false;
    if(p.removed){toast('Refit this part to focus it.');return;}
    updateVisibility();view(currentView,[p],1.8);
  }else if(op==='remove'){
    const first=p.data.blocked_by.find(id=>!part(id).removed);
    if(!p.removed&&first){toast(`First remove ${part(first).data.display_name}.`);return;}
    if(isolating){deselect();}
    p.removed=!p.removed;p.hidden=false;
    updateVisibility();
  }
  select(p);
}
function toggle(id){
  if(isolating)deselect();
  const list=part(id)?[part(id)]:group(id);
  const shown=list.some(p=>p.node.visible);
  for(const p of list){p.hidden=shown;if(!shown)p.removed=false;}
  updateVisibility();tree();
}
function showAll(reset=false){
  closeTiming();
  leavePassages();
  play(false);
  if(service)switchClip(false);
  deselect();workshop.only=null;
  for(const p of workshop.order){p.hidden=false;p.removed=false;}
  ui.query.value='';expanded.clear();
  if(workshop.focusGroup&&!reset)setMode('exploded');
  if(reset){
    setPhase(130,83);setMode('assembled');seek(0);
  }
  updateVisibility();tree();view(reset?'iso':currentView);
}
function setPhase(intake,exhaust){
  vanos={intake,exhaust};
  for(const id of ['intake','exhaust']){
    ui[id].value=vanos[id];
    ui[id].nextElementSibling.textContent=vanos[id]+'°';
  }
  seek(playhead);
}
// Bridge a photograph, drawing or exact film time back to the live model.
// Only the gallery's known views can change the stand. Closing it normally
// leaves the camera, selected parts and playback position untouched.
async function inspectView(filename,seconds=0){
  if(workshop.meta.stage!==7||typeof filename!=='string'||filename.length>80||!Number.isFinite(seconds))return false;
  const stem=filename.replace(/\.(webp|png|mp4)$/,'');
  const angles=new Map([['S54-inlet','iso'],['S54-nose','front'],['S54-flywheel','rear'],
    ['S54-exhaust','rearIso'],['S54-top','top'],
    ...['iso','front','rear','rearIso','intake','exhaust','top','bottom'].map(k=>[k,k])]);
  const pipes=['passages-cooling','passages-intake','passages-head','passages-exhaust'].indexOf(stem);
  const movie=['S54-cycle','S54-teardown','S54-Six-Cylinders'].includes(stem);
  const section=['section-longitudinal','section-cylinder-1'].includes(stem);
  const exploded=['labelled','exploded'].includes(stem)||workshop.groups.includes(stem);
  if(pipes===-1&&!movie&&!section&&!exploded&&!angles.has(stem))return false;
  for(const dialog of document.querySelectorAll('dialog[open]'))dialog.close('inspect');
  if(pipes!==-1){
    await openPassages();
    if(routeState)routes.show(pipes);
    return !!routeState;
  }
  if(stem==='S54-teardown'){
    play(false);
    switchClip(true);
    releaseWatch();
    tracking(true);
    seek(seconds/84);
    return true;
  }
  if(stem==='S54-Six-Cylinders'){
    showAll(true);
    seek(seconds/8);
    setMode('section',{axis:'y',camera:'intake'});
    return true;
  }
  if(stem==='S54-cycle'){
    showAll(true);
    const t=Math.min(1,Math.max(0,seconds/24));
    const k=Math.min(3,Math.floor(t*4));
    for(const {data} of workshop.order){
      const show=k===0?data.group==='ROT':k===2?
        data.group==='HED'&&/Cylinder | followers| cam$/.test(data.subassembly):
        ['ROT','BLK','HED','TIM','VAN','IGN','OIL'].includes(data.group);
      part(data.part_id).hidden=!show;
    }
    seek(t);
    if(k===1||k===3)setMode('section',{axis:'y',camera:'intake'});
    else{updateVisibility();view(k===0?'iso':'deckIso');}
    tree();
    return true;
  }
  showAll(true);
  if(angles.has(stem))view(angles.get(stem));
  else if(section){
    const long=stem==='section-longitudinal';
    setMode('section',{axis:long?'y':'x',camera:long?'intake':'front'});
  }else if(exploded){
    amount=1;
    ui.breakdown.value=workshop.groups.includes(stem)?stem:'';
    ui.breakdown.onchange();
    if(!workshop.focusGroup&&((ui.names.getAttribute('aria-pressed')==='true')!==(stem==='labelled')))ui.names.click();
  }
  return true;
}
// The film camera borrows the existing workshop. Do not rebuild a second
// engine, mutate the inspection flags, or advance the editor's timeline.
function filmSession(){
  pauseStand();
  for(const d of document.querySelectorAll('dialog[open]'))d.close();
  const saved=takeCamera(),w=workshop,ratio=w.renderer.getPixelRatio();
  // Camera-only cuts never change the Section UI, selection or playhead.
  const section=w.section?[axis,depth,flip]:[null,0,1];
  const canScan=!routeState&&!service&&!bench&&!w.only&&!timing?.saved&&['assembled','section'].includes(mode);
  let clipping=false;
  const expose=(direction,mm,side=1)=>{
    if(direction&&canScan){w.cut(direction,mm,side);clipping=true}
    else if(clipping){w.cut(...section);clipping=false}
  };
  const total=bench?.length||(service?14:1);
  const step=Math.min(total-1,Math.floor(playhead*total));
  const operation=bench?'Bench step':service?'Chapter '+(step+1):'720° cycle';
  const choices=routeState?[]:[['hold','Hold position'],['step',operation],
    ...(total>1?[['all',bench?'Whole unit':'All chapters']]:[]),['reverse','Reverse']];
  const advance=t=>{
    if(bench)bench.apply(t);
    else if(!routeState)w.applyClip(service?1:0,t,vanos);
  };
  const evaluate=(motion,u)=>{
    const t=motion==='all'?u:motion==='hold'?playhead:
      service||bench?(step+(motion==='reverse'?1-u:u))/total:
        ((playhead+(motion==='reverse'?-u:u))%1+1)%1;
    advance(t);
  };
  recording=true;
  w.orbit.enabled=false;
  return {saved,choices,move:evaluate,expose,canScan,defaultMotion:(!choices.length||mode==='exploded'||service||bench)?'hold':'step',
    finish(){
      expose(null);
      advance(playhead);
      w.renderer.setPixelRatio(ratio);
      w.orbit.enabled=true;
      recording=false;
      returnCamera(saved);
      refresh();
    }};
}
function pauseStand(){
  play(false);
  if(ui.gallery.open)ui.reviewFrame.contentWindow.postMessage('s54-pause',location.origin);
}
function connect(){
  ui.timingTab.onclick=openTiming;
  ui.leaveTiming.onclick=closeTiming;
  ui.guide.onclick=()=>{play(false);ui.notes.showModal();};
  // Keep the live stand mounted underneath the reference viewer.
  function gallery(checks){
    play(false);
    if(ui.notes.open)ui.notes.close();
    const section=checks?'checks':'photos';
    if(!ui.reviewFrame.hasAttribute('src')){
      ui.reviewFrame.src='review/?embed=1&stage='+workshop.meta.stage+'#'+section;
    }else if(checks)ui.reviewFrame.contentWindow.postMessage({reviewSection:section},location.origin);
    ui.gallery.returnValue='';ui.gallery.showModal();
    ui.reviewFrame.focus();
  }
  ui.openGallery.onclick=()=>gallery(false);
  ui.openChecks.onclick=e=>{e.preventDefault();gallery(true);};
  ui.gallery.addEventListener('close',()=>{
    ui.reviewFrame.contentWindow.postMessage('s54-pause',location.origin);
    (ui.gallery.returnValue==='inspect'?ui.model:ui.openGallery).focus({preventScroll:true});
  });
  ui.gallery.addEventListener('click',e=>{if(e.target===ui.gallery)ui.gallery.close();});
  window.addEventListener('message',e=>{
    if(e.origin!==location.origin||e.source!==ui.reviewFrame.contentWindow||!ui.gallery.open)return;
    if(e.data==='s54-gallery-close')ui.gallery.close();
    if(typeof e.data?.inspectFile==='string'){
      ui.gallery.close('inspect');
      inspectView(e.data.inspectFile,e.data.seconds);
    }
  });
  ui.angles.onchange=()=>view(ui.angles.value);
  ui.tracking.onclick=()=>tracking(!guided);
  ui.operation.onchange=()=>jumpAction(Number(ui.operation.value));
  ui.previousOp.onclick=()=>jumpAction(cueIndex-1);
  ui.nextOp.onclick=()=>jumpAction(cueIndex+1);
  ui.zoomIn.onclick=()=>{tracking(false);workshop.zoom(1.25);};
  ui.zoomOut.onclick=()=>{tracking(false);workshop.zoom(.8);};
  ui.home.onclick=()=>service?tracking(true):view();
  ui.expand.onclick=()=>pressed(ui.expand,document.body.classList.toggle('expanded'));
  ui.mode.onclick=e=>{if(e.target.dataset.mode)setMode(e.target.dataset.mode);};
  ui.amount.oninput=()=>setMode(mode,mode==='section'?{depth:+ui.amount.value,sign:flip,fit:false}:
    {amount:+ui.amount.value/100,group:ui.breakdown.value});
  ui.breakdown.onchange=()=>{
    const key=ui.breakdown.value;
    deselect();
    workshop.only=null;
    if(key)for(const p of group(key)){p.hidden=false;p.removed=false;}
    if(key){
      expanded.clear();expanded.add(key);
      ui.query.value='';
    }
    setMode('exploded',{group:key,camera:'iso'});
    tree();
    if(key)ui.tree.querySelector('.group.open')?.scrollIntoView({block:'start'});
    else ui.tree.scrollTop=0;
  };
  ui.cutFinish.onchange=()=>{
    workshop.cutFinish=ui.cutFinish.value;
    workshop.dirty();
  };
  ui.plane.onchange=()=>{
    const picked=stations.get(ui.plane.value);
    if(picked)setMode('section',{axis:picked.axis,depth:picked.depth,camera:({x:'front',y:'intake',z:'top'})[picked.axis]});
  };
  ui.flip.onclick=()=>setMode('section',{depth,sign:-flip,camera:({front:'rear',rear:'front',intake:'exhaust',exhaust:'intake',top:'bottom',bottom:'top'})[currentView]||currentView});
  ui.assemblies.onclick=()=>switchClip(false);
  ui.removal.onclick=()=>switchClip(true);
  ui.workbench.onclick=()=>{if(!bench)showBench(selected?.data.service_unit,selected);};
  ui.unit.onchange=()=>showBench(ui.unit.value);
  ui.inspection.onclick=e=>{
    const action=e.target.closest('button')?.dataset.act;
    const p=watched;
    if(!action||!p)return;
    if(action==='bench'){showBench(p.data.service_unit,p);return;}
    if(action==='inspect'){
      switchClip(false);deselect();
      p.removed=false;p.hidden=false;ui.query.value='';
      updateVisibility();select(p,true);view('custom',[p],1.95);
    }else releaseWatch();
  };
  ui.restore.onclick=()=>showAll(true);
  ui.showAll.onclick=()=>bench?returning():service?switchClip(false):showAll();
  ui.query.oninput=()=>{tree();ui.tree.scrollTop=0;};
  ui.tree.onclick=e=>{
    const d=e.target.closest('button')?.dataset;
    if(!d)return;
    if(d.bench){showBench(d.bench);return;}
    if(d.group){
      if(ui.query.value){ui.query.value='';expanded.add(d.group);}
      else if(expanded.has(d.group))expanded.delete(d.group);else expanded.add(d.group);
      tree();
    }else if(d.eye)toggle(d.eye);
    else if(d.part)select(part(d.part));
    else if(d.step){play(false);seek((Number(d.step)-1)/14);}
  };
  ui.details.onclick=e=>{
    const d=e.target.closest('button')?.dataset;
    if(d?.core)openPassages(d.core);
    else if(d?.next)select(part(d.next),true);
    else if(d?.op)operate(d.op);
  };
  ui.play.onclick=()=>play(!playing);
  ui.clip.onchange=()=>ui.clip.value==='bench'?showBench(selected?.data.service_unit,selected):switchClip(ui.clip.value==='service');
  ui.time.oninput=()=>{play(false);seek(Number(ui.time.value)/Number(ui.time.max));};
  ui.firing.innerHTML=fire.map((c,i)=>`<button title="Fire cylinder ${c}" data-cyl="${i}">${c}</button>`).join('');
  ui.firing.onclick=e=>{if(e.target.dataset.cyl!=null){play(false);seek(+e.target.dataset.cyl/6);}};
  ui.settings.onclick=()=>{
    if(timing?.saved){closeTiming();return;}
    ui.vanos.hidden=!ui.vanos.hidden;
    ui.settings.setAttribute('aria-expanded',String(!ui.vanos.hidden));
    ui.settings.lastElementChild.textContent=ui.vanos.hidden?'+':'−';
  };
  ui.intake.oninput=ui.exhaust.oninput=()=>setPhase(+ui.intake.value,+ui.exhaust.value);
  ui.defaults.onclick=()=>setPhase(130,83);
  workshop.orbit.addEventListener('start',()=>{ui.tooltip.hidden=true;if(guided)tracking(false);});
  ui.model.addEventListener('pointerdown',e=>{canvasDown=[e.clientX,e.clientY];});
  ui.model.addEventListener('pointerup',e=>{
    if(canvasDown&&Math.hypot(e.clientX-canvasDown[0],e.clientY-canvasDown[1])<5&&e.button===0){
      const hit=workshop.pick(e);
      if(routeState){if(hit)routes.select(hit.key);}
      else select(hit,true);
    }
    canvasDown=null;
  });
  ui.model.addEventListener('pointerleave',()=>{ui.tooltip.hidden=true;});
  ui.model.addEventListener('pointermove',e=>{
    clearTimeout(priorHit);
    ui.tooltip.hidden=true;
    if(e.buttons||e.pointerType!=='mouse'||playing)return;
    priorHit=setTimeout(()=>{
      const p=workshop.pick(e);
      if(!p)return;
      const r=ui.model.getBoundingClientRect(),box=ui.tooltip;
      box.textContent=p.data.display_name;box.hidden=false;
      box.style.left=Math.min(e.clientX-r.left+16,r.width-box.offsetWidth-5)+'px';
      box.style.top=Math.min(e.clientY-r.top+14,r.height-box.offsetHeight-5)+'px';
    },160);
  });
  ui.model.addEventListener('keydown',e=>{
    const h={ArrowLeft:-1,ArrowRight:1}[e.key];
    const v={ArrowUp:-1,ArrowDown:1}[e.key];
    if(guided&&(h||v||'+=-'.includes(e.key)))tracking(false);
    if(h||v){
      const o=workshop.orbit,c=workshop.camera;
      const p=c.position.clone().sub(o.target);
      p.applyAxisAngle(c.up,(h||0)*.12);
      p.applyAxisAngle(c.up.clone().cross(p).normalize(),(v||0)*.12);
      c.position.copy(o.target).add(p);o.update();
      currentView=ui.angles.value='custom';
    }else if(e.key==='+'||e.key==='=')workshop.zoom(1.2);
    else if(e.key==='-')workshop.zoom(1/1.2);
    else if(e.key===' ')play(!playing);
    else return;
    e.preventDefault();
  });
  ui.model.addEventListener('pointermove',e=>{if(e.buttons)ui.angles.value=currentView='custom';});
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&!document.querySelector('dialog[open]')){
      if(document.body.classList.contains('expanded'))ui.expand.click();
      else if(routeState)leavePassages();
      else if(timing?.saved)closeTiming();
      else if(service&&watched)releaseWatch();
      else if(bench)returning();
      else if(!selected && window.parent!==window)window.parent.postMessage('s54-close',location.origin);
      else select(null);
    }
  });
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseStand();});
  new ResizeObserver(()=>{
    if(recording)return;
    if(ui.model.clientWidth===workshop.width&&ui.model.clientHeight===workshop.height)return;
    workshop.resize();
    if(guided&&watched&&!playing&&ui.inspection.hidden)focusWatch();
    else if(guided)trackAssembly();
    else if(currentView!=='custom')view(currentView);
  }).observe(ui.view);
}

// Used by the reproducible render sheet and browser regression tests.
function pose(options={}){
  closeTiming();
  play(false);
  if(bench)returning();
  if(service!==!!options.service)switchClip(!!options.service);
  if(!service){
    deselect();
    const g=options.group;
    workshop.only=g?p=>g.split(',').includes(p.data.group):null;
    const keep=options.keep?new Set(options.keep):null;
    for(const p of workshop.order){
      p.hidden=keep?!keep.has(p.data.part_id):!!options.hide?.includes(p.data.part_id);
      p.removed=false;
    }
    setMode(options.mode||'assembled',{...options,fit:false});
    setPhase(options.intake??130,options.exhaust??83);
    seek((options.theta||0)/720);
  }else seek((options.step||0)/14);
  view(options.camera||(service?'guided':'iso'),undefined,options.padding||1);
  if(options.zoom)workshop.zoom(options.zoom);
  if(options.select)select(part(options.select));
  workshop.draw();updateAxis();annotate?.();
}
function qualityControl(){
  let high=url===editions[1];
  const button=ui.quality;
  let fade;
  function update(){
    pressed(button,high);
    ui.download.href=editions[Number(high)];
    ui.download.title=high?'Download full-detail GLB · 62 MB':'Download real-time GLB · 38 MB';
    button.title=high?'Return to the real-time model · 1.49M triangles':'Load full detail · 3.11M triangles · 62 MB';
    button.textContent='HD';
    button.disabled=false;
    button.removeAttribute('aria-busy');
  }
  button.hidden=false;
  update();
  button.onclick=async()=>{
    button.disabled=true;
    button.setAttribute('aria-busy','true');
    button.textContent='…';
    try{
      await workshop.swapDetail(editions[Number(!high)],e=>{
        if(e.lengthComputable)button.textContent=Math.min(99,Math.floor(100*e.loaded/e.total))+'%';
      });
      high=!high;
      clearTimeout(fade);
      ui.qualityStatus.hidden=false;
      ui.qualityStatus.innerHTML=(high?'3.11M':'1.49M')+'<span> triangles</span>';
      fade=setTimeout(()=>ui.qualityStatus.hidden=true,3200);
    }catch(err){
      ui.qualityStatus.hidden=true;
      console.warn('Could not switch S54 detail',err);
      toast('Could not switch detail. The current model is still active.');
    }finally{update();}
  };
}

async function init(){
  if(capture)document.body.classList.add('capture');
  if(window.parent!==window){
    ui.back.onclick=e=>{e.preventDefault();window.parent.postMessage('s54-close',location.origin);};
  }
  ui.download.href=url;
  workshop=new Workshop(ui.model,refresh,capture);
  await workshop.load(url,e=>{if(e.lengthComputable)ui.loader.querySelector('progress').value=e.loaded*100/e.total;});
  let i=0;
  for(const p of workshop.parts.values()){
    const d=p.data;
    p.index=i++;
    p.search=[d.part_id,d.display_name,d.subassembly,d.group,workshop.meta.groups[d.group],...(d.catalog||[])].join(' ').toLowerCase();
    p.color=p.meshes[0].material.color.getHexString();
  }
  buildStations(workshop.meta.datum);
  for(const key of workshop.groups)ui.breakdown.add(new Option(workshop.meta.groups[key],key));
  cues=stages(workshop,ui.operation);
  benches=assemblies(workshop);
  ui.workbench.hidden=ui.clip.querySelector('[value=bench]').hidden=!benches.all.size;
  ui.total.textContent=int(workshop.parts.size);
  if(!workshop.clips.length){
    ui.transport.hidden=true;
    ui.removal.disabled=true;
    ui.view.querySelector('.identity p').textContent='Construction datums · Stage 1';
  }
  ui.settings.disabled=!workshop.parts.has('HED_camshaft_intake');
  if(workshop.meta.stage===7){
    qualityControl();
    timing=new Timing(workshop,ui,fire,{view,seek:t=>{play(false);seek(t);},update:()=>seek(playhead)});
    routes=new Passages(workshop,ui,{fit:view,inspect:seeHost});
    ui.flowEntry.hidden=false;
  }
  connect();
  annotate=callouts(workshop,ui,key=>{
    ui.breakdown.value=key;
    ui.breakdown.onchange();
  },capture&&params.has('labels'));
  ready=true;
  tree();seek(0);
  if(params.get('mode')==='exploded')setMode('exploded',{group:params.get('group')});
  if(params.get('mode')==='passages')await openPassages();
  if(params.get('mode')==='section')setMode('section',{camera:'intake'});
  if(!routeState&&params.has('part')&&part(params.get('part')))select(part(params.get('part')),true);
  if(params.get('mode')==='timing')openTiming();
  if(params.has('inspect'))await inspectView(params.get('inspect'),Number(params.get('at')));
  workshop.draw();updateAxis();annotate?.();
  ui.loader.hidden=true;
  window.stand={workshop,filmSession,inspectView,pose,view,seek,play,pause:pauseStand,select,showAll,setMode,setPhase,switchClip,showBench,
    get state(){return {time,frame,playhead,mode:timing?.saved?'timing':mode,service,
      section:mode==='section'?{axis,depth,sign:flip,station:ui.plane.value}:null,
      timing:timing?.saved?{cylinder:timing.cylinder,plan:timing.plan}:null,passages:routeState?{system:routes.index,region:routes.key}:null,bench:bench?.unit.id||null,currentView,guided,cueIndex,vanos,playing,selected:selected?.data.part_id};}};
}
init().catch(err=>{
  console.error(err);window.standError=err.message;
  ui.loader.innerHTML=location.protocol==='file:'?'<span>Open the site through its local web server to load the engine.</span>':
    '<span>Could not start the 3D viewer. Check WebGL 2 and reload.</span>';
});
