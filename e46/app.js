{
const $=i=>document.getElementById(i),esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]),usd=n=>'$'+n.toLocaleString('en-US',{minimumFractionDigits:n%1?2:0,maximumFractionDigits:2}),wait=()=>new Promise(r=>setTimeout(r));
const KEY='e46-fit-v1',LAST='e46-fit-last-v1',calm=matchMedia('(prefers-reduced-motion:reduce)');
const factory=()=>({v:2,paint:0,hex:PAINTS[0][1],oem:0,on:{},tab:'Front'}),dropOf=p=>Math.max(p.o.r[0],Math.min(25,p.o.r[1]));
let S=factory();
// anything read back from storage goes through here, so a damaged save can never break the page
const clean=o=>{if(!o||typeof o!=='object')return null;const r=factory(),n=PAINTS.length;if(o.v===2){if(Number.isInteger(o.paint)&&o.paint>=0&&o.paint<n){r.paint=o.paint;r.hex=PAINTS[o.paint][1]}else if(o.paint===-1&&/^#[0-9a-f]{6}$/i.test(o.hex)){r.paint=-1;r.hex=o.hex}}
  r.oem=o.oem?1:0;if(Number.isInteger(o.coat)&&o.coat>=0&&o.coat<=3&&o.coat!==(PAINTS[r.paint]?.[2]??1))r.coat=o.coat;if(TABS.some(t=>t[0]===o.tab))r.tab=o.tab;if(o.mine!=null)r.mine=o.mine?1:0;
  for(const[h,v]of Object.entries(o.on||{})){const p=Object.hasOwn(BY,h)&&BY[h];if(!p||!v||typeof v!=='object')continue;const c=r.on[h]={f:clamp(v.f|0,0,(p.f?.length||1)-1),z:clamp(v.z|0,0,(p.z?.length||1)-1)};if(p.v==='susp')c.mm=Number.isFinite(v.mm)?clamp(v.mm,...p.o.r):dropOf(p)}return r};
const plain=o=>!Object.keys(o.on).length&&!o.paint&&o.coat==null&&!o.oem&&!o.mine;
// Every visit starts on the factory car. KEY holds the saved build and LAST the most recent unsaved one; neither is applied until asked for.
const read=k=>{try{const o=clean(JSON.parse(localStorage.getItem(k)));return o&&(o.mine==null||!plain(o))?o:null}catch{return null}},write=(k,o)=>{try{o?localStorage.setItem(k,JSON.stringify(o)):localStorage.removeItem(k)}catch{}};
const kept={[KEY]:read(KEY),[LAST]:read(LAST)};let slot=KEY,mineName=null;
const now=()=>({...S,mine:imp?1:0}),save=()=>{const o=now();if(plain(o))return;kept[slot]=o;write(slot,o)};
let E;try{E=new Engine($('cv'))}catch(e){$('lt').textContent='This browser has 3D graphics (WebGL 2) turned off, so the car cannot be drawn.';throw e}
// ---- materials. "paint" always follows the chosen color
const P1={},P2={},P3={},NM={paint:P2};
function repaint(){const p=PAINTS[S.paint]||(cmp?PAINTS[0]:null),h=p?p[1]:S.hex,t=(!cmp?S.coat:null)??p?.[2]??1,q=t===p?.[2]?p[3]:null;for(const m of[P1,P2,P3])Object.assign(m,{c:lin(q?q[0]:h),f:q?lin(q[1]):null,m:t===3?.045:t?.52:0,r:t===3?.72:t===2?.50:t?.42:.5,k:t===3?.14:t===2?.55:1,kr:t===3?.68:t===2?.42:.02,pt:t===1||t===2?1:0})}
const res=m=>typeof m==='string'?NM[m]:m;
function materials(){const L={c:[1,1,1],m:.35,r:.35,t:T.logo},blk={c:[.016,.016,.017],r:.55,k:.15};
  Object.assign(NM,{body:P1,bump:P3,blk,window:{c:[.018,.020,.019],a:.60,glass:1},lens:{c:[.02,.02,.02],a:.10,glass:1},turn:{c:[.55,.56,.57],a:.30,glass:1},tlens:{c:[.02,.02,.02],a:.05,glass:1,dim:.45},frit:{c:[.004,.004,.004],r:.12,k:1},cabin:{c:[.85,.85,.87],r:.7,t:T.cabin,amb:.55},hlball:{c:[.012,.013,.015],r:.04,k:1},hlring:{c:[.62,.63,.65],r:.35,k:.6,e:[.10,.10,.10]},hlchr:{c:[.70,.70,.71],m:1,r:.16},mark:{c:lin('#c9560a'),r:.2,k:1},tail:{c:[1,.70,.70],m:0,r:.28,k:.5,t:T.tail},mstripe:{c:[1,1,1],r:.35,k:.4,t:T.mstripe},round:L,roundD:{...L,c:[.16,.16,.16]},roundB:{...L,c:[.05,.05,.05],r:.5},under:{c:[.010,.010,.010],r:.9},plate:{c:[.72,.73,.74],r:.42,k:.4},tyre:{c:[.11,.11,.113],r:.80,t:T.tyre,bs:.0012},tips:metal('#b9bcc0',.12,1)})}
// how each piece of the car looks as it left the factory; false means it is replaced below
const STOCK={gbars:'blkbar',lock:'blk',gillb:'blk',fogb:MAT.hole,intake:MAT.hole,under:'under',rubber:'blk',wiper:'blk',hlball:'hlball',hlblk:'blk',hlring:'hlring',hlchr:'hlchr',hlens:'lens',tlens:'tlens',tail:'tail',tbadge:'mstripe',fbadge:'mstripe',roundelF:'round',roundelR:'round',tips:false,w67:false,w163:false,cabin:false,mglass:{c:[.62,.645,.66],m:1,r:.03}};
const BYMAT={paint:'body',window:'window',lens:'lens',frit:'frit',chrome:MAT.chrome};NM.blkbar=MAT.chrome;
// ---- geometry
let hoodRig=null,cabinReady=false,stockItems=[],pieceGeo=new Map(),partCache=new Map(),wheelCache=new Map(),imp=null,hot=new Set(),cmp=false;
const mkI=(t,mat,deg)=>({h:E.geo(finish(t,deg)),mat,M:M4.id()});
async function boot(){const bar=k=>{$('lb').style.width=k*100+'%'};
  setTables(await loadCar(E,bar));splitMarkers();window.E46Bay?.split(PIECES);materials();repaint();bar(.8);await wait();
  for(const q of PIECES){const h=E.geo(q.g);if(!pieceGeo.has(q.slot))pieceGeo.set(q.slot,[]);pieceGeo.get(q.slot).push({h,ctr:q.ctr});let m=STOCK[q.slot];if(m===false)continue;if(!m)m=q.slot==='fbump'&&q.mat==='paint'?'bump':BYMAT[q.mat];stockItems.push({h,mat:res(m),M:M4.id(),slot:q.slot,lid:q.lid,ctr:q.ctr});}
  const add=(slot,t,m,d)=>stockItems.push({...mkI(t,res(m),d),slot});const[a,c]=tips(.0365,0,0,.14);add('tips',a,'tips',50);add('tips',c,MAT.hole);{const f=fogParts();add('fogs',f.ring,MAT.chrome,60);add('fogs',f.back,{c:[.74,.75,.76],m:1,r:.22,amb:1.5});add('fogs',f.glass,{c:[.45,.46,.48],a:.10,glass:1})}add('frefl',reflF(),MAT.amber);add('plate',plateGeo(),'plate');bar(.92);await wait();
  try{
    const cabin=[];
    await E46Cabin.setup(E,cabin);
    stockItems.push(...cabin);cabinReady=true;
  }catch(error){
    console.warn('Detailed interior unavailable. Using the original cabin.',error);
    try{NM.cabin.t=E.tex(await createImageBitmap(await(await fetch('t_cabin.jpg')).blob()))}
    catch{NM.cabin.c=[.024,.025,.03]}
    for(const piece of pieceGeo.get('cabin')||[])stockItems.push({...piece,mat:NM.cabin,M:M4.id(),slot:'cabin'});
  }
  if(window.E46Bay){
    try{hoodRig=await E46Bay.setup(E,P2)}
    catch(err){console.warn('Installed view unavailable. The full S54 is still on the engine stand.',err)}
  }
  await settle();refresh();list();summary();await Promise.race([lit.catch(()=>{}),new Promise(r=>setTimeout(r,8000))]);E.draw();$('load').remove();$('panel').inert=false;need()}
// sort out what was left behind by earlier visits, without showing any of it yet
async function settle(){try{const[n,set]=await Promise.all([idbDo('readonly',s=>s.count('glb')),idbDo('readonly',s=>s.get('set'))]);if(n)mineName=set?.name||'your .glb model'}catch{}
  const a=kept[KEY];if(mineName&&(!a||a.mine==null))kept[KEY]={...(a||factory()),mine:1};for(const k of[KEY,LAST])if(kept[k]&&plain(kept[k]))kept[k]=null;
  if(!kept[KEY]&&kept[LAST]){kept[KEY]=kept[LAST];write(KEY,kept[KEY]);kept[LAST]=null;write(LAST,null)}slot=kept[KEY]?LAST:KEY;
  const h=window.claude?.hot,d=h?.data;if(d?.live){S=clean(d);if(d.slot===KEY)slot=KEY;if(S.mine)await loadMine();paintUI()}else if(d&&!kept[KEY]){const o=clean(d);if(o&&!plain(o))kept[KEY]=o,slot=LAST}h?.snapshot?.(()=>({...now(),live:1,slot}))}
function fresh(){hot.clear();mode=null;$('q').value='';open=Object.keys(S.on)[0]||null;setCmp(false);paintUI();list();$('list').scrollTop=0;summary();go('front34')}
async function restore(k){const o=clean(kept[k]);if(!o)return;slot=k;S=o;if(imp&&!o.mine)dropMine();if(o.mine&&!imp&&!await loadMine())delete S.mine;$('bl').hidden=true;fresh()}
function acceptBuild(o){
  // Opening a shared recipe must leave the user's local saves alone.
  S=clean(o);slot=kept[KEY]?LAST:KEY;
  if(imp)dropMine();
  const first=BY[Object.keys(S.on)[0]];
  if(first)S.tab=TABS.find(t=>t[1].includes(first.sec))?.[0]||'Front';
  $('bl').hidden=true;fresh();
}
function reset(){S=factory();if(imp)dropMine();slot=kept[KEY]?LAST:KEY;fresh()}
const HIDE={grille:['gframe','gbars'],roundel:['roundelF','roundelR'],side:['gills'],fogs:['fogs','fogb']};
// the front turn signals and the small side markers come as one piece: tell them apart by where they sit
function splitMarkers(){const o=[];for(const q of PIECES){if(q.slot!=='marker'&&q.slot!=='hlchr'){o.push(q);continue}const A=[],B=[];for(let k=0;k<q.g.i.length;k+=3)(q.g.p[q.g.i[k]*3]>1.5?A:B).push(q.g.i[k],q.g.i[k+1],q.g.i[k+2]);o.push({...q,slot:q.slot==='marker'?'turn':'hlchr',g:{...q.g,i:new Uint32Array(A)}});if(B.length)o.push({...q,slot:q.slot==='marker'?'smark':'smarkb',g:{...q.g,i:new Uint32Array(B)}})}PIECES=o;STOCK.turn='turn';STOCK.smark='mark';STOCK.smarkb='mark'}
const inst=()=>PARTS.filter(p=>S.on[p.h]);
function partItems(p){const c=S.on[p.h],k=p.h+'|'+c.f;let r=partCache.get(k);if(!r){r=[];for(const x of BLD[p.v]?BLD[p.v](p.o,p.f?.[c.f]):[]){const m=res(x.m);if(x.piece)for(const g of pieceGeo.get(x.piece)||[]){const mm=m;r.push({h:g.h,ctr:g.ctr,mat:mm,slot:x.piece,M:M4.id()})}else if(x.t&&x.t.length)r.push({...mkI(x.t,m,x.deg),lid:x.lid||p.v==='hood'})}partCache.set(k,r)}return r}
// tire sidewalls: true aspect ratio for the size
const TW=w=>w<=8?225:w<=8.5?235:w<=9?245:w<=9.5?255:w<=10?265:w<=10.5?275:285;
const WM=new Map(),wallMat=(sw,d)=>{const k=sw+'|'+d;let m=WM.get(k);if(!m){const ar=Math.round(((TRR-d*.0127)/sw*1e5-1.5)/5)*5;m={c:[.27,.27,.275],r:.68,bs:.0006,t:E.tex(sideArt(sw,ar,d,{225:'92Y',235:'91Y',245:'93Y',255:'96Y',265:'98Y',275:'100Y',285:'103Y'}[sw]))};WM.set(k,m)}return m};
// hub faces, from the factory track (1508 and 1525 mm) and offsets (ET47 and ET27)
const HUB=[.801,.7895],LEAN=[.012,.022],rx=a=>{const m=M4.id(),c=Math.cos(a),s=Math.sin(a);m[5]=c;m[6]=s;m[9]=-s;m[10]=c;return m};
function wheelItems(real){const L=real?inst():[],one=s=>L.find(p=>p.s.includes(s)),w=one('wheels'),wc=w&&S.on[w.h],o=w?{d:19,...w.o}:{d:19},own=!w,lug=one('lugs');if(lug)o.studs=1;const fit=o.fit||YOURS.fit;
  const fn=w?w.f[wc.f]:'',two=o.two,fm=own?{c:lin(S.oem?'#9fa3a8':'#c9cdd0'),m:.55,r:.36,k:.8,t:S.oem?null:T.w67}:tint(fn.split(/ center|,/i)[0]+(/cut|polish/i.test(fn)&&!two?' polished':'')),rm=two?(/black rim|black bright/i.test(fn)?tint('Black'):{c:lin('#d4d6d8'),m:1,r:.13}):fm,bm=metal('#a8acb0',.38,.6);
  const cap=one('caps'),cp=cap?(cap.o.m||tintFlat(cap.f[S.on[cap.h].f])):flat('#101113'),vl=one('valve'),vm=vl?tint(vl.f[S.on[vl.h].f]):SB,lm=lug?tint(lug.f[S.on[lug.h].f]):metal('#8a8d91',.35,0);
  let sp=[0,0];const sk=one('spacer');if(sk)sp=sk.z[S.on[sk.h].z][1].sp;const out=[];
  const gk=(k,f)=>{let g=wheelCache.get(k);if(!g){g=f();for(const q in g)if(typeof g[q]!=='number')g[q]=E.geo(g[q].p?g[q]:finish(g[q],q==='rim'||q==='ring'||q==='edge'||q==='cap'||q==='barrel'||q==='capd'?50:q==='face'?34:32));wheelCache.set(k,g);if(wheelCache.size>20){const[k0,g0]=wheelCache.entries().next().value;wheelCache.delete(k0);for(const q in g0)if(g0[q].v)E.free(g0[q])}}else{wheelCache.delete(k);wheelCache.set(k,g)}return g};
  for(const ax of[0,1]){const[wd,et]=fit[ax],sw=TW(wd),lz=(wd*.0254+.023)/2,os=S.oem?'w163':'w67',g=own?gk(os+wd+(o.studs||0),()=>oemKit(os,wd,o.studs)):gk(JSON.stringify([o,ax]),()=>wheel(o,!ax,wd)),ty=gk('t'+[o.d,ax,wd,sw],()=>tyre(o.d,!ax,wd,sw)),bp=one(ax?'brR':'brF'),kit=bp?.o.cal,rad=bp?bp.o.d/2000:ax?.164:.1625,b=gk('b'+rad+!!kit+ax,()=>brake(rad,kit,!ax));
    const cal=kit?(bp.f?tintFlat(bp.f[S.on[bp.h].f]):metal('#aeb0b3',.3,.4)):{c:lin('#55585c'),m:.4,r:.55},dm={c:lin('#77797c'),m:.7,r:.4,lat:[.44,.445,.45,.26]},hm=bp?SB:MAT.iron;
    for(const s of[1,-1]){const x=ax?-WB:WB,y=TRR,z=s*(HUB[ax]+(sp[ax]-et)/1000),M=M4.mul(M4.tr(x,y,z),M4.mul(rx(-s*LEAN[ax]),s>0?M4.id():M4.ry(Math.PI))),B=M4.mul(M4.tr(x,y,s*(HUB[ax]-.051)),M4.mul(rx(-s*LEAN[ax]),s>0?M4.id():M4.mul(M4.ry(Math.PI),M4.sc(-1,1,1))));
      const add=(h,mat,M,sl)=>h&&out.push({h,mat,M,slot:sl});add(ty.t,NM.tyre,M,'tire');add(ty.w,wallMat(sw,o.d),M,'tire');
      if(own){const Z=M4.mul(M,M4.tr(0,0,lz));add(g.rim,fm,Z,'wheels');add(g.barrel,{...bm,occ:.25},Z,'wheels');add(g.hub,{...MAT.iron,occ:.5},Z,'wheels');add(g.capr,cap?cp:MAT.chrome,Z,'caps');cap?add(g.capd,cp,Z,'caps'):add(g.logo,NM.round,Z,'caps');if(lug||S.oem)add(g.bolts,lm,Z,'lugs');add(g.valve,vm,Z,'valve')}
      else{add(g.rim,rm,M,'wheels');add(g.face,fm,M,'wheels');add(g.ring,rm,M,'wheels');add(g.edge,{c:lin(/red rim/i.test(fn)?'#b10d14':'#d9dadb'),m:/red rim/i.test(fn)?.2:1,r:/red rim/i.test(fn)?.4:.1},M,'wheels');add(g.riv,metal('#a9acb0',.25,0),M,'wheels');add(g.hole,MAT.hole,M,'wheels');add(g.pock,MAT.hole,M,'wheels');add(g.cap,cp,M,'caps');add(g.capr,cap?cp:metal('#9fa2a6',.2,.4),M,'caps');add(g.bolts,lm,M,'lugs');add(g.valve,vm,M,'valve')}
      const bs=ax?'brR':'brF';add(b.disc,dm,B,bs);add(b.dr,MAT.hole,B,bs);add(b.hat,hm,B,bs);add(b.cal,cal,B,bs);add(b.rib,cal,B,bs)}}
  return out}
let dropMM=0;const RIDE=0;
function refresh(){repaint();
  const enter=$('views').querySelector('.o [data-v="driver"]');
  enter.hidden=!cabinReady||!!imp;
  if(enter.hidden&&E.cam.in)go('front34',1);
  const L=cmp?[]:inst(),used=new Set(L.flatMap(p=>p.s.flatMap(s=>[s,...(HIDE[s]||[])])));dropMM=0;for(const p of L)if(p.v==='susp')dropMM=S.on[p.h].mm??dropOf(p);used.delete('plate');
  const B=M4.tr(0,-RIDE-dropMM/1000,0),items=[];
  for(const it of stockItems){it.M=B;if(!imp&&!used.has(it.slot))items.push(it);}
  for(const p of L)for(const it of partItems(p)){it.M=B;it.hot=hot.has(p.h);items.push(it)}
  const wl=['wheels','spacer','caps','lugs','valve','brF','brR'];if(!imp||L.some(p=>p.s.some(s=>wl.includes(s)))){for(const it of wheelItems(!cmp)){it.hot=L.some(p=>hot.has(p.h)&&(p.s.includes(it.slot)||(p.s.includes('spacer')&&(it.slot==='wheels'||it.slot==='tire'))));items.push(it)}}
  if(imp){for(const it of imp.items){it.M=M4.mul(M4.mul(B,imp.M),it.L);const st=imp.edit[it.id];it.hide=st==='h';it.mat=st==='p'?P2:it.base;items.push(it)}}
  hoodRig?.bind(items,dropMM/1000,!!imp);
  $('views').querySelector('[data-v="bay"]').hidden=!hoodRig||!!imp;
  E.items=items;E.dirty=true;need()}
// ---- camera
const VIEW={front34:[.62,.14,6.1,[-.08,.53,0]],front:[0.001,.07,5.9,[0,.53,0]],side:[Math.PI/2,.06,6.2,[-.12,.53,0]],rear34:[Math.PI-.62,.16,6.1,[-.2,.57,0]],rear:[Math.PI,.09,5.9,[-.2,.57,0]],
  bay:window.E46Bay?.view||[.13,.77,3.8,[1.33,.71,0]],nose:[.52,.10,3.4,[1.60,.42,.12]],lip:[.60,.05,2.9,[1.72,.28,.18]],corner:[.95,.09,2.6,[1.72,.36,.50]],grille:[.24,.10,2.8,[1.8,.58,0]],hood:[.45,.42,4.3,[1.15,.72,0]],flank:[.98,.15,4.2,[.15,.42,.5]],vent:[1.22,.09,2.0,[.95,.62,.72]],fend:[1.15,.34,2.6,[1.25,.65,.72]],tail:[Math.PI-.46,.03,2.9,[-2.0,.38,.10]],tip:[Math.PI-.38,.05,2.0,[-2.1,.34,.18]],badge:[.30,.30,1.9,[1.88,.66,0]],boot:[Math.PI-.62,.24,3.9,[-1.8,.88,.05]],wing:[Math.PI-.72,.33,4.1,[-1.75,1.0,0]],lamp:[Math.PI-.38,.10,2.6,[-2.05,.78,.15]],wheel:[1.28,.06,2.2,[1.35,.36,.7]],wheelR:[Math.PI-1.28,.06,2.2,[-1.35,.36,.7]],roof:[.95,.52,4.2,[-.35,1.05,0]],...window.E46Cabin?.views};
const SECV={bumper:'nose',lip:'lip',canard:'corner',grille:'grille',light:'corner',hood:'hood',fender:'fend',gill:'vent',roof:'roof',lid:'boot',diff:'tail',wing:'wing',tips:'tip',wheels:'wheel',spacer:'rear34',caps:'wheel',lugs:'wheel',valve:'wheel',bbkF:'wheel',bbkR:'wheelR',rotor:'wheel',susp:'side',roundel:'badge',tbadge:'lamp',plate:'lamp',tow:'nose'};
const PV={},viewOf=p=>PV[p.v]||(p.o.ax===1?'wheelR':SECV[p.sec]);
let tw=null,pend=false,pulse=0;
function markView(v){for(const b of $('views').querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.v===v))}
// Manual orbit interrupts the camera. Let a moving hood reach its latch or stop.
function freeOrbit(){
  if(tw&&E.hoodAt!==tw.hood)tw.manual=true;
  else tw=null;
}
function go(v,ms=750){markView(v);const c=E.cam,[y,p,d,t,f]=VIEW[v];if(!!f!==!!c.in||f){ms=f&&c.in?600:1;inside(!!f)}const f0=c.fov,f1=f||.5,h0=E.hoodAt||0,h1=v==='bay'?1:0;let dy=(y-c.yaw)%(2*Math.PI);if(dy>Math.PI)dy-=2*Math.PI;if(dy<-Math.PI)dy+=2*Math.PI;const a={y:c.yaw,p:c.pitch,d:c.dist,t:c.tgt.slice()};if(calm.matches)ms=1;tw={s:performance.now(),ms,hood:h1,f:k=>{if(hoodRig)E.hoodAt=h0+(h1-h0)*k;if(tw.manual)return;c.yaw=a.y+dy*k;c.pitch=a.p+(p-a.p)*k;c.dist=a.d+(d-a.d)*k;c.tgt=V.mix(a.t,t,k);c.fov=f0+(f1-f0)*k}};need()}
function inside(on){E.cam.in=on;$('stage').classList.toggle('in',on);NM.window.a=on?.08:.60;E.dirty=true}
function need(){if(!pend){pend=true;requestAnimationFrame(frame)}}
let hotT=0;
function frame(t){pend=false;const now=performance.now();if(tw){const k=clamp((now-tw.s)/tw.ms),e=k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2;tw.f(e);if(k>=1)tw=null;need()}
  pulse=0;if(hot.size){const k=(now-hotT)/1100;if(k<1&&!calm.matches){pulse=Math.sin(Math.PI*k)*.85;need()}else hot.clear()}
  const t0=performance.now();if(lastT&&t0-lastT<400&&(tw||busy)){slow=slow*.8+(t0-lastT)*.2;if(slow>36&&E.q>.5&&++nslow>3){E.q=Math.max(.5,E.q*.82);slow=24;nslow=0}else if(slow<19&&E.q<1&&++nfast>40){E.q=Math.min(1,E.q*1.1);nfast=0}}else slow=24;lastT=t0;E.draw(pulse);dots();if(E.more)need()}
let lastT=0,slow=24,nslow=0,nfast=0,busy=false;
// ---- tap points
const SPOT=[['Splitters and lips','lip',[2.02,.20,.42],[1,.1,.2]],['Front bumpers','bumper',[2.08,.44,-.30],[1,.1,0]],['Kidney grilles','grille',[2.06,.62,.14],[1,0,0]],['Hoods','hood',[1.40,.86,-.30],[.2,1,0]],['Fenders','fender',[1.36,.76,.86],[.1,.3,1]],['Side grilles','gill',[.90,.70,.84],[0,0,1]],['Roofs','roof',[-.45,1.40,.28],[0,1,.2]],['Wheels','wheels',[1.3655,.331,.90],[0,0,1]],['Brakes','bbkR',[-1.3655,.44,.89],[0,0,1]],['Trunk lids','lid',[-2.24,1.0,.28],[-.8,.7,0]],['Diffusers','diff',[-2.32,.24,0],[-1,0,0]],['Exhaust tips','tips',[-2.27,.28,.30],[-1,0,0]]];
$('dots').innerHTML=SPOT.map((s,i)=>`<button class="dot" data-i="${i}" aria-label="${s[0]}"><span>${s[0]}</span></button>`).join('');
const DE=[...$('dots').children];
function dots(){const e=E.eye(),w=$('cv').clientWidth,h=$('cv').clientHeight,sg=e[2]<0?-1:1,far=E.cam.dist>4.4&&!(E.hoodAt>.01);$('stage').classList.toggle('near',!far&&!E.cam.in);DE.forEach((d,i)=>{const[, ,p,n]=SPOT[i],k=p[2]>.25?sg:1,q=[p[0],p[1]-RIDE-dropMM/1000,p[2]*k],m=[n[0],n[1],n[2]*k],v=V.nrm(V.sub(e,q)),M=E.VP,x=M[0]*q[0]+M[4]*q[1]+M[8]*q[2]+M[12],y=M[1]*q[0]+M[5]*q[1]+M[9]*q[2]+M[13],W=M[3]*q[0]+M[7]*q[1]+M[11]*q[2]+M[15],ok=far&&V.dot(V.nrm(m),v)>.32;d.style.display=ok?'':'none';if(ok)d.style.transform=`translate(${((x/W+1)/2*w).toFixed(1)}px,${((1-y/W)/2*h).toFixed(1)}px)`})}
$('dots').onclick=e=>{const b=e.target.closest('.dot');if(!b)return;jump(SPOT[b.dataset.i][1])};
function jump(sec){$('q').value='';S.tab=TABS.find(t=>t[1].includes(sec))[0];list();go(SECV[sec]);$('s-'+sec)?.scrollIntoView({block:'start'})}
// ---- pointer, wheel and keys
const zoom=k=>{const m=E.cam;if(m.in)m.fov=clamp(m.fov*k,.42,1.35);else m.dist=clamp(m.dist*k,1.7,9)};
{const c=$('cv'),pts=new Map();let moved=0,pd=0;
c.onpointerdown=e=>{c.setPointerCapture(e.pointerId);pts.set(e.pointerId,[e.clientX,e.clientY]);moved=0;pd=0;freeOrbit();busy=true};
c.onpointermove=e=>{const a=pts.get(e.pointerId);if(!a)return;const dx=e.clientX-a[0],dy=e.clientY-a[1];pts.set(e.pointerId,[e.clientX,e.clientY]);const m=E.cam;moved+=Math.abs(dx)+Math.abs(dy);
  if(pts.size===1){if(m.in){m.yaw-=dx*.0038;m.pitch=clamp(m.pitch-dy*.0034,-.9,1.3)}else{m.yaw+=dx*.0075;m.pitch=clamp(m.pitch+dy*.005,.0,1.35)}}else{const[p,q]=[...pts.values()],d=Math.hypot(p[0]-q[0],p[1]-q[1]);if(pd)zoom(pd/d);pd=d}need()};
const up=e=>{if(pts.size===1&&moved<6&&e.type==='pointerup')tap(e);pts.delete(e.pointerId);pd=0;busy=pts.size>0};c.onpointerup=up;c.onpointercancel=up;
c.addEventListener('wheel',e=>{e.preventDefault();freeOrbit();zoom(Math.exp(e.deltaY*.0011));need()},{passive:false});
c.onkeydown=e=>{const m=E.cam,tilt=d=>m.pitch=m.in?clamp(m.pitch-d,-.9,1.3):clamp(m.pitch+d,0,1.35),k={ArrowLeft:()=>m.yaw-=.12,ArrowRight:()=>m.yaw+=.12,ArrowUp:()=>tilt(.08),ArrowDown:()=>tilt(-.08),'+':()=>zoom(.9),'=':()=>zoom(.9),'-':()=>zoom(1.1)}[e.key];if(k){e.preventDefault();freeOrbit();k();need()}};
new ResizeObserver(need).observe(c)}
$('bayDetail').onclick=()=>$('standOpen').click();
$('views').innerHTML=[['o',[['front34','Front 3/4'],['front','Front'],['side','Side'],['rear34','Rear 3/4'],['rear','Rear'],['bay','Engine bay'],['driver','Inside']]],['i',[['front34','Outside'],...(window.E46Cabin?.labels||[])]]].map(([c,L])=>`<span class="${c}">${L.map(([k,n])=>`<button data-v="${k}">${n}</button>`).join('')}</span>`).join('');markView('front34');$('views').onclick=e=>{const v=e.target.dataset.v;if(v)go(v)};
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
  paintUI();save();redraw();summary();
}
function paintUI(){$('paint').innerHTML=PAINTS.map((p,i)=>`<button data-p="${i}" aria-pressed="${S.paint===i}" aria-label="${p[0]}" title="${p[0]}"><i style="background:${p[1]}"></i></button>`).join('')+`<label title="Any color" ${S.paint<0?'aria-pressed="true"':''}><i style="background:${S.paint<0?esc(S.hex):'conic-gradient(#d33,#dc3,#3b5,#38d,#93c,#d33)'}"></i><input id="hx" type="color" value="${esc(S.hex)}" aria-label="Any color"></label><span id="pn">${S.paint<0?'Custom color':PAINTS[S.paint][0]}</span>`;$('hx').oninput=e=>{if(cmp)setCmp(false);S.paint=-1;S.hex=e.target.value;refresh();save();summary()};$('hx').onchange=paintUI}
$('paint').onclick=e=>{const b=e.target.closest('[data-p]');if(!b)return;setPaint(+b.dataset.p)};
// ---- list
const price=p=>(p.hi?'from ':'')+usd(p.p);
let open=null;
function row(p){const c=S.on[p.h],o=c&&(open===p.h);const dot=n=>{const m=/carbon/i.test(n)&&!/diamond/i.test(n)?{hex:'#1b1c1e'}:tint(n.split(/ center|,/i)[0]);return m.hex};
  return `<div class="row${c?' on':''}" data-h="${p.h}"><button class="hd" aria-expanded="${!!o}"><span class="nm">${esc(p.n)}</span><span class="br">${esc(p.b)}</span><span class="pr num">${price(p)}</span></button>${o?`<div class="bd">
  ${p.z?`<div class="sw" role="group" aria-label="Size">${p.z.map((z,i)=>`<button data-z="${i}" aria-pressed="${c.z===i}" style="padding-left:11px">${z[0]}</button>`).join('')}</div>`:''}
  ${p.f&&p.f.length>1?`<div class="sw" role="group" aria-label="Finish">${p.f.map((f,i)=>`<button data-f="${i}" aria-pressed="${c.f===i}"><i style="background:${/match/.test(f)?S.hex:dot(f)}"></i>${esc(f)}</button>`).join('')}</div>`:''}
  ${p.sec==='wheels'?fitUI(p):''}
  ${p.v==='susp'?`<label for="mm"><b id="mmv">${c.mm} mm lower</b><input id="mm" type="range" min="${p.o.r[0]}" max="${p.o.r[1]}" step="1" value="${c.mm}"></label><p>Set the height you have in mind. ${p.note?esc(p.note):'Confirm the real range for your car with IND.'}</p>`:p.note?`<p>${esc(p.note)}</p>`:''}
  <div class="act"><a href="${URLP+p.h}" target="_blank" rel="noopener">View at IND</a><button class="lnk" data-x="1">Take it off</button></div></div>`:''}</div>`}
