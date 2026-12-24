// Camera rails in engine axes, millimetres. Each time is in chapters
// of the GLB clip. Interpolate independently of frame rate and scrub order.
const stops=[
  // phase, target X Y Z, azimuth, elevation, frame width and height
  [0,196,-42,94,-40,20,1415,985],
  [.26,117,-10,100,-68,18,1320,964],
  [.64,-54,-32,118,-82,17,1268,791],
  [1,130,-159,135,-30,23,1339,856],
  [1.29,175,-163,117,-16,30,1220,912],
  [1.62,215,-148,216,-12,33,960,700],
  [1.88,224,-74,223,-48,37,1343,868],
  [2.23,221,82,191,-151,21,1088,866],
  [2.84,258,149,133,-187,17,987,831],
  [3.04,229,0,373,-198,51,824,537],
  [3.76,199,0,406,-157,56,808,621],
  [3.968,93,9,420,-135,42,875,700],
  [4.20,-38,32,275,-126,23,772,619],
  [4.41,-31,67,194,-112,11,986,561],
  [4.62,-123,0,342,-101,13,622,412],
  [4.89,-66,0,279,-82,19,646,639],
  [5.16,228,0,417,-34,53,852,642],
  [5.47,232,0,510,-17,33,906,722],
  [5.69,242,0,548,-19,33,944,745],
  [5.97,150,0,358,-40,47,782,595],
  [6.27,215,0,307,-26,72,810,609],
  [6.78,110,0,254,-65,38,738,637],
  [7,204,0,418,-36,23,982,990],
  [7.106,207,0,558,-25,21,937,858],
  [7.245,206,0,766,27,39,824,523],
  [7.45,90,0,779,7,49,1198,598],
  [7.60,206,0,779,2,50,854,501],
  [7.685,205,0,777,-13,36,770,510],
  [7.83,205,0,684,-21,-22,775,540],
  [7.935,206,0,706,-24,-28,799,545],
  [8,218,0,429,-14,8,1300,1272],
  [8.24,467,0,56,64,14,739,666],
  [8.49,417,0,76,89,12,720,616],
  [8.72,80,0,62,4,12,984,684],
  [8.9,-77,0,91,-66,9,658,605],
  [9.09,175,0,-159,-36,-23,974,661],
  [9.63,118,0,-124,-31,-54,849,696],
  [9.955,6,0,-66,-64,-22,806,789],
  [10.21,-36,0,106,-79,-7,738,614],
  [10.68,-65,0,104,-100,14,622,535],
  [11,203,0,56,-142,-21,795,592],
  [11.14,222,0,170,-165,11,804,899],
  [11.39,222,0,471,-152,23,833,877],
  [11.87,224,0,449,-190,8,829,841],
  [12.0,201,0,350,-211,8,879,958],
  [12.19,218,0,-20,-223,-16,995,716],
  [12.46,237,0,-81,-208,-35,968,620],
  [12.87,202,0,-229,-165,-27,863,774],
  [13.13,214,0,36,-143,-17,797,566],
  [13.34,222,0,84,-171,-47,872,472],
  [13.84,217,0,84,-210,23,896,545],
  [14,216,0,86,-228,31,777,549],
];
// A monotone cubic keeps speed continuous through a passing shot, with
// zero velocity at a change of direction (no target or lens overshoot).
function slope(i,k){
  const a=stops[i-1],b=stops[i],c=stops[i+1];
  if(!a||!c)return 0;
  const p=(b[k]-a[k])/(b[0]-a[0]),q=(c[k]-b[k])/(c[0]-b[0]);
  return p*q>0?2*p*q/(p+q):0;
}
const slopes=stops.map((row,i)=>row.map((_,k)=>slope(i,k)));
const degree=Math.PI/180;
export function follow(workshop,time) {
  const index=Math.max(1,stops.findIndex(p=>p[0]>=Math.min(time,14)));
  const a=stops[index-1],b=stops[index];
  const span=b[0]-a[0];
  const u=Math.max(0,Math.min(1,(time-a[0])/span));
  const [,x,y,z,yaw,pitch,w,h]=a.map((v,i)=>v+u*u*(3-2*u)*(b[i]-v)
    +span*u*(1-u)*((1-u)*slopes[index-1][i]-u*slopes[index][i]));
  const az=yaw*degree,el=pitch*degree;
  const {camera,orbit,width,height}=workshop;
  orbit.target.set(x*.001,z*.001,-y*.001);
  camera.up.set(0,1,0);
  camera.position.set(Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el));
  camera.position.multiplyScalar(6).add(orbit.target);
  camera.zoom=1;
  workshop.orthoH=.001*Math.max(w*height/width,h)*(workshop.capture?1:(width<590?1.12:1.06));
  workshop.projection();
  orbit.update();
  workshop.dirty();
}
const number=n=>String(n).padStart(2,'0');
function title(names,count){
  if(count===1)return names[0];
  const trim=name=>name.replace(/\s+·\s+(?:\d+\s+)?(?:intake|exhaust|front|rear|left|right)$/i,'')
    .replace(/(?<!×) (?:[AE])?\d+(?:\.\d+)?(?= · |$)/g,'');
  let short=names.map(trim);
  const shared=[...new Set(short.map(s=>s.split(' · ')[0].replace(/^(Intake|Exhaust|Upper|Lower) /,'').toLowerCase()))];
  if(shared.length===1&&new Set(short).size>1){
    const text=shared[0];
    short=[text.charAt(0).toUpperCase()+text.slice(1)];
  }
  if(new Set(short).size===1)return count+' × '+(names.length===1?names[0]:short[0]);
  return short[0]+'   + '+(count-1);
}
export function stages(workshop,select) {
  const times=new Map();
  for(const p of workshop.order)for(const cue of p.data.service_actions||[]){
    if(!times.has(cue.start_s))times.set(cue.start_s,{start:cue.start_s,end:cue.end_s,units:new Map()});
    const item=times.get(cue.start_s);
    item.units.set(cue.unit,cue.action);
    if(cue.stow&&(cue.hide_at_start??p.data.flexible))item.immediate=true;
  }
  const events=Array.from(times.values()).sort((a,b)=>a.start-b.start);
  select.replaceChildren();
  let group,chapter=-1;
  for(const [i,entry] of events.entries()) {
    const step=Math.floor((entry.start+.00001)/6);
    if(step!==chapter){
      group=document.createElement('optgroup');
      group.label=number(step+1)+'  '+workshop.meta.phases[step];
      chapter=step;
      select.append(group);
    }
    const names=[...new Set(entry.units.values())];
    const count=entry.units.size;
    const label=title(names,count).replace('Clear the rail with each follower','Finger follower').replace('Withdraw valves through the chamber','Valve through chamber');
    const option=new Option(number(chapter+1)+'   /   '+label,String(i));
    option.title=names.join(', ');
    group.append(option);
    entry.title=option.title;
  }
  return events;
}
export function activeCue(list,seconds){
  let lo=0,hi=list.length;
  while(lo<hi){
    const i=(lo+hi)>>1;
    if(list[i].start<=seconds+.00001)lo=i+1;else hi=i;
  }
  return Math.max(0,lo-1);
}
