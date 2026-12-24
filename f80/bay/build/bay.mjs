// What surrounds the engine: carbon brace, front panel, latches, inner wings, towers, air boxes, scuttle, seals and lamp backs.
import * as K from './kit.mjs';
const{box,cyl,cap,torus,rint,runi,rsub,poly2,round2,grid2,box2,circ2,seg2,line2,U2,curve,solid,fr,toW,dirW,inF,clamp,smooth,mix,add,mul,norm,TAU,flipZ}=K;
const Y=[0,1,0],both=L=>[...L,...L.map(([m,g,x])=>[m,flipZ(g),x])];
// pressed sheet: top follows h(x,z), outline is a plane shape, t is how deep the folded edge looks
const sheet=(h,plan,t,r=.002,k=.94)=>(x,y,z)=>{const q=h(x,z);return rint(rint(plan(x,z),(y-q)*k,r),(q-t-y)*k,.0006)};
const bump=(d,w)=>Math.exp(-(d/w)*(d/w));
// ---- carbon fibre brace: x, y, z, width, thickness
export const braceLine=[[1.318,.836,.496,.036,.034],[1.352,.833,.480,.037,.034],[1.400,.827,.456,.040,.033],[1.500,.813,.410,.045,.031],[1.630,.796,.348,.053,.028],[1.722,.784,.296,.060,.026],[1.802,.770,.230,.068,.0245],[1.852,.759,.150,.073,.024],[1.872,.754,.070,.075,.024]];
function brace(){const o=[],R=braceLine,mid=[1.8765,.752,-.004,.075,.024],P=[...R,mid,...[...R].reverse().map(p=>[p[0],p[1],-p[2]-.008,p[3],p[4]])],S=K.spline(P,.010),c=S.map(p=>p.slice(0,3));
  const sec=i=>{const w=S[i][3]/2,t=S[i][4]/2,n=40,q=[],k1=clamp((w/t-1.1)/1.2);for(let k=0;k<=n;k++){const a=k/n*TAU,x=Math.cos(a),y=Math.sin(a);q.push([Math.sign(x)*Math.pow(Math.abs(x),mix(1,.74,k1))*t,Math.sign(y)*Math.pow(Math.abs(y),mix(1,.86,k1))*w,k/n])}return q};
  o.push(['carbon',K.sweep(c,(s,i)=>sec(i),{closed:false,uv:true,up:[.26,1,0],fixedUp:true,ang:60})]);
  // moulded sleeves where the legs run under the scuttle seal
  for(const s of[0,1]){const m=S.findIndex(p=>p[0]>1.396),L=S.slice(0,m+1).map(p=>s?[p[0],p[1],-p[2]-.008,p[3],p[4]]:p),n=L.length;o.push(['plasticG',K.sweep(L.map(p=>p.slice(0,3)),(t,i)=>{const w=L[i][3]/2+.0022,h=L[i][4]/2+.0022,g=i===n-1?-.0012:0;return K.ring(h+g,32,w+g)},{up:Y,fixedUp:true})])}
  return o}
// ---- front panel under the brace: x, z, half length, half width, arched
const slots=[[1.912,.250,.017,.0125,0],[1.931,.140,.0165,.0115,0],[1.930,.093,.018,.0085,1],[1.930,.028,.018,.0085,1],[1.934,-.010,.0175,.0085,1],[1.934,-.078,.0175,.0085,1],[1.932,-.140,.0165,.0115,0],[1.912,-.246,.017,.0125,0]];
const boss=[1.915,.0605],pb=[[1.876,.250],[1.875,-.243]];
function frontPanel(){const o=[];const half=[[1.968,0,.4],[1.966,.150,.3],[1.952,.285,.05],[1.938,.333,.014],[1.905,.336,.012],[1.866,.304,.02],[1.836,.290,.02],[1.806,.262,.03],[1.796,.200,.05],[1.792,.120,.1]];
  const plan=poly2(round2([...half,...half.slice(1).reverse().map(p=>[p[0],-p[1],p[2]])],.02,5)),base=curve([[1.78,.712],[1.86,.708],[1.895,.7015],[1.925,.690],[1.950,.679],[1.970,.6745]]);
  const ln=[line2([[1.905,.219],[1.917,.215],[1.922,.184]],.0012),line2([[1.900,.187],[1.8995,.130],[1.895,.119]],.0012),line2([[1.897,-.104],[1.904,-.110],[1.905,-.156],[1.9225,-.166],[1.927,-.205],[1.9175,-.226]],.0012)],sl=slots.map(([x,z,hx,hz,arch])=>arch?(a,b)=>Math.max(seg2([x-hx+hz,z],[x+hx+.02,z],hz)(a,b),a-x-hx):box2(x,z,hx,hz,.0035));
  const R=[1.76,1.99,-.36,.36],cut=grid2(U2(...sl),R,.0012),cre=grid2(U2(...ln),R,.0012),pl=grid2(plan,R,.0015);
  const h=(x,z)=>{let y=base(x);for(const b of pb){const r=Math.hypot(x-b[0],z-b[1]);y+=.0045*bump(r-.0235,.0045)-.0065*smooth(.0225,.0165,r)}const r=Math.hypot(x-boss[0],z-boss[1]);y+=.0050*bump(r-.0290,.0042)*smooth(boss[0]+.022,boss[0]+.008,x)+.003*smooth(.0290,.0225,r)+.0030*bump(Math.max(0,cre(x,z)),.0040);const c=cut(x,z);if(c>0)y+=.0020*bump(c-.0015,.0022);y+=.0028*bump(pl(x,z)+.0035,.0028)*smooth(1.90,1.94,x);return y+.0016*smooth(1.882,1.892,x)*smooth(.225,.165,Math.abs(z))-.008*smooth(.293,.304,Math.abs(z))*smooth(1.952,1.940,x)};
  const f=(x,y,z)=>rint(sheet(h,pl,.016,.0025)(x,y,z),-cut(x,z),.0012);
  o.push(['gloss',solid(f,{min:[1.784,.645,-.345],max:[1.974,.722,.345],h:.0012,err:.00004,lmax:.022,lip:1.25})]);
  for(const b of pb){const F=fr([b[0],h(...b)+.0004,b[1]],[1,0,.3],norm([.10,1,0]));o.push(['zinc',K.turn([[0,0],[.0145,0],[.0150,.0008],[.0145,.0022],[0,.0022]],28,F)],['zinc',K.flangeBolt({...F,o:toW(F,[0,.002,0])},.0070)])}
  const C=fr([boss[0],h(...boss),boss[1]],[1,0,.2],norm([.16,1,0]));o.push(['gloss',K.turn([[.0218,-.001],[.0218,.0008],[.0212,.0014],[.0172,.0014],[.0166,.0006],[.0160,.0014],[.0030,.0017],[.0024,.0006],[0,.0004]],48,C,24)]);
  for(const s of[1,-1])o.push(['zinc',K.flangeBolt(fr([1.944,.6785,s*.306],[1,0,0],norm([.35,1,0])),.0046)]);
  // black ducting and shutters below the panel
  const L=[];for(let k=-7;k<=7;k++)L.push(K.block(fr([1.992,.612,k*.052],[1,0,0],Y),[.034,.012,.0035],.001));L.push(K.block(fr([1.985,.600,0],[1,0,0],Y),[.045,.010,.44],.003));for(const z of[-.20,.20])L.push(K.block(fr([1.990,.618,z],[1,0,0],Y),[.022,.008,.075],.002));o.push(['plastic',K.merge(L)]);
  return o}