// how a wheel sits next to the factory Style 67: outer edge, weight, tire
const tbl=R=>`<table class="ft"><thead><tr><td></td><th scope="col">Front</th><th scope="col">Rear</th></tr></thead><tbody>${R.map(([n,a,b])=>`<tr><th scope="row">${n}</th><td>${a}</td><td>${b}</td></tr>`).join('')}</tbody></table>`;
function fitUI(p){const f=p.o.fit,y=YOURS.fit;if(!f)return'<p>IND does not list widths or offsets for this set, so it is shown in the factory position. Ask for the offsets before you order.</p>';
  const E2=i=>{const m=Math.round(f[i][0]*12.7-f[i][1]-(y[i][0]*12.7-y[i][1]));return m?Math.abs(m)+' mm '+(m>0?'further out':'further in'):'Same as factory'},lb=i=>{if(!f[i][2])return'Not listed';const d=f[i][2]-y[i][2];return f[i][2]+' lb'+(Math.abs(d)<.05?'':', '+Math.abs(d).toFixed(1)+(d<0?' lighter':' heavier'))};
  return tbl([['Size',...f.map(q=>`${p.o.d}x${q[0]} ET${q[1]}`)],['Outer edge',E2(0),E2(1)],['Each wheel',lb(0),lb(1)]])}
