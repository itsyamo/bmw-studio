// The factory S55 engine bay under an opening hood. Geometry and shading come from bay.bin, made by build/build.mjs;
// finishes, printed marks and the carbon weave are drawn here. README.md explains how the car viewer uses it.
window.F80Bay=(()=>{
  'use strict';
  const base=new URL('.',document.currentScript.src),RIDE=.010;
  const view=[.03,.70,3.05,[1.405,.80,0]];
  const lin=h=>[1,3,5].map(i=>(parseInt(h.slice(i,i+2),16)/255)**2.2),g=v=>[v,v,v*1.03];
  // ---- finishes: linear colour, m metal, r roughness, k and kr clear coat, gr fine surface grain
  const FIN={
    plastic:{c:g(.0060),r:.50,gr:[24,.00004,2]},plasticG:{c:g(.0048),r:.33},satin:{c:g(.0050),r:.36},
    rubber:{c:g(.0060),r:.56},rubberS:{c:g(.0052),r:.44},hose:{c:g(.0068),r:.50,gr:[30,.00005,2]},loom:{c:g(.0062),r:.80,gr:[26,.00022,3]},
    alu:{c:[1,.998,.99],m:.74,r:.40,gr:[7,.00002,2]},aluRough:{c:[.80,.80,.80],m:.70,r:.50,gr:[30,.0001,2]},cast:{c:[.84,.835,.815],m:.72,r:.42,gr:[34,.00014,2]},castDark:{c:g(.030),m:.6,r:.55},
    steel:{c:[.74,.745,.75],m:1,r:.20},zinc:{c:[.70,.70,.675],m:.9,r:.31},zincDark:{c:[.24,.24,.245],m:1,r:.33},brass:{c:[.68,.44,.14],m:1,r:.28},
    silver:{c:[.78,.785,.79],m:.55,r:.36},chrome:{c:[.72,.73,.74],m:1,r:.16},mlight:{c:lin('#4aa9dc'),r:.35,k:.6,kr:.1},mdark:{c:lin('#203f92'),r:.35,k:.6,kr:.1},mred:{c:lin('#d8202c'),r:.35,k:.6,kr:.1},
    white:{c:g(.62),r:.42},red:{c:lin('#d62a28'),r:.44},blue:{c:lin('#1d9bd8'),r:.40},
    gloss:{c:g(.0030),r:.22,k:.75,kr:.07},cowl:{c:[.050,.0485,.0455],r:.60,gr:[24,.00005,2]},dark:{c:g(.0035),r:.95},foil:{c:[.46,.455,.44],m:1,r:.44},
    ram:{c:g(.0085),r:.36,k:.4,kr:.2},rod:{c:[.34,.34,.35],m:1,r:.14}
  };
  // ---- reading bay.bin: byte planes of running differences, see build/bake.mjs
  async function read(){
    const res=await fetch(new URL('bay.bin',base));if(!res.ok)throw Error('The engine bay file is missing: '+res.status);
    const raw=new Uint8Array(await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()),size=new DataView(raw.buffer).getUint32(0,true),head=JSON.parse(new TextDecoder().decode(raw.subarray(4,4+size)));let o=4+size;
    const run=(n,bytes)=>{const r=new Int32Array(n);for(let b=0;b<bytes;b++,o+=n)for(let i=0;i<n;i++)r[i]|=raw[o+i]<<8*b;let q=0;for(let i=0;i<n;i++){const v=r[i];r[i]=q+=v&1?-(v+1>>1):v>>1}return r};
    const parts=head.chunks.map(c=>{const n=c.n,p=new Float32Array(n*3),nn=new Float32Array(n*3),ex=new Float32Array(n*3);
      for(let a=0;a<3;a++){const v=run(n,2),s=c.sc[a]/32767,l=c.lo[a];for(let i=0;i<n;i++)p[i*3+a]=v[i]*s+l}
      const u=run(n,2),w=run(n,2);for(let i=0;i<n;i++){let x=u[i]/8191,y=w[i]/8191;const z=1-Math.abs(x)-Math.abs(y);if(z<0){const a=(1-Math.abs(y))*(x<0?-1:1);y=(1-Math.abs(x))*(y<0?-1:1);x=a}const l=Math.hypot(x,y,z)||1;nn[i*3]=x/l;nn[i*3+1]=y/l;nn[i*3+2]=z/l}
      const ao=run(n,1);for(let i=0;i<n;i++)ex[i*3]=ao[i]/127;
      let uv;if(c.uv){uv=new Float32Array(n*2);for(let a=0;a<2;a++){const v=run(n,2),s=c.uv[2+a]/32767,l=c.uv[a];for(let i=0;i<n;i++)uv[i*2+a]=v[i]*s+l}}
      const k=run(c.i,3);return{...c,g:{p,n:nn,ex,...(uv?{uv}:{}),i:n>65535?Uint32Array.from(k):Uint16Array.from(k)}}});
    return{head,parts}}
  // ---- printed and moulded marks, all on one sheet
  function sheet(L){
    const cv=document.createElement('canvas');cv.width=cv.height=L.size;const x=cv.getContext('2d'),put=(k,f)=>{const[a,b,w,h]=L.at[k];x.save();x.beginPath();x.rect(a,b,w,h);x.clip();x.translate(a,b);f(w,h);x.restore()};
    const path=(P,close=1)=>{x.beginPath();P.forEach(([a,b],i)=>i?x.lineTo(a,b):x.moveTo(a,b));if(close)x.closePath()},text=(s,a,b,px,f='600',al='center',sp=0)=>{x.font=f+' '+px+'px Arial,Helvetica,sans-serif';x.textAlign=al;x.textBaseline='middle';x.letterSpacing=sp+'px';x.fillText(s,a,b)};
    const tri=(cx,cy,r,ink,bg,mark='!')=>{x.lineJoin='round';path([[cx,cy-r],[cx+r*1.02,cy+r*.78],[cx-r*1.02,cy+r*.78]]);x.fillStyle=ink;x.strokeStyle=ink;x.lineWidth=r*.24;x.stroke();x.fill();path([[cx,cy-r*.62],[cx+r*.66,cy+r*.54],[cx-r*.66,cy+r*.54]]);x.fillStyle=bg;x.fill();x.fillStyle=ink;if(mark==='!'){x.fillRect(cx-r*.075,cy-r*.22,r*.15,r*.42);x.fillRect(cx-r*.075,cy+r*.30,r*.15,r*.14)}else{x.beginPath();x.arc(cx,cy+r*.12,r*.2,0,7);x.fill()}};
    const book=(cx,cy,s,ink,bg)=>{x.fillStyle=ink;for(const d of[-1,1]){path([[cx,cy-s*.62],[cx+d*s*.30,cy-s*.82],[cx+d*s,cy-s*.72],[cx+d*s,cy+s*.62],[cx+d*s*.30,cy+s*.54],[cx,cy+s*.78]]);x.fill()}x.fillStyle=bg;for(const d of[-1,1]){path([[cx+d*s*.10,cy-s*.44],[cx+d*s*.32,cy-s*.60],[cx+d*s*.84,cy-s*.54],[cx+d*s*.84,cy+s*.44],[cx+d*s*.32,cy+s*.36],[cx+d*s*.10,cy+s*.48]]);x.fill()}x.fillStyle=ink;x.fillRect(cx+s*.42,cy-s*.16,s*.15,s*.42);x.fillRect(cx+s*.42,cy-s*.38,s*.15,s*.14)};
    const no=(cx,cy,r,ink)=>{x.strokeStyle=ink;x.lineWidth=r*.17;x.beginPath();x.arc(cx,cy,r*.9,0,7);x.stroke();x.fillStyle=ink;x.fillRect(cx-r*.42,cy-.02*r,r*.72,r*.44);for(let k=0;k<4;k++)x.fillRect(cx-r*.42+k*r*.19,cy-r*(.36-.06*(k%2)),r*.13,r*.5);path([[cx-r*.62,cy+r*.62],[cx+r*.62,cy-r*.62]],0);x.stroke()};
    const qr=(a,b,s,ink,bg)=>{const n=17,q=s/n;x.fillStyle=bg;x.fillRect(a,b,s,s);x.fillStyle=ink;let z=9871;for(let j=0;j<n;j++)for(let i=0;i<n;i++){z=(z*16807)%2147483647;const f=(u,v)=>i>=u&&i<u+5&&j>=v&&j<v+5,e=(u,v)=>{const p=Math.max(Math.abs(i-u-2),Math.abs(j-v-2));return p!==1};const on=f(0,0)?e(0,0):f(n-5,0)?e(n-5,0):f(0,n-5)?e(0,n-5):z%100<48;if(on)x.fillRect(a+i*q,b+j*q,q+.4,q+.4)}};
    const bars=(a,b,w,h,seed)=>{x.fillStyle='#141414';let z=seed,p=a;while(p<a+w){z=(z*16807)%2147483647;const t=1+z%4;x.fillRect(p,b,t,h);p+=t+1+(z>>4)%4}};
    const Yw='#e9c01a',W='#e2e2df';
    put('capBig',(w,h)=>{x.fillStyle=Yw;x.fillRect(74,26,172,62);tri(160,62,22,'#15130a',Yw);no(118,140,31,W);book(202,140,34,W,'#0c0c0c');x.fillStyle=Yw;path([[92,250],[62,205],[82,206],[94,184],[126,184],[112,212],[128,216]]);x.fill()});
    put('capSmall',()=>{x.fillStyle=Yw;x.fillRect(40,26,160,56);tri(120,58,20,'#15130a',Yw);no(78,130,30,W);book(160,130,32,W,'#0c0c0c')});
    put('arrow',()=>{x.fillStyle=Yw;path([[4,30],[34,4],[34,18],[56,18],[56,42],[34,42],[34,56]]);x.fill()});
    // moulded lettering catches a little light along its edges, so it is drawn as a shadow and a lit edge
    const raise=(f,lo,hi,d=2.2)=>{x.save();x.fillStyle=x.strokeStyle=lo;x.translate(d*.6,d*.6);f();x.restore();x.save();x.fillStyle=x.strokeStyle=hi;x.translate(-d*.4,-d*.4);f();x.restore()};
    put('filler',(w,h)=>{x.translate(w/2,h/2);x.rotate(-Math.PI/2);raise(()=>{text('ENGINE  OIL',-20,0,30,'700','center',3);x.fillRect(104,-15,26,20);x.fillRect(96,-11,8,4);x.beginPath();x.arc(142,8,5,0,7);x.fill()},'#040404','#3f4144',2)});
    put('torque',(w,h)=>{x.translate(w/2,h/2);raise(()=>{text('OIL',0,-22,39,'700','center',2);text('FILTER',0,24,28,'700','center',1)},'#040404','#34363a',2)});
    put('washer',(w,h)=>{x.lineWidth=9;x.lineJoin=x.lineCap='round';raise(()=>{x.beginPath();x.moveTo(52,112);x.quadraticCurveTo(150,52,248,112);x.lineTo(214,214);x.quadraticCurveTo(150,184,86,214);x.closePath();x.stroke();for(const s of[-1,1]){x.beginPath();x.moveTo(150+s*4,150);x.bezierCurveTo(150+s*6,72,150+s*54,62,150+s*66,104);x.stroke()}x.beginPath();x.moveTo(150,156);x.lineTo(150,236);x.stroke();x.beginPath();x.arc(150,254,9,0,7);x.fill()},'#0f6f9f','#46b9ee',3)});
    put('fluid',(w,h)=>{x.fillStyle='#0b0b0c';x.beginPath();x.roundRect(0,0,w,h,8);x.fill();x.save();x.translate(12,8);tri(40,38,27,W,'#0b0b0c');book(40,112,28,W,'#0b0b0c');x.fillStyle=W;x.fillRect(82,6,2,142);x.textAlign='left';['Do not add silicone-','containing additives','to the washer fluid.'].forEach((s,i)=>text(s,92,16+i*13,9,'400','left'));qr(92,66,66,W,'#0b0b0c');text('WASHER FLUID',92,144,8,'400','left');x.restore()});
    put('vin',(w,h)=>{x.fillStyle='#0a0a0b';x.beginPath();x.roundRect(2,6,w-4,h-12,6);x.fill();x.fillStyle='#c9cac8';text('\u2605  F80  M3  S55B30  \u2605',w/2,h/2+1,33,'600','center',3)});
    put('barcode',(w,h)=>{x.fillStyle='#d9d9d4';x.beginPath();x.roundRect(3,3,w-6,h-6,6);x.fill();bars(18,16,150,40,77);bars(18,104,224,34,431);x.fillStyle='#171717';text('HEADLAMP  F80 / F82',18,72,14,'700','left');text('LED',18,90,11,'400','left');bars(18,152,156,22,951);qr(182,14,60,'#171717','#d9d9d4')});
    put('strut',(w,h)=>{x.fillStyle='#b9babb';text('F80 / F82',w/2,21,20,'600','center',1);text('GAS SPRING   \u25b2',w/2,43,13,'400','center',1)});
    put('hoodLabel',(w,h)=>{x.fillStyle='#8c8d8c';x.fillRect(4,2,w-8,86);x.fillStyle='#1d1e1f';x.fillRect(9,7,w-18,76);x.strokeStyle='#8c8d8c';x.lineWidth=2;for(const q of[59,110,150]){path([[q,7],[q,83]],0);x.stroke()}path([[9,45],[w-9,45]],0);x.stroke();x.fillStyle='#b9babb';tri(34,28,12,'#d7b52a','#1d1e1f');book(85,26,13,'#c9cac9','#1d1e1f');no(130,26,13,'#c9cac9');// Keep the label texture without suggesting a refrigerant or charge.
      x.fillStyle='#9e9e9d';for(const cx of [34,85,130])for(let k=0;k<4;k++)x.fillRect(cx-14,54+k*6,k===3?15:28,2);qr(156,14,28,'#c9cac9','#1d1e1f');x.fillStyle='#2f8a55';x.fillRect(4,92,w-60,32);x.fillStyle='#d8e4db';text('A/C  SYSTEM',72,108,12,'600')});
    put('plus',(w,h)=>{raise(()=>{text('POSITIVE',w/2,36,30,'500','center',2);x.fillRect(w/2-5,72,10,56);x.fillRect(w/2-28,95,56,10)},'#8e1715','#f0605a',2.4)});
    return cv}
  // ---- the brace is a braided carbon tube: two sets of tows crossing, each on top in turn, in rows along its length
  function braid(){
    const w=512,h=1024,H=new Float32Array(w*h),S=new Uint8Array(w*h),F=new Float32Array(w*h),img=()=>new ImageData(w,h),frac=v=>v-Math.floor(v);let z=5;const rnd=()=>(z=(z*16807)%2147483647)/2147483647,fib=Array.from({length:4096},rnd);
    for(let j=0,o=0;j<h;j++)for(let i=0;i<w;i++,o++){const u=i/w*4,v=j/h*8;let best=-9,side=0,fb=0;for(const k of[0,1]){let s=frac((u-k-.5)/2+.5)*2-1;const q=v+(k?-1:1)*(s*.86)+k*.5,f=frac(q)*2-1,e=1-Math.pow(Math.abs(s)/1.02,2.2)*1.05-.55*Math.pow(Math.abs(f),7);if(e>best){best=e;side=k;fb=fib[(Math.floor(frac(q/8+k*.37)*8*46)+k*911)&4095]}}H[o]=best;S[o]=side;F[o]=fb}
    const at=(i,j)=>H[((j+h)%h)*w+(i+w)%w],C=img(),N=img(),O=img();for(let j=0,o=0;j<h;j++)for(let i=0;i<w;i++,o++){const a=o*4,k=S[o],d=Math.max(0,Math.min(1,H[o]*1.6)),f=F[o],base=(k?.085:.235)*(.80+.30*f)*(.40+.60*d);C.data[a]=base*255;C.data[a+1]=base*250;C.data[a+2]=base*246;C.data[a+3]=255;
      const gx=(at(i+2,j)-at(i-2,j))*3.2,gy=(at(i,j+2)-at(i,j-2))*2.2+(k?.17:-.15)+(f-.5)*.05,l=Math.hypot(gx,gy,1);N.data[a]=(-gx/l*.5+.5)*255;N.data[a+1]=(-gy/l*.5+.5)*255;N.data[a+2]=(1/l*.5+.5)*255;N.data[a+3]=255;O.data[a]=(.45+.55*d)*255;O.data[a+1]=(k?.95:.72)*255;O.data[a+2]=255;O.data[a+3]=255}
    return[C,N,O]}
  const inside=(()=>{const e=[[.951,0],[.940,.226],[.931,.287],[.878,.521],[.819,.668],[.781,.703],[.769,.713],[.790,.740],[.818,.768],[.850,.776],[.893,.788],[.966,.808],[1.143,.809],[1.584,.776],[1.850,.727],[1.888,.720],[1.956,.615],[2.026,.397],[2.052,.205],[2.059,0],[2.059,-1],[.951,-1]];return(x,z)=>{z=Math.abs(z);let c=false;for(let i=0,j=e.length-1;i<e.length;j=i++)if((e[i][1]>z)!==(e[j][1]>z)&&x<(e[j][0]-e[i][0])*(z-e[i][1])/(e[j][1]-e[i][1])+e[i][0])c=!c;return c}})();
  // ---- the car model closes its engine bay with a flat tray and a flat pan under the hood. They stay for the shut car and make way for the real thing
  const stand=new WeakSet();
  function split(list){const add=[];for(const q of list){if(q.mat!=='trim')continue;const G=q.g;if(q.slot==='hood'){stand.add(G);continue}if(q.slot!=='body')continue;const keep=[],tray=[];for(let t=0;t<G.i.length;t+=3){const v=[G.i[t],G.i[t+1],G.i[t+2]],m=a=>(G.p[v[0]*3+a]+G.p[v[1]*3+a]+G.p[v[2]*3+a])/3,x=m(0);((x>1.86?m(1)>.66:x>.83&&m(1)>.695&&inside(x,m(2)))?tray:keep).push(...v)}
      if(tray.length){G.i=G.i.constructor.from(keep);const n={...G,i:G.i.constructor.from(tray)};stand.add(n);add.push({...q,g:n})}}list.push(...add);return list}
  // the cabin model ends in a black trough whose front wall stands under the hood's rear edge; that wall steps aside too
  function trough(E,list){const out=[];for(const it of list){const G=it.slot==='cabinN'&&it.h?.src;if(!G)continue;let h=cut.get(G);if(h===undefined){const keep=[];for(let t=0;t<G.i.length;t+=3){const v=[G.i[t],G.i[t+1],G.i[t+2]],m=(A,a)=>(A[v[0]*3+a]+A[v[1]*3+a]+A[v[2]*3+a])/3;if(!(m(G.p,0)>.76&&m(G.p,1)>.90&&m(G.p,1)<1&&(m(G.n,0)<-.2||Math.abs(m(G.p,2))>.655)))keep.push(...v)}h=keep.length<G.i.length?E.geo({...G,i:G.i.constructor.from(keep)}):null;cut.set(G,h)}if(h)out.push([it,it.h,h])}return out}
  const cut=new WeakMap();
  async function setup(E,body){
    const{head,parts}=await read(),rig=head.rig,T={},I=M4.id();
    T.marks=E.tex(sheet(head.labels),1);{const[c,n,o]=braid();T.c=E.tex(c);T.n=E.tex(n);T.o=E.tex(o)}
    // the hood's underside carries thinner paint than the outside, and the same colour whatever is chosen
    const soft=(d,more)=>Object.defineProperties({...more},Object.fromEntries(['c','f','pt'].map(k=>[k,{enumerable:true,get:()=>body[k]}]))),under=soft(0,{m:.1,r:.46,k:.55,kr:.20,amb:.95}),skin=soft(0,{m:.1,r:.60,k:.18,kr:.35,amb:.85});
    const MT={paint:body,under,skin,carbon:{c:[1,.985,.96],m:.6,r:.36,k:1,kr:.03,t:T.c,n:T.n,o:T.o,solid:1},decal:{c:[1,1,1],r:.46,t:T.marks}};for(const k in FIN)MT[k]=FIN[k];
    const live=[],links=[],struts=[],frame=[];
    for(const q of parts){if(q.m==='carbon')for(let i=0;i<q.g.uv.length;i+=2){q.g.uv[i]*=12;q.g.uv[i+1]/=.042}const h=E.geo(q.g),it={h,mat:MT[q.m]||FIN.plastic,slot:'bay',hide:true,bayLid:!!q.lid,M:I};
      if(q.part)for(const side of[-1,1]){const o={...it,side};live.push(o);if(/^link/.test(q.part))links.push([o,+q.part.slice(4)-1]);else struts.push([o,q.part==='rod'])}else{live.push(it);if(q.m==='under'||q.m==='skin')frame.push([it,it.mat])}}
    let open=0,drop=0,lid=[],shut=[],wall=[],on=true;
    const pose=a=>{const P=rig.path,q=a*(P.length-1),i=Math.min(P.length-2,Math.floor(q)),f=q-i,t=[0,1].map(k=>P[i][k]*(1-f)+P[i+1][k]*f),c=Math.cos(a*rig.max),s=Math.sin(a*rig.max),[x,y]=rig.pivot;return new Float32Array([c,s,0,0,-s,c,0,0,0,0,1,0,x-c*x+s*y+t[0],y-s*x-c*y+t[1]-drop,0,1])};
    const along=(a,b,z,y)=>{const dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1,u=dx/l,v=dy/l;return new Float32Array(y?[v,-u,0,0,u,v,0,0,0,0,1,0,a[0],a[1],z,1]:[u,v,0,0,-v,u,0,0,0,0,1,0,a[0],a[1],z,1])};
    function place(value,force){
      const a=on?Math.max(0,Math.min(1,+value||0)):0;if(!force&&a===open)return;open=a;const A=pose(a),B=M4.tr(0,-drop,0),up=([x,y])=>[A[0]*x+A[4]*y+A[12],A[1]*x+A[5]*y+A[13]],down=([x,y])=>[x,y-drop],hid=a<.001;
      for(const it of lid)it.M=A;for(const it of shut)it.hide=!hid;for(const[it,full,less]of wall)it.h=hid?full:less;for(const it of live){it.hide=hid;if(!it.side)it.M=it.bayLid?A:B}
      for(const[it,k]of links){const[b,h]=rig.links[k];it.M=along(down(b),up(h),it.side*rig.linkZ)}for(const[it,rod]of struts){const p=up(rig.strut[0]),q=down(rig.strut[1]);it.M=rod?along(q,p,it.side*rig.strutZ,1):along(p,q,it.side*rig.strutZ,1)}
      E.dirty=true;document.getElementById('stage')?.classList.toggle('bay-on',a>.82)}
    Object.defineProperty(E,'hoodAt',{get:()=>open,set:v=>place(v),configurable:true});
    return{
      // items: everything about to be drawn. offset: how far the body sits below the drawn height, in metres. imported: true when the visitor's own model replaces the car
      bind(items,offset=RIDE,imported=false){drop=offset;on=!imported;lid=items.filter(it=>it.slot==='hood'||it.lid);shut=items.filter(it=>it.h?.src&&stand.has(it.h.src));for(const[it,full]of wall)it.h=full;wall=trough(E,items);
        // a carbon hood is carbon underneath as well
        const cf=lid.find(it=>it.mat.cf&&it.h.nv>400)?.mat;for(const[it,m]of frame)it.mat=cf?{...cf,k:m===skin?.35:.8,kr:.12}:m;
        if(on)items.push(...live);place(open,true)},
      get triangles(){return live.reduce((n,it)=>n+it.h.n/3,0)}}}
  return{setup,split,view,RIDE}
})();