// ---- latch platforms, right one drawn and mirrored
function latches(){const o=[];const tray=poly2(round2([[1.672,.383,.020],[1.690,.534,.022],[1.795,.522,.05],[1.874,.503,.03],[1.908,.455,.03],[1.920,.384,.012]],.02,6)),sh=poly2(round2([[1.796,.390,.01],[1.806,.338,.02],[1.838,.316,.02],[1.900,.300,.012],[1.946,.318,.014],[1.944,.390,.01]],.02,5));
  const cut=poly2(round2([[1.736,.455],[1.734,.424],[1.772,.424],[1.782,.415],[1.862,.415],[1.884,.412],[1.886,.436],[1.858,.440],[1.850,.451],[1.800,.456],[1.788,.447]],.0022,3));
  const h=(x,z)=>{const d=tray(x,z),s=sh(x,z);let y=.6985-.055*Math.max(0,x-1.80);y+=.0058*smooth(-.0130,-.0045,d)*smooth(1.925,1.880,x);
    if(s<.004){let v=.7045-.09*Math.max(0,x-1.868)-.010*smooth(1.905,1.925,x)-.012*smooth(.328,.312,z);const r=Math.hypot(x-1.857,z-.356);v-=.0015*smooth(.0255,.0215,r);y=z<.385?v:mix(y,v,smooth(.004,-.002,s)*smooth(.392,.384,z))}
    const c=cut(x,z);if(c>0)y+=.0012*bump(c-.001,.002);return y};
  const plan=(x,z)=>runi(tray(x,z),sh(x,z),.006),f=(x,y,z)=>rint(sheet(h,plan,.046,.0032,.9)(x,y,z),-cut(x,z),.0008);
  o.push(['gloss',solid(f,{min:[1.644,.628,.286],max:[1.960,.720,.548],h:.0013,err:.00005,lmax:.020,lip:1.35})]);
  for(const[x,z,r]of[[1.711,.482,.0074],[1.709,.411,.0074],[1.757,.466,.0060],[1.756,.408,.0060],[1.877,.456,.0060],[1.876,.398,.0060]])o.push(['zinc',K.turn([[0,0],[r*1.95,0],[r*2,.0007],[r*1.95,.0016],[0,.0016]],26,fr([x,h(x,z)-.0002,z],[1,0,0],norm([.03,1,0])))],['zinc',K.flangeBolt(fr([x,h(x,z)+.0012,z],[1,0,x*90%1],norm([.03,1,0])),r,r<.007)]);
  // rubber stop
  const sy=h(1.857,.356)+.0010;o.push(['rubber',K.turn([[.0215,-.004],[.0215,.0016],[.0205,.0028],[.0120,.0036],[0,.0038]],32,fr([1.857,sy-.0002,.356],[1,0,0],norm([.03,1,0])))],['rubber',K.block(fr([1.857,sy+.0036,.356],[.3,0,1],Y),[.0185,.0006,.0007],.0003)]);
  // latch: striker channel, claw, pawl and return spring
  o.push(['dark',K.block(fr([1.815,.655,.433],[1,0,0],Y),[.088,.004,.034],.001)],['zinc',K.plate([[1.738,.424],[1.738,.447],[1.752,.452],[1.782,.446],[1.788,.430],[1.776,.421]],.6885,.6905,null,.0004)],['zinc',K.block(fr([1.762,.6865,.436],[1,-.12,0],Y),[.024,.0055,.0045],.0015)]);
  const claw=(x,y,z)=>{const a=x-1.822,b=y-.672;let d=Math.max(Math.hypot(a,b)-.0185,-(Math.hypot(a-.012,b-.013)-.0095));d=runi(d,seg2([-.004,.004],[-.030,.012],.0045)(a,b),.004);return rint(d,Math.abs(z-.4335)-.0024,.0007)};o.push(['zinc',solid(claw,{min:[1.780,.648,.428],max:[1.846,.696,.440],h:.0011,err:.0001,lmax:.012})]);
  const pawl=(x,y,z)=>rint(Math.min(seg2([1.842,.688],[1.868,.672],.0052)(x,y),circ2(1.866,.674,.0085)(x,y)),Math.abs(z-.4265)-.0026,.0008);o.push(['steel',solid(pawl,{min:[1.832,.660,.421],max:[1.880,.698,.432],h:.0011,err:.0001,lmax:.012})]);
  const sp=[];for(let k=0;k<=150;k++){const a=k/150*TAU*9;sp.push([1.795+k/150*.034,.681+Math.cos(a)*.0052,.4455+Math.sin(a)*.0052])}o.push(['steel',K.sweep(sp,()=>K.ring(.00085,6))],['plastic',K.block(fr([1.836,.664,.4455],[1,.1,0],Y),[.030,.012,.004],.0015)],['zinc',K.turn([[0,0],[.0055,0],[.0055,.0022],[.0030,.0030],[0,.0030]],16,fr([1.822,.672,.4365],[1,0,0],[0,0,1]))]);
  // duct bracket beside the platform
  const br=(x,y,z)=>{const a=(x-1.842)*.93-(z-.523)*.36,c=(x-1.842)*.36+(z-.523)*.93,b=y-.672+a*.25;let d=rint(Math.abs(b+.004)-.010,Math.max(Math.abs(a)-.034,Math.abs(c)-.0135),.004);for(let k=0;k<7;k++)d=Math.max(d,-Math.max(Math.abs(a+.006-k*.0062)-.0015,Math.abs(c+.002)-.0095,-.001-b));return runi(d,cyl([1.823,.668,.518],[1.823,.690,.518],.0095,.002)(x,y,z),.002)};o.push(['plastic',solid(br,{min:[1.800,.648,.495],max:[1.890,.698,.552],h:.0016,err:.00012,lmax:.02,lip:1.1})]);
  o.push(['zinc',K.plate([[1.862,.500],[1.862,.548],[1.884,.548],[1.884,.500]],.6655,.6672,null,.0004)],['zinc',K.flangeBolt(fr([1.874,.667,.534],[1,0,0],Y),.0044,true)]);
  return both(o)}