function yoursUI(){const y=YOURS,k=S.oem;return`<div class="note" id="yours"><h2>Factory 19-inch wheels</h2><p>${k?'Style 163M cross spoke, from the Competition Package (ZCP).':'Style 67 double spoke, the optional 19-inch wheel.'} 5x120 bolt pattern.</p>${tbl([['Size',...y.fit.map(q=>`19x${q[0]} ET${q[1]}`)],['Tire',...y.tire],...(k?[]:[['Each wheel',...y.fit.map(q=>q[2]+' lb')]])])}<div class="sw" role="group" aria-label="Factory wheel">${['Style 67','Style 163M'].map((f,i)=>`<button data-oem="${i}" aria-pressed="${k===i}" style="padding-left:11px">${f}</button>`).join('')}</div></div>`}
function mineUI(){return `<div class="note" id="mine"><h2>Try a different 3D model</h2>${imp?`<p>${esc(imp.name)} is loaded. Your model still has its own stock parts, so hide the ones you are replacing.</p><div class="act"><button class="btn alt" data-m="flip">Turn front to back</button><button class="btn alt" data-m="h" aria-pressed="${mode==='h'}">Hide a piece</button><button class="btn alt" data-m="p" aria-pressed="${mode==='p'}">Paint a piece</button><button class="btn alt" data-m="undo">Undo</button><button class="btn alt" data-m="off">Back to built-in car</button></div><p>${mode?'Now tap the piece on the car.':'Line it up with the fitted parts:'}</p>${[['s','Size',.85,1.15,.002],['x','Forward',-.3,.3,.005],['y','Height',-.2,.2,.002]].map(([k,n,a,b,c])=>`<label class="sl">${n}<input type="range" data-n="${k}" min="${a}" max="${b}" step="${c}" value="${imp[k]}"></label>`).join('')}`:`<p>Load another E46 as a .glb file and the same parts sit on it. The file stays in this browser.</p><div class="act">${mineName?`<button class="btn" data-m="load">Load ${esc(mineName)} again</button>`:''}<label class="btn${mineName?' alt':''}">Choose a .glb file<input id="glb" type="file" accept=".glb" hidden></label>${mineName?'<button class="lnk" data-m="forget">Delete saved model</button>':''}</div>`}<p id="err" role="alert"></p></div>`}
function list(){const q=$('q').value.trim().toLowerCase();$('tabs').innerHTML=TABS.map(t=>`<button role="tab" data-t="${t[0]}" aria-selected="${!q&&S.tab===t[0]}">${t[0]}</button>`).join('');
  let h='';const secs=q?TABS.flatMap(t=>t[1]):TABS.find(t=>t[0]===S.tab)[1];const ws=q.split(/\s+/);
  for(const s of secs){const L=PARTS.filter(p=>p.sec===s&&(!q||ws.every(w=>(p.b+' '+p.n+' '+SEC[s]).toLowerCase().includes(w)))).sort((a,b)=>a.p-b.p);if(L.length)h+=`<h2 id="s-${s}">${SEC[s]}</h2>`+L.map(row).join('')}
  if(!h)h=`<div class="note"><p>Nothing visible on the outside of the car matches "${esc(q)}". Interior, engine and drivetrain parts are not modeled here. <a href="${STORE}" target="_blank" rel="noopener">Look at IND</a> for those.</p></div>`;
  if(!q&&S.tab==='Wheels')h=yoursUI()+h;
  $('list').innerHTML=h+mineUI()+`<div class="note"><p>Parts are modeled from the store's photos and fitted to this car's surfaces, not built from maker CAD files. Use them to judge look, finish and position, not exact clearance.</p><p>IND lists 399 parts for the E46 M3. These ${PARTS.length} are ones that change how the car looks from outside. Prices were read on ${PRICED}.</p><p>Body model: <a href="https://sketchfab.com/3d-models/bmw-m3-e46-a067132c75f5456daa4f60c4001337d7" target="_blank" rel="noopener">BMW M3 E46</a> by <a href="https://sketchfab.com/Lexyc16" target="_blank" rel="noopener">Lexyc16</a>, <a href="https://creativecommons.org/licenses/by-nc/4.0/" target="_blank" rel="noopener">CC BY-NC 4.0</a>. Changed here: scaled to factory size, smoothed, rear arches opened, fog lights and blank plate added, new paint. Its cross-spoke wheel is used too.</p><p>Style 67 wheel and cabin: <a href="https://sketchfab.com/3d-models/bmw-m3-coupe-e46-f5f00aecf89845709d02be03a8007752" target="_blank" rel="noopener">BMW M3 Coupe (E46)</a> by <a href="https://sketchfab.com/Car2022" target="_blank" rel="noopener">Mona x Supercars</a>, <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>. Changed here: resized to the factory widths, new barrel, cap and tire.</p><p>Tire tread image: from <a href="https://sketchfab.com/3d-models/2015-bmw-m3-f80-547ab5f3b534473fbef71404bae708c5" target="_blank" rel="noopener">2015 BMW M3 (F80)</a> by <a href="https://sketchfab.com/ddiaz-design" target="_blank" rel="noopener">Ddiaz Design</a>, <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/" target="_blank" rel="noopener">CC BY-NC-SA 4.0</a>.</p></div>`}
