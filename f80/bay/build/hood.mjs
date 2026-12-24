// Under the hood skin: pressed inner frame, hinges, gas struts, strikers and the washer-jet loom. Drawn with the hood shut.
import * as K from './kit.mjs';
import {skin} from './shell.mjs';
const{cyl,rint,runi,rsub,poly2,round2,grid2,circ2,seg2,U2,curve,solid,fr,toW,clamp,smooth,mix,add,norm,flipZ}=K;
const Y=[0,1,0],D=[0,-1,0],both=L=>[...L,...L.map(([m,g,x])=>[m,flipZ(g),x])],lid={lid:true},bump=(d,w)=>Math.exp(-(d/w)*(d/w));
// ---- the hinge: two links between the body and a bracket on the hood. The lid's path follows from their lengths
const B1=[.901,.856],B2=[1.147,.835],H1=[.848,.889],H2=[.928,.901],P0=[.893,.870],MAX=.96,N=32,zL=.6930,A=[1.035,.872],G=[1.262,.755],zG=.6585;
const move=(p,a,t)=>{const c=Math.cos(a),s=Math.sin(a),x=p[0]-P0[0],y=p[1]-P0[1];return[P0[0]+c*x-s*y+t[0],P0[1]+s*x+c*y+t[1]]};
function path(){const l1=Math.hypot(H1[0]-B1[0],H1[1]-B1[1]),l2=Math.hypot(H2[0]-B2[0],H2[1]-B2[1]),T=[[0,0]];let t=[0,0];for(let k=1;k<=N;k++){for(let i=0;i<30;i++){const a=MAX*k/N,p=move(H1,a,t),q=move(H2,a,t),u=[p[0]-B1[0],p[1]-B1[1]],v=[q[0]-B2[0],q[1]-B2[1]],e=(u[0]**2+u[1]**2-l1*l1)/2,f=(v[0]**2+v[1]**2-l2*l2)/2,d=u[0]*v[1]-u[1]*v[0];t=[t[0]-(e*v[1]-f*u[1])/d,t[1]-(u[0]*f-v[0]*e)/d]}T.push(t.map(v=>+v.toFixed(6)))}return T}
export const rig=()=>({pivot:P0,max:MAX,path:path(),links:[[B1,H1],[B2,H2]],linkZ:zL,strut:[A,G],strutZ:zG});
// ---- frame
const half=[[.951,0],[.940,.226],[.931,.287],[.878,.521],[.819,.668],[.781,.703],[.769,.713],[.790,.740],[.818,.768],[.850,.776],[.893,.788],[.966,.808],[1.143,.809],[1.584,.776],[1.850,.727],[1.888,.720],[1.956,.615],[2.026,.397],[2.052,.205],[2.059,.040]];
const R=[.73,2.09,-.85,.85];let memo;
function shapes(){if(memo)return memo;const edge=grid2(poly2([...half,...[...half].reverse().map(([x,z])=>[x,-z])]),R,.005);
  // the skin's lowest height, widened and softened so the frame never cuts through it
  const S=skin(),s=.008,nx=Math.ceil((R[1]-R[0])/s)+1,nz=Math.ceil(R[3]/s)+2;let g=new Float32Array(nx*nz).fill(9);for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const v=S(R[0]+i*s,j*s);if(v!==null)g[j*nx+i]=v}
  const at=(q,i,j)=>i<0||i>=nx||Math.abs(j)>=nz?9:q[Math.abs(j)*nx+i];for(let k=0;k<30;k++){const o=g.slice();for(let j=0;j<nz;j++)for(let i=0;i<nx;i++)if(g[j*nx+i]===9){let a=0,c=0;for(let v=-1;v<2;v++)for(let u=-1;u<2;u++){const q=at(g,i+u,j+v);if(q<9){a+=q;c++}}if(c)o[j*nx+i]=a/c}g=o}
  const pass=f=>{const o=g.slice();for(let j=0;j<nz;j++)for(let i=0;i<nx;i++)o[j*nx+i]=f(i,j);g=o};pass((i,j)=>{let m=9;for(let v=-1;v<2;v++)for(let u=-1;u<2;u++)m=Math.min(m,at(g,i+u,j+v));return m});for(let k=0;k<3;k++)pass((i,j)=>{let a=0,c=0;for(let v=-1;v<2;v++)for(let u=-1;u<2;u++){const q=at(g,i+u,j+v),w=(2-Math.abs(u))*(2-Math.abs(v));if(q<9){a+=q*w;c+=w}}return a/c});
  // the skin's own folded edge is uneven; along the rim the frame follows a calmer line
  const calm=g.slice(),rim=new Float32Array(nx*nz);for(let j=0;j<nz;j++)for(let i=0;i<nx;i++)rim[j*nx+i]=smooth(-.050,-.026,edge(R[0]+i*s,j*s));for(let k=0;k<26;k++)pass((i,j)=>{const w=rim[j*nx+i],q0=g[j*nx+i];if(!w)return q0;let a=0,c=0;for(let v=-1;v<2;v++)for(let u=-1;u<2;u++){const q=at(g,i+u,j+v),m=(2-Math.abs(u))*(2-Math.abs(v));if(q<9){a+=q*m;c+=m}}return mix(q0,a/c,w)});for(let k=0;k<g.length;k++)if(g[k]<9)g[k]-=.0012*rim[k]*Number(calm[k]<9);
  const cr=(a,b,c,d,t)=>b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a))),top=(x,z)=>{const u=(x-R[0])/s,v=Math.abs(z)/s,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,r=q=>cr(...[-1,0,1,2].map(k=>at(g,clamp(i+k,0,nx-1),Math.min(nz-1,Math.abs(j+q)))),a);return cr(r(-1),r(0),r(1),r(2),b)};
  // open windows between the beams
  const xr=curve([[0,1.085],[.20,1.100],[.35,1.155],[.45,1.210],[.56,1.300]]),xc=curve([[0,1.275],[.20,1.290],[.35,1.345],[.45,1.400],[.60,1.505]]),xd=z=>xc(z)+.046,xf=curve([[0,1.830],[.20,1.820],[.42,1.785],[.58,1.740]]);
  const ln=(f,a,b,n=6)=>Array.from({length:n+1},(_,k)=>{const z=mix(a,b,k/n);return[f(Math.abs(z)),z,k===0||k===n?.026:.05]}),W=[[...ln(xr,-.068,.068,2),...ln(xc,.092,-.092,2)],[...ln(xr,.108,.332),...ln(xc,.374,.132)],[...ln(xr,.378,.548),...ln(xc,.592,.418)],[...ln(xd,-.080,.080,2),...ln(xf,.262,-.262,4)],[...ln(xd,.158,.545),[1.610,.600,.04],[1.725,.572,.03],...ln(xf,.405,.335,2)]].map(p=>round2(p,.03,6)),mir=p=>p.map(([x,z])=>[x,-z]),win=grid2(U2(...[W[0],W[3],W[1],mir(W[1]),W[2],mir(W[2]),W[4],mir(W[4])].map(p=>poly2(p))),R,.004);
  const ribs=[[[.965,.455],[1.085,.632]],[[1.028,.418],[1.150,.600]],[[1.102,.402],[1.205,.552]]].map(([a,b])=>seg2(a,b,0)),dim=U2(...ribs),pad=poly2(round2([[.838,.645],[.838,.718],[1.110,.718],[1.110,.645]],.012,4)),post=[[1.832,.4335]];
  const depth=(x,zz)=>{const z=Math.abs(zz),e=-edge(x,z),w=win(x,z);let d=.0056+.0170*smooth(.014,.046,e);d+=.0055*smooth(.042,.031,w)-.0030*bump(w-.050,.008)-.0050*smooth(.013,.001,w);
    d+=.0070*smooth(.0150,.0010,dim(x,z))*smooth(.030,.050,w)-.0030*smooth(.004,-.004,pad(x,z));
    // long bead in the rear beam and along the sides, and the strengthened strip above the latches
    d+=.0034*bump(e-.070,.007)*smooth(.40,.33,z)*smooth(1.3,1.2,x)+.0030*bump(e-.034,.005)*smooth(1.15,1.25,x)*smooth(1.80,1.70,x);const p=Math.max(Math.abs(x-1.862)-.052,Math.abs(z-.4335)-.060);d+=.0045*smooth(.007,-.003,p);return d};
  const y=(x,z)=>top(x,z)-depth(x,z);return memo={edge,top,win,y}}
