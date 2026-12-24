// The S55 as you see it from above: cover, charge pipes, intercooler, reservoirs, oil filter housing, hoses and intake pipe.
import * as K from './kit.mjs';
const{U,RU,D,I,off,box,cyl,cap,ball,torus,half,rint,runi,rsub,poly2,round2,grid2,box2,circ2,seg2,line2,U2,curve,solid,fr,toW,dirW,inF,clamp,smooth,mix,add,sub,mul,norm,cross,dot,len,TAU}=K;
const Y=[0,1,0];
// ---- engine cover
const topX=curve([[1.18,.889],[1.30,.887],[1.40,.880],[1.48,.867],[1.58,.845],[1.68,.815],[1.76,.785]]);
export const coverTop=(x,z)=>{const c=.082-z;return topX(x)-(c>0?.20*(Math.sqrt(c*c+.0004)-.02):0)-.10*Math.max(0,z-.13)*Math.max(0,z-.13)/.13};
const coverPlan=round2([[1.704,.266,.055],[1.698,.150,.3],[1.684,.002,.046],[1.600,-.006,.2],[1.470,.002,.10],[1.408,.040,.05],[1.388,.100,.05],[1.383,.226,.022],[1.300,.236,.03],[1.226,.236,.012],[1.222,.292,.018],[1.30,.303,.1],[1.42,.310,.2],[1.59,.311,.12]],.02,7);
const pocketN=norm([.27,1,.03]),pocketC=[1.650,coverTop(1.650,.209),.209];
export function coverShape(){
  const plan=grid2(poly2(coverPlan),[1.17,1.76,-.05,.36],.002),notch=[1.262,1.335,1.408,1.481,1.554,1.627];
  return(x,y,z)=>{const t=coverTop(x,z),h=t-y,d=plan(x,z)-h*.10;let a=rint(d,(y-t)*.965,.013);
    // outboard flank: a chamfer with moulded steps
    let fl=(y-(topX(x)-.002))*.74+(z-.2665)*.673;a=rint(a,fl,.005);
    for(const n of notch){const q=Math.max(Math.abs(x-n)-.0165,Math.abs(y-(t-.055))-.034,.301-z);a=rint(a,-q,.0025)}
    // oil filler well, open and dished toward the front
    const px=x-pocketC[0],py=y-pocketC[1],pz=z-pocketC[2],e=px*pocketN[0]+py*pocketN[1]+pz*pocketN[2],r=Math.sqrt(Math.max(0,px*px+py*py+pz*pz-e*e)),w=rint(r-.0530-clamp(e+.050,0,.06)*.16,-(e+.050),.009);a=rint(a,-w,.0045);
    // hollow underneath
    const lo=t-.074-smooth(1.5,1.3,x)*.010-y;return rint(a,lo,.003)}}
function cover(){const f=coverShape(),o=[['plastic',solid(f,{min:[1.20,.70,-.03],max:[1.735,.90,.335],h:.0022,err:.00011,lmax:.022})]];
  const F=fr(add(pocketC,mul(pocketN,-.050)),[Math.cos(.50),-.27,-Math.sin(.50)],pocketN);
  // filler cap: knurled skirt, disc with a groove, and the grip bar
  const c=(x,y,z)=>{const r=Math.hypot(x,z);return rint(rint(rint(Math.abs(x)-.0100-.0012*Math.cos(z*56),r-.0350,.004),y-.0300+z*z*1.7,.0036),.010-y,.001)};
  o.push(['plasticG',K.place(solid(c,{min:[-.016,.008,-.038],max:[.016,.034,.038],h:.0011,err:.00004,lmax:.02}),F)],['plasticG',K.turn([[.0372,-.004],[.0372,.0128],[.0364,.0152],[.0344,.0165],[.0318,.0165],[.0312,.0150],[.0294,.0150],[.0288,.0165],[0,.0168]],56,F,30)]);
  {const L=[];for(let k=0;k<28;k++){const g=k/28*TAU,u=[Math.cos(g),0,Math.sin(g)];L.push(K.place(K.crease(K.boxM([.0011,.0068,.0021],.0007),40),fr(toW(F,[u[0]*.0374,.0062,u[2]*.0374]),dirW(F,u),F.y)))}o.push(['plasticG',K.merge(L)])}
  const lab=K.drape(inF(F,c),toW(F,[-.0085,.036,-.030]),dirW(F,[.017,0,0]),dirW(F,[0,0,.060]),dirW(F,[0,-1,0]),2,10,.00015);o.push(['decal',lab,{label:'filler'}]);
  // five bars and M Power, following the crown of the cover
  const on=(x,z)=>(u,v,h)=>[x(u,v),coverTop(x(u,v),z(u,v))+h,z(u,v)],free={free:true},steps=(a,b,n)=>Array.from({length:n+1},(_,k)=>a+(b-a)*k/n);
  o.push(['silver',K.relief([0,1,2,3,4].map(k=>{const z=.2405-k*.01235;return{a:steps(1.4625,1.6195,16).map(x=>[x,z]),b:steps(1.4625,1.6195,16).map(x=>[x,z-.0067])}}),on(u=>u,(u,v)=>v),.0010),free]);
  // letters: u runs rearward, v toward the car's right
  const S=.0262,gl=glyphs(S),u0=1.6205,v0=.1235,txt=[['M',0],['P',.0415],['o',.0628],['w',.0838],['e',.1105],['r',.1310]];
  for(const[ch,du]of txt)o.push(['silver',K.relief(gl[ch],on(u=>u0-du-u,(u,v)=>v0+v),.0012),free]);
  // M badge, read from the front: u runs toward the car's left
  const sl=.30,H=.0215,sm=.0243,w=.0335,s=.0088,m0=w*.43,bd=on((k,v)=>1.7145-v,(k,v)=>.1685-k-v*sl),bar=(a,b)=>[[[a,0],[a,H/2],[a,H],[b,H],[b,H/2],[b,0]]];
  const mm=[[[0,0],[0,H],[s*1.05,H],[m0,H*.40],[w-s*1.05,H],[w,H],[w,0],[w-s,0],[w-s,H*.60],[m0+s*.50,0],[m0-s*.50,0],[s,H*.60],[s,0]].map(([a,b])=>[a+sm,b])];
  for(const[m,g]of[['mlight',bar(0,.0077)],['mdark',bar(.0081,.0158)],['mred',bar(.0162,.0239)],['chrome',mm]])o.push([m,K.relief(g,bd,.0017,.0004),free]);
  return o}