// ---- body-colour inner wing: the rail beside the tower that turns in to the latch platform
const railX=curve([[1.36,.806],[1.45,.789],[1.55,.770],[1.63,.752],[1.70,.734],[1.76,.722]]),railY=(x,z)=>railX(x)-.030*smooth(.615,.50,z)-.012*smooth(.56,.52,z);
function innerWings(){const o=[],inn=[[1.352,.668],[1.420,.669],[1.495,.660],[1.575,.642],[1.630,.628],[1.662,.606],[1.668,.574],[1.664,.500],[1.664,.412]],out=[[1.352,.744],[1.440,.727],[1.520,.708],[1.600,.686],[1.655,.668],[1.695,.652],[1.722,.626],[1.732,.585],[1.733,.500],[1.733,.412]];
  const plan=grid2(poly2([...K.spline(inn,.012),...K.spline(out,.012).reverse()]),[1.32,1.84,.35,.78],.002),hole=[[1.659,.658,.0125],[1.709,.566,.0100],[1.690,.634,.0048]],sw=seg2([1.42,.700],[1.60,.660],0);
  const h=(x,z)=>{let y=railY(x,z)+.0018*bump(plan(x,z)+.0085,.0055);const r=Math.hypot(x-1.659,z-.658);y+=.0022*bump(r-.0195,.004)-.0028*smooth(.0195,.015,r);return y+.0022*smooth(.0165,.0125,Math.hypot(x-1.713,(z-.532)*.72))+.0018*smooth(.016,.010,sw(x,z))};
  const s0=sheet(h,plan,.014,.0030),f=(x,y,z)=>{let e=s0(x,y,z);
    // two folded steps in front of the turn
    if(x>1.60){const q=clamp((x-1.63)/.04);const a=sheet((u,v)=>h(u,v)-.021,(u,v)=>plan(u,v)-.017*q,.014,.003)(x,y,z),b=sheet((u,v)=>h(u,v)-.041,(u,v)=>plan(u,v)-.033*q,.022,.003)(x,y,z);e=runi(runi(e,a,.004),b,.004)}
    for(const c of hole)e=rint(e,c[2]-Math.hypot(x-c[0],z-c[1]),.0008);return e};
  o.push(['paint',solid(f,{min:[1.340,.605,.366],max:[1.760,.820,.760],h:.0018,err:.00005,lmax:.022,lip:1.3})]);
  // upright welded flange with a trimmed edge along the inside
  const wv=K.spline(inn,.006).map((p,i)=>[p[0],railY(p[0],p[1])+.0015+.0005*Math.sin(i*.31),p[1]]);o.push(['paint',K.sweep(wv,()=>[[.0042,-.0008],[.0042,.0008],[-.0100,.0008],[-.0100,-.0008]],{up:Y,fixedUp:true})]);
  // threaded post and washer
  o.push(['zinc',K.turn([[0,0],[.0108,0],[.0108,.0022],[.0066,.0032],[.0066,.0225],[.0058,.0240],[.0030,.0240],[.0028,.018],[0,.018]],24,fr([1.706,h(1.706,.607),.607],[1,0,0],norm([.05,1,0])))],['zinc',K.turn([[.0100,0],[.0165,.0002],[.0170,.0012],[.0160,.0020],[.0104,.0018],[.0098,-.004]],30,fr([1.659,h(1.659,.658)+.0008,.658],[1,0,0],Y))]);
  // bridge from the wing edge to the rail
  o.push(['paint',K.place(K.plate(round2([[-.045,-.013],[.045,-.013],[.045,.013],[-.045,.013]],.005,4),-.001,.0014,null,.0005),fr([1.722,.7255,.686],[.18,.02,1],Y))],['zinc',K.flangeBolt(fr([1.728,.727,.716],[1,0,0],Y),.0046)]);
  const r=both(o);
  // number strip on the right-hand rail
  r.push(['decal',K.drape(f,[1.388,.84,.7135],[.106,0,-.0189],[.0031,0,.0165],[0,-1,0],16,8,.0004),{label:'vin'}]);return r}
// ---- edge of the wing itself: a folded flange with push pins, and the dark well beside it
const wing=[[.966,.852,.808],[1.143,.833,.809],[1.300,.8175,.7985],[1.440,.800,.788],[1.584,.779,.776],[1.720,.746,.754],[1.850,.708,.727]];
function wingEdges(){const o=[];const S=K.spline(wing,.012).map(p=>[p[0],p[1]-.004,p[2]-.003]);
  o.push(['paint',K.sweep(S,()=>[[.002,.0],[.0015,-.004],[-.012,-.010],[-.0145,-.014],[-.0150,-.034],[-.0170,-.0365],[-.030,-.0370],[-.030,-.0385],[-.0165,-.0385],[-.0130,-.0355],[-.0125,-.0160],[-.010,-.0115],[0,-.0055]],{up:Y,fixedUp:true,ang:44})]);
  const at=x=>{let k=1;while(k<S.length-1&&S[k][0]<x)k++;return K.lerp(S[k-1],S[k],(x-S[k-1][0])/(S[k][0]-S[k-1][0]))};
  for(const x of[1.02,1.13,1.235,1.33,1.40,1.47,1.54,1.61,1.68,1.75]){const p=at(x),q=[p[0],p[1]-.0145,p[2]-.0245];o.push(x<1.36?['plasticG',K.turn([[.0090,0],[.0094,.0012],[.0088,.0030],[.0042,.0036],[.0040,.0058],[0,.0058]],20,fr(q,[1,0,0],norm([.12,1,0])))]:['paint',K.turn([[.0062,-.0004],[.0056,.0014],[.0036,.0028],[0,.0032]],16,fr(q,[1,0,0],norm([.14,1,0])))])}
  // dark splash shield below, so nothing shows between wing and rail
  o.push(['dark',K.sweep(S.filter((_,i)=>i%2===0),()=>[[-.030,-.036],[-.10,-.030],[-.18,-.030],[-.18,-.032],[-.10,-.032],[-.031,-.038]],{up:Y,fixedUp:true,caps:false})],['dark',K.block(fr([1.55,.690,.70],[1,-.14,0],Y),[.22,.004,.085],.002)],['dark',K.block(fr([1.16,.730,.70],[1,0,0],Y),[.17,.004,.09],.002)]);
  // white clip near the lamp
  o.push(['white',K.hose([[1.744,.700,.712],[1.750,.707,.720],[1.757,.708,.728]],.0042,{seg:12,step:.003})],['white',K.turn([[.0074,0],[.0068,.0036],[0,.0040]],16,fr([1.742,.700,.711],[1,0,0],norm([.2,1,.2])))]);
  return both(o)}