function frame(){const{edge,top,win,y:h}=shapes(),hole=[[1.905,.540,.0085],[1.930,.300,.010],[1.945,.120,.010],[.985,.300,.0065],[1.60,.655,.0075],[1.40,.655,.0075],[1.875,.520,.0065],[1.875,.347,.0065],[.935,.560,.0055]];
  const f=(x,y,z)=>{const q=h(x,z),t=top(x,z)-.0016;let d=Math.max((q-y)*.95,(y-t)*.95);d=rint(d,edge(x,z)+.0060,.0026);d=rint(d,-win(x,z),.0040);for(const c of hole)d=rint(d,c[2]-Math.hypot(x-c[0],Math.abs(z)-c[1]),.0012);return d};
  const m=solid(f,{min:[.765,.675,-.808],max:[2.060,.985,.808],h:.0025,err:.00012,lmax:.042,lip:1.5}),keep=[];for(let t=0;t<m.i.length;t+=3){const v=[0,1,2].map(k=>m.i[t+k]);if(v.every(k=>m.n[k*3+1]>.6))continue;keep.push(...v)}
  const o=[['under',{...m,i:keep},lid]];
  // the skin itself, seen through the windows
  // (q is where each corner's shade is measured: corners hidden behind the frame borrow it from just inside the opening)
  const s=.018,p=[],n=[],q=[],i=[],id=new Map(),vt=(a,b)=>{const k=a+','+b;if(!id.has(k)){const x=1.05+a*s,z=b*s,e=.004;id.set(k,p.length/3);p.push(x,top(x,z)-.0010,z);{let u=x,v=z;for(let r=0;r<4&&win(u,v)>-.008;r++){const gx=win(u+.002,v)-win(u-.002,v),gz=win(u,v+.002)-win(u,v-.002),l=Math.hypot(gx,gz)||1,k=win(u,v)+.010;u-=gx/l*k;v-=gz/l*k}q.push(u,top(u,v)-.0010,v)}n.push(...norm([(top(x+e,z)-top(x-e,z))/2/e,-1,(top(x,z+e)-top(x,z-e))/2/e]))}return id.get(k)};for(let a=0;a<46;a++)for(let b=-36;b<36;b++){if(Math.min(...[[0,0],[1,0],[0,1],[1,1]].map(([u,v])=>win(1.05+(a+u)*s,(b+v)*s)))>.010)continue;const w=[vt(a,b),vt(a+1,b),vt(a,b+1),vt(a+1,b+1)];i.push(w[0],w[1],w[2],w[2],w[1],w[3])}
  o.push(['skin',{p,n,q,i},lid]);
  // black plugs, sticker, buffers
  const on=(x,z)=>{const e=.004;return fr([x,h(x,z),z],[1,0,0],norm([(h(x+e,z)-h(x-e,z))/2/e,-1,(h(x,z+e)-h(x,z-e))/2/e]))};
  const S=[];for(const[x,z]of[[.935,.622],[.990,.628],[.958,.590]])S.push(['plastic',K.turn([[.0125,-.001],[.0122,.0010],[.0100,.0018],[.0088,.0008],[0,.0010]],24,on(x,z)),lid]);for(const[x,z]of[[1.60,.700],[1.915,.585]])S.push(['rubber',K.turn([[.0110,-.001],[.0105,.0060],[.0085,.0085],[.0045,.0088],[0,.0070]],22,on(x,z)),lid]);
  o.push(...both(S));
  o.push(['decal',K.drape((x,y,z)=>h(x,z)-y,[1.1195,h(1.12,-.49)-.03,-.4602],[.0312,0,-.0465],[-.0283,0,-.0189],Y,5,4,.0003),{lid:true,label:'hoodLabel'}]);
  return o}