// plain grotesque letterforms as outlines; u right, v up, cap height S
function glyphs(S){const w=S*.215,x=S*.735,W=S*1.10,V=S*.99,box=(a,b,c,d)=>[[a,c],[b,c],[b,d],[a,d]],arc=(cx,cy,rx,ry,a,b,n)=>Array.from({length:n+1},(_,k)=>{const t=a+(b-a)*k/n;return[cx+Math.cos(t)*rx,cy+Math.sin(t)*ry]}),q=Math.PI/2;
  const M=[[0,0],[0,S],[w*1.42,S],[W/2,S*.30],[W-w*1.42,S],[W,S],[W,0],[W-w,0],[W-w,S*.76],[W/2+w*.48,0],[W/2-w*.48,0],[w,S*.76],[w,0]];
  const h=S*.300,t=S*.180,cx=S*.42,cy=S-h,P=[box(0,w,0,S),{a:[[w-.001,S],...arc(cx,cy,h,h,q,-q,18),[w-.001,S-2*h]],b:[[w-.001,S-t],...arc(cx,cy,h-t,h-t,q,-q,18),[w-.001,S-2*h+t]]}];
  const rx=S*.36,ry=x/2+S*.012,ring=(a,b,n)=>({a:arc(rx,x/2,rx,ry,a,b,n),b:arc(rx,x/2,rx-w*.98,ry-w*.80,a,b,n)}),o={a:arc(rx,x/2,rx,ry,0,TAU*39/40,39),b:arc(rx,x/2,rx-w*.98,ry-w*.80,0,TAU*39/40,39),closed:true};
  const wv=[[0,x],[w*1.02,x],[V*.292,x*.36],[V*.5-w*.47,x],[V*.5+w*.47,x],[V*.708,x*.36],[V-w*1.02,x],[V,x],[V*.806,0],[V*.617,0],[V*.5,x*.62],[V*.383,0],[V*.194,0]];
  const e=[ring(-.13,5.52,34),box(w*.7,rx*2-w*.55,x/2-S*.054,x/2+S*.062)];
  const bz=(a,b,c,n)=>Array.from({length:n+1},(_,k)=>{const t=k/n;return[0,1].map(i=>a[i]*(1-t)*(1-t)+2*b[i]*t*(1-t)+c[i]*t*t)}),r=[box(0,w,0,x),{a:bz([w-.001,x*.70],[w*1.25,x*1.04],[S*.425,x*1.012],10),b:bz([w-.001,x*.40],[w*1.02,x*.80],[S*.405,x*.765],10)}];
  return{M:[M],P,o:[o],w:[wv],e,r}}
// ---- charge pipes, sleeves and clamps
const pipes=[[[1.345,.815,.300],[1.318,.846,.268],[1.284,.868,.222],[1.270,.874,.170],[1.279,.8735,.120],[1.291,.871,.070],[1.301,.868,.034]],[[1.450,.800,.300],[1.420,.834,.268],[1.386,.860,.224],[1.370,.8675,.172],[1.376,.867,.120],[1.386,.8645,.070],[1.395,.862,.034]]];
function chargePipes(){const o=[];for(const P of pipes){const S=K.spline(P,.005),n=S.length;const at=z=>{let k=0;while(k<n-1&&S[k][2]>z)k++;const t=(S[k-1][2]-z)/(S[k-1][2]-S[k][2]);return[K.lerp(S[k-1],S[k],t),norm(sub(S[k],S[k-1]))]},R=.0262;
    const cut=S.filter(p=>p[2]>.078);o.push(['satin',K.hose(cut,R,{seg:36,step:.006})]);
    const sl=[];for(let z=.106;z>=.043;z-=.0015)sl.push(at(z)[0]);o.push(['rubber',K.hose(sl,(t,l,T)=>R+.0032+.0011*Math.exp(-(((l-T/2)/.0045)**2))-.0018*(Math.exp(-l/.0012)+Math.exp(-(T-l)/.0012)),{seg:36,step:.0016})]);
    for(const z of[.0945,.0565]){const[p,t]=at(z),L=K.clampBand(p,t,R+.0036,.0105,norm([.35,.94,0]));o.push(['steel',L[0]],['steel',K.merge(L.slice(1))])}
    // marks on the band
  }return o}
