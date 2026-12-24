{
const $=i=>document.getElementById(i),esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]),usd=n=>'$'+n.toLocaleString('en-US',{minimumFractionDigits:n%1?2:0,maximumFractionDigits:2}),wait=()=>new Promise(r=>setTimeout(r));
const KEY='g80-fit-v2',OLD='g80-fit-v1',calm=matchMedia('(prefers-reduced-motion:reduce)');
// the page always opens on the factory car. Anything built before is kept in BOX.past and offered, never applied by itself
const fresh=()=>({v:2,paint:0,coat:undefined,hex:PAINTS[0][1],oem:0,on:{}});
let S={...fresh(),tab:'Front'},BOX={past:[]},lost=0;
const clean=o=>{const r=fresh();lost=0;if(!o||typeof o!=='object')return r;if(o.v===2){const n=Math.round(+o.paint);r.paint=n>=0&&n<PAINTS.length?n:n===-1?-1:0;r.hex=r.paint>=0?PAINTS[r.paint][1]:/^#[0-9a-f]{6}$/i.test(o.hex)?o.hex:PAINTS[0][1]}r.oem=o.oem?1:0;if(Number.isInteger(o.coat)&&o.coat>=0&&o.coat<=3&&o.coat!==(PAINTS[r.paint]?.[2]??1))r.coat=o.coat;
  for(const[h,v]of Object.entries(o.on||{})){const p=Object.hasOwn(BY,h)&&BY[h];if(!p||!v||typeof v!=='object'){lost++;continue}for(const q of Object.keys(r.on))if(BY[q].s.some(s=>p.s.includes(s)))delete r.on[q];r.on[h]={f:clamp(v.f|0,0,(p.f?.length||1)-1),z:clamp(v.z|0,0,(p.z?.length||1)-1)};if(p.v==='susp')r.on[h].mm=clamp(Math.round(+v.mm)||25,...p.o.r)}return r};
const bare=o=>({v:2,paint:o.paint,hex:o.hex,coat:o.coat,oem:o.oem,on:o.on}),same=(x,y)=>JSON.stringify(bare(x))===JSON.stringify(bare(y)),isStock=o=>!Object.keys(o.on).length&&!o.oem&&!o.paint&&o.coat==null;
const store=()=>{try{localStorage.setItem(KEY,JSON.stringify(BOX))}catch{}},shelve=o=>{if(!o||isStock(o))return;BOX.past=[bare(o),...BOX.past.filter(q=>!same(q,o))].slice(0,5)};
{let b=null,v1=null;try{b=JSON.parse(localStorage.getItem(KEY));v1=JSON.parse(localStorage.getItem(OLD))}catch{}if(b){BOX.past=(Array.isArray(b.past)?b.past:[]).map(clean).filter(o=>!isStock(o));if(b.now)shelve(clean(b.now))}else if(v1)shelve(clean(v1));store()}
// save the build being worked on. It moves to the shelf the next time the page opens
const save=()=>{BOX.now=isStock(S)?null:bare(S);store()};
const load=o=>{shelve(S);Object.assign(S,{coat:undefined},JSON.parse(JSON.stringify(bare(o))));BOX.past=BOX.past.filter(q=>!same(q,o));open=Object.keys(S.on)[0]||null};
// share links: #p=paint&w=wheel finish&b=part.finish.size.height~part...
const linkOf=o=>location.href.split('#')[0]+'#p='+(o.paint<0?o.hex.slice(1):o.paint)+(o.coat!=null?'&coat='+o.coat:'')+(o.oem?'&w=1':'')+'&b='+Object.entries(o.on).map(([h,c])=>[h,c.f,c.z,...(c.mm!=null?[c.mm]:[])].join('.')).join('~');
const fromLink=()=>{const q=new URLSearchParams(location.hash.slice(1));if(!q.has('b')&&!q.has('p'))return null;const p=q.get('p')||'0',o={v:2,coat:/^[0-3]$/.test(q.get('coat'))?+q.get('coat'):undefined,oem:+q.get('w')||0,on:{},...(/^[0-9a-f]{6}$/i.test(p)?{paint:-1,hex:'#'+p}:{paint:+p})};for(const s of(q.get('b')||'').split('~').filter(Boolean).slice(0,60)){const[h,f,z,mm]=s.split('.');o.on[h]={f:+f,z:+z,mm:+mm}}return clean(o)};
let shared=0;{const o=fromLink();if(o){Object.assign(S,o);shared=1+lost}}
{const h=window.claude?.hot?.data;if(h?.on)Object.assign(S,clean(h),{tab:TABS.some(t=>t[0]===h.tab)?h.tab:S.tab});window.claude?.hot?.snapshot?.(()=>S)}
let E;try{E=new Engine($('cv'))}catch(e){$('lt').textContent='This browser has 3D graphics (WebGL 2) turned off, so the car cannot be drawn.';throw e}
// ---- materials. "paint" always follows the chosen color
const PT_={id:'paint'},NM={paint:PT_};
function repaint(){const p=PAINTS[S.paint]||(cmp?PAINTS[0]:null),h=p?p[1]:S.hex,t=(!cmp?S.coat:null)??p?.[2]??1,q=t===p?.[2]?p[3]:null;Object.assign(PT_,t===3?{m:.045,r:.72,k:.14,kr:.68,pt:0}:PAINTMIX[t],{c:lin(q?q[1]:h),f:q?lin(q[0]).map((v,i)=>v/Math.max(.004,lin(q[1])[i])):t===1?[.55,.55,.56]:null})}
const res=m=>typeof m==='string'?NM[m]:m;
function materials(){Object.assign(NM,{keep:null,round:null,roundD:{like:1,tint:0x2c2c2c},roundB:{like:1,tint:0x101010,roughness:.5},drlY:{like:1,tint:0xffc400,glow:0xffa300},cap:{c:[1,1,1],m:.35,r:.35,k:.6,t:T.badge},plate:{c:[.72,.73,.74],r:.42,k:.4},tyre:{c:[.026,.026,.027],r:.82,t:T.tread,bump:T.tread,bs:.0016,sp:.45,low:1},emL:flat('#4aa3df'),emD:flat('#1c2f7c'),emR:flat('#d3212d')})}
const PAINTED=new Set(['Paint','Bumper']),SPARE=new Set(['flicks','plate','pframe']),GEOMW=['wheels','spacer','caps','lugs','valve','brF','brR'];
// ---- geometry
let stockItems=[],partCache=new Map(),wheelCache=new Map(),imp=null,hot=new Set(),cmp=false;
const mkI=(t,mat,deg)=>({h:E.geo(finish(t,deg)),mat});
async function boot(){const bar=k=>{$('lb').style.width=k*100+'%'};
  try{await Promise.all([document.fonts?.load('600 20px Barlow'),(async()=>setTables(await loadCar(E,bar)))()])}catch(e){$('lt').textContent='The car could not be loaded. Check the connection and reload the page.';throw e}
  await lamps();materials();repaint();bar(.9);await wait();
  for(const p of PIECES)if(!SPARE.has(p.slot))stockItems.push({p,slot:p.slot,mat:PAINTED.has(p.style)?PT_:null});stockItems.push({...mkI(plateGeo(),NM.plate),slot:'plate',on:'trunk'},{...mkI(plateRim(),{c:[.30,.31,.32],r:.5}),slot:'plate',on:'trunk'});
  await loadMine();list();refresh();bar(.95);await E.warm();live=true;$('load').remove();$('stage').dataset.ready=1;need()}
// ---- light. The button and its panel are shared by all the cars in ../lighting. Without them the car stands in the studio
let lamp=null;
async function lamps(){try{lamp=window.M3Lighting?.mount({target:$('light'),onChange:async s=>{await E.light(s);if(PIECES.length)need()}});await lamp?.ready}catch(e){console.warn('Lighting',e)}if(!E.set)await E.light()}
const HIDE={grille:['gframe','gbars','gemb'],gemb:['gemb'],roundel:['roundelF','roundelR'],duct:['hex'],trunk:['spoiler'],intake:['airbox']};
const inst=()=>PARTS.filter(p=>S.on[p.h]);
function partItems(p){const c=S.on[p.h],k=p.h+'|'+c.f;let r=partCache.get(k);if(!r){r=[];for(const x of BLD[p.v]?BLD[p.v](p.o,p.f?.[c.f],c.f):[]){const m=res(x.m);if(x.obj)r.push({obj:x.obj});else if(x.piece){for(const q of PIECES)if(q.slot===x.piece&&(!x.style||x.style===q.style))r.push({p:q,mat:m||(PAINTED.has(q.style)?PT_:null)})}else if(x.t&&x.t.length)r.push({...mkI(x.t,m,x.deg),on:x.on||(['spoiler','lid','wing','tbadge','plate'].includes(p.v)?'trunk':'body')})}partCache.set(k,r)}return r}
// tire sidewalls: true aspect ratio for the size
const TW=(w,d)=>w<=9?255:w<=9.5?(d>=20?285:275):w<=10?285:w<=10.5?(d>=21?295:285):295,DX=(o,ax)=>Array.isArray(o.d)?o.d[ax]:o.d,RT=ax=>ax?TRR:TRF;
const WM=new Map(),wallMat=(sw,d,ax)=>{const k=sw+'|'+d+'|'+ax;let m=WM.get(k);if(!m){const ar=Math.round(((RT(ax)-d*.0127)/sw*1e5-1)/5)*5;m={c:[.26,.26,.265],r:.76,sp:.5,low:1,t:E.tex(sideArt(sw,ar,d,{255:'96Y',275:'100Y',285:'99Y',295:'96Y'}[sw],RT(ax)))};WM.set(k,m)}return m};
// hub faces, from the factory track (1617 and 1605 mm) and ET20 offsets
const HUB=[.8285,.8225],LEAN=[.012,.022],rx=a=>{const m=M4.id(),c=Math.cos(a),s=Math.sin(a);m[5]=c;m[6]=s;m[9]=-s;m[10]=c;return m};
function wheelItems(real){const L=real?inst():[],one=s=>L.find(p=>p.s.includes(s)),w=one('wheels'),wc=w&&S.on[w.h],o=w?{d:[19,20],...w.o}:{d:[19,20]},own=!w,lug=one('lugs');if(lug&&!lug.o.bolt)o.studs=1;let fit=o.fit||YOURS.fit;if(w&&w.z){const z=w.z[wc.z][1];if(z.fit)fit=z.fit;if(z.d)o.d=z.d}
  const fn=w?w.f?.[wc.f]||o.fn||'':'',two=o.two,fm=own?(S.oem?{c:lin('#0b0c0e'),m:.1,r:.28,k:1}:{c:[.92,.92,.93],m:.45,r:.30,k:.8,t:T.wheel}):tint(fn.split(/ center|,/i)[0]),rm=two?(/black bright/i.test(fn)?tint('Black'):{c:lin('#d4d6d8'),m:1,r:.13}):fm,bm=own?{c:lin('#0c0d0f'),m:.1,r:.35,k:.7}:fm;
  const cap=one('caps'),bmw=cap&&cap.o.m==='round',cp=bmw?GB:cap?(cap.o.m||tintFlat(cap.f[S.on[cap.h].f])):flat('#101113'),vl=one('valve'),vm=vl?tint(vl.f[S.on[vl.h].f]):SB,lm=lug?tint(lug.f[S.on[lug.h].f]):{c:[.02,.02,.021],r:.4,k:.4};
  let sp=[0,0];const sk=one('spacer');if(sk)sp=sk.z[S.on[sk.h].z][1].sp;const out=[];
  const gk=(k,f)=>{let g=wheelCache.get(k);if(!g){g=f();for(const q in g)if(typeof g[q]!=='number')g[q]=E.geo(g[q].p?g[q]:finish(g[q],q==='rim'||q==='ring'||q==='edge'||q==='cap'||q==='barrel'||q==='capd'?50:q==='face'?34:32));wheelCache.set(k,g);if(wheelCache.size>20){const[k0,g0]=wheelCache.entries().next().value;wheelCache.delete(k0);for(const q in g0)if(g0[q].v)E.free(g0[q])}}else{wheelCache.delete(k);wheelCache.set(k,g)}return g};
  for(const ax of[0,1]){const[wd,et]=fit[ax],d=DX(o,ax),sw=TW(wd,d),lz=(wd*.0254+.023)/2,g=own?gk('o'+ax+(o.studs||0),()=>oemKit(ax,wd,d,o.studs)):gk(JSON.stringify([o.k,d,o.studs,ax,wd,o.lip,o.cave]),()=>wheel({...o,d},!ax,wd)),ty=gk('t'+[d,ax,wd,sw],()=>tyre(d,!ax,wd,sw)),bp=one(ax?'brR':'brF'),rad=bp?bp.o.d/2000:ax?.185:.190,b=gk('b'+rad+ax,()=>brake(rad,!ax,!ax));
    const cal={c:lin('#1f56b4'),m:.2,r:.35,k:.8},cer=bp?.o.cer,dm=cer?{c:lin('#5a5a5c'),m:.35,r:.42,disc:1}:{c:lin('#aeb0b3'),m:1,r:.36,disc:1},hm=bp?SB:MAT.iron;
    for(const s of[1,-1]){const x=ax?-WB:WB,y=RT(ax),z=s*(HUB[ax]+(sp[ax]-et)/1000),M=M4.mul(M4.tr(x,y,z),M4.mul(rx(-s*LEAN[ax]),s>0?M4.id():M4.ry(Math.PI))),B=M4.mul(M4.tr(x,y,s*(HUB[ax]-.056)),M4.mul(rx(-s*LEAN[ax]),s>0?M4.id():M4.mul(M4.ry(Math.PI),M4.sc(-1,1,1))));
      const add=(h,mat,M,sl)=>h&&out.push({h,mat:{...mat,low:1},M,slot:sl,on:'ground'});add(ty.t,NM.tyre,M,'tire');add(ty.w,wallMat(sw,d,ax),M,'tire');
      if(own){const Z=M4.mul(M,M4.tr(0,0,lz));add(g.rim,fm,Z,'wheels');add(g.sp,{c:lin('#0c0d0f'),m:.1,r:.30,k:1},Z,'wheels');add(g.barrel,{...bm,occ:.25},Z,'wheels');add(g.hub,{...MAT.iron,occ:.5},Z,'wheels');add(g.capr,cap?cp:GB,Z,'caps');cap&&!bmw?add(g.capd,cp,Z,'caps'):add(g.logo,NM.cap,Z,'caps');add(g.bolts,lm,Z,'lugs');add(g.valve,vm,Z,'valve')}
      else{add(g.rim,rm,M,'wheels');add(g.face,fm,M,'wheels');add(g.ring,rm,M,'wheels');add(g.edge,{c:lin('#d9dadb'),m:1,r:.1},M,'wheels');add(g.riv,metal('#a9acb0',.25,0),M,'wheels');add(g.hole,MAT.hole,M,'wheels');add(g.pock,MAT.hole,M,'wheels');add(g.cap,cp,M,'caps');if(bmw)add(g.logo,NM.cap,M,'caps');add(g.capr,cap?cp:metal('#9fa2a6',.2,.4),M,'caps');add(g.bolts,lm,M,'lugs');add(g.valve,vm,M,'valve')}
      const bs=ax?'brR':'brF';add(b.disc,dm,B,bs);add(b.dr,MAT.hole,B,bs);add(b.hat,hm,B,bs);add(b.cal,cal,B,'cal');add(b.rib,cal,B,'cal')}}
  return out}
let dropMM=0;
function refresh(){if(!PIECES.length)return;repaint();const L=cmp?[]:inst(),used=new Set(L.flatMap(p=>p.s.flatMap(s=>[s,...(HIDE[s]||[])])));dropMM=0;for(const p of L)if(p.v==='susp')dropMM=S.on[p.h].mm??Math.max(p.o.r[0],Math.min(25,p.o.r[1]));used.delete('plate');
  E.drop=dropMM/1000;const items=[];
  for(const it of stockItems)if(!imp&&!used.has(it.slot))items.push(it);
  for(const p of L)for(const it of partItems(p)){it.hot=hot.has(p.h);items.push(it)}
  if(!imp||L.some(p=>p.s.some(s=>GEOMW.includes(s))))for(const it of wheelItems(!cmp)){it.hot=L.some(p=>hot.has(p.h)&&(p.s.includes(it.slot)||(p.s.includes('spacer')&&(it.slot==='wheels'||it.slot==='tire'))));items.push(it)}
  if(imp)for(const it of imp.items){it.M=M4.mul(imp.M,it.L);const st=imp.edit[it.id];it.hide=st==='h';it.mat=st==='p'?PT_:it.base;items.push(it)}
  $('stage').classList.toggle('own',!!imp);
  if(imp){
    if(E.cam.in)go('front34',1);
    if(E.panels.some(Boolean)||hinge)doors([0,0,0,0,0],true);
    if(E.hoodAt>0)E.hoodAt=0;
  }
  E.bareShell(!imp);E.setGlow(L.some(p=>p.v==='drl')?0xffc832:0xffffff);E.show(items);need()}
// ---- camera
// For inside poses the eye stays at the seat. A 10 mm orbit radius lets a
// drag turn the view without carrying the camera through a seat or window.
const fromSeat=([x,y,z],[X,Y,Z],fov)=>{
  const dx=Z-z,dz=x-X,dy=y-Y,d=Math.hypot(dx,dy,dz);
  return [Math.atan2(dz,dx),Math.asin(dy/d),.01,[STUDIO.shift-z-.01*dx/d,y-.01*dy/d,x-.01*dz/d],fov]
};
const CABIN={
  driver:fromSeat([-.369,1.12,.128],[-.321,.934,-.54],1.018),
  gauges:fromSeat([-.377,1.021,-.36],[-.38,.923,-.601],.746),
  stack:fromSeat([-.11,1.012,.057],[-.012,.851,-.509],.645),
  shifter:fromSeat([-.158,.976,.005],[-.006,.686,-.20],.666),
  copilot:fromSeat([.371,1.092,.119],[-.048,.872,-.493],1.022),
  seats:fromSeat([.19,1.177,-.43],[-.28,.802,.25],1.021),
  door:fromSeat([.073,1.08,.07],[-.704,.76,-.166],.933),
  back:fromSeat([.026,1.154,.724],[-.088,.858,-.485],.822),
  rearseat:fromSeat([.012,1.165,-.282],[0,.783,1.26],1.055)
};
// [turn, tilt, distance, target]. The wide ones are Studio's own cameras
const VIEW={...CABIN,entrance:[-1.922,.17,3.42,[.125,.827,-.4]],trunkOpen:[-2.903,.246,4.75,[-1.91,.907,0]],salon:[-.817,.232,8.6,[-.02,.679,0]],
  front34:[-.698,.131,8.04,[.11,.557,.02]],front:[-.001,.112,7.3,[-.09,.47,0]],side:[-Math.PI/2,.105,8.33,[-.09,.65,0]],rear34:[.66-Math.PI,.14,7.9,[-.38,.60,.19]],rear:[Math.PI,.122,7.48,[-.09,.60,0]],bay:[-.157,.785,4.05,[1.46,.88,0]],
  noseR:[.40,.09,2.6,[2.1,.40,.30]],nose:[-.46,.09,3.5,[2.05,.42,-.22]],lip:[-.62,.11,3.0,[2.0,.28,-.30]],duct:[-.42,.07,2.1,[2.15,.33,-.36]],corner:[-.95,.10,2.5,[1.9,.36,-.72]],grille:[-.087,.087,2.4,[1.86,.49,0]],hood:[-.42,.44,4.6,[1.40,.80,0]],flank:[-.98,.14,5.0,[.1,.42,-.6]],vent:[-1.22,.08,2.0,[.95,.70,-.85]],fend:[-1.15,.24,3.0,[1.25,.62,-.80]],mirror:[-.95,.16,2.0,[.42,1.02,-1.0]],roof:[.95-Math.PI,.42,3.6,[-1.0,1.25,0]],
  tail:[.34-Math.PI,.05,3.3,[-2.35,.45,-.05]],tip:[.34-Math.PI,.05,1.9,[-2.45,.34,-.22]],rcor:[.92-Math.PI,.09,2.7,[-2.05,.42,-.66]],arch:[.45-Math.PI/2,.05,2.3,[-1.15,.38,-.85]],badge:[-.28,.30,1.9,[2.15,.66,0]],boot:[.60-Math.PI,.22,3.7,[-2.15,.92,-.08]],wing:[.72-Math.PI,.28,4.7,[-2.05,1.02,-.05]],lamp:[Math.PI-.30,.09,2.5,[-2.4,.86,.14]],wheel:[-1.28,.06,2.4,[1.42,.37,-.85]],wheelR:[1.28-Math.PI,.06,2.4,[-1.42,.37,-.85]]};
const SECV={lip:'lip',corner:'lip',bumper:'nose',duct:'duct',canard:'corner',grille:'grille',gemb:'grille',intake:'bay',light:'corner',hood:'hood',fender:'fend',vent:'vent',mirror:'mirror',skirt:'flank',arch:'arch',fin:'roof',spoiler:'boot',lid:'boot',diff:'tail',rcor:'rcor',wing:'wing',tips:'tip',rrefl:'rcor',wheels:'wheel',spacer:'rear34',caps:'wheel',lugs:'wheel',valve:'wheel',rotor:'wheel',susp:'side',roundel:'badge',tbadge:'lamp',plate:'lamp',tow:'noseR'};
const PV={},viewOf=p=>PV[p.v]||(p.o.ax===1?'wheelR':SECV[p.sec]);
const HOODUP=new Set(['bay']);let tw=null,pend=false,pulse=0,at_='front34';
// Manual orbit interrupts the camera. Let a moving hood reach its latch or stop.
function freeOrbit(){
  if(tw&&E.hoodAt!==tw.hood)tw.manual=true;
  else tw=null;
}
function markView(v){
  at_=v;
  for(const b of $('views').querySelectorAll('button[data-v]'))b.setAttribute('aria-pressed',String(b.dataset.v===v));
}
function inside(on){
  E.cam.in=on;
  $('stage').classList.toggle('in',on);
  if(on)$('openings').hidden=true;
}
function go(v,ms=750){
  if(imp&&CABIN[v])v='front34';
  const c=E.cam,[y,p,d,t,f]=VIEW[v];
  markView(v);
  if(!!f!==!!c.in||f){
    ms=1;inside(!!f);
    $('views').scrollLeft=0;
  }
  const h0=E.hoodAt,h1=HOODUP.has(v)&&!imp?1:0;
  const f0=c.fov,f1=f||.4363;let dy=(y-c.yaw)%(2*Math.PI);if(dy>Math.PI)dy-=2*Math.PI;if(dy<-Math.PI)dy+=2*Math.PI;const a={y:c.yaw,p:c.pitch,d:c.dist,t:c.tgt.slice()};if(calm.matches)ms=1;tw={s:performance.now(),ms,hood:h1,f:k=>{E.hoodAt=h0+(h1-h0)*k;if(tw.manual)return;c.yaw=a.y+dy*k;c.pitch=a.p+(p-a.p)*k;c.dist=a.d+(d-a.d)*k;c.tgt=V.mix(a.t,t,k);c.fov=f0+(f1-f0)*k}};need()}
let moving=false,live=false;function need(){moving=true;tick()}function tick(){if(!pend){pend=true;requestAnimationFrame(frame)}}
let hotT=0;
function frame(t){pend=false;const now=performance.now();if(tw){const k=clamp((now-tw.s)/tw.ms),e=k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2;tw.f(e);if(k>=1)tw=null;need()}
  if(hinge){
    const k=calm.matches?1:clamp((now-hinge.start)/660),e=k*k*(3-2*k);
    E.panels=hinge.from.map((v,i)=>v+e*(wanted[i]-v));
    if(k===1)hinge=null;
    need();
  }
  pulse=0;if(hot.size){const k=(now-hotT)/1100;if(k<1&&!calm.matches){pulse=Math.sin(Math.PI*k)*.85;need()}else{hot.clear();for(const it of E.items)it.hot=false}}
  const t0=performance.now();if(lastT&&t0-lastT<400&&(tw||busy||hinge)){slow=slow*.8+(t0-lastT)*.2;if(slow>34&&E.q>.52&&++nslow>2){E.q*=.8;slow=20;nslow=0}}else slow=16;lastT=t0;
  // draw while something moves. After that, let the picture settle, then stop
  if(!live)return;if(moving||tw||pulse){moving=false;E.draw(pulse);dots();tick()}else if(E.refine())tick()}
let lastT=0,slow=16,nslow=0,busy=false;
// ---- tap points
const SPOT=[['Front lips','lip',[2.17,.20,.42],[1,.1,.2]],['Intake vents','duct',[2.14,.33,-.50],[1,.1,0]],['Canards','canard',[1.95,.36,.86],[.4,0,1]],['Kidney grilles','grille',[2.27,.50,.19],[1,0,0]],['Intake','intake',[2.24,.61,-.19],[1,0,0]],['Hoods','hood',[1.55,.92,-.30],[.2,1,0]],['Fenders','fender',[1.42,.82,.90],[.1,.3,1]],['Side markers','vent',[.93,.73,.93],[0,0,1]],['Mirror caps','mirror',[.42,1.06,1.03],[.3,.2,1]],['Side skirts','skirt',[0,.23,.92],[0,0,1]],['Wheels','wheels',[1.4285,.34,.95],[0,0,1]],['Brakes','rotor',[-1.4285,.45,.93],[0,0,1]],['Trunk spoilers','spoiler',[-2.38,1.08,.28],[-.6,.8,0]],['Diffusers','diff',[-2.47,.44,0],[-1,0,0]],['Rear corners','rcor',[-2.18,.31,.80],[-.7,0,.7]],['Exhaust tips','tips',[-2.49,.35,.33],[-1,0,0]]];
$('dots').innerHTML=SPOT.map((s,i)=>`<button class="dot" data-i="${i}" aria-label="${s[0]}"><span>${s[0]}</span></button>`).join('');
const DE=[...$('dots').children];
function dots(){const e=E.eye(),w=$('cv').clientWidth,h=$('cv').clientHeight,sg=e[2]<0?-1:1,far=E.cam.dist>4.6&&E.hoodAt<.01&&!E.panels.some(Boolean);const seen=[];DE.forEach((d,i)=>{const[, ,p,n]=SPOT[i],k=Math.abs(p[2])>.31||i===0?sg:1,q=[p[0],p[1]-dropMM/1000,p[2]*k],m=[n[0],n[1],n[2]*k],v=V.nrm(V.sub(e,q)),M=E.VP,x=M[0]*q[0]+M[4]*q[1]+M[8]*q[2]+M[12],y=M[1]*q[0]+M[5]*q[1]+M[9]*q[2]+M[13],W=M[3]*q[0]+M[7]*q[1]+M[11]*q[2]+M[15],sx=(x/W+1)/2*w,sy=(1-y/W)/2*h,ok=far&&V.dot(V.nrm(m),v)>.32&&!seen.some(o=>Math.hypot(o[0]-sx,o[1]-sy)<24);if(ok)seen.push([sx,sy]);d.style.display=ok?'':'none';if(ok)d.style.transform=`translate(${sx.toFixed(1)}px,${sy.toFixed(1)}px)`})}
$('dots').onclick=e=>{const b=e.target.closest('.dot');if(!b)return;jump(SPOT[b.dataset.i][1])};
function jump(sec){$('q').value='';S.tab=TABS.find(t=>t[1].includes(sec))[0];list();go(SECV[sec]);$('s-'+sec)?.scrollIntoView({block:'start'})}
// ---- pointer, wheel and keys
const zoom=k=>{const m=E.cam;if(m.in)m.fov=clamp(m.fov*k,.42,1.35);else m.dist=clamp(m.dist*k,1.2,11)};
{const c=$('cv'),pts=new Map();let moved=0,pd=0;
c.onpointerdown=e=>{c.setPointerCapture(e.pointerId);pts.set(e.pointerId,[e.clientX,e.clientY]);moved=0;pd=0;freeOrbit();busy=true};
c.onpointermove=e=>{const a=pts.get(e.pointerId);if(!a)return;const dx=e.clientX-a[0],dy=e.clientY-a[1];pts.set(e.pointerId,[e.clientX,e.clientY]);const m=E.cam;moved+=Math.abs(dx)+Math.abs(dy);
  if(pts.size===1){if(m.in){m.yaw-=dx*.0038;m.pitch=clamp(m.pitch-dy*.0034,-.9,1.3)}else{m.yaw+=dx*.0075;m.pitch=clamp(m.pitch+dy*.005,.0,1.5)}}else{const[p,q]=[...pts.values()],d=Math.hypot(p[0]-q[0],p[1]-q[1]);if(pd)zoom(pd/d);pd=d}need()};
const up=e=>{if(pts.size===1&&moved<6&&e.type==='pointerup')tap(e);pts.delete(e.pointerId);pd=0;busy=pts.size>0};c.onpointerup=up;c.onpointercancel=up;
c.addEventListener('wheel',e=>{e.preventDefault();freeOrbit();zoom(Math.exp(e.deltaY*.0011));need()},{passive:false});
c.onkeydown=e=>{const m=E.cam,tilt=d=>m.pitch=m.in?clamp(m.pitch-d,-.9,1.3):clamp(m.pitch+d,0,1.35),k={ArrowLeft:()=>m.yaw-=.12,ArrowRight:()=>m.yaw+=.12,ArrowUp:()=>tilt(.08),ArrowDown:()=>tilt(-.08),'+':()=>zoom(.9),'=':()=>zoom(.9),'-':()=>zoom(1.1)}[e.key];if(k){e.preventDefault();freeOrbit();k();need()}};
new ResizeObserver(()=>{E.lift=Math.max(0,($('foot').offsetHeight-$('ttl').offsetTop-$('ttl').offsetHeight)/2);need()}).observe(c)}
const cameraSets=[
  ['o',[['front34','Front 3/4'],['front','Front'],['side','Side'],['rear34','Rear 3/4'],['rear','Rear'],['bay','Engine bay'],['driver','Inside']]],
  ['i',[['front34','Outside'],['driver','Driver'],['gauges','Gauges'],['stack','Dash'],['shifter','Shifter'],['copilot','Passenger'],['door','Door'],['seats','Seats'],['back','Cabin'],['rearseat','Rear']]]
];
$('views').innerHTML=cameraSets.map(([kind,rows])=>'<span class="'+kind+'">'+rows.map(([v,n])=>
  '<button data-v="'+v+'" class="'+(v==='driver'||v==='bay'?'factory':'')+'">'+n+'</button>').join('')+'</span>').join('')+
  '<button id="access" aria-expanded="false" aria-controls="openings"><i></i>Doors</button>';
let hinge=null,wanted=E.panels.slice();
function doors(next,instant=false){
  wanted=next.slice();
  if(instant){hinge=null;E.panels=wanted.slice()}else hinge={from:E.panels.slice(),start:performance.now()};
  for(const b of $('openings').querySelectorAll('[data-panel]')){
    const k=b.dataset.panel;
    b.setAttribute('aria-pressed',String(k==='doors'?wanted.slice(0,4).every(Boolean):!!wanted[k]));
  }
  $('access').classList.toggle('open',wanted.some(Boolean));need()
}
function hideAccess(){
  $('openings').hidden=true;$('access').setAttribute('aria-expanded','false')
}
$('views').onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.id==='access'){
    const open=$('openings').hidden;$('openings').hidden=!open;
    b.setAttribute('aria-expanded',String(open));return;
  }
  hideAccess();if(b.dataset.v)go(b.dataset.v)
};
$('openings').onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.id==='dismiss'){hideAccess();$('access').focus();return}
  const k=b.dataset.panel,a=wanted.slice();
  if(b.id==='shut')a.fill(0);
  else if(k==='doors')a.fill(a.slice(0,4).every(Boolean)?0:1,0,4);
  else a[k]=a[k]?0:1;
  doors(a);
  if(k==='4'&&a[4])go('trunkOpen');
  else if(k!==undefined&&k!=='4'&&a.slice(0,4).some(Boolean))go(k==='0'&&a.filter(Boolean).length===1?'entrance':'salon');
  else if(!a.some(Boolean))go('front34');
};
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#openings,#access'))hideAccess()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('openings').hidden){e.preventDefault();hideAccess();$('access').focus()}});
markView('front34');
const setCmp=v=>{cmp=v;$('c0').setAttribute('aria-pressed',v);$('c1').setAttribute('aria-pressed',!v);refresh()};$('c0').onclick=()=>setCmp(true);$('c1').onclick=()=>setCmp(false);