const redraw=()=>{const y=$('list').scrollTop;list();$('list').scrollTop=y};
$('tabs').onclick=e=>{const t=e.target.dataset.t;if(!t)return;$('q').value='';S.tab=t;list();$('list').scrollTop=0};
$('q').oninput=()=>{list();$('list').scrollTop=0};
function put(p){for(const o of inst())if(o.s.some(s=>p.s.includes(s)))delete S.on[o.h];S.on[p.h]={f:0,z:0};if(p.v==='susp')S.on[p.h].mm=dropOf(p);flash(p);open=p.h;if(cmp)setCmp(false);go(viewOf(p));sync()}
const flash=p=>{hot.clear();hot.add(p.h);hotT=performance.now()};
function sync(){if(cmp)setCmp(false);refresh();redraw();summary();save()}
$('list').onclick=e=>{const mb=e.target.closest('[data-m]');if(mb)return mineAct(mb.dataset.m);const vb=e.target.closest('[data-v]');if(vb)return go(vb.dataset.v);const ob=e.target.closest('[data-oem]');if(ob){S.oem=+ob.dataset.oem;const w=inst().find(p=>p.sec==='wheels');if(w)delete S.on[w.h];go('wheel');return sync()}const r=e.target.closest('.row');if(!r)return;const p=BY[r.dataset.h],c=S.on[p.h],b=e.target.closest('button');if(!b)return;
  if(b.dataset.x){delete S.on[p.h];return sync()}if(b.dataset.f){c.f=+b.dataset.f;flash(p);return sync()}if(b.dataset.z){c.z=+b.dataset.z;flash(p);return sync()}
  if(b.classList.contains('hd')){if(!c)put(p);else{open=open===p.h?null:p.h;go(viewOf(p));redraw()}}};