// ---- charge air cooler
const yaw=.07,cs=Math.cos(yaw),sn=Math.sin(yaw);
export const IC=fr([1.345,.879,-.118],[cs,0,sn],norm([0,1,-.065]));
function tankShape(side){ // side 1: inlet, toward the engine; -1: outlet
  const pl=side>0?round2([[.134,.074,.004],[.131,.092,.02],[.084,.152,.03],[.078,.170,.006],[-.078,.170,.006],[-.088,.150,.03],[-.131,.098,.03],[-.134,.074,.004]],.01,6):round2([[-.134,.074,.004],[-.133,.094,.03],[-.055,.188,.045],[.028,.196,.04],[.092,.166,.05],[.133,.100,.04],[.135,.074,.004]],.01,7);
  const plan=grid2(poly2(pl),[-.15,.15,.06,.21],.002),nk=[-.0485,.0465];
  const body=(a,b,c)=>{const q=c-.074,tp=side>0?-.007-q*.03-q*q*.9:-.008-q*.20-q*q*1.2,bt=side>0?-.108+q*.62:-.110+q*.22;let d=rint(plan(a,c),(b-tp)*.96,.013);return rint(d,(bt-b)*.84,.012)};
  const f=(a,b,c)=>{let d=body(a,b,c);if(side>0)for(const n of nk)d=runi(d,rint(Math.hypot(a-n,b+.0165)-.0335+Math.max(0,c-.12)*.10,Math.abs(c-.13)-.0345,.004),.012);const q=c-.074,tp=side>0?-.007-q*.03-q*q*.9:-.008-q*.20-q*q*1.2,s=q+Math.max(0,tp-b)*.95,P=.0108,m=(v,w)=>Math.abs(((v/P)%1+1)%1-.5)*P-w;let rib=Math.min(m(a+.002,.00115),m(s+.003,.00115));if(b<-.09||c<.0785)rib=1;let e=Math.min(d+.0052,Math.max(d,rib));if(side>0)for(const n of nk){const x=Math.hypot(a-n,b+.0165);e=runi(e,Math.max(x-.0272,c-.186,.12-c),.004);e=Math.min(e,Math.max(x-.0302,Math.abs(c-.1705)-.0016))}
    if(c<.0785)e=Math.min(e,d);return e};
  return f}
function cooler(){const o=[],q=(m,g,x)=>o.push([m,K.place(g,IC),x]);const L=.137;
  // core box with rolled long edges and a pressed seam on its face
  const core=(a,b,c)=>{let d=box([0,-.0625,0],[L,.0565,.066],.0036)(a,b,c);return d};
  // coolant rail along the outboard edge, welded elbow in front and hose stub behind
  const rail=(a,b,c)=>{const w=.0155,z=c+.0455,t=-.006+.0085*smooth(0,.004,.0165-Math.abs(z));let d=rint(rint(Math.abs(z)-w,b+.0+.0035,.006),Math.abs(a+.002)-L+.004,.006);d=Math.max(d,-.02-b);return runi(d,ball([-.112,-.0055,-.0455],.0065)(a,b,c),.003)};
  q('alu',solid((a,b,c)=>runi(core(a,b,c),rail(a,b,c),.0012),{min:[-.142,-.123,-.07],max:[.142,.006,.07],h:.0016,err:.00005,lmax:.015}));
  q('alu',K.hose([[.128,-.012,-.0445],[.141,-.0125,-.0445],[.1515,-.019,-.0445],[.1565,-.031,-.0445],[.1575,-.048,-.0445]],.0118,{seg:28,step:.0025}));
  // weld bead where the elbow meets the rail
  const bead=(a,b,c)=>{const A=Math.atan2(b+.012,c+.0445);return torus([.1365,-.012,-.0445],[1,.12,0],.0122,.0022+.0003*Math.sin(A*26))(a,b,c)};q('alu',solid(bead,{min:[.13,-.030,-.063],max:[.143,.006,-.026],h:.0009,err:.00007,lmax:.01}));
  q('white',K.turn([[0,0],[.0062,0],[.0062,.016],[.0076,.017],[.0076,.020],[.006,.022],[0,.022]],20,fr([-.137,-.006,-.0455],[0,1,0],[-1,0,0])));
  q('alu',K.hose([[.130,-.082,.040],[.158,-.082,.040]],.0105,{seg:24,step:.006}));q('alu',K.turn([[.0105,0],[.0145,.001],[.0145,.003],[.0105,.0045]],24,fr([.1365,-.082,.040],[0,1,0],[1,0,0])));
  // header flanges with crimped tabs
  for(const s of[1,-1]){const fl=(a,b,c)=>{const z=Math.abs(c*s-.0705),t=.0046;let d=box([0,-.0575,0],[.1405,.0605,1],.004)(a,b,0);d=Math.max(d,-box([0,-.060,0],[.128,.049,1],.004)(a,b,0));return rint(d,z-t,.0016)};q('aluRough',solid(fl,{min:[-.146,-.123,s>0?.063:-.078],max:[.146,.006,s>0?.078:-.063],h:.0016,err:.00007,lmax:.022}));
    const T=[],tab=(a,b,ax,ay)=>{const g=K.block(fr([a,b,s*.0762],[ax?1:0,ax?0:1,0],[0,0,1]),[.0036,.0021,.0024],.0008);T.push(g)};for(let a=-.132;a<=.1325;a+=.0110)tab(a,.0006,1);for(let b=-.012;b>=-.108;b-=.0110){tab(.1382,b,0);tab(-.1382,b,0)}q('aluRough',K.merge(T))}
  for(const s of[1,-1]){const f=tankShape(s),g=solid(f,{min:[-.146,-.122,.072],max:[.146,.026,.212],h:.0019,err:.00016,lmax:.03,lip:1.15});q('plastic',s>0?g:K.flipZ(g))}
  return o}
