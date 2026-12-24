import {ratios,compose,stageShots,freshMove,roadPose,cutAt,shutterSample} from './camera.js';
import {Reel} from './reel.js';
import {takeLink} from './takes.js';
import {RollingSound} from './rolling-sound.js';
import {engineCamera} from './engine-take.js';
import {surface,makeClip,dimensions,download} from './export.js';
const icon=k=>`<svg aria-hidden="true"><use href="#ic-${k}"/></svg>`;
const options=rows=>rows.map(([k,name])=>`<option value="${k}">${name}</option>`).join('');
const clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n));
const defaults={lens:55,height:0,speed:55,track:'express',shutter:90,wet:0,lights:'auto',grade:'neutral',side:'near',paper:'ink',action:'hold',enlarge:100};
const numeric=['lens','height','speed','wet','shutter','enlarge'];
const controls=[...numeric,'track','lights','grade','side','paper','action'];
const grades={neutral:'none',print:'contrast(1.13) saturate(.91) sepia(.14)',chrome:'contrast(1.12) saturate(.76) hue-rotate(9deg)',mono:'grayscale(1) contrast(1.2)'};
const scenes={
  coast:{name:'Last light',id:'golden',track:'express',preset:'track',wet:22,speed:48},
  city:{name:'After rain',id:'city',track:'express',preset:'follow',wet:87,speed:51},
  mountain:{name:'Alpine run',id:'alpine',track:'alpine',preset:'pass',wet:0,speed:52},
  tunnel:{name:'Night tunnel',id:'garage',track:'tunnel',preset:'lead',wet:64,speed:63}
};
const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
const style=document.createElement('link');
style.rel='stylesheet';style.href=new URL('shot.css',import.meta.url);
document.head.append(style);
export class ShotRoom{
  constructor({el,report,lights}){
    this.el=el;this.report=report;this.lights=lights;
    this.subjects={};this.selected={cinema:'reel',roller:'lead',photo:'free'};
    this.settings={type:'cinema',aspect:matchMedia('(max-width:650px) and (orientation:portrait)').matches?'square':'wide',duration:12,...defaults,grid:false};
    this.paths=new Map();this.pointers=new Map();
    this.el.innerHTML=`<div class="shot-top">
      <div class="shot-tabs" role="group" aria-label="Camera mode">
        <button data-camera="cinema">${icon('camera')}Cinematic</button>
        <button data-camera="roller">${icon('roller')}Roller</button>
        <button data-camera="photo">${icon('shoot')}Photo</button>
        <button id="subject" hidden></button>
      </div>
      <div class="shot-scenes drive-only" role="group" aria-label="Road and lighting presets">
        ${Object.entries(scenes).map(([k,r])=>`<button data-scene="${k}"><i></i>${r.name}</button>`).join('')}
      </div>
      <div class="shot-tools">
        <button id="copyShot" class="icon-btn" title="Copy a link to this car and shot" aria-label="Copy shot link">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 13a4 4 0 0 0 6 0l4-4a4.2 4.2 0 0 0-6-6l-2.5 2.5M14 11a4 4 0 0 0-6 0l-4 4a4.2 4.2 0 0 0 6 6l2.5-2.5"/></svg>
        </button>
        <button id="grid" class="icon-btn" title="Rule of thirds" aria-label="Rule of thirds" aria-pressed="false">${icon('grid')}</button>
        <button id="clean" class="icon-btn" title="Hide controls (H)" aria-label="Hide controls">${icon('screen')}</button>
      </div>
    </div>
    <button id="reveal" aria-label="Show controls" hidden>${icon('screen')}Show controls</button>
    <dialog id="shotLink" aria-labelledby="linkTitle"><form method="dialog">
      <h2 id="linkTitle">Your shot link</h2>
      <p>Copy this address to reopen the shot on a computer running the same M3 Studio site.</p>
      <input readonly aria-label="Shot link"><button>Done</button>
    </form></dialog>
    <div id="matte"></div>
    <div class="shot-deck">
      <div id="pathKeys" hidden>
        <button data-end="0">A · Start</button><button data-end="1">B · End</button>
        <span>Choose an end, then drag and zoom to frame it.</span>
      </div>
      <div id="cutEditor" hidden>
        <div id="cutList" role="group" aria-label="Reel sequence"></div>
        <div class="cut-tools">
          <select id="cutCamera" aria-label="Camera for selected cut"></select>
          <button id="cutBefore" aria-label="Move cut earlier" title="Move earlier">←</button>
          <button id="cutAfter" aria-label="Move cut later" title="Move later">→</button>
          <button id="cutAdd" aria-label="Add a cut after this one">+ Add</button>
          <button id="cutRemove" aria-label="Remove this cut">Remove</button>
          <output id="cutSpan"></output>
          <button id="cutReset" title="Restore the default sequence and framing">Reset reel</button>
        </div>
      </div>
      <div class="shot-timeline">
        <button id="editCuts" aria-controls="cutEditor" aria-expanded="false" hidden>Edit cuts</button>
        <button id="sound" class="icon-btn drive-only" aria-label="Enable engine effects" aria-pressed="false">${icon('muted')}</button>
        <button id="motion" class="icon-btn" aria-label="Play">${icon('play')}</button>
        <input type="range" min="0" max="1000" step="1" value="0" id="scrub" aria-label="Camera position">
        <output id="duration"></output>
        <label><span class="only-sr">Clip length</span><select id="seconds">${options([[4,'4 s'],[8,'8 s'],[12,'12 s'],[18,'18 s'],[24,'24 s']])}</select></label>
      </div>
      <div class="shot-main">
        <label><span>Shot</span><select id="preset"></select></label>
        <label><span>Frame</span><select id="ratio">${options([['fit','Fit'],['wide','2.39:1'],['hd','16:9'],['portrait','9:16'],['square','1:1']])}</select></label>
        <label class="drive-only"><span>Road</span><select id="track">${options([['express','Viaduct'],['tunnel','Tunnel'],['alpine','Alpine pass']])}</select></label>
        <label class="engine-only" id="actionRow"><span>Motion</span><select id="action"></select></label>
        <button id="options" aria-expanded="false" aria-label="Adjust shot" aria-controls="adjust">${icon('parts')}<span>Adjust</span></button>
        <div class="shot-save">
          <button id="still" aria-label="Save still" title="Save the current frame as a PNG">${icon('shoot')}<span>Save still</span></button>
          <button id="film" aria-label="Export clip" title="Render and download a camera clip">${icon('camera')}<span>Export clip</span></button>
        </div>
      </div>
      <div id="adjust" hidden>
        <label class="engine-only"><span>Zoom <output></output></span><input id="enlarge" type="range" min="55" max="220"></label>
        <label class="engine-only"><span>Backdrop</span><select id="paper">${options([['ink','Graphite'],['paper','Paper'],['midnight','Midnight'],['clear','Clear PNG']])}</select></label>
        <label class="car-only"><span>Lens <output></output></span><input id="lens" type="range" min="28" max="105"></label>
        <label class="car-only"><span>Height <output></output></span><input id="height" type="range" min="-45" max="150"></label>
        <label><span>Colour</span><select id="grade">${options([['neutral','Natural'],['print','Warm print'],['chrome','Chrome'],['mono','Black & white']])}</select></label>
        <label class="car-only" id="flipView"><span>Camera side</span><select id="side">${options([['near','Original'],['other','Opposite']])}</select></label>
        <label><span>Export size</span><select id="size">${options([[1280,'HD'],[1920,'Full HD'],[2560,'QHD']])}</select></label>
        <label class="drive-only"><span>Speed <output></output></span><input id="speed" type="range" min="0" max="120"></label>
        <label class="drive-only"><span>Shutter</span><select id="shutter">${options([[0,'Freeze'],[45,'45°'],[90,'90°'],[180,'180°']])}</select></label>
        <label class="drive-only"><span>Wet road <output></output></span><input id="wet" type="range" min="0" max="100"></label>
        <label class="drive-only"><span>Headlights</span><select id="lightsMode">${options([['auto','Auto'],['on','Low beams'],['off','Running lights']])}</select></label>
        <button id="resetShot">Reset</button>
      </div>
    </div>
    <div id="producing" hidden><div role="status"><b>Rendering frames</b><progress value="0" max="1"></progress><small></small><button id="cancelFilm">Cancel</button></div></div>`;
    const $=s=>el.querySelector(s);
    this.$=$;
    this.sound=new RollingSound(this);
    this.reel=new Reel(this);
    window.addEventListener('pagehide',()=>this.reel.flush());
    const field=id=>$('#'+(id==='lights'?'lightsMode':id));
    this.field=field;
    this.area=document.getElementById('canvasArea');this.surfaces=document.getElementById('surfaces');
    const s=this.settings;
    this.subjects.car={selected:this.selected,settings:{...s}};
    this.subjects.engine={selected:{cinema:'sweep',photo:'still'},settings:{...s,aspect:s.aspect==='square'?'square':'hd',duration:8}};
    $('#subject').onclick=()=>window.M3Studio.open('shoot','e46',!this.engine);
    this.resize=()=>{if(this.car&&!this.busy)this.layout()};
    this.observer=new ResizeObserver(this.resize);
    this.observer.observe(this.area);
    this.observer.observe($('.shot-deck'));
    this.observer.observe($('.shot-top'));
    for(const b of el.querySelectorAll('[data-scene]'))b.onclick=()=>this.scene(b.dataset.scene);
    for(const b of el.querySelectorAll('[data-end]'))b.onclick=()=>this.point(+b.dataset.end);
    for(const b of el.querySelectorAll('[data-camera]'))b.onclick=()=>this.choose(b.dataset.camera);
    $('#preset').onchange=e=>{this.selected[s.type]=e.target.value;this.startShot()};
    $('#ratio').onchange=e=>{s.aspect=e.target.value;this.layout()};
    $('#seconds').onchange=e=>{this.position*=+e.target.value/s.duration;s.duration=+e.target.value;this.reel.update(true);this.refresh()};
    $('#motion').onclick=()=>this.play(!this.playing);
    $('#scrub').oninput=e=>{this.play(false);this.position=s.duration*e.target.value/1000;this.showPoints();this.refresh()};
    $('#grid').onclick=()=>{s.grid=!s.grid;this.grid()};
    $('#copyShot').onclick=()=>this.share();
    $('#clean').onclick=()=>this.clean(true);
    $('#reveal').onclick=()=>this.clean(false);
    this.reveal=()=>{
      if(!this.hidden)return;
      $('#reveal').classList.remove('away');clearTimeout(this.away);
      this.away=setTimeout(()=>$('#reveal').classList.add('away'),1700);
    };
    window.addEventListener('pointermove',this.reveal,{passive:true});
    window.addEventListener('pointerdown',this.reveal,{passive:true});
    $('#options').onclick=()=>this.adjust($('#adjust').hidden);
    $('#still').onclick=()=>this.renderFile(false);
    $('#film').onclick=()=>this.renderFile(true);
    $('#cancelFilm').onclick=()=>this.busy?.abort();
    $('#resetShot').onclick=()=>{
      Object.assign(s,defaults);
      this.pan=freshMove();
      if(this.reel.current){this.reel.current.move=freshMove();this.reel.save()}
      if(this.isPath)this.paths.delete(this.take);
      this.sync();this.refresh();
    };
    for(const id of controls){
      field(id).oninput=e=>{
        s[id]=numeric.includes(id)?+e.target.value:e.target.value;
        this.sync();this.refresh();
      };
    }
    document.addEventListener('visibilitychange',()=>{if(document.hidden&&this.car)this.play(false)});
    const matte=$('#matte');
    const touches=()=>{
      const [a,b]=[...this.pointers.values()];
      if(!a)return null;
      if(!b)return a;
      return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,gap:Math.hypot(a.x-b.x,a.y-b.y)};
    };
    const press=()=>{const pos=touches();this.drag=pos&&{...pos,...this.editMove()}};
    matte.onpointerdown=e=>{
      if(this.busy||![0,2].includes(e.button))return;
      this.pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,pan:e.button===2||e.shiftKey});
      matte.setPointerCapture(e.pointerId);press();
    };
    matte.oncontextmenu=e=>e.preventDefault();
    matte.onpointermove=e=>{
      const d=this.drag,p=this.pointers.get(e.pointerId);
      if(!d||!p)return;
      p.x=e.clientX;p.y=e.clientY;
      const {x,y,gap}=touches(),m=this.editMove(),dx=x-d.x,dy=y-d.y;
      if(d.gap||d.pan){
        const c=this.car.current,k=c.in?.00034:Math.tan(c.fov/2)*2*c.dist/matte.clientHeight;
        const range=c.in?.16:3;
        m.right=clamp(d.right-dx*k,-range,range);
        m.up=clamp(d.up+dy*k,-range,range);
        if(gap&&d.gap)m.dolly=clamp(d.dolly*d.gap/gap,.25,3.4);
      }else{
        m.yaw=d.yaw-dx*.005;
        m.pitch=clamp(d.pitch+dy*.004,-.65,1.38);
      }
      this.reel.save();this.refresh();
    };
    matte.onpointerup=matte.onpointercancel=matte.onlostpointercapture=e=>{
      if(this.pointers.delete(e.pointerId))press();
    };
    matte.ondblclick=()=>{Object.assign(this.editMove(),freshMove());this.reel.save();this.refresh()};
    matte.addEventListener('wheel',e=>{
      if(!this.car||this.busy)return;
      e.preventDefault();
      const m=this.editMove();
      m.dolly=clamp(m.dolly*Math.exp(.001*e.deltaY),.25,3.4);
      this.reel.save();this.refresh();
    },{passive:false});
  }
  shotURL(){
    if(this.engine||this.car?.custom||!this.entry)return null;
    const {doc,win}=this.entry;
    const s=win.fit.S();
    const stock=doc.getElementById('c0')?.getAttribute('aria-pressed')==='true';
    const visible=stock?{paint:Math.max(0,s.paint),on:{}}:s;
    return takeLink(location.href,this,visible,this.lights.value);
  }
  async share(){
    if(!this.car||this.busy)return;
    this.play(false);
    const url=this.shotURL();
    if(!url)return;
    try{
      await navigator.clipboard.writeText(url);
      this.report('Shot link copied. Open it on the same M3 Studio site.');
    }catch{
      if(!this.car)return;
      const dialog=this.$('#shotLink'),field=dialog.querySelector('input');
      field.value=url;dialog.showModal();field.focus();field.select();
    }
  }
  resume(take){
    Object.assign(this.settings,defaults,take.settings);
    this.selected[this.settings.type]=take.preset;
    this.freeCamera=take.initial;
    this.choose(this.settings.type);
    this.play(false);
    this.pan=take.pan;
    if(take.path)this.paths.set(this.take,take.path);
    if(take.cuts){
      // A link is a preview. Only a subsequent edit writes a local reel.
      this.reel.cuts=take.cuts;
      this.reel.rebuild();
    }
    this.position=take.position;
    this.showPoints();this.reel.update(true);this.sync();this.layout();
  }
  get take(){return this.chassis+'/'+this.settings.type}
  get isPath(){return this.selected[this.settings.type]==='path'}
  get path(){
    if(!this.paths.has(this.take))this.paths.set(this.take,[freshMove(),freshMove()]);
    return this.paths.get(this.take);
  }
  showPoints(){
    this.$('#pathKeys').hidden=!this.isPath;
    for(const b of this.el.querySelectorAll('[data-end]')){
      const chosen=!this.playing&&Math.abs(this.position-this.settings.duration*+b.dataset.end)<.001;
      b.setAttribute('aria-pressed',String(chosen));
    }
  }
  point(end){
    this.position=this.settings.duration*end;
    this.play(false);this.showPoints();
  }
  editMove(){
    if(this.reel.current){
      if(this.playing)this.play(false);
      return this.reel.current.move;
    }
    if(!this.isPath)return this.pan;
    const end=+(this.position>this.settings.duration*.5);
    if(this.playing||this.position!==end*this.settings.duration)this.point(end);
    return this.path[end];
  }
  async scene(key){
    if(this.busy||!this.car)return;
    const {id,track,preset,wet,speed}=scenes[key];
    Object.assign(this.settings,defaults,{wet,speed,track});
    if(this.selected.roller!=='roadreel')this.selected.roller=preset;
    this.choose('roller');
    await this.lights.set({id,exposure:0,rotation:0,intensity:1,fill:1,warmth:0,shadows:true});
    this.refresh();
  }
  sync(){
    const s=this.settings,$=this.$;
    const shutter=this.field('shutter');
    if(!Array.from(shutter.options,o=>+o.value).includes(s.shutter)){
      shutter.querySelector('[data-angle]')?.remove();
      const opt=new Option(s.shutter+'°',s.shutter);
      opt.dataset.angle='custom';shutter.add(opt);
    }
    for(const id of controls)this.field(id).value=s[id];
    this.surfaces.style.filter=grades[s.grade];
    this.sound.sync();
    for(const [id,label] of [['lens',s.lens+' mm'],['height',s.height+' cm'],['speed',s.speed+' mph'],['wet',s.wet+'%'],['enlarge',s.enlarge+'%']])
      $('#'+id).parentNode.querySelector('output').textContent=label;
    $('#ratio').value=s.aspect;$('#seconds').value=s.duration;
    this.grid();
  }
  grid(){
    const enabled=this.settings.grid&&!this.hidden;
    this.el.classList.toggle('show-grid',enabled);
    this.$('#grid').setAttribute('aria-pressed',String(enabled));
  }
  clean(hide){
    this.hidden=hide;
    this.el.classList.toggle('clean',hide);
    this.$('#reveal').hidden=!hide;
    document.documentElement.classList.toggle('screening',hide);
    this.reveal();
    this.layout();
    this.grid();
  }
  adjust(open){
    if(open)this.reel.edit(false);
    this.$('#adjust').hidden=!open;
    this.$('#options').setAttribute('aria-expanded',String(open));
  }
  async enter(entry,chassis){
    this.engine=chassis==='s54';
    this.entry=entry;
    this.car=this.engine?engineCamera(entry):entry.win.M3Vehicle;
    this.chassis=chassis;
    this.el.dataset.subject=this.engine?'engine':'car';
    const subject=this.subjects[this.engine?'engine':'car'];
    this.selected=subject.selected;
    Object.assign(this.settings,subject.settings);
    const button=this.$('#subject');
    button.hidden=chassis!=='e46'&&!this.engine;
    button.innerHTML=this.engine?icon('explore')+'Car':icon('engine')+'S54';
    button.title=this.engine?'Shoot the E46':'Shoot the S54 engine';
    this.$('button[data-camera="roller"]').hidden=this.engine;
    if(!this.car)throw Error('The camera could not connect to this car.');
    this.freeCamera=null;
    this.$('#copyShot').hidden=this.engine||this.car.custom;
    this.el.hidden=false;this.clean(false);this.adjust(false);
    this.mapReady=()=>this.refresh();
    entry.win.addEventListener('m3-road-ready',this.mapReady);
    this.car.start();
    if(this.engine){
      this.$('#action').innerHTML=options(this.car.choices);
      this.settings.action=this.car.defaultMotion;
    }
    this.choose(this.settings.type);
    this.layout();
  }
  leave(){
    this.$('#shotLink').close();
    this.reel.flush();
    Object.assign(this.subjects[this.engine?'engine':'car'].settings,this.settings);
    if(this.mapReady)this.entry?.win.removeEventListener('m3-road-ready',this.mapReady);
    this.play(false);this.busy?.abort();this.drag=null;this.pointers.clear();this.clean(false);
    this.el.hidden=true;this.surfaces.removeAttribute('style');
    this.car?.end();this.car=this.entry=null;
    clearTimeout(this.sharpen);
  }
  choose(type){
    if(this.engine&&type==='roller')type='cinema';
    this.settings.type=type;
    const $=this.$;
    $('#actionRow').hidden=!this.engine||!this.car.choices.length||type==='photo';
    $('#paper option[value="clear"]').hidden=type!=='photo';
    if(type!=='photo'&&this.settings.paper==='clear')this.settings.paper='ink';
    this.el.dataset.camera=type;
    this.el.querySelectorAll('[data-camera]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.camera===type)));
    const available=this.engine?this.car.shots(type):stageShots(type,this.car);
    if(!available.some(([key])=>this.selected[type]===key))this.selected[type]=available[0][0];
    $('#preset').innerHTML=options(available);
    $('#preset').value=this.selected[type];
    $('#film').hidden=type==='photo'||!window.VideoEncoder;
    $('.shot-timeline').hidden=type==='photo';
    this.adjust(false);
    this.sync();this.startShot();
  }
  layout(){
    if(!this.car||this.busy)return;
    const {clientWidth:w,clientHeight:h}=this.area;
    if(w<2||h<2)return;
    // Keep the entire film frame above the controls, even in portrait.
    // The output aspect stays fixed when a drawer opens or controls hide.
    const top=this.hidden?0:Math.min(this.$('.shot-top').getBoundingClientRect().bottom-this.area.getBoundingClientRect().top+9,h*.3);
    const bottom=this.hidden?0:Math.min(this.area.getBoundingClientRect().bottom-this.$('.shot-deck').getBoundingClientRect().top+8,h*.52);
    const freeH=Math.max(1,h-top-bottom);
    const aspect=ratios[this.settings.aspect]||w/h;
    this.aspect=aspect;
    const iw=Math.min(w,freeH*aspect),ih=iw/aspect;
    const bounds={left:Math.round((w-iw)/2)+'px',top:Math.round(top+(freeH-ih)/2)+'px',width:Math.round(iw)+'px',height:Math.round(ih)+'px'};
    Object.assign(this.surfaces.style,bounds);
    Object.assign(this.$('#matte').style,bounds);
    this.refresh();
  }
  startShot(){
    this.pan=freshMove();
    const name=this.selected[this.settings.type],inside=name==='free'?(this.freeCamera||this.car.initial).in:!!this.car.views[name]?.[4];
    this.reel.start(name);
    this.field('height').min=inside?-15:-45;this.field('height').max=inside?15:150;
    this.settings.height=clamp(this.settings.height,+this.field('height').min,+this.field('height').max);
    this.$('#flipView').hidden=inside;
    this.sync();
    this.position=0;this.previous=0;
    this.play(!this.isPath&&this.settings.type!=='photo'&&!matchMedia('(prefers-reduced-motion: reduce)').matches);
    this.refresh();
  }
  play(on){
    if(on&&this.position>=this.settings.duration)this.position=0;
    this.playing=on;this.showPoints();this.sound.sync();
    this.previous=0;
    const b=this.$('#motion');
    b.innerHTML=icon(on?'pause':'play');
    b.setAttribute('aria-label',on?'Pause':'Play');
    this.refresh();
  }
  pose(at,detail=0){
    const {type,duration,track}=this.settings;
    const t=clamp(at/duration,0,1);
    if(this.engine)return this.car.draw(this.selected[type],t,this.settings,this.pan,detail);
    const cuts=this.reel.cuts,point=cuts&&cutAt(t,cuts.length),cut=cuts?.[point.index];
    const preset=cut?.id||this.selected[type];
    const base=preset==='free'&&this.freeCamera?{initial:structuredClone(this.freeCamera)}:this.car;
    const pose=compose(base,this.chassis,preset,point?.local??t,this.settings,
      cut?.move||this.pan,this.isPath?this.path:null);
    const road=type==='roller'?roadPose(this.chassis,track,this.settings,at):null;
    return this.car.draw(pose,road,detail);
  }
  refresh(){
    if(!this.car||this.raf||this.busy)return;
    clearTimeout(this.sharpen);
    this.raf=requestAnimationFrame(ts=>{
      this.raf=0;
      if(!this.car||this.busy)return;
      const {duration}=this.settings;
      if(this.playing){
        const delta=this.previous?Math.min(.16,(ts-this.previous)/1000):0;
        this.position=(this.position+delta)%duration;
        this.previous=ts;
      }
      this.reel.update();
      this.pose(this.position);
      this.$('#scrub').value=this.position/duration*1000;
      this.$('#duration').textContent=this.position.toFixed(1)+' s';
      if(this.playing)this.refresh();
      else this.sharpen=setTimeout(()=>{if(this.car&&!this.playing&&!this.busy)this.pose(this.position,7)},210);
    });
  }
  key(e){
    if(this.busy){if(e.key==='Escape')this.busy.abort();return true}
    if(e.key==='Escape'&&!this.hidden&&!this.reel.panel.hidden){this.reel.edit(false);return true}
    if(e.code==='KeyH'||(e.key==='Escape'&&this.hidden)){this.clean(!this.hidden);return true}
    if(e.code==='Space'&&e.target.tagName!=='BUTTON'&&this.settings.type!=='photo'){
      this.play(!this.playing);e.preventDefault();return true;
    }
    return false;
  }
  async renderFile(video){
    if(!this.car||this.busy)return;
    const $=this.$,s=this.settings;
    const seq=this.entry;
    this.play(false);
    const controller=this.busy=new AbortController();
    const signal=controller.signal;
    const panel=$('#producing');
    const [width,height]=dimensions(this.aspect,+$('#size').value);
    const progress=f=>{
      panel.querySelector('progress').value=f;
      panel.querySelector('small').textContent=`${width} × ${height}   ·   ${Math.round(f*100)}%`;
    };
    panel.hidden=false;
    panel.querySelector('b').textContent=video?'Rendering clip':'Rendering photo';
    progress(0);
    const dest=surface(width,height,this.engine&&s.paper==='clear');
    dest.ctx.filter=grades[s.grade];
    const base=`M3-${this.chassis.toUpperCase()}-${this.selected[s.type]}-${this.lights.value.id}`;
    const oldStyle=this.surfaces.style.cssText;
    const originalWidth=this.surfaces.clientWidth;
    const currentLights=this.lights.button;
    this.lights.close();currentLights.disabled=true;
    try{
      Object.assign(this.surfaces.style,{width:width+'px',height:height+'px',transformOrigin:'top left',transform:`scale(${originalWidth/width})`});
      await this.lights.ready;
      if(signal.aborted||seq!==this.entry)throw new DOMException('Cancelled','AbortError');
      if(!this.engine&&(s.type==='roller'||['alpine','city'].includes(this.lights.value.id))){
        await this.entry.win.M3Road?.prepare(this.lights.value,s.type==='roller'?{style:s.track}:null);
        if(signal.aborted||seq!==this.entry)throw new DOMException('Cancelled','AbortError');
        this.pose(this.position,1);
      }
      await frame();await frame();
      const render=async(t,{ctx,width,height})=>{
        if(signal.aborted)throw new DOMException('Cancelled','AbortError');
        const passes=s.type==='roller'&&s.shutter!==0&&s.speed>0?(video?3:10):1;
        const cuts=this.reel.cuts?.length||1;
        for(let i=0;i<passes;i++){
          const sample=passes===1?t:shutterSample(t,s.duration,cuts,s.shutter/(360*24),(i+.5)/passes);
          const src=this.pose(sample,video?1:passes>1?3:17);
          if(this.engine)this.car.background(dest);
          ctx.globalAlpha=1/(i+1);ctx.drawImage(src,0,0,width,height);
        }
        ctx.globalAlpha=1;
      };
      if(video){
        const effects=await this.sound.render();
        if(signal.aborted)return;
        const {blob,extension}=await makeClip(dest,{duration:s.duration,signal,progress,render,effects});
        if(!signal.aborted)download(blob,base+'.'+extension);
      }else{
        await render(this.position,dest);progress(1);
        const png=await new Promise(resolve=>dest.canvas.toBlob(resolve,'image/png'));
        if(!png)throw Error('Could not capture this frame.');
        if(!signal.aborted)download(png,base+'.png');
      }
      if(!signal.aborted)this.report(video?'Clip saved':'Photo saved');
    }catch(e){
      if(e.name!=='AbortError'){console.warn(e);this.report(e.message||'Unable to export this shot.')}
    }finally{
      currentLights.disabled=false;
      this.busy=null;panel.hidden=true;
      if(this.entry===seq)this.surfaces.style.cssText=oldStyle;
      if(this.car)this.layout();
    }
  }
}
