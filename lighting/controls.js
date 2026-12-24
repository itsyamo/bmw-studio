/* The lighting settings belong to the viewer, independently of each car's parts. */
(() => {
  'use strict';
  const base = new URL('.', document.currentScript.src);
  const key = 'm3.lighting.v1';
  const labels = Object.freeze({studio:'Studio', daylight:'Daylight', golden:'Golden hour', alpine:'Alpine', garage:'Garage', city:'City lights'});
  const defaults = Object.freeze({id:'studio', exposure:0, rotation:0, intensity:1, fill:1, warmth:0, shadows:true});
  const linked = new Set();
  function css() {
    if (document.querySelector('link[data-m3-lighting]')) return;
    const style = document.createElement('link');
    style.rel = 'stylesheet';
    style.href = new URL('controls.css',base);
    style.dataset.m3Lighting = '';
    document.head.append(style);
  }
  css();
  function clean(v = {}) {
    const number = (k,min,max) => Number.isFinite(+v[k]) ? Math.min(max,Math.max(min,+v[k])) : defaults[k];
    const id = Object.hasOwn(labels, v.id) ? v.id : defaults.id;
    return {id,label:labels[id],url:new URL(id+'.hdr', base).href,exposure:number('exposure',-1.5,1.5),
            rotation:number('rotation',-180,180),intensity:number('intensity',0,2),
            fill:number('fill',.2,2),warmth:number('warmth',-100,100),shadows:v.shadows!==false};
  }
  function read() {
    try { return clean(JSON.parse(localStorage.getItem(key)) || {}); }
    catch { return clean(); }
  }
  const sliders = [
    ['exposure','Exposure',-1.5,1.5,.05, n=>`${n>0?'+':''}${n.toFixed(2)} EV`],
    ['rotation','Light direction',-180,180,1,n=>n+'°'],
    ['intensity','Key light',0,2,.01,n=>Math.round(100*n)+'%'],
    ['fill','Fill light',.2,2,.01,n=>Math.round(100*n)+'%'],
    ['warmth','Key warmth',-100,100,1,n=>n===0?'Neutral':Math.abs(n)+(n<0?' cool':' warm')]
  ];
  const sun = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.5"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2.2 2.2m11.6 11.6L20 20M4 20l2.2-2.2M17.8 6.2 20 4"/></svg>';
  const close = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12m0-12L6 18"/></svg>';
  let serial=0;
  function mount({target,onChange}) {
    if (typeof target === 'string') target = document.querySelector(target);
    if (!target || typeof onChange!=='function') throw Error('Missing lighting mount or renderer');
    const id = 'm3-lighting-'+(++serial);
    const trigger = document.createElement('button');
    trigger.type='button';
    trigger.className='m3-light-btn';
    trigger.setAttribute('aria-haspopup','dialog');
    trigger.setAttribute('aria-expanded','false');
    trigger.setAttribute('aria-controls',id);
    trigger.innerHTML=sun+'<span></span><svg viewBox="0 0 16 16" aria-hidden="true"><path d="m4 6 4 4 4-4"/></svg>';
    const panel = document.createElement('section');
    panel.className='m3-light-panel';
    panel.id=id;
    panel.hidden=true;
    panel.setAttribute('role','dialog');
    panel.setAttribute('aria-label','Lighting');
    panel.innerHTML=`<div class="ml-heading"><strong>Lighting</strong><button type="button" class="ml-reset">Reset</button><button type="button" class="ml-close" aria-label="Close lighting">${close}</button></div>
      <div class="ml-modes" role="group" aria-label="Environment">${Object.entries(labels).map(([key,name])=>`<button type="button" data-ml="${key}"><span></span>${name}</button>`).join('')}</div>
      ${sliders.map(([key,name,min,max,step])=>`<label class="ml-control">${name}<output></output><input type="range" name="${key}" aria-label="${name}" min="${min}" max="${max}" step="${step}"></label>`).join('')}
      <label class="ml-shadows">Shadows<input name="shadows" type="checkbox" role="switch"><span></span></label>
      <div class="ml-message" role="status" hidden></div>`;
    target.append(trigger);
    document.body.append(panel);
    const $=s=>panel.querySelector(s);
    const modes=[...panel.querySelectorAll('[data-ml]')];
    const message=$('.ml-message');
    const events=new AbortController();
    const listen=(el,name,fn,opts={})=>el?.addEventListener(name,fn,{...opts,signal:events.signal});
    let settings=read(),lastGood=null,generation=0,timer,ready,dead=false,failure=null;
    const format = ()=>{
      trigger.querySelector('span').textContent=settings.label;
      trigger.title=`Lighting · ${settings.label}`;
      trigger.setAttribute('aria-label',`Lighting, ${settings.label}`);
      modes.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.ml===settings.id)));
      for(const [key,,min,max,,display] of sliders){
        const input=$(`input[name=${key}]`);
        input.value=settings[key];
        input.previousElementSibling.textContent=display(settings[key]);
        input.setAttribute('aria-valuetext',display(settings[key]));
        input.style.setProperty('--ml-pos',((settings[key]-min)/(max-min)*100)+'%');
      }
      $('input[name=shadows]').checked=settings.shadows;
    };
    function position() {
      if (panel.hidden) return;
      const r=trigger.getBoundingClientRect(), vw=document.documentElement.clientWidth, vh=window.visualViewport?.height||innerHeight;
      panel.style.maxHeight=(vh-24)+'px';
      const w=panel.offsetWidth, h=panel.offsetHeight;
      const left=vw<=490?(vw-w)/2:Math.min(vw-w-12,Math.max(12,r.right-w+6));
      const y=r.bottom+10+h>vh-12 && r.top-10-h>=12 ? r.top-10-h : Math.max(12,Math.min(vh-h-12,r.bottom+10));
      panel.style.left=Math.round(left)+'px';
      panel.style.top=Math.round(y)+'px';
    }
    function show(open,restore=false) {
      panel.hidden=!open;
      trigger.setAttribute('aria-expanded',String(open));
      if(open) {position(); $('[aria-pressed="true"]').focus({preventScroll:true});}
      else if(restore) trigger.focus({preventScroll:true});
    }
    function apply(value,persist=true) {
      if(dead)return;
      const turn=++generation;failure=null;
      settings=clean({...settings,...value});
      const requested={...settings};
      format();
      clearTimeout(timer);message.hidden=true;
      timer=setTimeout(()=>{message.textContent='Loading light…';message.hidden=false;position()},250);
      const finish=()=>{clearTimeout(timer);message.hidden=true;trigger.removeAttribute('aria-busy')};
      trigger.setAttribute('aria-busy','true');
      ready=Promise.resolve().then(()=>onChange(requested)).then(()=>{
        if(turn!==generation||dead)return;
        finish();
        lastGood={...requested};
        if(persist) {
          try {localStorage.setItem(key,JSON.stringify(requested))} catch {}
          for(const item of linked) if(item!==api) item.sync(requested);
        }
        window.dispatchEvent(new CustomEvent('m3-lighting',{detail:requested}));
        return requested;
      },err=>{
        if(turn!==generation||dead)return;
        finish();
        console.warn('Lighting',err);
        failure=err||Error('Light unavailable');
        settings=lastGood?{...lastGood}:clean(defaults);format();
        message.textContent=`Couldn’t load ${requested.label}. Try another light.`;
        message.hidden=false;position();
      });
      return ready;
    }
    const api={get value(){return {...settings}},get ready(){return ready},get failure(){return failure},set:apply,reset:()=>apply(defaults),
      close:()=>show(false),open:()=>show(true),button:trigger,panel,
      sync:next=>failure||Object.keys(defaults).some(k=>settings[k]!==next[k])?apply(next,false):ready,
      destroy(){dead=true;events.abort();clearTimeout(timer);linked.delete(api);panel.remove();trigger.remove()}};
    linked.add(api);
    listen(trigger,'click',()=>show(panel.hidden));
    listen($('.ml-close'),'click',()=>show(false,true));
    listen($('.ml-reset'),'click',api.reset);
    modes.forEach(b=>listen(b,'click',()=>apply({id:b.dataset.ml})));
    listen(panel,'input',e=>{
      const {name,type,value,checked}=e.target;
      if(name)apply({[name]:type==='checkbox'?checked:+value});
    });
    listen(document,'pointerdown',e=>{if(!panel.hidden&&!panel.contains(e.target)&&!trigger.contains(e.target))show(false)}, {capture:true});
    listen(document,'focusin',e=>{if(!panel.hidden&&!panel.contains(e.target)&&!trigger.contains(e.target))show(false)});
    listen(window,'keydown',e=>{
      if(panel.hidden)return;
      if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();show(false,true)}
      else if(e.key==='Tab'){
        const first=$('.ml-reset'),last=$('input[name=shadows]');
        if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}
        else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}
      }else if(panel.contains(e.target)){e.stopPropagation()}
    },{capture:true});
    listen(window,'resize',position);
    listen(window.visualViewport,'resize',position);
    listen(window,'scroll',position,{passive:true,capture:true});
    // The studio synchronizes the visible renderer. Background cars should
    // never load an HDR or redo their shadow maps while someone edits a shot.
    const resume=()=>{if(!document.documentElement.dataset.studio)api.sync(read())};
    listen(window,'storage',e=>{if(e.key===key)resume()});
    listen(window,'pageshow',resume);
    apply(settings,false);
    return api;
  }
  // Light gels in linear RGB. Normalize by luminance so changing the
  // colour of a key is independent of adding a stop of exposure.
  function keyTint(n=0){
    const t=Math.min(1,Math.max(-1,n/100));
    const v=t<0?[1+.62*t,1+.085*t,1-.84*t]:[1+.65*t,1-.17*t,1-.71*t];
    const l=.2126*v[0]+.7152*v[1]+.0722*v[2];
    return v.map(x=>x/l);
  }
  window.M3Lighting={mount,read,defaults,labels,keyTint,get active(){return [...linked][0]}};
})();