// ---- small coolant reservoir behind the cooler
export const auxCap=fr([1.211,.886,-.030],[.95,0,-.3],norm([.10,1,0]));
function auxTank(){const o=[],F=fr([1.196,.848,-.040],[.995,0,.10],norm([.05,1,0]));
  const f=(x,y,z)=>{let d=box([0,-.012,0],[.024,.030,.083],.011)(x,y,z);d=runi(d,box([.003,.006,.030],[.021,.020,.043],.010)(x,y,z),.006);d=runi(d,cyl([.013,.012,.010],[.013,.040,.010],.0215,.002)(x,y,z),.004);d=Math.min(d,Math.max(box([0,-.012,0],[.027,.0018,.086],.012)(x,y,z)));for(const z0 of[-.055,-.025])d=runi(d,box([.024,-.02,z0],[.002,.018,.0015],.001)(x,y,z),.001);d=runi(d,cap([-.004,.004,-.075],[-.004,.010,-.100],.0075)(x,y,z),.003);return d};
  o.push(['plasticG',K.place(solid(f,{min:[-.032,-.048,-.112],max:[.04,.045,.092],h:.0021,err:.0001,lmax:.025}),F)]);
  o.push(['plasticG',capMesh(auxCap,.0265,.024,8,.0016)]);o.push(['decal',K.drape(capShape(auxCap,.0265,.024,8,.0016),toW(auxCap,[-.0145,.04,.0145]),dirW(auxCap,[0,0,-.029]),dirW(auxCap,[.029,0,0]),dirW(auxCap,[0,-1,0]),4,4,.00015),{label:'capSmall'}]);
  const P=[toW(F,[-.004,.0095,-.098]),[1.196,.866,-.146],[1.200,.876,-.158],toW(IC,[-.158,-.003,-.0455])];o.push(['rubber',K.hose(P,.0076,{seg:18,step:.004})]);
  const e=toW(IC,[-.157,-.004,-.0455]);o.push(['plastic',K.turn([[.0088,0],[.0105,.001],[.0105,.009],[.0088,.010]],20,fr(e,Y,dirW(IC,[1,0,0])))]);o.push(['plastic',K.turn([[.0076,0],[.0098,.001],[.0098,.010],[.0076,.011]],20,fr(P[0],Y,norm(sub(P[0],P[1]))))]);
  return o}