// ---- strut towers
const TC=[1.352,.598],TA=norm([-.10,1,-.10]);
function towers(){const o=[],F=fr([TC[0],.790,TC[1]],[1,0,0],TA),prof=curve([[-.16,.112],[-.075,.104],[-.040,.099],[-.018,.090],[-.004,.078],[.01,.070]]);
  const f=(x,y,z)=>{const r=Math.hypot(x,z);let d=(r-prof(clamp(y,-.16,.01)))*.86;d=rint(d,y-.0015,.007);d=runi(d,torus([0,-.030,0],Y,.0955,.0040)(x,y,z),.006);for(let k=0;k<3;k++){const g=k/3*TAU+.6;d=runi(d,cap([Math.cos(g)*.066,-.002,Math.sin(g)*.066],[Math.cos(g)*.090,-.030,Math.sin(g)*.090],.0075)(x,y,z),.008)}return Math.max(d,-.155-y)};
  o.push(['paint',K.place(solid(f,{min:[-.120,-.158,-.120],max:[.120,.012,.120],h:.0026,err:.00014,lmax:.024,lip:1.2}),F)]);
  // mount: black pressed dish with three nuts and a dust cap
  const g=(x,y,z)=>{const r=Math.hypot(x,z),a=Math.atan2(z,x),top=.0085+.0065*smooth(.060,.036,r)-.004*smooth(.024,.018,r)+.0016*bump(r-.0665,.003)+.0018*smooth(.86,.98,Math.cos(a*3-1.8))*smooth(.034,.042,r)*smooth(.066,.058,r);return rint(rint(r-.0715,(y-top)*.96,.0024),-y-.002,.0006)};o.push(['gloss',K.place(solid(g,{min:[-.076,-.004,-.076],max:[.076,.020,.076],h:.0019,err:.0001,lmax:.018}),F)]);
  for(let k=0;k<3;k++){const a=(k*TAU+1.8)/3+TAU/6;o.push(['zincDark',K.flangeBolt(fr(toW(F,[Math.cos(a)*.052,.0105,Math.sin(a)*.052]),F.x,F.y),.0065)])}o.push(['plastic',K.turn([[.0175,0],[.0175,.006],[.0155,.0095],[.009,.0115],[0,.012]],26,fr(toW(F,[0,.0095,0]),F.x,F.y))]);
  // adaptive damper lead with its blue lock
  const c0=toW(F,[.030,.030,-.020]),t=norm([.14,.03,-.62]),C=fr(c0,Y,t);o.push(['plastic',K.sweep([add(c0,mul(t,-.030)),add(c0,mul(t,-.012)),add(c0,mul(t,.004))],s=>K.ring(s<.4?.0055:.0075,14))],['blue',K.turn([[.0070,.004],[.0086,.0044],[.0086,.0108],[.0070,.0112]],20,C)],['plastic',K.block(fr(add(c0,mul(t,.023)),t,Y),[.012,.0072,.0088],.0014)],['plastic',K.block(fr(add(c0,add(mul(t,.022),[0,.0080,0])),t,Y),[.008,.0016,.004],.0005)]);
  o.push(['loom',K.hose([add(c0,mul(t,-.028)),toW(F,[.018,.036,.028]),toW(F,[.0,.030,.062]),toW(F,[-.004,.010,.090]),toW(F,[.004,-.04,.108])],.0034,{seg:10})],['rubber',K.hose([add(c0,mul(t,.034)),toW(F,[.046,.034,-.062]),toW(F,[.066,.018,-.068]),toW(F,[.082,-.012,-.050]),toW(F,[.092,-.05,-.03])],.0026,{seg:10})]);
  // loom along the tower foot into the wing
  o.push(['loom',K.hose([[1.402,.768,.470],[1.418,.776,.525],[1.452,.780,.578],[1.505,.772,.606],[1.570,.752,.612],[1.628,.722,.592],[1.660,.68,.57]],.0125,{seg:18,step:.005,bead:l=>1+.035*Math.sin(l*420)})]);
  return both(o)}
// ---- air boxes
const boxA={rim:[[1.482,.590,.010],[1.652,.578,.012],[1.726,.490,.012],[1.722,.350,.012],[1.572,.392,.012],[1.510,.455,.02]],lid:[[1.518,.545,.010],[1.529,.470,.012],[1.628,.392,.014],[1.694,.374,.014],[1.711,.392,.010],[1.700,.462,.012],[1.628,.535,.012]],y:x=>.820-.27*(x-1.50)};
const boxB={rim:[[1.440,-.468,.012],[1.525,-.560,.010],[1.640,-.585,.010],[1.672,-.585,.010],[1.702,-.548,.012],[1.726,-.452,.012],[1.722,-.372,.012],[1.560,-.372,.012]],lid:[[1.462,-.468,.012],[1.512,-.518,.010],[1.640,-.532,.010],[1.672,-.520,.010],[1.694,-.410,.012],[1.660,-.385,.010],[1.560,-.392,.012]],y:x=>.815-.27*(x-1.50)};
function airBox(B,neck){const R=[1.40,1.76,...(neck?[-.62,-.32]:[.32,.62])],lid=K.convex2(B.lid,.004),rim=grid2(poly2(round2(B.rim,.01,5)),R,.002),tn=B.y(1.655),tm=B.y(1.585),nk=cap([1.655,tn-.036,-.352],[1.585,tm-.036,-.440],.039,.034);
  return(x,y,z)=>{const t=B.y(x),h=t-y,L=lid(x,z),r=rim(x,z);let d=rint(L-h*.62,(y-t)*.95,.0036);d=rint(d,h-.034,.001);d=runi(d,rint(r,Math.abs(h-.0335)-.0042,.0018),.0025);let b=rint(r+.006+clamp(h-.05,0,.2)*.05,.036-h,.001);b=rint(b,h-.150,.010);d=runi(d,b,.002);d=runi(d,rint(r-.0005,Math.abs(h-.046)-.0030,.0015),.0012);return neck?runi(d,nk(x,y,z),.018):d}}