$('list').oninput=e=>{if(e.target.id==='mm'){if(cmp)setCmp(false);S.on[e.target.closest('.row').dataset.h].mm=+e.target.value;$('mmv').textContent=e.target.value+' mm lower';refresh();summary();save()}if(e.target.dataset.n&&imp){imp[e.target.dataset.n]=+e.target.value;place();refresh();keep()}};
$('list').onchange=e=>{if(e.target.id==='glb'&&e.target.files[0])take(e.target.files[0])};
// ---- build summary
const det=p=>{const c=S.on[p.h];return[p.z&&p.z[c.z][0],p.f&&p.f.length>1&&p.f[c.f],p.v==='susp'&&c.mm+' mm lower'].filter(Boolean).join(', ')};
const opts=o=>[o.paint&&(o.paint<0?'Custom paint':PAINTS[o.paint][0]),o.coat!=null&&['Gloss','Metallic','Satin','Matte'][o.coat]+' finish',o.oem&&'Style 163M wheels',o.mine&&'Your 3D model'].filter(Boolean);
const brief=o=>{const L=PARTS.filter(p=>o.on[p.h]);return L.length?`${L.length} part${L.length>1?'s':''}, ${L.some(p=>p.hi)?'from ':''}${usd(L.reduce((a,p)=>a+p.p,0))}`:opts(o).slice(0,2).join(', ')};
const offers=()=>[KEY,LAST].filter(k=>kept[k]&&(plain(now())||k!==slot)).map(k=>`<button class="again" data-b="${k}"><b>Restore ${k===KEY?'saved build':'last session'}</b><span>${esc(brief(kept[k]))}</span></button>`).join('');
function summary(){const L=inst(),sum=L.reduce((a,p)=>a+p.p,0),any=L.some(p=>p.hi),oem=plain(now()),op=opts(now()),of=offers();$('keep').innerHTML=oem?of:'';$('bn').textContent=L.length?`Your build: ${L.length} part${L.length>1?'s':''}`:'Stock car';$('bt').textContent=L.length?(any?'from ':'')+usd(sum):'';
  const w=L.find(p=>p.sec==='wheels'),br=L.filter(p=>p.v==='brake'&&p.o.d>=380),warn=w&&w.o.d===18&&br.length?`<p class="warn">Ask IND about caliper clearance before ordering 18 inch wheels with ${br[0].o.d} mm brakes.</p>`:'';
  $('bl').innerHTML=L.length?warn+`<ul>${L.map(p=>`<li><span>${esc(p.b)} ${esc(p.n)}${det(p)?`<br><span style="color:var(--mut)">${esc(det(p))}</span>`:''}</span><span>${price(p)}</span><button data-r="${p.h}" aria-label="Take off ${esc(p.n)}">Remove</button></li>`).join('')}</ul>`:'<p>Parts you fit show up here with a running total.</p>';$('bl').innerHTML+=(op.length?`<p>${esc(op.join(', '))}</p>`:'')+(oem?'':`<div class="act">${L.length?'<button class="btn" id="cp">Copy list with links</button>':''}${window.M3Vehicle&&!imp?'<button class="btn alt" id="sh">Copy build link</button>':''}${slot===LAST?'<button class="btn alt" id="sv">Save this build</button>':''}<button class="lnk" id="clr">Factory reset</button></div>${of?`<div class="kept">${of}</div>`:''}`)+(oem&&of?'<button class="lnk" id="del">Delete saved builds</button>':'');$('bh').setAttribute('aria-expanded',!$('bl').hidden)}