// screw cap with finger lobes
function capShape(F,r,h,n,dpt){return inF(F,(x,y,z)=>{const q=Math.hypot(x,z),a=Math.atan2(z,x),lob=Math.pow(Math.max(0,Math.cos(a*n)),6);let d=rint(q-r+lob*dpt*2.6,y-h,.0032);d=rint(d,-y,.0008);return rint(d,-Math.max(Math.abs(q-r*.80)-.0011,h-.0012-y),.0006)})}
const capMesh=(F,r,h,n,dpt)=>{const f=capShape(F,r,h,n,dpt),b=r*1.25,c=F.o;return solid(f,{min:[c[0]-b,c[1]-.012,c[2]-b],max:[c[0]+b,c[1]+h+.014,c[2]+b],h:r>.03?.0013:.0010,err:.00006,lmax:.016})};
// ---- coolant expansion tank
const TF=fr([1.488,.796,-.286],[Math.cos(.30),0,-Math.sin(.30)],norm([.03,1,0]));export const expCap=fr([1.478,.843,-.334],[Math.cos(.32),0,-Math.sin(.32)],norm([.09,1,.02]));
function expansion(){const o=[];const G=expCap,g0=sub(G.o,TF.o),gc=[dot(g0,TF.x),dot(g0,TF.y),dot(g0,TF.z)];
  const pl=poly2(round2([[.064,.050,.018],[.066,-.052,.022],[.010,-.076,.03],[-.062,-.070,.02],[-.070,.030,.02],[-.030,.056,.02]],.02,5));
  const f=(x,y,z)=>{const tp=.026-.10*Math.max(0,x-.0)*1.6+.02*smooth(.0,-.05,z)-y*0;let gr=0;for(const g of[Math.abs(z-.012),Math.abs(x-.022),Math.abs(x+.030)])gr=Math.max(gr,.0042*Math.exp(-((g/.0036)**2)));let d=rint(pl(x,z)+gr*.8-(-.02-y)*0,(y-tp)*.98+gr,.014);d=rint(d,-.105-y,.012);
    const s=Math.abs(y+.024);d=runi(d,Math.max(pl(x,z)-.0050,s-.0019),.0012);const p=pl(x,z);if(y<-.004&&y>-.022){const k=Math.abs(((x+z)/.0165%1+1)%1-.5)*.0165-.0009;d=Math.min(d,Math.max(p-.0046,k))}
    d=runi(d,cyl([gc[0],.0,gc[2]],[gc[0]+.004,gc[1]+.004,gc[2]],.034,.003)(x,y,z),.006);
    // raised level mark and moulded arrows
    d=runi(d,Math.max(box([.035,tp+.0004,.026],[.014,.0010,.012],.0008)(x,y,z),-box([.035,tp,.026],[.0118,.003,.0098],.0005)(x,y,z)),.0005);return d};
  o.push(['plasticG',K.place(solid(f,{min:[-.092,-.122,-.094],max:[.084,.078,.074],h:.0021,err:.0001,lmax:.022,lip:1.1}),TF)]);
  o.push(['plasticG',capMesh(G,.0415,.027,6,.0030)]);const cs2=capShape(G,.0415,.027,6,.0030);
  o.push(['decal',K.drape(cs2,toW(G,[-.024,.05,.029]),dirW(G,[0,0,-.058]),dirW(G,[.048,0,0]),dirW(G,[0,-1,0]),6,6,.00015),{label:'capBig'}]);
  const tw=(x,y,z)=>inF(TF,f)(x,y,z);o.push(['decal',K.drape(tw,toW(TF,[.048,.06,-.028]),dirW(TF,[-.010,0,0]),dirW(TF,[0,0,-.010]),dirW(TF,[0,-1,0]),3,3,.0002),{label:'arrow'}]);
  // level sensor lead and the line running forward under the brace
  o.push(['plastic',K.hose([toW(TF,[.052,.002,-.036]),toW(TF,[.068,.006,-.040])],.0072,{seg:16})],['steel',K.turn([[.0074,0],[.0088,.0004],[.0088,.005],[.0074,.0054]],20,fr(toW(TF,[.064,.0045,-.039]),Y,dirW(TF,[1,.2,-.2])))]);
  o.push(['rubber',K.hose([toW(TF,[.066,.0055,-.040]),toW(TF,[.086,.004,-.046]),toW(TF,[.098,-.018,-.040]),toW(TF,[.106,-.045,-.012]),toW(TF,[.110,-.085,.012]),toW(TF,[.105,-.13,.02])],.0044,{seg:14})]);
  return o}
