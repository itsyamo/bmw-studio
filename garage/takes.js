// Compact, versioned camera recipes. Never serialize a loaded scene, a shader,
// a file name, the audio toggle, arbitrary properties or a lighting URL.
import {linkFor,readBuild} from './build-links.js';
import {stageShots,reels,freshMove} from './camera.js';

const modes=['photo','cinema','roller'];
const ranges={yaw:[-628,628],pitch:[-.65,1.38],dolly:[.25,3.4],right:[-3,3],up:[-3,3]};
const settings={
  aspect:['fit','wide','hd','square','portrait'],duration:[4,8,12,18,24],
  side:['near','other'],track:['express','tunnel','alpine'],lights:['on','auto','off'],
  grade:['neutral','print','chrome','mono']
};
const limits={lens:[28,105],height:[-45,150],speed:[0,120],wet:[0,100],shutter:[0,180]};
const lamps={exposure:[-1.5,1.5],rotation:[-180,180],intensity:[0,2],fill:[.2,2],warmth:[-100,100]};
const round=x=>Number(x.toFixed(7));
const point=m=>Object.keys(ranges).map(k=>round(m[k]));
const arrays=(x,n)=>Array.isArray(x)&&x.length===n;
function check(ok){if(!ok)throw new Error('Unavailable camera recipe')}
function number(n,min,max){check(Number.isFinite(n)&&n>=min&&n<=max);return n}
function pick(v,list){check(list.includes(v));return v}
function values(src,fields){
  const out={};
  for(const [key,range] of Object.entries(fields))out[key]=number(src[key],...range);
  return out;
}
function framing(data){
  check(arrays(data,5));
  const m=freshMove();
  for(const [i,k] of Object.keys(ranges).entries())m[k]=number(data[i],...ranges[k]);
  return m;
}
function camera(c){
  check(arrays(c.tgt,3));
  const result={...values(c,{yaw:[-10000,10000],pitch:[-1.58,1.58],dist:[.001,30],fov:[.05,2.7]}),
    in:c.in===true,tgt:c.tgt.map(x=>number(x,-10,10)),hood:number(c.hood??0,0,1)};
  if(c.panels!=null){
    check(arrays(c.panels,5));
    result.panels=c.panels.map(x=>number(x,0,1));
  }
  return result;
}
export function takeLink(base,room,build,light){
  if(room.engine||room.car.custom)return null;
  const type=room.settings.type,preset=room.selected[type];
  const data={v:1,type,preset,t:round(room.position),pan:point(room.pan),light:{id:light.id,
    ...values(light,lamps),shadows:light.shadows!==false},...values(room.settings,limits)};
  for(const key of Object.keys(settings))data[key]=room.settings[key];
  if(room.isPath)data.path=room.path.map(point);
  if(room.reel.cuts)data.cuts=room.reel.cuts.map(c=>[c.id,...point(c.move)]);
  if(preset==='free')data.initial=camera(room.freeCamera||room.car.initial);
  const u=new URL(linkFor(base,room.chassis,build));
  u.search='';u.username='';u.password='';
  const q=new URLSearchParams(u.hash.split('?')[1]);
  q.set('take',JSON.stringify(data));
  u.hash=room.chassis+'/shoot?'+q.toString().replaceAll('%7E','~');
  return u.href;
}
export function readTake(query,car,catalog){
  if(!query||query.length>12000)return null;
  try{
    const q=new URLSearchParams(query),d=JSON.parse(q.get('take'));
    check(d?.v===1);
    const recipe=readBuild(query,catalog);
    check(recipe&&!recipe.skipped);
    const type=pick(d.type,modes),choices=new Map(stageShots(type,car));
    const preset=pick(d.preset,[...choices.keys()]);
    const s={type,...values(d,limits),grid:false};
    for(const [key,options] of Object.entries(settings))s[key]=pick(d[key],options);
    const id=pick(d.light.id,['studio','daylight','golden','alpine','garage','city']);
    const light={id,...values(d.light,lamps),shadows:d.light.shadows!==false};
    const take={settings:s,preset,light,build:recipe.build,position:number(d.t,0,s.duration),
      pan:framing(d.pan)};
    if(preset==='free')take.initial=camera(d.initial);
    if(preset==='path'){
      check(arrays(d.path,2));
      take.path=d.path.map(framing);
    }
    if(Object.hasOwn(reels,preset)){
      check(Array.isArray(d.cuts)&&d.cuts.length>=2&&d.cuts.length<=8);
      take.cuts=d.cuts.map(c=>{
        check(arrays(c,6)&&choices.has(c[0])&&!Object.hasOwn(reels,c[0])&&c[0]!=='path');
        return {id:c[0],move:framing(c.slice(1))};
      });
    }
    return take;
  }catch{return null}
}