$('bh').onclick=()=>{$('bl').hidden=!$('bl').hidden;summary()};
$('build').addEventListener('click',e=>{const b=e.target.closest('[data-b]');if(b)restore(b.dataset.b)});
$('bl').onclick=async e=>{const r=e.target.dataset.r;if(r){delete S.on[r];return sync()}if(e.target.id==='clr')return reset();if(e.target.id==='sv'){slot=KEY;save();kept[LAST]=null;write(LAST,null);return summary()}if(e.target.id==='del'){if(!e.target.dataset.sure){e.target.dataset.sure=1;e.target.textContent='Tap again to delete for good';return}for(const k of[KEY,LAST]){kept[k]=null;write(k,null)}slot=KEY;return summary()}if(e.target.id==='cp'){const L=inst(),t=L.map(p=>`${p.b} ${p.n}${det(p)?' ('+det(p)+')':''}: ${price(p)}\n${URLP+p.h}`).join('\n\n')+`\n\nTotal: ${L.some(p=>p.hi)?'from ':''}${usd(L.reduce((a,p)=>a+p.p,0))}`;try{await navigator.clipboard.writeText(t);e.target.textContent='Copied'}catch{e.target.textContent='Copy was blocked by the browser'}}};
// ---- your own model
let mode=null,hist=[];
const idb=()=>new Promise((r,j)=>{const q=indexedDB.open('e46-fit',1);q.onupgradeneeded=()=>q.result.createObjectStore('m');q.onsuccess=()=>r(q.result);q.onerror=()=>j(q.error)});
const idbDo=async(m,f)=>{const d=await idb();return new Promise((r,j)=>{const t=d.transaction('m',m),q=f(t.objectStore('m'));t.oncomplete=()=>r(q.result);t.onerror=()=>j(t.error)})};
const keep=()=>{if(imp)idbDo('readwrite',s=>s.put({name:imp.name,edit:imp.edit,flip:imp.flip,s:imp.s,x:imp.x,y:imp.y},'set')).catch(()=>{})};
function dropMine(){imp.items.forEach(i=>E.free(i.h));imp=null;mode=null}
async function openGLB(buf,name,set){const L=await readGLB(buf,E);let lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(const o of L){const p=o.g.p;for(let i=0;i<p.length;i+=9){const q=M4.pt(o.M,[p[i],p[i+1],p[i+2]]);for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],q[k]);hi[k]=Math.max(hi[k],q[k])}}}
  if(imp)dropMine();imp={name,lo,hi,flip:false,s:1,x:0,y:0,edit:{},...set,items:L.map((o,id)=>({h:E.geo(o.g),L:o.M,M:o.M,base:o.mat,mat:o.mat,id,slot:'mine'}))};place()}
