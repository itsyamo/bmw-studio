// Positions are in vehicle metres, with +X pointing through the grille.
// Paths and road distance share a deterministic clock for repeatable takes.
export const ratios={fit:0,wide:2.39,hd:16/9,portrait:9/16,square:1};
export const stages={
  cinema:[['reel','Showreel'],['path','A → B path'],['hero','Front reveal'],['orbit','Full orbit'],['drift','Side glide'],['over','Flyover'],['wheel','Wheel detail'],['grille','Grille'],['tail','Rear detail']],
  roller:[['lead','Front chase'],['roadreel','Road reel'],['path','A → B path'],['skim','Road level'],['rise','Crane chase'],['track','Side by side'],['pass','Overtake'],['follow','Rear chase'],['wheelrun','Wheel cam']],
  photo:[['free','Free camera'],['low','Low angle'],['high','Overhead'],['rear','Rear three-quarter'],['profile','Profile']]
};
const tau=2*Math.PI,lerp=(a,b,k)=>a+(b-a)*k,smooth=t=>t*t*(3-2*t);
const cycle=t=>.5-.5*Math.cos(tau*t);
const carData={
  e46:{wheel:1.365,track:.792,front:2.18,tail:-2.3,tyre:.327,factor:.958,side:1},
  f80:{wheel:1.406,track:.819,front:2.2,tail:-2.42,tyre:.343,factor:.987,side:1},
  g80:{wheel:1.4285,track:.821,front:2.31,tail:-2.46,tyre:.351,factor:1,side:-1}
};
export const reels={
  reel:['hero','wheel','drift','tail','over','orbit'],
  roadreel:['lead','wheelrun','track','rise','skim','follow']
};
export function cutAt(t,count){
  const u=Math.max(0,Math.min(1,t))*count;
  const index=Math.min(Math.floor(u+1e-9),count-1);
  return {index,local:Math.max(0,u-index)};
}
// A shutter integrates light from a single camera. Keep the exposure window
// inside that cut even for the first frame or a photo right on an edit.
export function shutterSample(seconds,duration,count,width,fraction){
  const span=duration/count;
  const start=cutAt(seconds/duration,count).index*span;
  const half=Math.min(span,width)/2;
  const centre=Math.max(start+half,Math.min(start+span-half,seconds));
  return centre+2*half*(fraction-.5);
}
export function shotPose(chassis,id,t,lens=55,height=0){
  const car=carData[chassis];
  const {wheel,track,front,tail,tyre,factor,side}=car;
  const a=cycle(t),sin=Math.sin(tau*t);
  let turn=.75,tilt=.11,span=3.52*factor,at=[-.06,.59,0];
  if(id==='reel'||id==='roadreel'){
    const reel=reels[id],{index,local}=cutAt(t,reel.length);
    return shotPose(chassis,reel[index],local,lens,height);
  }
  switch(id){
    case 'orbit':turn=.35+t*tau;tilt=.09+.18*a;break;
    case 'hero':turn=.32+1.04*smooth(t);tilt=.038+.16*smooth(t);span=(2.23+1.21*smooth(t))*factor;at=[lerp(.82,-.11,smooth(t)),.54,0];break;
    case 'drift':turn=1.09+t*.99;tilt=.08+.045*sin;span=3.39*factor;at=[.33-.72*t,.63,0];break;
    case 'over':turn=.52+t*2.27;tilt=.32+.89*a;span=(3.61+.36*a)*factor;at=[-.1,.46,0];break;
    case 'wheel':turn=1.1+.7*t;tilt=.08+.2*smooth(t);span=.95+.37*t;at=[wheel,tyre+.065,side*track];break;
    case 'grille':turn=-.39+.88*smooth(t);tilt=.02+.16*t;span=1.06+.64*t;at=[front-.085,.49,.22*sin];break;
    case 'tail':turn=2.44+.9*smooth(t);tilt=.01+.26*t;span=1.65+.5*t;at=[tail+.1,.57,side*.32*(1-2*t)];break;
    case 'skim':turn=.17+2.77*smooth(t);tilt=-.064+.044*a;span=(2.8+.74*Math.sin(t*Math.PI))*factor;at=[.35-.7*t,.62,0];break;
    case 'rise':turn=2.1+.68*smooth(t);tilt=.071+.52*smooth(t);span=(3.39+.86*t)*factor;at=[-.16,.52,0];break;
    case 'lead':turn=.56+.23*sin;tilt=.032+.072*a;span=3.15*factor;at=[.13,.51,0];break;
    case 'track':turn=1.49+.16*sin;tilt=.046+.057*a;span=3.43*factor;at=[-.15+.16*sin,.61,0];break;
    case 'pass':turn=.48+2.19*a;span=(3.56-.57*Math.abs(Math.cos(turn)))*factor;tilt=.045+.07*a;break;
    case 'follow':turn=2.52+.22*sin;tilt=.042+.08*a;span=3.2*factor;at=[-.3,.55,0];break;
    case 'wheelrun':turn=1.1+.13*sin;tilt=.045+.04*a;span=1.31;at=[wheel-.12,tyre+.06,side*track];break;
    case 'low':turn=.66;tilt=-.025;span=3.08*factor;at=[.07,.56,0];break;
    case 'high':turn=1.52;tilt=1.51;span=3.78*factor;break;
    case 'rear':turn=2.42;tilt=.15;span=3.35*factor;at=[-.2,.62,0];break;
    case 'profile':turn=Math.PI*.5;tilt=.021;span=3.35*factor;at=[-.1,.61,0];break;
  }
  tilt+=height*.00185;
  const focal=26/lens;
  return {yaw:turn*side,pitch:tilt,dist:span/focal,tgt:at,fov:2*Math.atan(focal/2),in:false};
}
export function roadPose(chassis,track,settings,seconds) {
  const speed=settings.speed*.44704;
  return {style:track,distance:seconds*speed,speed,angle:-seconds*speed/carData[chassis].tyre,shutter:settings.shutter,wet:settings.wet||0,lights:settings.lights||'auto'};
}