// ---- oil filter housing: ribbed aluminium casting with filter cap, two plugs and a sender
function filterHousing(){const o=[],A=norm([.17,1,.02]),C=fr([1.602,.790,-.0955],[.95,-.16,.25],A);
  const H=fr([1.665,.757,-.078],[Math.cos(.16),0,-Math.sin(.16)],norm([.30,1,0])),plug=[[1.712,.799,-.0585],[1.708,.789,-.0985]],pd=norm([.52,.85,.04]);
  const f=(x,y,z)=>{const q=[x-H.o[0],y-H.o[1],z-H.o[2]],a=dot(q,H.x),b=dot(q,H.y),c=dot(q,H.z);
    let d=rint(rint(Math.abs(a+.006)-.049,Math.abs(c)-.072-.10*Math.max(0,-b),.010),Math.abs(b+.016)-.024,.005);
    d=runi(d,rint(Math.abs(a+.002)-.006,Math.max(Math.abs(c)-.076,Math.abs(b-.004)-.013),.002),.004);d=runi(d,rint(Math.abs(a-.018)-.0032,Math.max(Math.abs(c)-.070,Math.abs(b-.001)-.012),.0015),.003);
    for(const s of[-.052,-.026,.012,.046])d=runi(d,rint(Math.abs(c-s)-.0024,Math.max(Math.abs(a-.012)-.036,Math.abs(b+.002)-.012),.001),.0028);
    // engine-side flange, thick and bolted
    d=runi(d,rint(rint(Math.abs(c-.070)-.0072,Math.abs(a+.004)-.056,.012),Math.abs(b+.016)-.034,.012),.004);
    for(const p of plug){d=runi(d,cyl(sub(p,mul(pd,.062)),p,.0172,.0022)(x,y,z),.006)}
    d=runi(d,cyl(sub(C.o,mul(A,.05)),add(C.o,mul(A,.004)),.0425,.002)(x,y,z),.007);d=runi(d,cyl([1.640,.742,.0],[1.632,.792,-.012],.0125,.002)(x,y,z),.006);d=runi(d,cyl([1.69,.74,-.004],[1.694,.768,-.002],.0095,.002)(x,y,z),.004);
    for(const p of plug)d=rsub(d,cyl(sub(p,mul(pd,.004)),add(p,mul(pd,.01)),.0136)(x,y,z),.0008);
    d=runi(d,cyl([1.735,.700,-.118],[1.690,.762,-.130],.018,.004)(x,y,z),.010);
    return d+K.noise(x*230,y*230,z*230)*.00022};
  o.push(['cast',solid(f,{min:[1.546,.676,-.180],max:[1.768,.836,.028],h:.0019,err:.00013,lmax:.02,lip:1.1})]);
  for(const p of plug){const F=fr(add(p,mul(pd,-.0042)),[0,0,1],pd);o.push(['zincDark',K.turn([[0,0],[.0132,0],[.0132,.0046],[.0122,.0058],[.0083,.0058],[.0074,.0052]],28,F)]);const hx=[];for(let k=0;k<6;k++){const a=k/6*TAU;hx.push([Math.cos(a)*.0074,Math.sin(a)*.0074])}const p2=[],i2=[];for(const y of[.0052,-.002])for(const h of hx)p2.push(h[0],y,h[1]);for(let k=0;k<6;k++){const a=k,b=(k+1)%6;i2.push(a,b,b+6,a,b+6,a+6)}i2.push(6,8,7,6,9,8,6,10,9,6,11,10);o.push(['zincDark',K.place(K.crease({p:p2,i:i2},20),F)])}
  // cap: fourteen wrench flats over a round collar, a dished top with a groove, three ribs and an open centre boss
  const top=r=>.0305-r*r*.35,P=(r,q=0)=>[r,top(r)+q];o.push(['plasticG',K.turn([[.0455,-.004],[.0467,-.0025],[.0467,.0070],[.0460,.0084],[.0440,.0092],[.0440,.0100]],56,C)],['plasticG',K.turn([[.0452,.0096],[.0452,.0170],[.0446,.0182],[.0443,.0258],[.0432,.0284],[.0414,top(.0414)]],14,C,20)]);
  o.push(['plasticG',K.turn([[.0424,.0270],[.0418,top(.0418)-.0002],P(.0400,.0002),P(.0368),[.0362,top(.0362)-.0014],[.0346,top(.0346)-.0014],P(.0340),P(.024),P(.0125),[.0112,top(.0112)+.0006],[.0106,top(.0106)+.0021],[.0094,top(.0094)+.0026],[.0080,top(.0080)+.0021],[.0076,top(.0076)-.004],[0,top(0)-.0045]],56,C,30)]);
  for(let k=0;k<3;k++){const g=k/3*TAU+.4,u=[Math.cos(g),0,Math.sin(g)],w=s=>toW(C,[u[0]*s,top(s)-.0004,u[2]*s]);o.push(['plasticG',K.sweep([w(.0100),w(.018),w(.026),w(.0335)],s=>{const v=s>.95?.4:1;return[[-.001,-.0021],[.0011*v,-.0014],[.0015*v,-.0008],[.0015*v,.0008],[.0011*v,.0014],[-.001,.0021]]},{up:C.y,fixedUp:true,ang:40})])}
  const cp=(x,y,z)=>y-top(Math.hypot(x,z));
  o.push(['zinc',K.flangeBolt(fr([1.632,.7925,-.0125],[1,0,.3],norm([-.16,1,-.24])),.0062,true)],['zinc',K.flangeBolt(fr([1.6945,.7685,-.002],[1,0,.2],norm([.14,1,.07])),.0058,true)]);
  for(const[b,c]of[[-.034,.070],[.004,.070]]){const p=add(H.o,add(mul(H.x,b<0?.036:-.036),add(mul(H.y,-.012),mul(H.z,.0775))));o.push(['zinc',K.flangeBolt(fr(p,H.x,H.z),.0056)])}
  // brass temperature sender with its plug and lead
  const s0=[1.627,.783,-.028],sd=norm([-.10,.86,.42]);const S=fr(s0,[1,0,0],sd);o.push(['brass',K.turn([[.0088,0],[.0096,.001],[.0096,.010],[.0082,.0118],[.0070,.012]],6,S,20)],['brass',K.turn([[.0074,.011],[.0074,.017]],16,S)],['plastic',K.turn([[.0070,.015],[.0084,.016],[.0084,.030],[.0066,.032],[.0066,.040],[0,.040]],16,S)]);
  o.push(['loom',K.hose([toW(S,[0,.038,0]),toW(S,[-.004,.055,.002]),[1.588,.815,-.004],[1.558,.806,-.045],[1.548,.800,-.10],[1.56,.785,-.17]],.0036,{seg:12,bead:l=>1+.10*Math.sin(l*2400)})]);
  return o}