function place(){const{lo,hi}=imp,sx=hi[0]-lo[0],sz=hi[2]-lo[2],turn=sz>sx,k=4.492/Math.max(sx,sz)*imp.s,c=[-(lo[0]+hi[0])/2,-lo[1],-(lo[2]+hi[2])/2];imp.M=M4.mul(M4.tr(-.12+imp.x,imp.y,0),M4.mul(M4.ry((turn?Math.PI/2:0)+(imp.flip?Math.PI:0)),M4.mul(M4.sc(k),M4.tr(...c))))}
async function take(f){$('err').textContent='Reading '+f.name;try{const b=await f.arrayBuffer();await openGLB(b,f.name,{});hist=[];mineName=f.name;idbDo('readwrite',s=>s.put(b,'glb')).catch(()=>{});keep();sync();go('front34')}catch(e){$('err').textContent=e.message||'That file could not be read.'}}
async function loadMine(){try{const b=await idbDo('readonly',s=>s.get('glb'));if(b)await openGLB(b,mineName||'Your model',await idbDo('readonly',s=>s.get('set'))||{});return!!imp}catch{return false}}
async function mineAct(m){if(m==='load'){if(!await loadMine()){$('err').textContent='That model could not be opened again. Choose the file once more.';return}go('front34');return sync()}if(m==='forget'){mineName=null;await idbDo('readwrite',s=>s.clear()).catch(()=>{});for(const k of[KEY,LAST])if(kept[k]?.mine){kept[k].mine=0;if(plain(kept[k]))kept[k]=null;write(k,kept[k])}if(!kept[KEY])slot=KEY;summary();return redraw()}
  if(m==='flip'){imp.flip=!imp.flip;place()}else if(m==='off'){dropMine();summary();save()}else if(m==='undo'){const u=hist.pop();if(u)u[1]?imp.edit[u[0]]=u[1]:delete imp.edit[u[0]]}else mode=mode===m?null:m;keep();refresh();redraw()}