// ---- latch strikers under the front beam
function strikers(){const{y:h}=shapes(),x=1.832,z=.4335,y=h(x,z),L=[];L.push(['zinc',K.plate(round2([[-.032,-.040],[.032,-.040],[.032,.040],[-.032,.040]],.008,4),0,.0022,fr([x,y,z],[1,-.30,0],D),.0005),lid]);
  L.push(['zinc',K.hose([[x+.0005,y+.002,z-.0118],[x,.700,z-.0118],[x-.0004,.6895,z-.0095],[x-.0006,.6862,z],[x-.0004,.6895,z+.0095],[x,.700,z+.0118],[x+.0005,y+.002,z+.0118]],.0042,{seg:14,step:.0025}),lid]);for(const s of[-1,1])L.push(['zinc',K.turn([[.0078,-.001],[.0070,.0016],[.0046,.0024]],16,fr([x,y-.0022,z+s*.0118],[1,0,0],D)),lid],['zinc',K.flangeBolt(fr([x+.004*s,y-.0022-.0012*s,z+s*.0285],[1,0,s*.3],norm([-.3,-1,0])),.0050,true),lid]);
  return both(L)}
// ---- hinge brackets on the hood, links, and the plates they turn on
const edgeTop=x=>.9335-(x-.84)*.165;
function hinges(){const L=[],flat=poly2(round2([[.832,edgeTop(.832)],[.833,.886,.010],[.846,.874,.012],[.864,.880,.012],[.900,.889,.02],[.930,.886,.014],[.952,.892,.012],[.985,.888,.012],[1.006,.864,.014],[1.033,.852,.017],[1.058,.866,.014],[1.066,.884,.010],[1.106,.880,.010],[1.108,edgeTop(1.108)]],.004,6)),slot=seg2([1.0605,.8955],[1.0800,.8920],.0052);
  const z0=.6845,f=(x,y,z)=>{let d=rint(flat(x,y)*.98,Math.abs(z-z0)-.0016,.0007);d=rint(d,-slot(x,y),.0006);const u=y-edgeTop(x);let t=rint(Math.max(Math.abs(u+.0004)-.0016,z-z0-.0016),Math.max(.833-x,x-1.107,.6540-z),.0010);t=rint(t,-(circ2(.962,.6655,.0052)(x,z)),.0005);d=runi(d,t,.0040);return runi(d,rint(Math.hypot(x-A[0],y-A[1])-.0115,Math.abs(z-z0+.0018)-.0030,.001),.003)};
  L.push(['paint',solid(f,{min:[.826,.846,.648],max:[1.114,.940,.692],h:.0021,err:.0001,lmax:.022,lip:1.2}),lid]);
  for(const x of[.868,1.002,1.080])L.push(['paint',K.flangeBolt(fr([x,edgeTop(x)-.0020,.6665],[1,-.165,0],norm([-.165,-1,0])),.0060),lid]);
  L.push(['zincDark',K.turn([[0,-.004],[.0045,-.004],[.0045,.0060],[.0032,.0085],[.0034,.0100],[.0062,.0140],[.0068,.0185],[.0050,.0230],[0,.0240]],18,fr([...A,z0-.0035],[1,0,0],[0,0,-1])),lid]);
  for(const p of[H1,H2])L.push(['zincDark',K.turn([[0,-.0125],[.0062,-.0125],[.0070,-.0112],[.0070,-.0020],[.0098,-.0018],[.0098,.0004],[.0072,.0010],[.0066,.0034],[0,.0040]],22,fr([...p,z0-.0018],[1,0,0],[0,0,-1])),lid]);
  // fixed plate in the well beside the scuttle
  const pl=poly2(round2([[.868,.780],[.866,.850,.014],[.884,.874,.018],[.914,.876,.018],[.940,.850,.02],[1.090,.838,.03],[1.128,.856,.018],[1.160,.853,.018],[1.172,.826,.018],[1.168,.780]],.004,6)),g=(x,y,z)=>{let d=rint(pl(x,y),Math.abs(z-.7010)-.0016,.0007);d=rint(d,-(Math.hypot((x-1.02)*.55,y-.808)-.0095),.0006);const foot=rint(Math.max(Math.abs(y-.7815)-.0016,Math.abs(x-1.020)-.150),Math.abs(z-.6850)-.0170,.001);d=runi(d,foot,.004);return runi(d,rint(Math.abs(Math.abs(x-1.02)-.075)-.030,Math.max(Math.abs(y-.814)-.018,Math.abs(z-.7000)-.0030),.002),.003)};
  L.push(['paint',solid(g,{min:[.858,.776,.664],max:[1.180,.882,.708],h:.0021,err:.0001,lmax:.022,lip:1.2})]);for(const x of[.945,1.095])L.push(['zinc',K.flangeBolt(fr([x,.814,.6968],[1,.3,0],[0,0,-1]),.0068)]);
  for(const p of[B1,B2])L.push(['zincDark',K.turn([[0,-.012],[.0066,-.012],[.0066,.0030],[.0104,.0032],[.0104,.0058],[.0074,.0062],[.0068,.0088],[0,.0094]],22,fr([...p,.6968],[1,0,0],[0,0,-1]))]);
  L.push(['zincDark',K.turn([[0,-.006],[.0050,-.006],[.0050,.0050],[.0036,.0070],[.0060,.0120],[.0066,.0160],[.0050,.0200],[0,.0210]],18,fr([...G,zG+.016],[1,0,0],[0,0,-1]))],['dark',K.block(fr([G[0]+.010,G[1]-.018,zG+.020],[1,0,0],Y),[.030,.030,.004],.002)]);
  return both(L)}