function airBoxes(){const o=[];o.push(['plastic',solid(airBox(boxA,0),{min:[1.466,.594,.326],max:[1.746,.838,.608],h:.0019,err:.00008,lmax:.026,lip:1.15})],['plastic',solid(airBox(boxB,1),{min:[1.424,.594,-.603],max:[1.746,.842,-.294],h:.0019,err:.00008,lmax:.026,lip:1.15})]);
  const up=norm([.27,1,0]),sc=(bx,L)=>{for(const[x,z]of L){const p=[x,bx.y(x)-.0293,z];o.push(['plastic',K.turn([[.0085,-.010],[.0085,.0002],[.0075,.0012],[0,.0012]],18,fr(p,[1,0,0],up))],['zinc',K.screwPin(fr(add(p,[0,.0010,0]),[1,0,0],up),.0044)])}};
  sc(boxA,[[1.490,.580],[1.6490,.5690],[1.7170,.481],[1.7135,.360]]);sc(boxB,[[1.525,-.552],[1.6640,-.5765],[1.7175,-.446]]);
  // moulded clip tags along the seam
  const tag=(x,z,t,bx)=>o.push(['plastic',K.block(fr([x,bx.y(x)-.036,z],[t[0],-.27*t[0],t[1]],Y),[.012,.0075,.003],.001)]);tag(1.565,.586,[1,-.07],boxA);tag(1.692,.531,[.65,-.76],boxA);tag(1.585,-.575,[1,-.2],boxB);tag(1.714,-.505,[.25,1],boxB);
  // charge line fitting on the left inner wing
  const G=fr([1.545,.752,-.612],[1,0,0],norm([0,1,.1]));o.push(['zinc',K.block(G,[.013,.020,.010],.002)],['zinc',K.turn([[.0090,.020],[.0090,.026],[.0075,.028],[.0075,.040],[.0060,.042],[0,.042]],20,G,28)],['alu',K.hose([toW(G,[.012,.004,0]),toW(G,[.028,.004,.004]),toW(G,[.036,-.010,.012])],.0055,{seg:14,step:.003})],['blue',K.turn([[.0082,.029],[.0088,.030],[.0088,.039],[.0080,.0415],[0,.0418]],18,G)],['plastic',K.block(fr(toW(G,[-.002,.052,0]),[1,0,0],Y),[.008,.011,.007],.0015)]);
  o.push(['loom',K.hose([toW(G,[-.002,.060,0]),[1.525,.822,-.628],[1.490,.816,-.632],[1.455,.800,-.636],[1.40,.78,-.64]],.0040,{seg:10})]);for(const q of[0,.013])o.push(['rubber',K.hose([[1.36,.795,-.655-q],[1.45,.788,-.652-q],[1.54,.773,-.640-q],[1.62,.752,-.612-q],[1.668,.715,-.592-q],[1.69,.67,-.58-q]],.0056,{seg:12})]);
  return o}
// ---- scuttle: trays, louvre strip, wiper panel, the long rubber seal and its end mouldings
const sealP=[[1.150,.901,0],[1.163,.898,.085],[1.203,.888,.190],[1.258,.875,.293],[1.310,.863,.388],[1.352,.852,.482]],sealS=()=>K.spline([...sealP.slice(1).reverse().map(p=>[p[0],p[1],-p[2]]),...sealP],.010);
function sealing(){const o=[],S=sealS();
  // hollow bulb over a grooved carrier, and the bulkhead edge that carries it
  o.push(['rubberS',K.sweep(S,()=>[[-.018,.0215],[-.006,.0225],[.002,.0205],[.0035,.0165],[.0095,.0150],[.0125,.0095],[.0135,.002],[.0120,-.0065],[.0075,-.0125],[.0030,-.0145],[.0020,-.0175],[-.0015,-.0190],[-.0040,-.0225],[-.018,-.0225]],{up:Y,fixedUp:true,ang:42})],['plastic',K.sweep(S.map(p=>[p[0]-.001,p[1]-.018,p[2]]),()=>[[0,.024],[0,-.024],[-.004,-.0255],[-.22,-.020],[-.22,.020],[-.004,.0255]],{up:Y,fixedUp:true,ang:30})]);
  // moulded rubber from the seal, over the brace, out to the wing
  const E=K.spline([[1.330,.858,.440,.024,.0135],[1.350,.856,.478,.028,.0170],[1.366,.852,.520,.027,.0150],[1.380,.844,.570,.022,.0125],[1.384,.838,.620,.020,.0115],[1.386,.832,.664,.023,.0115],[1.386,.826,.702,.028,.0100],[1.386,.822,.735,.029,.0095],[1.387,.815,.775,.028,.0085]],.007),wr=p=>1+.05*Math.sin(p[2]*190)*smooth(.60,.72,p[2]);
  o.push(...both([['rubberS',K.sweep(E.map(p=>p.slice(0,3)),(s,i)=>{const w=E[i][3]*wr(E[i]),h=E[i][4]*wr(E[i]);return[[-h*.9,w],[0,w*.98],[h*.62,w*.80],[h*.95,w*.42],[h,0],[h*.92,-w*.45],[h*.55,-w*.86],[-h*.1,-w],[-h*.9,-w]]},{up:Y,fixedUp:true,ang:55})]]));return o}