function tap(e){if(!imp||!mode)return;const r=$('cv').getBoundingClientRect(),h=E.pick(e.clientX-r.left,e.clientY-r.top,imp.items);if(!h)return;hist.push([h.id,imp.edit[h.id]]);imp.edit[h.id]=mode;keep();refresh()}
for(const t of['dragover','dragleave','drop'])$('stage').addEventListener(t,e=>{e.preventDefault();$('stage').classList.toggle('over',t==='dragover');if(t==='drop'&&e.dataTransfer.files[0]){list();take(e.dataTransfer.files[0])}});
// ---- light. The control in ../lighting sends the visitor's choice; without it the page keeps its own drawn studio
const relight=s=>{const p=E.setLight(s);need();return p.then(need)};
// out in the open the picture is shaded a little at the top and bottom, so the text on it stays readable
E.onlight=e=>{$('stage').dataset.place=e.look.cyc?'studio':'out'};
const lamp=window.M3Lighting?.mount?.({target:$('light'),onChange:relight}),lit=lamp?lamp.ready:relight({});
Object.assign(E.cam,{yaw:VIEW.front34[0],pitch:VIEW.front34[1],dist:VIEW.front34[2],tgt:VIEW.front34[3].slice()});
$('panel').inert=true;paintUI();list();summary();
window.addEventListener('m3-road-ready',()=>{if(document.documentElement.dataset.studio!=='shoot')need()});
window.fit={acceptBuild,setPaint,PAINTS,get imported(){return !!imp},viewOf,E,S:()=>S,put,go,VIEW,SECV,PARTS,BY,sync,refresh,take,jump,stop(){if(tw&&hoodRig)E.hoodAt=tw.hood;tw=null;hot.clear()},get hasBay(){return !!hoodRig&&!imp},get hasCabin(){return cabinReady&&!imp},inside,look(v){markView(v);const[y,p,d,t,f]=VIEW[v];if(hoodRig)E.hoodAt=v==='bay'?1:0;inside(!!f);Object.assign(E.cam,{yaw:y,pitch:p,dist:d,tgt:t.slice(),fov:f||.5});tw=null;hot.clear();E.draw();dots()},restore,reset,kept,KEY,LAST,slot:()=>slot,ready:boot().catch(e=>{const t=$('lt');if(t)t.textContent='The car could not be loaded. Reload the page to try again.';throw e})};
}