// links and struts lie along local +x or +y from their own pivot; bay.js places them, one per side
function live(){const L=[];[[B1,H1,0],[B2,H2,.010]].forEach(([a,b,bow],k)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1]),m=[l*.5,bow],s1=seg2([0,0],m,.0092),s2=seg2(m,[l,0],.0092),f=(x,y,z)=>{const p=Math.min(s1(x,y),s2(x,y)),q=runi(runi(p,Math.hypot(x,y)-.0125,.012),Math.hypot(x-l,y)-.0125,.012);let d=rint(q,Math.abs(z)-.0026,.0016);const rib=rint(p+.0040,Math.max(.020-x,x-l+.020),.004);return runi(d,rint(rib,Math.abs(z)-.0040,.0014),.0024)};L.push(['paint',solid(f,{min:[-.016,-.018,-.006],max:[l+.016,.026,.006],h:.0009,err:.00003,lmax:.014}),{part:'link'+(k+1)}])});
  L.push(['ram',K.turn([[0,-.0085],[.0050,-.0080],[.0080,-.0040],[.0085,.0030],[.0078,.0100],[.0062,.0150],[.0062,.0180],[.0088,.0190],[.0098,.0215],[.0098,.1980],[.0092,.2010],[.0100,.2020],[.0100,.2110],[.0088,.2145],[.0045,.2150],[.0042,.2140]],28),{part:'ram'}]);
  const cy=(x,y,z)=>Math.hypot(x,z)-.0098;for(const s of[1,-1])L.push(['decal',K.drape(cy,[.0060*s,.185,s*.02],[0,-.125,0],[-.0120*s,0,0],[0,0,-s],2,7,.00015),{part:'ram',label:'strut'}]);
  L.push(['rod',K.turn([[.0040,.2300],[.0040,.0190],[.0060,.0180],[.0066,.0140],[.0080,.0085],[.0084,.0020],[.0076,-.0045],[.0046,-.0082],[0,-.0086]].reverse(),20),{part:'rod'}]);return L}