function trays(){const o=[];const pl=poly2(round2([[1.138,.602,.02],[1.120,.420,.05],[1.120,.300,.05],[1.126,.170,.02],[1.150,.115,.02],[1.200,.196,.05],[1.256,.300,.05],[1.306,.394,.05],[1.348,.486,.03],[1.362,.560,.03],[1.336,.592,.03],[1.262,.612,.04],[1.215,.640,.02]],.02,5)),G=grid2(pl,[1.08,1.40,.08,.67],.002),vb=box2(0,0,.029,.043,.010),b1=box2(1.262,.545,.028,.040,.012),b2=box2(1.325,.565,.030,.050,.022),b3=box2(1.205,.470,.052,.100,.035);
  const mk=side=>{const vent=(x,z)=>{const u=(x-1.268)*.88+(z-.442)*.47,v=-(x-1.268)*.47+(z-.442)*.88;return[vb(u,v),u,v]};
    const h=(x,z)=>{let y=.8765-.055*Math.max(0,z-.30)-.06*Math.max(0,x-1.25)-.007*smooth(1.150,1.144,x)+.0020*bump(G(x,z)+.006,.004);
      if(side>0)y+=.0055*smooth(.047,.038,Math.hypot(x-1.190,z-.462))-.0035*smooth(.004,-.001,vent(x,z)[0])-.0050*smooth(.004,-.002,b1(x,z))-.010*smooth(.006,-.004,b2(x,z));
      else y+=-.013*smooth(.010,-.010,b3(x,z))+.0035*smooth(.030,.022,Math.abs(x-1.285)+Math.abs(z-.42)*.4);return y-.012*smooth(.594,.612,z)};
    const s0=sheet(h,G,.012,.0030),f=(x,y,z)=>{let d=s0(x,y,z);if(side>0){const[v,u,w]=vent(x,z);if(v<.004){const row=((w/.0125)%1+1)%1,cell=Math.max(Math.abs(row-.5)*.0125-.0044,Math.min(Math.abs(u+.0145)-.0125,Math.abs(u-.0145)-.0125));d=rint(d,-Math.max(cell,v+.002),.0010)}}return d};
    return[solid(f,{min:[1.10,.812,.095],max:[1.375,.892,.655],h:.0019,err:.0001,lmax:.026,lip:1.2}),f]};
  const[tr,fr1]=mk(1),[tl]=mk(-1);o.push(['plastic',tr],['plastic',flipZ(tl)],['dark',K.block(fr([1.262,.838,.44],[.88,0,.47],Y),[.034,.004,.050],.002)]);
  o.push(['decal',K.drape(fr1,[1.1905,.92,.5575],[.034,0,.0105],[-.0085,0,.0265],[0,-1,0],3,3,.0002),{label:'fluid'}]);
  // louvre strip with its row of arches
  const cx=curve([[.13,1.1055],[.30,1.1010],[.42,1.0985],[.50,1.1050],[.60,1.1165]]),cy=curve([[.13,.8905],[.40,.8835],[.60,.8720]]),sl=seg2([-.0165,0],[0,0],.0040),lv=(x,y,z)=>{const u=x-cx(z),b=y-cy(z),e=Math.max(z-.600,.128-z),t=-.0060*smooth(.004,.010,u)-.0022*bump(u-.0165,.004);let d=rint(Math.max(Math.abs(u)-.0295,e),(b-t)*.97,.0022);d=Math.max(d,-.012-b);const s=((z/.0106)%1+1)%1,w=(s-.5)*.0106;if(z>.138&&z<.592&&Math.abs(z-.448)>.010)d=rint(d,-Math.max(sl(u,w),-(u+.0165)),.0007);return d};
  o.push(...both([['plastic',solid(lv,{min:[1.060,.855,.124],max:[1.152,.898,.604],h:.0017,err:.00012,lmax:.024,lip:1.1})],['dark',K.block(fr([1.100,.868,.36],[1,0,0],[.02,1,.03]),[.026,.003,.236],.001)]]));return o}
function wiperPanel(){const o=[];const rear=curve([[0,.950],[.20,.940],[.346,.922],[.48,.890],[.594,.855],[.68,.812],[.72,.795]]),studs=[[.985,.470],[.996,.359],[1.008,.205],[1.012,.085],[1.080,.150],[1.082,.330],[1.066,.510],[.905,.610]];
  const hw=(x,zz)=>{const z=Math.abs(zz);let y=.9050-.010*smooth(0,.6,z)+(rear(z)-x)*.050-.0045*smooth(1.000,1.026,x+.016*Math.cos(z*7.2)-.004);const pad=Math.max(1.056-x+.010*Math.cos((z-.36)*11),.150-z,z-.590);y+=.0062*smooth(.002,-.016,pad)+.0050*smooth(.050,.026,Math.hypot((x-1.044)*1.1,z-.226));const q=Math.hypot(x-1.050,z-.0345);y+=.0016*smooth(.0060,.0010,Math.abs(q-.0275))-.0026*smooth(.0275,.0225,q);for(const[a,b]of studs)y-=.0018*smooth(.0155,.0085,Math.hypot(x-a,z-b));return y};
  const side=curve([[.780,.700],[.860,.668],[.914,.642],[1.010,.600],[1.050,.580],[1.100,.572]]),wp=(x,z)=>{const q=Math.abs(z);return Math.max(rear(q)-x,x-1.094+.012*smooth(.45,.60,q),(q-side(x))*.9)*.9};
  o.push(['cowl',solid(sheet(hw,wp,.010,.0025),{min:[.785,.850,-.700],max:[1.100,.918,.700],h:.0021,err:.00006,lmax:.030,lip:1.3})]);const up=norm([.04,1,0]);
  for(const s of[1,-1]){for(const[a,b]of studs)o.push(['plasticG',K.turn([[.0085,0],[.0088,.0010],[.0070,.0022],[.0046,.0026],[.0044,.0062],[.0030,.0072],[0,.0072]],18,fr([a,hw(a,b)-.0004,s*b],[1,0,0],up))]);o.push(['rubberS',K.turn([[.0245,0],[.0245,.0010],[.0225,.0024],[.0165,.0026],[.0150,.0014],[0,.0018]],36,fr([1.050,hw(1.050,.0345)-.0002,s*.0345],[1,0,0],up))])}
  for(const z of[-.118,-.060,.062,.120])o.push(['cowl',K.block(fr([1.098,hw(1.09,z)+.003,z],[1,0,0],Y),[.010,.0040,.0055],.001)]);
  // wiper arm roots, from the spindles to the arms already on the glass
  const arm=P=>{o.push(['satin',K.sweep(K.spline(P,.010),s=>{const w=mix(.0125,.0095,s),h=mix(.0050,.0062,s);return[[h,w*.72],[h*.72,w],[-h,w],[-h,-w],[h*.72,-w],[h,-w*.72]]},{up:Y,fixedUp:true,ang:34})]);const F=fr(add(P[0],[0,-.006,0]),[1,0,0],norm([.10,1,0]));o.push(['satin',K.turn([[.0185,-.022],[.0175,-.004],[.0160,.004],[.0150,.0115],[.0125,.0135],[0,.0135]],28,F)],['plasticG',K.turn([[.0088,.0130],[.0088,.0172],[.0070,.0190],[0,.0195]],20,F)])};
  arm([[1.058,.916,-.129],[1.026,.934,-.108],[.982,.950,-.074],[.932,.955,-.026],[.890,.953,.024]]);arm([[1.040,.912,-.548],[1.008,.932,-.522],[.960,.948,-.486],[.905,.953,-.446],[.860,.953,-.412]]);
  // corner closings beside the hinges
  o.push(...both([['dark',K.block(fr([.985,.776,.690],[1,-.02,0],Y),[.200,.004,.115],.002)],['paint',K.sweep(K.spline([[.795,.915,.692],[.860,.910,.671],[.914,.903,.646],[1.010,.890,.604],[1.052,.882,.585],[1.100,.872,.580]],.010),()=>[[.010,.0010],[.0108,0],[.010,-.0010],[-.014,-.0010],[-.018,.0060],[-.10,.0060],[-.10,.0075],[-.0195,.0075],[-.0155,.0010]],{up:Y,fixedUp:true,ang:30})]]));
  return o}