// ---- coolant hoses and the pipe between them
function quick(o,p,t,r,up=[0,1,0]){const F=fr(p,Math.abs(dot(up,t))>.9?[1,0,0]:up,t);o.push(['plasticG',K.turn([[r*.86,-.016],[r*1.02,-.0155],[r*1.05,-.006],[r*1.26,-.005],[r*1.30,-.004],[r*1.30,.0035],[r*1.22,.0045],[r*1.12,.005],[r*1.12,.0085],[r*1.24,.0092],[r*1.24,.0135],[r*1.05,.0145],[r*.9,.0145]],30,F,30)]);const c=F.x;o.push(['plasticG',K.block(fr(add(p,mul(c,r*1.33)),t,c),[.0085,.0022,.0052],.0008)]);o.push(['steel',K.hose([toW(F,[r*1.17,.0068,-r*.72]),toW(F,[r*1.40,.0068,-r*.3]),toW(F,[r*1.40,.0068,r*.3]),toW(F,[r*1.17,.0068,r*.72])],.0011,{seg:8,step:.003})])}
function hoses(){const o=[];const n0=toW(IC,[.156,-.082,.040]),e1=toW(IC,[.158,-.052,-.0445]);
  // lower feed: plug on the cooler, tee body, moulded bend down to the pipe
  const j=[n0[0]+.020,n0[1]-.002,n0[2]-.004];quick(o,[n0[0]+.004,n0[1],n0[2]],[1,0,.02],.0132);
  o.push(['plasticG',K.hose([[n0[0]+.012,n0[1],n0[2]],[j[0]+.004,j[1],j[2]]],.0128,{seg:24})]);
  o.push(['plasticG',K.hose([[j[0]+.004,j[1]+.001,j[2]+.045],[j[0]+.004,j[1]+.001,j[2]+.02],[j[0]+.004,j[1]+.002,j[2]-.022]],.0136,{seg:26})]);quick(o,[j[0]+.004,j[1]+.001,j[2]+.036],[0,0,1],.0128);o.push(['plasticG',K.turn([[0,0],[.008,.0006],[.0118,.004],[.0128,.012]],22,fr([j[0]+.004,j[1]+.001,j[2]+.066],Y,[0,0,-1]))]);
  const hA=[[j[0]+.004,j[1]+.002,j[2]-.014],[j[0]+.006,j[1]+.004,j[2]-.045],[1.545,.812,-.128],[1.566,.812,-.151],[1.592,.803,-.159],[1.612,.789,-.159],[1.622,.776,-.158]];o.push(['hose',K.hose(hA,.0138,{seg:28,step:.0035,bead:l=>1+.006*Math.sin(l*1900)})]);
  const cl=(P,s,r,w,ear=true)=>{const S=K.spline(P,.002),L=[0];for(let i=1;i<S.length;i++)L.push(L[i-1]+len(sub(S[i],S[i-1])));let k=1;while(k<S.length-1&&L[k]<s)k++;const t=norm(sub(S[k],S[k-1]));for(const g of K.clampBand(S[k],t,r,w,Math.abs(t[1])>.85?[1,0,0]:Y,false))o.push(['steel',g]);if(ear){const F=fr(S[k],cross(t,Math.abs(t[1])>.85?[1,0,0]:Y),t),u=norm(add(mul(F.x,.2),mul(F.z,-1)));o.push(['steel',K.block(fr(add(S[k],mul(u,r+.0012)),cross(u,t),u),[.0042,.0016,w*.46],.0006)])}};
  cl(hA,.030,.0142,.0082);cl(hA,.128,.0142,.0075);
  const pA=[[1.612,.789,-.159],[1.628,.768,-.1575],[1.655,.742,-.150],[1.690,.716,-.140],[1.716,.694,-.128],[1.738,.660,-.118]];o.push(['alu',K.hose(pA,.0112,{seg:26,step:.004})],['alu',K.turn([[.0112,0],[.0135,.001],[.0140,.003],[.0135,.005],[.0112,.006]],26,fr([1.6295,.7665,-.1573],[1,0,0],norm([.70,-.72,.12])))]);
  // bracket holding the pipe
  o.push(['zinc',K.block(fr([1.634,.768,-.176],[1,-.2,0],[.2,1,0]),[.010,.0009,.016],.0004)],['zinc',K.flangeBolt(fr([1.632,.7695,-.184],[1,0,0],[.2,1,0]),.0045)]);
  // upper return: cooler elbow to the long hose across the front of the cover
  quick(o,add(e1,[.0005,.001,0]),norm([.10,-1,0]),.0145,[1,0,0]);const b0=add(e1,[.002,-.012,0]);
  const hB=[b0,add(b0,[.004,-.012,-.001]),[1.535,.795,-.168],[1.562,.793,-.184],[1.605,.795,-.190],[1.660,.793,-.186],[1.708,.789,-.165],[1.742,.787,-.126],[1.762,.787,-.076],[1.7705,.787,-.010],[1.7705,.785,.070],[1.764,.778,.145],[1.756,.762,.200],[1.742,.722,.238],[1.715,.66,.255]];
  o.push(['hose',K.hose(hB,.0140,{seg:28,step:.0042,bead:l=>1+.004*Math.sin(l*1750)})]);cl(hB,.030,.0145,.0085);
  for(const z of[.062,-.026]){const p=[1.7712,.7865,z];const c=K.turn([[.0142,-.0065],[.0166,-.0065],[.0166,-.0045],[.0156,-.004],[.0156,.004],[.0166,.0045],[.0166,.0065],[.0142,.0065]],28,fr(p,Y,[0,0,1]),30);o.push(['plastic',c]);for(const s of[-1,1])o.push(['plastic',K.block(fr(add(p,[.0172,-.002,s*.0052]),[0,0,1],[1,0,0]),[.0011,.0035,.012],.0005)])}
  // white paint dots as on production hoses
  return o}