// Screen-space moves are resolved before interpolation so A and B are the
// actual frames seen at the ends of the take. Keep yaw on the shorter arc.
const limit=(v,min,max)=>Math.min(max,Math.max(min,v));
export const freshMove=()=>({yaw:0,pitch:0,dolly:1,right:0,up:0});
export function stageShots(type,car){
  const choices=[...stages[type]];
  const label={driver:'Driver',copilot:'Passenger',back:'Full dash',gauges:'Instruments',stack:'Centre stack',
    steering:'Steering wheel',shifter:'Shifter',pedals:'Pedals',seats:'Front seats',rearseat:'Rear seats',door:'Door trim'};
  if(car.cabin){
    const views=type==='roller'?['driver','back','copilot','gauges','steering','shifter']:Object.keys(label);
    for(const name of views)if(car.views[name]?.[4])choices.push([name,label[name]]);
  }
  if(car.bay&&type!=='roller')choices.push(['bay',type==='photo'?'Engine bay':'Hood reveal']);
  if(car.hinges&&type!=='roller')choices.push(['entrance','Driver door'],['salon','Open doors'],['trunkOpen','Trunk']);
  return choices;
}
export function interpolate(a,b,t){
  const u=smooth(t);
  const yawDelta=Math.atan2(Math.sin(b.yaw-a.yaw),Math.cos(b.yaw-a.yaw));
  // Interpolate magnification logarithmically for a constant apparent dolly.
  const zoom=(x,y)=>Math.exp(lerp(Math.log(x),Math.log(y),u));
  return {yaw:a.yaw+u*yawDelta,pitch:lerp(a.pitch,b.pitch,u),dist:zoom(a.dist,b.dist),
    tgt:a.tgt.map((v,i)=>lerp(v,b.tgt[i],u)),fov:zoom(a.fov,b.fov),hood:lerp(a.hood||0,b.hood||0,u),in:false};
}
function specialPose(car,id,t,type){
  if(id==='free')return car.initial;
  const [yaw,pitch,dist,target,fov]=car.views[id];
  const base={yaw,pitch,dist,tgt:target.slice(),fov:fov||.4363,in:!!fov};
  if(['entrance','salon','trunkOpen'].includes(id)){
    const at=(delay=0)=>type==='photo'?1:smooth(limit((t-.06-delay)/.53,0,1));
    const camera=id==='entrance'?{yaw:-1.143,pitch:.138,dist:7.33,tgt:[.075,.735,-.13],fov:.457}:
      id==='salon'?{yaw:-1.656,pitch:.214,dist:8.81,tgt:[0,.64,0],fov:.44}:
      {yaw:-2.295,pitch:.122,dist:7.02,tgt:[-1.26,.76,0],fov:.459};
    const p=type==='photo'?base:interpolate(camera,base,limit(t,0,1));
    p.panels=id==='entrance'?[at(),0,0,0,0]:id==='salon'?[at(),at(.08),at(.22),at(.3),0]:[0,0,0,0,at()];
    return p;
  }
  if(id==='bay'){
    base.hood=1;
    if(type==='photo')return base;
    const wide={yaw:-.68,pitch:.145,dist:6.58,tgt:[.58,.61,0],fov:.461,hood:0};
    const p=interpolate(wide,base,limit((t-.08)/.82,0,1));
    p.hood=smooth(limit((t-.09)/.48,0,1));
    return p;
  }
  if(type!=='photo'){
    const drift=type==='roller'?.028:.095;
    base.yaw+=drift*Math.sin(tau*(t-.25));
    base.pitch+=drift*.24*Math.sin(tau*t);
    base.fov*=1.-drift*.85*cycle(t);
  }
  return base;
}
export function compose(car,chassis,id,t,s,pan,path){
  function move(p,m){
    if(s.side==='other'&&!p.in){p.yaw*=-1;p.tgt[2]*=-1}
    p.yaw+=m.yaw;
    const scale=s.lens/55;
    if(p.in){
      p.fov=limit(2*Math.atan(Math.tan(p.fov*.5)*m.dolly/scale),.26,1.5);
      p.pitch=limit(p.pitch+m.pitch,-1.47,1.51);
      p.tgt[1]+=limit(s.height*.01,-.15,.15);
    }else{
      p.fov=2*Math.atan(Math.tan(p.fov*.5)/scale);
      p.dist*=scale*m.dolly;
      p.pitch=limit(Math.asin(limit(Math.sin(p.pitch)+s.height*.01/p.dist,-.85,.9998))+m.pitch,-.8,1.555);
    }
    p.tgt[0]+=m.right*Math.sin(p.yaw);
    p.tgt[2]-=m.right*Math.cos(p.yaw);
    p.tgt[1]+=m.up;
    return p;
  }
  if(id==='path'){
    const start=move(shotPose(chassis,'lead',.13),path[0]);
    const end=move(shotPose(chassis,'follow',.79),path[1]);
    return interpolate(start,end,t);
  }
  const special=['free','bay','salon','entrance','trunkOpen'].includes(id)||car.views[id]?.[4];
  return move(special?specialPose(car,id,t,s.type):shotPose(chassis,id,t),pan);
}