// ---- red terminal cover, washer filler, strut-top brackets
function fittings(){const o=[];const R=fr([1.306,.8745,.545],norm([.46,-.02,-.89]),norm([.03,1,.05]));
  const f=(x,y,z)=>{let d=box([0,-.002,0],[.037,.0095,.0255],.0042)(x,y,z);d=runi(d,box([-.034,-.006,.004],[.009,.0062,.019],.004)(x,y,z),.003);return Math.max(d,-Math.max(Math.abs(Math.abs(x+.001)-.0068)-.0010,.013-z,.0045-y))};
  o.push(['red',K.place(solid(f,{min:[-.050,-.020,-.034],max:[.044,.012,.034],h:.0011,err:.00005,lmax:.016}),R)],['red',K.place(K.hose([[-.021,.0070,.0215],[-.013,.0073,.0168],[.010,.0073,.0165],[.022,.0070,.0165]],.0008,{seg:8,step:.003}),R)]);
  for(const x of[-.017,.017]){for(const q of[-.005,0,.005])o.push(['red',K.place(K.hose([[x+q,.004,-.0235],[x+q,.0062,-.0285],[x+q,.002,-.0315],[x+q,-.006,-.0305]],.0013,{seg:8,step:.002}),R)]);o.push(['red',K.place(K.hose([[x-.007,.0035,-.0300],[x+.007,.0035,-.0300]],.0014,{seg:8,step:.004}),R)])}
  o.push(['decal',K.drape(inF(R,f),toW(R,[-.0225,.03,-.020]),dirW(R,[.045,0,0]),dirW(R,[0,0,.0225]),dirW(R,[0,-1,0]),4,3,.00015),{label:'plus'}]);
  // washer filler: neck, bellows, hinged cap
  const W=fr([1.283,.838,.672],norm([.35,0,.94]),norm([.10,1,.10])),lobe=seg2([0,0],[.026,.014],.012),cp=(x,y,z)=>{const r=Math.hypot(x,z);let d=rint(Math.min(r-.0305,lobe(x,z)),y-.0075-.0008*smooth(.024,.022,r),.0020);return rint(d,-y,.0006)};o.push(['blue',K.place(solid(cp,{min:[-.034,-.002,-.034],max:[.042,.012,.034],h:.0011,err:.00005,lmax:.014}),W)],['blue',K.turn([[.0274,.0066],[.0272,.0084],[.0266,.0090],[.0258,.0090],[.0252,.0084],[.0250,.0066]],44,W)]);for(const z of[-.007,.007])o.push(['blue',K.place(K.hose([[-.029,.0035,z],[-.0355,.0060,z],[-.0385,.0010,z]],.0017,{seg:8,step:.002}),W)]);
  o.push(['decal',K.drape(inF(W,cp),toW(W,[-.021,.03,-.021]),dirW(W,[.042,0,0]),dirW(W,[0,0,.042]),dirW(W,[0,-1,0]),4,4,.00015),{label:'washer'}]);
  o.push(['plastic',K.turn([[.0270,0],[.0270,-.004],[.0225,-.006],[.0225,-.013],[.0245,-.0145],[.0245,-.018],[.0215,-.0195],[.0215,-.026],[.0235,-.0275],[.0235,-.031],[.0205,-.0325],[.0205,-.06],[.018,-.10]].reverse(),30,W)]);
  // machined cup and arm on each side
  const pl=U2(circ2(1.203,.716,.0135),seg2([1.203,.716],[1.246,.698],.0125),circ2(1.248,.697,.0255),seg2([1.262,.684],[1.300,.630],.0100),seg2([1.300,.630],[1.310,.585],.0085));
  const b=(x,y,z)=>{let d=rint(pl(x,z)*.98,Math.abs(y-.8355)-.0034,.0020);d=runi(d,cyl([1.248,.826,.697],[1.248,.8545,.697],.0238,.0010)(x,y,z),.0045);return rsub(d,cyl([1.248,.8385,.697],[1.248,.870,.697],.0196)(x,y,z),.0010)};
  o.push(...both([['alu',solid(b,{min:[1.184,.820,.570],max:[1.326,.864,.734],h:.0013,err:.00006,lmax:.016})],['alu',K.turn([[.0239,.0060],[.0240,.0215],[.0236,.0228],[.0228,.0235],[.0208,.0235],[.0199,.0228],[.0195,.0215],[.0194,.0010]],40,fr([1.248,.8385,.697],[1,0,0],Y))],['zinc',K.flangeBolt(fr([1.203,.8385,.716],[1,0,.4],Y),.0078,true)],['zinc',K.flangeBolt(fr([1.248,.8386,.697],[1,0,.1],Y),.0068,true)]]));
  for(const p of[[1.292,.812,-.655],[1.338,.800,-.700]])o.push(['white',K.turn([[.0090,-.001],[.0085,.0002],[0,.0004]],20,fr(p,[1,0,0],Y))]);
  return o}