// A finish override belongs to the color in this build. A new factory
// swatch clears the override. The base palette is shared with the studio.
function setPaint(index,hex,coat){
  const p=PAINTS[index];
  if(!p&&(index!==-1||!/^#[0-9a-f]{6}$/i.test(hex)))return;
  S.paint=p?index:-1;
  S.hex=p?p[1]:hex;
  if(Number.isInteger(coat)&&coat>=0&&coat<=3&&coat!==(p?.[2]??1))S.coat=coat;
  else delete S.coat;
  if(cmp)setCmp(false);
  else refresh();
  paintUI();save();summary();
}
function paintUI(){$('paint').innerHTML=PAINTS.map((p,i)=>`<button data-p="${i}" aria-pressed="${S.paint===i}" aria-label="${p[0]}" title="${p[0]}"><i style="background:${p[1]}"></i></button>`).join('')+`<label title="Any color" ${S.paint<0?'aria-pressed="true"':''}><i style="background:${S.paint<0?esc(S.hex):'conic-gradient(#d33,#dc3,#3b5,#38d,#93c,#d33)'}"></i><input id="hx" type="color" value="${esc(S.hex)}" aria-label="Any color"></label><span id="pn">${S.paint<0?'Custom color':PAINTS[S.paint][0]}</span>`;$('hx').oninput=e=>{if(cmp)setCmp(false);S.paint=-1;S.hex=e.target.value;refresh();save();summary()};$('hx').onchange=paintUI}
$('paint').onclick=e=>{const b=e.target.closest('[data-p]');if(!b)return;setPaint(+b.dataset.p)};
// ---- list
// some parts have a price for each finish, and some have none listed
const cost=p=>p.fp?p.fp[S.on[p.h]?.f??0]:p.p,price=p=>{const c=cost(p);return c==null?'Price not listed':(p.hi?'from ':'')+usd(c)},url=p=>p.url||URLP+p.h,shop=p=>p.shop||'IND';
const total=L=>{const k=L.filter(p=>cost(p)!=null),n=L.length-k.length,s=k.reduce((a,p)=>a+cost(p),0);return{s,n,t:k.length?(k.some(p=>p.hi)?'from ':'')+usd(s):'',more:n?`${k.length?'plus ':''}${n} part${n>1?'s':''} with no listed price`:''}};
let open=null;
function row(p){const c=S.on[p.h],o=c&&(open===p.h);const dot=n=>{const m=/carbon/i.test(n)&&!/diamond/i.test(n)?{hex:'#1b1c1e'}:tint(n.split(/ center|,/i)[0]);return m.hex};
  return `<div class="row${c?' on':''}" data-h="${p.h}"><button class="hd" aria-expanded="${!!o}"><span class="nm">${esc(p.n)}</span><span class="br">${esc(p.b)}</span><span class="pr num${cost(p)==null?' np':''}">${price(p)}</span></button>${o?`<div class="bd">
  ${p.z?`<div class="sw" role="group" aria-label="Size">${p.z.map((z,i)=>`<button data-z="${i}" aria-pressed="${c.z===i}" style="padding-left:11px">${z[0]}</button>`).join('')}</div>`:''}
  ${p.f&&p.f.length>1?`<div class="sw" role="group" aria-label="Finish">${p.f.map((f,i)=>`<button data-f="${i}" aria-pressed="${c.f===i}"><i style="background:${p.dot?'#'+p.dot[i].toString(16).padStart(6,'0'):/match/.test(f)?S.hex:dot(f)}"></i>${esc(f)}</button>`).join('')}</div>`:''}
  ${p.sec==='wheels'?fitUI(p):''}${p.looks?`<div class="sw" role="group" aria-label="Look at it">${p.looks.map(([v,n])=>`<button data-v="${v}" style="padding-left:11px">${n}</button>`).join('')}</div>`:''}
  ${p.v==='susp'?`<label for="mm"><b id="mmv">${c.mm} mm lower</b><input id="mm" type="range" min="${p.o.r[0]}" max="${p.o.r[1]}" step="1" value="${c.mm}"></label><p>Set the height you have in mind. ${p.note?esc(p.note):'Confirm the real range for your car with IND.'}</p>`:p.note?`<p>${esc(p.note)}</p>`:''}${p.also&&BY[p.also]&&!S.on[p.also]?`<p>${esc(p.alsoNote)}</p><button class="btn alt" data-also="${p.also}">Add ${esc(BY[p.also].n)}, ${price(BY[p.also])}</button>`:''}
  <div class="act"><a href="${esc(url(p))}" target="_blank" rel="noopener">View at ${esc(shop(p))}</a><button class="lnk" data-x="1">Take it off</button></div></div>`:''}</div>`}
// how a wheel sits next to the factory Style 826M: outer edge, weight, tire
const tbl=R=>`<table class="ft"><thead><tr><td></td><th scope="col">Front</th><th scope="col">Rear</th></tr></thead><tbody>${R.map(([n,a,b])=>`<tr><th scope="row">${n}</th><td>${a}</td><td>${b}</td></tr>`).join('')}</tbody></table>`;
function fitUI(p){const z=p.z&&p.z[S.on[p.h].z][1],f=z?.fit||p.o.fit,y=YOURS.fit,D=z?.d||p.o.d||[19,20],dd=[0,1].map(i=>DX({d:D},i));if(!f)return'<p>IND does not list widths or offsets for this set, so it is shown in the factory position. Ask for the offsets before you order.</p>';
  const E2=i=>{const m=Math.round(f[i][0]*12.7-f[i][1]-(y[i][0]*12.7-y[i][1]));return m?Math.abs(m)+' mm '+(m>0?'further out':'further in'):'Same as factory'},lb=i=>{if(!f[i][2])return'Not listed';const d=f[i][2]-y[i][2];return f[i][2]+' lb'+(Math.abs(d)<.05?'':', '+Math.abs(d).toFixed(1)+(d<0?' lighter':' heavier'))};
  return tbl([['Size',...f.map((q,i)=>`${dd[i]}x${q[0]} ET${q[1]}`)],['Outer edge',E2(0),E2(1)],['Each wheel',lb(0),lb(1)]])}
function yoursUI(){const y=YOURS,k=S.oem;return`<div class="note" id="yours"><h2>Factory wheels, Style 826M</h2><p>Forged double spoke, 19-inch front and 20-inch rear. 5x112 bolt pattern.</p>${tbl([['Size',...y.fit.map((q,i)=>`${[19,20][i]}x${q[0]} ET${q[1]}`)],['Tire',...y.tire],['Each wheel',...y.fit.map(q=>q[2]+' lb')]])}<div class="sw" role="group" aria-label="Factory wheel finish">${['Black, bright face','Jet Black'].map((f,i)=>`<button data-oem="${i}" aria-pressed="${k===i}" style="padding-left:11px">${f}</button>`).join('')}</div></div>`}
function mineUI(){return `<div class="note" id="mine"><h2>Try a different 3D model</h2>${imp?`<p>${esc(imp.name)} is loaded. Your model still has its own stock parts, so hide the ones you are replacing.</p><div class="act"><button class="btn alt" data-m="flip">Turn front to back</button><button class="btn alt" data-m="h" aria-pressed="${mode==='h'}">Hide a piece</button><button class="btn alt" data-m="p" aria-pressed="${mode==='p'}">Paint a piece</button><button class="btn alt" data-m="undo">Undo</button><button class="btn alt" data-m="off">Back to built-in car</button></div><p>${mode?'Now tap the piece on the car.':'Line it up with the fitted parts:'}</p>${[['s','Size',.85,1.15,.002],['x','Forward',-.3,.3,.005],['y','Height',-.2,.2,.002]].map(([k,n,a,b,c])=>`<label class="sl">${n}<input type="range" data-n="${k}" min="${a}" max="${b}" step="${c}" value="${imp[k]}"></label>`).join('')}`:`<p>Load another G80 as a .glb file and the same parts sit on it. The file stays in this browser.</p><label class="btn">Choose a .glb file<input id="glb" type="file" accept=".glb" hidden></label>`}<p id="err" role="alert"></p></div>`}
function list(){const q=$('q').value.trim().toLowerCase();$('tabs').innerHTML=TABS.map(t=>`<button role="tab" data-t="${t[0]}" aria-selected="${!q&&S.tab===t[0]}">${t[0]}</button>`).join('');
  let h='';const secs=q?TABS.flatMap(t=>t[1]):TABS.find(t=>t[0]===S.tab)[1];const ws=q.split(/\s+/);
  for(const s of secs){const L=PARTS.filter(p=>p.sec===s&&(!q||ws.every(w=>(p.b+' '+p.n+' '+SEC[s]).toLowerCase().includes(w)))).sort((a,b)=>(cost(a)??1e9)-(cost(b)??1e9));if(L.length)h+=`<h2 id="s-${s}">${SEC[s]}</h2>`+L.map(row).join('')}
  if(!h)h=`<div class="note"><p>Nothing visible on the outside of the car matches "${esc(q)}". Interior and drivetrain parts are not modeled here. <a href="${STORE}" target="_blank" rel="noopener">Look at IND</a> for those.</p></div>`;
  if(!q&&S.tab==='Wheels')h=yoursUI()+h;
  $('list').innerHTML=h+mineUI()+`<div class="note" id="about"><h2>About this page</h2><p>Parts are modeled from store photos and fitted to this car's surfaces, not built from maker CAD files. Use them to judge look, finish and position, not exact clearance.</p><p>IND lists 694 products for the G80 M3. These ${PARTS.filter(p=>!p.shop).length} are ones that change how the car looks from outside, with prices read on ${PRICED}. The RK Tunes intake is sold by RK Tunes, and its price was read on December 24, 2026.</p><p>This car is the six-speed M3 sedan. Its factory air boxes, manual console, shift knob and leather boot are visual reconstructions. The original source body was <a href="https://sketchfab.com/3d-models/2021-bmw-m3-competition-g80-a9027a26b7ee4da4b564d939b6c27559" target="_blank" rel="noopener">2021 BMW M3 Competition (G80)</a> by <a href="https://sketchfab.com/supercarmodels" target="_blank" rel="noopener">DisneyCars</a>, <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>. It was adapted with separate panels, new materials, a roof, standard M3 emblems and new shading. The preinstalled aftermarket parts were removed.</p><p>826M wheels: <a href="https://sketchfab.com/3d-models/2021-bmw-m3-g80-f153f11578314facb9f03ff96b3eed7a" target="_blank" rel="noopener">2021 BMW M3 (G80)</a> by <a href="https://sketchfab.com/twr422" target="_blank" rel="noopener">twr422</a>, <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>. These wheels were fitted with new barrels, caps and bolts and resized to factory widths.</p><p>The renderer, carbon grille, corner vents, front lip and front mount intake come from G80 Studio. Light: <a href="https://polyhaven.com/a/stadium_exterior" target="_blank" rel="noopener">Stadium Exterior</a> by Grzegorz Wronkowski (Studio), <a href="https://polyhaven.com/a/rooftop_day" target="_blank" rel="noopener">Rooftop Day</a> and <a href="https://polyhaven.com/a/shanghai_bund" target="_blank" rel="noopener">Shanghai Bund</a> by Greg Zaal, <a href="https://polyhaven.com/a/empty_warehouse_01" target="_blank" rel="noopener">Empty Warehouse 01</a> and <a href="https://polyhaven.com/a/industrial_sunset" target="_blank" rel="noopener">Industrial Sunset</a> by Sergej Majboroda and <a href="https://polyhaven.com/a/alps_field" target="_blank" rel="noopener">Alps Field</a> by Andreas Mischok. All come from Poly Haven under CC0. Drawn with three.js. BMW and M marks identify the vehicle. This page is not connected to BMW, IND or RK Tunes.</p></div>`}
const redraw=()=>{const y=$('list').scrollTop;list();$('list').scrollTop=y};
$('tabs').onclick=e=>{const t=e.target.dataset.t;if(!t)return;$('q').value='';S.tab=t;list();$('list').scrollTop=0};
$('q').oninput=()=>{list();$('list').scrollTop=0};
function put(p,stay){for(const o of inst())if(o.s.some(s=>p.s.includes(s)))delete S.on[o.h];S.on[p.h]={f:p.f0||0,z:0};if(p.v==='susp')S.on[p.h].mm=Math.max(p.o.r[0],Math.min(25,p.o.r[1]));flash(p);if(!stay){open=p.h;go(viewOf(p))}if(cmp)setCmp(false);sync()}
const flash=p=>{hot.clear();hot.add(p.h);hotT=performance.now()};
function sync(){refresh();redraw();summary();save()}
$('list').onclick=e=>{const mb=e.target.closest('[data-m]');if(mb)return mineAct(mb.dataset.m);const vb=e.target.closest('[data-v]');if(vb)return go(vb.dataset.v);const al=e.target.closest('[data-also]');if(al)return put(BY[al.dataset.also],1);const ob=e.target.closest('[data-oem]');if(ob){S.oem=+ob.dataset.oem;const w=inst().find(p=>p.sec==='wheels');if(w)delete S.on[w.h];go('wheel');return sync()}const r=e.target.closest('.row');if(!r)return;const p=BY[r.dataset.h],c=S.on[p.h],b=e.target.closest('button');if(!b)return;
  if(b.dataset.x){delete S.on[p.h];return sync()}if(b.dataset.f){c.f=+b.dataset.f;flash(p);return sync()}if(b.dataset.z){c.z=+b.dataset.z;flash(p);return sync()}
  if(b.classList.contains('hd')){if(!c)put(p);else{open=open===p.h?null:p.h;go(viewOf(p));redraw()}}};
$('list').oninput=e=>{if(e.target.id==='mm'){S.on[e.target.closest('.row').dataset.h].mm=+e.target.value;$('mmv').textContent=e.target.value+' mm lower';refresh();summary();save()}if(e.target.dataset.n&&imp){imp[e.target.dataset.n]=+e.target.value;place();refresh();keep()}};
$('list').onchange=e=>{if(e.target.id==='glb'&&e.target.files[0])take(e.target.files[0])};
// ---- build summary
const det=p=>{const c=S.on[p.h];return[p.z&&p.z[c.z][0],p.f&&p.f.length>1&&p.f[c.f],p.v==='susp'&&c.mm+' mm lower'].filter(Boolean).join(', ')};
const names=o=>{const L=Object.keys(o.on).map(h=>BY[h]);return L.length?`${L.length} part${L.length>1?'s':''}: ${L.slice(0,2).map(p=>p.b+' '+p.n).join(', ')}${L.length>2?' and more':''}`:`Factory car in ${o.paint<0?'your own color':PAINTS[o.paint][0]}${o.coat!=null?' · '+['Gloss','Metallic','Satin','Matte'][o.coat]:''}${o.oem?' with black wheels':''}`};
let lastUp=true,say='';
function summary(){const L=inst(),{t,more}=total(L);if(!window.M3Vehicle)$('sub').textContent=(isStock(S)?'Factory car. ':'')+'Tap a red dot, or pick a part from the list';$('bn').textContent=L.length?`Your build: ${L.length} part${L.length>1?'s':''}`:'Stock car';$('bt').textContent=t;
  const w=L.find(p=>p.sec==='wheels'),br=L.find(p=>p.sec==='rotor'&&p.o.d>=400),warn=(w&&DX(w.o,0)===18?'<p class="warn">Ask IND about brake clearance before ordering 18 inch wheels.</p>':'')+(br?`<p class="warn">Ask IND whether ${br.o.d} mm rotors need a caliper bracket or other parts.</p>`:'');
  const past=BOX.past.length?`<h3>Earlier builds</h3><ul>${BOX.past.map((o,i)=>`<li><span>${esc(names(o))}</span><button data-past="${i}">Load</button><button data-drop="${i}" aria-label="Forget this build">Forget</button></li>`).join('')}</ul>`:'';
  $('bl').innerHTML=(L.length?warn+`<ul>${L.map(p=>`<li><span>${esc(p.b)} ${esc(p.n)}${det(p)?`<br><span style="color:var(--mut)">${esc(det(p))}</span>`:''}</span><span>${price(p)}</span><button data-r="${p.h}" aria-label="Take off ${esc(p.n)}">Remove</button></li>`).join('')}</ul>${more?`<p class="more">${more}</p>`:''}<div class="act" style="margin-top:10px"><button class="btn" id="cp">Copy list with links</button><button class="btn alt" id="sh">Copy share link</button><button class="lnk" id="clr">Back to stock</button></div>`:'<p style="margin:0;color:var(--mut)">Parts you fit show up here with a running total.</p>')+past;$('bh').setAttribute('aria-expanded',!$('bl').hidden);
  // the build from last time stays one tap away until it is loaded or dismissed
  const o=BOX.past[0],up=lastUp&&(shared||(o&&!L.length));$('last').hidden=!up;if(up)$('last').innerHTML=shared?`<p><b>Opened from a share link.</b> ${shared>1?`${shared-1} part${shared>2?'s':''} in it ${shared>2?'are':'is'} not in this list, so ${shared>2?'they were':'it was'} left out. `:''}${o?'Your own builds are still saved below.':''}</p><button class="lnk" data-hide="1">OK</button>`:`<p><b>Your last build is saved.</b> ${esc(names(o))}</p><button class="btn" data-past="0">Load it</button><button class="lnk" data-hide="1">Not now</button>`}
$('bh').onclick=()=>{$('bl').hidden=!$('bl').hidden;summary()};
function acceptBuild(o){
  shared=0;load(clean(o));lastUp=false;
  if(imp){imp.items.forEach(i=>E.free(i.h));imp=null;mode=null}
  $('q').value='';$('bl').hidden=true;
  S.tab=TABS.find(t=>t[1].includes(BY[open]?.sec))?.[0]||'Front';
  if(cmp)setCmp(false);
  paintUI();refresh();list();summary();go('front34');
}
const recall=i=>{const o=BOX.past[i];if(!o)return;shared=0;load(o);paintUI();const p=BY[open];if(p)S.tab=TABS.find(t=>t[1].includes(p.sec))[0];if(cmp)setCmp(false);sync()};
$('last').onclick=e=>{if(e.target.dataset.past)recall(+e.target.dataset.past);else if(e.target.dataset.hide){lastUp=false;shared=0;summary()}};
const copy=async(b,t)=>{try{await navigator.clipboard.writeText(t);b.textContent='Copied'}catch{b.textContent='Copy was blocked by the browser'}};
$('bl').onclick=e=>{const d=e.target.dataset;if(d.r){delete S.on[d.r];return sync()}if(d.past)return recall(+d.past);if(d.drop){BOX.past.splice(+d.drop,1);store();return summary()}
  if(e.target.id==='clr'){shelve(S);S.on={};S.oem=0;lastUp=true;return sync()}if(e.target.id==='sh')return copy(e.target,linkOf(S));
  if(e.target.id==='cp'){const L=inst(),{t,more}=total(L);copy(e.target,L.map(p=>`${p.b} ${p.n}${det(p)?' ('+det(p)+')':''}: ${price(p)}\n${url(p)}`).join('\n\n')+`\n\nTotal: ${[t,more].filter(Boolean).join(', ')}`)}};
addEventListener('hashchange',()=>{const o=fromLink();if(o){shelve(S);Object.assign(S,o);shared=1+lost;lastUp=true;open=Object.keys(S.on)[0]||null;paintUI();sync()}});
// ---- your own model
let mode=null,hist=[];
const idb=()=>new Promise((r,j)=>{const q=indexedDB.open('g80-fit',1);q.onupgradeneeded=()=>q.result.createObjectStore('m');q.onsuccess=()=>r(q.result);q.onerror=()=>j(q.error)});
const idbDo=async(m,f)=>{const d=await idb();return new Promise((r,j)=>{const t=d.transaction('m',m),q=f(t.objectStore('m'));t.oncomplete=()=>r(q.result);t.onerror=()=>j(t.error)})};
const keep=()=>{if(imp)idbDo('readwrite',s=>s.put({name:imp.name,edit:imp.edit,flip:imp.flip,s:imp.s,x:imp.x,y:imp.y},'set')).catch(()=>{})};
async function openGLB(buf,name,set){const{items,lo,hi}=await E.read(buf);
  imp={name,lo,hi,flip:false,s:1,x:0,y:0,edit:{},...set,items:items.map((o,id)=>({h:o.h,L:o.M,M:o.M,base:o.mat,mat:o.mat,id,slot:'mine'}))};place()}
function place(){const{lo,hi}=imp,sx=hi[0]-lo[0],sz=hi[2]-lo[2],turn=sz>sx,k=4.794/Math.max(sx,sz)*imp.s,c=[-(lo[0]+hi[0])/2,-lo[1],-(lo[2]+hi[2])/2];imp.M=M4.mul(M4.tr(-.100+imp.x,imp.y,0),M4.mul(M4.ry((turn?Math.PI/2:0)+(imp.flip?Math.PI:0)),M4.mul(M4.sc(k),M4.tr(...c))))}
async function take(f){$('err').textContent='Reading '+f.name;try{const b=await f.arrayBuffer();await openGLB(b,f.name,{});hist=[];idbDo('readwrite',s=>s.put(b,'glb')).catch(()=>{});keep();sync();go('front34')}catch(e){imp=null;refresh();redraw();$('err').textContent=e.message||'That file could not be read.'}}
async function loadMine(){try{const b=await idbDo('readonly',s=>s.get('glb'));if(b)await openGLB(b,'',await idbDo('readonly',s=>s.get('set'))||{})}catch{imp=null}}
function mineAct(m){if(m==='flip'){imp.flip=!imp.flip;place()}else if(m==='off'){imp.items.forEach(i=>E.free(i.h));imp=null;mode=null;idbDo('readwrite',s=>s.clear()).catch(()=>{})}else if(m==='undo'){const u=hist.pop();if(u)u[1]?imp.edit[u[0]]=u[1]:delete imp.edit[u[0]]}else mode=mode===m?null:m;keep();refresh();redraw()}
function tap(e){if(!imp||!mode)return;const r=$('cv').getBoundingClientRect(),h=E.pick(e.clientX-r.left,e.clientY-r.top,imp.items);if(!h)return;hist.push([h.id,imp.edit[h.id]]);imp.edit[h.id]=mode;keep();refresh()}
for(const t of['dragover','dragleave','drop'])$('stage').addEventListener(t,e=>{e.preventDefault();$('stage').classList.toggle('over',t==='dragover');if(t==='drop'&&e.dataTransfer.files[0]){list();take(e.dataTransfer.files[0])}});
Object.assign(E.cam,{fov:.4363,yaw:VIEW.front34[0],pitch:VIEW.front34[1],dist:VIEW.front34[2],tgt:VIEW.front34[3].slice()});
open=Object.keys(S.on)[0]||null;paintUI();list();summary();
window.addEventListener('m3-road-ready',()=>{if(document.documentElement.dataset.studio!=='shoot')need()});
window.fit={acceptBuild,setPaint,PAINTS,doors,inside,hideAccess,get hasCabin(){return !imp},get imported(){return !!imp},viewOf,E,S:()=>S,get PIECES(){return PIECES},put,go,VIEW,SECV,PARTS,BY,sync,refresh,take,jump,stop(){if(hinge)doors(wanted,true);hideAccess();if(tw)E.hoodAt=tw.hood;tw=null;hot.clear()},BOX,linkOf,total,cost,price,row,recall,look(v){const[y,p,d,t,f]=VIEW[v];markView(v);inside(!!f);Object.assign(E.cam,{yaw:y,pitch:p,dist:d,tgt:t.slice(),fov:f||.4363});E.hoodAt=HOODUP.has(v)?1:0;tw=null;hot.clear();E.draw();dots()},lamp:()=>lamp,ready:boot()};
}