// ---- washer jets and their loom along the rear edge, +z side feeds both
function jets(){const{y:h}=shapes(),L=[],at=(x,z,d=.004)=>[x,h(x,z)-d,z];const P=[[1.088,.862,.6525],[1.050,.884,.6450],[.996,h(.996,.640)-.010,.640],...[[.955,.600],[.945,.540],[.955,.470],[.970,.400],[.985,.330],[.994,.250],[.998,.120],[.999,0],[.998,-.120],[.994,-.250],[.985,-.330]].map(p=>at(...p,.0060))];
  L.push(['loom',K.hose(P,.0044,{seg:10,step:.006,bead:l=>1+.06*Math.sin(l*1500)}),lid]);
  for(const s of[1,-1]){const F=fr(at(.978,s*.330,.006),[1,.05,0],D);L.push(['plastic',K.block(F,[.018,.0070,.012],.002),lid],['plastic',K.block(fr(toW(F,[-.020,.000,0]),F.x,F.y),[.010,.0045,.0060],.0012),lid])}
  for(const z of[.560,.430,.190,.060,-.060,-.190]){const x=z>.5?.947:z>.4?.963:.996,q=at(x,z,.0055);L.push(['plastic',K.block(fr(q,[1,0,0],D),[.0085,.0050,.0045],.0012),lid])}
  L.push(['white',K.block(fr(at(.962,.622,.012),[.3,0,1],D),[.0150,.0065,.0075],.0014),lid],['plasticG',K.block(fr(at(.944,.585,.010),[-.1,0,1],D),[.0180,.0060,.0070],.0014),lid]);return L}
export const lidParts={frame,strikers,hinges,live,jets};