// ---- backs of the lamps, with the finned drivers
function lampBacks(){const o=[];const poly=grid2(poly2(round2([[1.700,.555,.03],[1.698,.712,.03],[1.790,.700,.04],[1.880,.622,.04],[1.920,.560,.03],[1.898,.520,.02]],.02,5)),[1.66,1.96,.48,.75],.002);
  const hs=(x,y,z)=>{const top=.664-.12*Math.max(0,x-1.74)-.10*Math.max(0,z-.60);let d=rint(rint(poly(x,z),(y-top)*.96,.006),.60-y,.002);const r=Math.hypot(x-1.840,z-.600);return runi(d,rint(Math.max(Math.abs(r-.062)-.0035,poly(x,z)+.004),Math.abs(y-top+.004)-.0085,.0015),.002)};
  o.push(['plastic',solid(hs,{min:[1.690,.598,.505],max:[1.930,.690,.725],h:.0026,err:.00015,lmax:.028,lip:1.1})]);
  // LED driver: cast tray and upright fins
  const H=fr([1.806,.668,.604],norm([1,-.12,.10]),norm([.20,1,.04])),tp=U2(circ2(.012,0,.050),box2(-.028,-.004,.030,.046,.010)),rec=circ2(.031,.004,.026),dr=(x,y,z)=>{let d=rint(tp(x,z),Math.abs(y-.004)-.0075,.0028);d=rsub(d,rint(rec(x,z),.0085-y,.002),.0015);for(let k=0;k<7;k++){const z0=-.043+k*.0133,ht=.046-.0016*Math.abs(k-3);d=runi(d,Math.max(Math.abs(z-z0)-.0014-.030*clamp(.03-y,0,.03),Math.abs(x+.024)-.036+Math.max(0,y-.012)*.42,y-ht,-y),.0022)}return d};
  o.push(['cast',K.place(solid(dr,{min:[-.066,-.006,-.056],max:[.068,.050,.056],h:.0016,err:.00007,lmax:.02}),H)],['zinc',K.flangeBolt(fr(toW(H,[.071,.004,-.012]),H.x,H.y),.0040,true)],['castDark',K.block(fr(toW(H,[.066,-.001,-.011]),H.x,H.y),[.012,.004,.009],.002)]);
  o.push(['zinc',K.turn([[.0065,0],[.0110,.0004],[.0120,.0040],[.0100,.0060],[.0062,.0060],[.0058,.0020],[0,.0020]],20,fr([1.872,.668,.566],[1,0,0],norm([.2,1,0])))]);
  o.push(['loom',K.hose([[1.752,.678,.565],[1.775,.700,.548],[1.800,.704,.536],[1.832,.688,.530]],.0050,{seg:10})],['plastic',K.block(fr([1.746,.672,.568],[1,0,.6],Y),[.014,.012,.009],.002)]);
  const r=both(o);
  // printed labels lie flat on the housings
  for(const s of[1,-1]){const F=fr([1.748,.6755,s*.668],norm([.30,-.05,-s*.95]),norm([.18,1,0])),w=.031,l=.021,p=[],n=[];for(const[a,c]of[[-w,-l],[w,-l],[w,l],[-w,l]]){p.push(...toW(F,[a,.0006,s*c]));n.push(...F.y)}r.push(['decal',{p,n,uv:s>0?[0,1,1,1,1,0,0,0]:[1,1,0,1,0,0,1,0],i:s>0?[0,2,1,0,3,2]:[0,1,2,0,2,3]},{label:'barcode'}])}
  return r}
// ---- front seal and the lip of the bumper it sits against
const lip=[[1.868,.704,.704],[1.914,.700,.632],[1.960,.697,.552],[2.008,.7015,.440],[2.030,.7055,.340],[2.046,.708,.205],[2.053,.7095,.080],[2.054,.710,0]];
function frontSeal(){const S=K.spline([...lip,...lip.slice(0,-1).reverse().map(p=>[p[0],p[1],-p[2]])],.014);
  return[['rubberS',K.sweep(S,()=>[[-.0060,-.0015],[-.0010,-.0030],[.0030,-.0085],[.0058,-.0160],[.0066,-.0240],[.0050,-.0310],[.0040,-.0330],[.0072,-.0355],[.0082,-.0400],[.0066,-.0450],[.0020,-.0475],[-.0060,-.0470],[-.0130,-.0440],[-.0140,-.0120]],{up:Y,fixedUp:true,ang:46})],
    ['paint',K.sweep(S.filter(p=>Math.abs(p[2])<.565),()=>[[-.0020,.0075],[-.0035,.0015],[-.0090,-.0010],[-.0150,-.0010],[-.0150,-.0030],[-.0080,-.0030],[-.0050,.0040],[-.0050,.0075]],{up:Y,fixedUp:true,ang:34})],
    ['dark',K.sweep(S,()=>[[-.0100,-.0440],[-.0600,-.0440],[-.0600,-.0460],[-.0100,-.0460]],{up:Y,fixedUp:true,caps:false})]]}
// ---- a black floor and walls behind it all, and the radiator pack
function floor(){const o=[];const q=(c,h)=>o.push(['dark',K.block(fr(c),h,.001)]);q([1.46,.44,0],[.50,.004,.585]);q([1.00,.64,0],[.004,.21,.66]);q([1.965,.555,0],[.004,.070,.45]);for(const s of[1,-1]){q([1.34,.56,s*.582],[.36,.13,.003]);q([1.755,.56,s*.475],[.060,.08,.003])}
  const f=(x,y,z)=>{let d=box([1.845,.600,0],[.030,.060,.43],.008)(x,y,z);d=runi(d,box([1.800,.590,0],[.020,.050,.36],.010)(x,y,z),.006);const k=clamp(Math.round(z/.040),-10,10);return runi(d,box([1.845,.659,k*.040],[.027,.0035,.0020],.001)(x,y,z),.001)};o.push(['plastic',solid(f,{min:[1.775,.535,-.44],max:[1.88,.668,.44],h:.0040,err:.0003,lmax:.05})]);
  for(const s of[1,-1])o.push(['rubber',K.hose([[1.80,.655,s*.315],[1.765,.668,s*.330],[1.735,.655,s*.345],[1.70,.60,s*.35]],.021,{seg:22})],['steel',K.clampBand([1.782,.6625,s*.3225],norm([.86,-.3,-s*.36]),.0222,.010,Y,true)[0]]);return o}
export const surround={brace,frontPanel,latches,innerWings,wingEdges,towers,airBoxes,sealing,trays,wiperPanel,fittings,lampBacks,frontSeal,floor};
