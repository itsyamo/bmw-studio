import { connectCar } from './vehicle.js';
import { linkFor, readBuild } from './build-links.js';
import { ShotRoom } from './shot.js';
import { readTake } from './takes.js';
const $=id=>document.getElementById(id);
const root=document.documentElement;
const carInfo={
  e46:{body:'Coupé',motor:'S54B32',size:'3.2 L',type:'Naturally aspirated',gear:'6-speed manual',parts:96},
  f80:{body:'Sedan',motor:'S55',size:'3.0 L',type:'Twin-turbo',gear:'6-speed manual',parts:185},
  g80:{body:'Sedan',motor:'S58',size:'3.0 L',type:'Twin-turbo',gear:'6-speed manual',parts:204}
};
const cars=Object.keys(carInfo);
const views=['cars','explore','parts','engine','shoot'];
const byView=view=>view==='engine'||(view==='shoot'&&filmStand)?'s54':car;
let car='e46',mode='',filmStand=false,generation=0,toastId,active,fromStand;
const frames=new Map();
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const paint=()=>new Promise(resolve=>requestAnimationFrame(resolve));
function toast(text){
  $('message').textContent=text;$('message').hidden=false;
  clearTimeout(toastId);toastId=setTimeout(()=>$('message').hidden=true,3100);
}
function updateBuild(entry){
  if(entry!==active||entry.key==='s54')return;
  const count=entry.win.M3Vehicle?.partCount??entry.doc.querySelectorAll('#list .row.on').length;
  $('tally').hidden=count===0;
  $('tally').textContent=count;
  $('tally').setAttribute('aria-label',count+' fitted parts');
}
const lighting=window.M3Lighting.mount({target:$('lights'),onChange:async settings=>{
  root.dataset.light=settings.id;
  const peer=active?.win?.M3Lighting?.active;
  if(peer){
    await peer.sync(settings);
    if(peer.failure&&peer===active?.win?.M3Lighting?.active){
      root.dataset.light=peer.value.id;
      throw peer.failure;
    }
    if(mode==='shoot')shoot.refresh();
  }
}});
const shoot=new ShotRoom({el:$('shoot'),report:toast,lights:lighting});
function route(){
  const [path,query]=location.hash.slice(1).split('?');
  const [value,page,subject]=path.split('/');
  const recipe=page==='parts'&&cars.includes(value)?query:null;
  const camera=page==='shoot'&&!subject&&cars.includes(value)?query:null;
  const inspection=page==='engine'&&value==='e46'&&query?new URLSearchParams(query):null;
  return {recipe,camera,inspection,car:cars.includes(value)?value:'e46',mode:views.includes(page)?page:'cars',stand:value==='e46'&&page==='shoot'&&subject==='s54'};
}
function open(next,newCar=car,stand=mode==='engine'||filmStand){
  if(next==='engine')newCar='e46';
  const hash=`#${newCar}/${next}`+(next==='shoot'&&newCar==='e46'&&stand?'/s54':'');
  if(location.hash===hash)return;
  location.hash=hash;
}
function titles(){
  const info=carInfo[car],code=car.toUpperCase();
  $('carTitle').textContent=code;
  $('bodyStyle').textContent='M3 '+info.body;
  $('powertrain').innerHTML=[info.motor,info.size,info.type,info.gear].filter(Boolean).join('<i></i>');
  $('cars').querySelector('span').textContent=code;
  $('cars').setAttribute('aria-pressed',String(mode==='cars'));
  $('engineName').textContent=car==='e46'?'Engine':'S54 stand';
  $('brand').href='#'+car+'/cars';
  $('galleryLink').href='review/#'+code+'-Factory';
  $('choices').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(car===b.dataset.car)));
  $('modes').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(mode===b.dataset.go)));
  $('tally').hidden=true;
  document.title=(mode==='cars'?'Choose a car':mode==='engine'?'S54 engine':code+' · '+mode[0].toUpperCase()+mode.slice(1))+' | M3 Studio';
}
async function copyRecipe(frame,button){
  const fit=frame.win.fit;
  if(!fit||fit.imported)return;
  const url=linkFor(location.href,frame.key,fit.S());
  try{
    await navigator.clipboard.writeText(url);
    button.textContent='Copied';
    toast('Build link copied. Open it in this installation of M3 Studio.');
  }catch{
    const input=frame.doc.createElement('input');
    input.readOnly=true;input.value=url;input.setAttribute('aria-label','Build link');
    input.style.cssText='width:100%;padding:10px;font-size:14px';
    button.replaceWith(input);input.focus();input.select();
    toast('Select and copy the build link.');
  }
}
function setup(){
  for(const code of cars){
    const info=carInfo[code],label=code.toUpperCase(),b=document.createElement('button');
    b.type='button';b.dataset.car=code;b.setAttribute('aria-label','Select '+label+' M3 '+info.body);
    b.innerHTML=`<img src="garage/photos/${code}.webp" alt=""><span class="choice-copy"><b>${label}</b><small>${info.motor} · ${info.body}</small></span><span class="check"><svg><use href="#ic-check"/></svg></span>`;
    b.onclick=()=>open('cars',code);
    b.ondblclick=()=>open('parts',code);
    $('choices').append(b);
  }
  $('choices').addEventListener('keydown',e=>{
    const d={ArrowLeft:-1,ArrowUp:-1,ArrowRight:1,ArrowDown:1}[e.key];
    if(!d)return;
    e.preventDefault();
    const index=(cars.indexOf(e.target.dataset.car)+d+cars.length)%cars.length;
    const b=$('choices').children[index];b.focus();b.click();
  });
  document.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>open(b.dataset.go));
  $('cars').onclick=()=>open('cars');
  $('fail').querySelector('button').onclick=()=>{
    const key=byView(mode),old=frames.get(key);
    if(old){old.observer?.disconnect();old.el.remove();frames.delete(key)}
    change();
  };
  $('full').onclick=async()=>{
    try {if(!document.fullscreenElement)await root.requestFullscreen();else await document.exitFullscreen()}
    catch {toast('Fullscreen is unavailable in this window.')}
  };
  $('full').hidden=!document.fullscreenEnabled;
  document.addEventListener('fullscreenchange',()=>{
    const title=document.fullscreenElement?'Exit fullscreen':'Enter fullscreen';
    $('full').title=title;$('full').setAttribute('aria-label',title);
  });
  window.addEventListener('hashchange',change);
  window.addEventListener('message',e=>{
    if(e.origin!==location.origin||e.source!==active?.win)return;
    if(e.data==='s54-close'&&mode==='engine')backToCar();
  });
  document.addEventListener('pointerdown',e=>{if(!e.target.closest('#lights,.m3-light-panel'))lighting.close()});
  window.addEventListener('blur',()=>{if(document.activeElement instanceof HTMLIFrameElement)lighting.close()});
  window.addEventListener('keydown',key);
}
function key(e){
  if(e.defaultPrevented||e.ctrlKey||e.metaKey||e.altKey||/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName))return;
  if(document.querySelector('dialog[open]'))return;
  if(mode==='shoot'&&shoot.key(e))return;
  if(e.key==='Escape'&&mode==='engine'&&!e.target.ownerDocument.querySelector('dialog[open]'))backToCar();
  if(e.key==='Escape'&&mode==='shoot')open(filmStand?'engine':'explore');
  if(e.key==='Escape'&&mode==='explore')open('cars');
}
function backToCar(){
  const target=fromStand||{car:'e46',mode:'parts'};
  open(target.mode,target.car);
}
function theme(entry){
  if(!entry.doc)return;
  const data=entry.doc.documentElement.dataset;
  data.studio=entry.key==='s54'?'engine':(mode==='engine'?'parts':mode);
  data.theme='dark';
  if(entry.key==='s54')entry.doc.documentElement.toggleAttribute('data-filming',filmStand);
  entry.win.M3Vehicle?.mode?.(data.studio);
}
function attach(frame){
  const el=frame.el;
  const ready=new Promise((ok,reject)=>{
    el.addEventListener('load',ok,{once:true});
    el.addEventListener('error',()=>reject(Error('Could not load the selected car.')),{once:true});
  });
  const isStand=frame.key==='s54';
  el.src=isStand?'e46/s54-engine/':frame.key+'/';
  el.title=isStand?'S54 engine explorer':frame.key.toUpperCase()+' M3 interactive car';
  el.allow='fullscreen';
  $('surfaces').append(el);
  return ready.then(async()=>{
    const doc=frame.doc=el.contentDocument,win=frame.win=el.contentWindow;
    if(!doc?.querySelector('canvas'))throw Error('Check the local files and reopen M3 Studio.');
    const link=doc.createElement('link');
    link.rel='stylesheet';link.href=new URL('frame.css',import.meta.url).href;
    doc.head.append(link);
    if(active===frame)theme(frame);
    win.addEventListener('keydown',e=>{
      if(isStand||doc.querySelector('dialog[open],#openings:not([hidden]),#finishSheet:not([hidden])')||doc.body.classList.contains('expanded'))return;
      key(e);
    },{capture:true});
    doc.addEventListener('pointerdown',()=>lighting.close(),{capture:true});
    doc.addEventListener('click',e=>{
      const a=e.target.closest('a,button');if(!a)return;
      if(!isStand&&a.id==='sh'&&!win.fit?.imported){
        e.preventDefault();e.stopImmediatePropagation();copyRecipe(frame,a);
        return;
      }
      if(a.matches('#ttl a,#back')){e.preventDefault();e.stopImmediatePropagation();isStand?backToCar():open('cars');}
      if(a.closest('#stand')&&!isStand){e.preventDefault();e.stopImmediatePropagation();open('engine');}
    },{capture:true});
    const start=performance.now();
    while(isStand?!win.stand?.workshop:!!doc.getElementById('load')){
      const error=win.standError||doc.querySelector('#lt')?.textContent?.match(/could not|turned off|unavailable|cannot be/gi);
      if(error||performance.now()-start>100000)throw Error(win.standError||doc.querySelector('#lt')?.textContent||'Allow WebGL 2 and try again.');
      await wait(70);
    }
    if(!isStand){
      if(win.fit)win.M3Vehicle=connectCar(frame);
      const build=doc.getElementById('build');
      if(build){
        frame.observer=new MutationObserver(()=>updateBuild(frame));
        frame.observer.observe(build,{childList:true,subtree:true,characterData:true,attributes:true});
      }
    }
    frame.loaded=true;return frame;
  });
}
async function change(){
  const seq=++generation,next=route();
  delete root.dataset.ready;
  if(next.mode==='engine'&&mode!=='engine'&&!filmStand)fromStand=mode?{car,mode}:null;
  lighting.close();
  if(mode==='shoot')shoot.leave();
  if(mode==='engine')active?.win?.stand?.pause?.();
  filmStand=next.stand;mode=next.mode;car=mode==='engine'?'e46':next.car;
  root.dataset.car=car;root.dataset.view=mode;
  titles();
  $('message').hidden=$('fail').hidden=true;
  const id=byView(mode);
  const switching=active?.key!==id;
  if(switching&&active){
    active.win?.M3Vehicle?.sleep?.();
    active.el.classList.remove('live');active.el.inert=true;
  }
  let frame=frames.get(id);
  if(!frame){
    frame={key:id,el:document.createElement('iframe')};
    frames.set(id,frame);frame.ready=attach(frame);
  }
  active=frame;
  $('loading').querySelector('b').textContent='Opening '+(id==='s54'?'the S54 engine':id.toUpperCase()+' M3');
  $('loading').hidden=frame.loaded===true;
  frame.el.inert=false;
  try{
    await frame.ready;
    if(seq!==generation)return;
    theme(frame);
    const take=next.camera?readTake(next.camera,frame.win.M3Vehicle,frame.win.fit.BY):null;
    if(next.camera){
      if(take){
        frame.win.fit.acceptBuild(take.build);
        // A linked light is temporary. Keep the stored local preference.
        await lighting.sync(take.light);
        if(seq!==generation)return;
      }
      history.replaceState(null,'','#'+car+'/shoot');
    }
    if(next.recipe){
      const fit=frame.win.fit;
      const recipe=readBuild(next.recipe,fit.BY);
      if(recipe){
        fit.acceptBuild(recipe.build);
        toast(recipe.skipped?'Opened this build. Some parts were unavailable or incompatible.':'Opened the shared build. Your saves are unchanged.');
      }else toast('Check the build link. Your car is unchanged.');
      // The URL opens a build once. Reloading a regular fitter still starts stock.
      history.replaceState(null,'','#'+car+'/parts');
    }
    frame.win.M3Vehicle?.wake?.();
    const peer=frame.win.M3Lighting?.active;
    if(peer){
      await peer.sync(lighting.value);
      if(seq!==generation)return;
      if(peer.failure){
        const label=lighting.value.label;
        await lighting.set(peer.value);
        if(seq!==generation)return;
        toast('Couldn’t load '+label+'. Using '+peer.value.label+'.');
      }
    }
    if(seq!==generation)return;
    if(next.inspection?.has('inspect')){
      const file=next.inspection.get('inspect'),at=Number(next.inspection.get('at'));
      // A fixed gallery key selects a pose. No query string becomes an asset path.
      const inspected=await frame.win.stand.inspectView(file,at);
      if(seq!==generation)return;
      if(!inspected)toast('Could not open that engine view. Select a view from Gallery.');
      history.replaceState(null,'','#e46/engine');
    }
    if(mode==='shoot')await shoot.enter(frame,filmStand?'s54':car);
    if(seq!==generation)return;
    if(take)shoot.resume(take);
    if(next.camera)toast(!take?'Could not open this shot. Check the camera link.':
      lighting.failure?'Shot opened with the previous light.':
      take.settings.type==='photo'?'Photo opened. Drag to reframe.':'Shot opened. Press play or adjust the framing.');
    updateBuild(frame);
    frame.win.dispatchEvent(new Event('resize'));
    await paint();
    if(seq!==generation)return;
    frame.el.classList.add('live');
    $('loading').hidden=true;
    root.dataset.ready=mode;
  }catch(e){
    if(seq!==generation)return;
    console.warn(e);$('loading').hidden=true;
    $('fail').querySelector('p').textContent=e.message;
    $('fail').hidden=false;
  }
}
if(location.protocol!=='file:'){
  setup();
  window.M3Studio={open,lighting,shoot,get active(){return active},get state(){return {car,mode,filmStand}}};
  change();
}