// ---- intake pipe across the front, with its rib comb
function intake(){const o=[];const P=[[1.700,.560,.250],[1.718,.620,.240],[1.742,.675,.212],[1.757,.704,.158],[1.765,.710,.060],[1.767,.711,-.040],[1.760,.712,-.130],[1.737,.712,-.215],[1.700,.714,-.290],[1.655,.722,-.355],[1.610,.732,-.412],[1.570,.740,-.460]];const S=K.spline(P,.010);
  o.push(['satin',K.sweep(S,s=>{const a=mix(.045,.041,smooth(.6,1,s)),b=mix(.050,.043,smooth(.6,1,s));return K.ring(a,44,b)},{up:Y,fixedUp:false})]);
  const c=S.findIndex(p=>p[2]<.168),t=norm(sub(S[c+1],S[c]));o.push(['rubber',K.turn([[.0470,-.030],[.0520,-.029],[.0540,-.020],[.0520,-.012],[.0540,-.004],[.0530,.004],[.0490,.0058],[.046,.004]],44,fr(S[c],Y,mul(t,1)))]);
  // comb of stiffening ribs moulded into the front of the pipe
  const L=[];for(let k=0;k<9;k++)L.push(K.block(fr([1.806,.704-Math.abs(k-4)*.0006,-.062+k*.0105],[1,0,0],[.35,1,0]),[.0085,.010,.0012],.0005));L.push(K.block(fr([1.8135,.7075,-.020],[0,0,1],[.5,1,0]),[.046,.0012,.005],.0005));o.push(['plastic',K.merge(L)]);
  return o}
// ---- everything lower down that fills the shadows: block, timing covers, turbo side, belts, looms
function depths(){const o=[];const f=(x,y,z)=>{let d=box([1.42,.60,.13],[.27,.14,.15],.03)(x,y,z);d=runi(d,box([1.44,.62,-.06],[.24,.09,.08],.02)(x,y,z),.02);d=runi(d,cyl([1.70,.60,.03],[1.745,.60,.03],.075,.006)(x,y,z),.01);d=runi(d,cyl([1.70,.56,-.10],[1.75,.56,-.10],.05,.006)(x,y,z),.008);return d};
  o.push(['castDark',solid(f,{min:[1.10,.43,-.18],max:[1.78,.77,.32],h:.006,err:.0006,lmax:.06})]);
  // corrugated inlet hoses from the right-hand air box to the turbochargers
  const bl=(P,r)=>K.hose(P,(t,l)=>r*(1+.055*Math.sin(l*TAU/.0092)*smooth(0,.02,l)),{seg:30,step:.0023});o.push(['rubber',bl([[1.462,.752,.452],[1.425,.758,.430],[1.392,.750,.412],[1.352,.722,.392],[1.32,.67,.37]],.034)]);for(const g of K.clampBand([1.448,.755,.444],norm([-.86,.12,-.5]),.0365,.0095,Y,true))o.push(['steel',g]);
  // looms and pipes across the gaps
  const lo=(P,r=.006,m='loom')=>o.push([m,K.hose(P,r,{seg:12,step:.004,bead:m==='loom'?l=>1+.07*Math.sin(l*1500):undefined})]);
  lo([[1.30,.72,-.20],[1.42,.73,-.225],[1.52,.715,-.215],[1.62,.71,-.205],[1.70,.69,-.23],[1.76,.64,-.27]],.0085);lo([[1.635,.72,-.20],[1.662,.742,-.232],[1.70,.735,-.262],[1.735,.70,-.288]],.0052);lo([[1.60,.745,-.215],[1.63,.756,-.262],[1.672,.744,-.286],[1.70,.70,-.31]],.0040,'rubber');
  lo([[1.27,.78,.345],[1.33,.80,.352],[1.42,.785,.35],[1.52,.76,.345],[1.62,.735,.345]],.0062);lo([[1.70,.74,.30],[1.735,.72,.33],[1.78,.70,.36]],.0055,'rubber');lo([[1.20,.80,-.24],[1.24,.835,-.30],[1.26,.83,-.36],[1.31,.80,-.40]],.0065);lo([[1.24,.80,.33],[1.22,.84,.36],[1.25,.845,.41],[1.31,.80,.42]],.0035,'rubber');
  // connector on the front loom
  o.push(['plastic',K.block(fr([1.742,.693,-.292],[.6,-.7,-.4],Y),[.017,.008,.010],.002)],['plastic',K.block(fr([1.50,.752,.372],[1,-.2,.2],Y),[.022,.010,.009],.002)]);
  // bracket casting beside the filter housing
  const br=(x,y,z)=>{let d=K.rint(box([1.735,.664,-.235],[.035,.05,.028],.010)(x,y,z),(x-1.735)*.4+(y-.70)*.92,.006);for(let k=0;k<4;k++)d=rsub(d,cyl([1.722+k*.012,.72,-.228-k*.004],[1.722+k*.012,.66,-.228-k*.004],.0052)(x,y,z),.001);return d+K.noise(x*220,y*220,z*220)*.0002};o.push(['cast',solid(br,{min:[1.69,.60,-.27],max:[1.78,.735,-.20],h:.0022,err:.0002,lmax:.02})]);
  o.push(['zinc',K.flangeBolt(fr([1.626,.7435,-.295],[1,0,0],Y),.0068)]);o.push(['castDark',K.block(fr([1.622,.735,-.300],[1,0,.2],Y),[.030,.008,.020],.003)]);
  return o}
export const motor={cover,chargePipes,cooler,auxTank,expansion,filterHousing,hoses,intake,depths};
