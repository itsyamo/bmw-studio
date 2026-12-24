// Dashboard, centre stack and console body: one moulding, as in the car, with separate trim strips and panels let into it.
import * as K from './kit.mjs';import {glassX} from './skin.mjs';
const {max,smin,smax,sst,clamp,mono,abs,rad,facing,frame,rr2,ext,poly,rpoly,bake2,hypot}=K;
// ---- where things sit
export const CL=facing([.520,.927,-.355],.24);                    // gauge cluster face
export const DRV=-.355,YAW=.087,ZC=-.012;                         // driver line; the stack leans 5 degrees to the driver
// cluster window outline: flat bottom, arched top
const half=[[0,-.0752],[.122,-.0752],[.150,-.069],[.168,-.049],[.1725,-.024],[.166,.006],[.146,.033],[.112,.056],[.066,.0705],[0,.0752]];
export const CLO=K.curve([...half.slice(1,-1).map(p=>p),half[9],...half.slice(1,-1).reverse().map(p=>[-p[0],p[1]]),half[0]],8,true);
export const clo=bake2(poly(CLO),[-.30,.30],[-.20,.22],.003);
// ---- the moulding
const topX=mono([[.30,.930],[.44,.944],[.50,.9485],[.58,.9495],[.68,.943],[.78,.931],[.90,.912]]);
const faceP=mono([[.48,.66],[.522,.615],[.545,.548],[.60,.520],[.655,.502],[.670,.482],[.70,.468],[.74,.4585],[.79,.4625],[.82,.468],[.86,.476],[.90,.488],[.95,.505],[1.0,.51]]);
const faceD=mono([[.48,.67],[.54,.605],[.60,.560],[.68,.505],[.74,.474],[.79,.465],[.86,.474],[.92,.490],[1.0,.502]]);
const planX=mono([[0,0],[.12,0],[.30,.014],[.46,.024],[.58,.018],[.68,-.004],[.80,-.050]]);
export const S=mono([[.44,.160],[.50,.235],[.545,.305],[.60,.362],[.655,.398],[.70,.418],[.76,.432],[.81,.4405],[.86,.447],[.90,.452],[.95,.462],[1,.470]]);
const W=mono([[.44,.110],[.52,.112],[.60,.116],[.66,.124],[.72,.136],[.78,.149],[.86,.154],[.95,.158]]);
export const conY=mono([[-.58,.395],[-.52,.432],[-.30,.450],[-.16,.4535],[-.06,.461],[.02,.476],[.12,.497],[.22,.519],[.32,.545]]),conW=mono([[-.58,.080],[-.3,.092],[-.06,.099],[.10,.104],[.30,.110]]);
const faceB=bake2((y,z)=>K.lerp(faceD(y),faceP(y),sst(-.10,.10,z))+planX(abs(z)),[.44,1.06],[-.80,.80],.006);
const topB=bake2((x,z)=>topX(x)-.016*sst(.48,.76,abs(z)),[.10,.94],[-.80,.80],.008);
const sB=bake2((y,q)=>S(y),[.42,1.06],[-.1,.1],.005),wB=bake2((y,q)=>W(y),[.42,1.06],[-.1,.1],.005),cY=bake2((x,q)=>conY(x),[-.62,.42],[-.1,.1],.006),cW=bake2((x,q)=>conW(x),[-.62,.42],[-.1,.1],.006);
// it stops short of the windscreen and disappears behind the door cards
const gx=bake2((x,z)=>glassX(z)-.006,[0,.1],[-.02,.82],.01),ends=mono([[.86,.738],[.885,.728],[.905,.712],[.93,.692],[.96,.665]]);
function body(x,y,z){ // before the cluster hood and any openings
  const top=(y-topB(x,z))*.97,face=(faceB(y,z)-x)*.86,m=smax(smax(face,.522-y,.03),x-.88,.01);
  const q=z-ZC,st=smax((sB(y,0)-q*YAW-x)*.80,(abs(q)-wB(y,0))*.98,.030);
  const co=smax(smax((y-cY(x,0))*.98,abs(z)-cW(x,0)-.05*(.48-y),.024),smax(-.565-x,x-.45,.01),.02);
  return smax(smin(smin(m,st,.062),co,.034),top,.052)}
export const bare=(x,y,z)=>smax(body(x,y,z),max((x-gx(0,abs(z)))*.75,abs(z)-ends(y)),.008);
const hoodCut=(v,w)=>(w-.066-.50*v)*.894;
export const hooded=(x,y,z)=>{const b=bare(x,y,z);if(abs(z-DRV)>.33||y<.70)return b;const[u,v,w]=CL.to(x,y,z),q=clo(u,v);if(q>.12)return b;const h=smax(smax(q-K.lerp(.012,.036,sst(-.075,.025,v)),hoodCut(v,w),.032),-w-.20,.02),cav=smax(q-.0015-.10*Math.max(w,0),-w-.012,.006);return smax(smin(b,h,.050),-cav,.008)};
// a panel frame seated on the moulding at height y, across z
export const on=(y,z,f=bare)=>{let x=.0;for(let k=0;k<400&&f(x,y,z)>0;k++)x+=Math.max(.0004,f(x,y,z)*.6);const e=.004,g=K.nrm([f(x+e,y,z)-f(x-e,y,z),f(x,y+e,z)-f(x,y-e,z),f(x,y,z+e)-f(x,y,z-e)]);const u=K.nrm(K.crs([0,1,0],g));return frame([x,y,z],u,K.crs(g,u),g)};
const front=(y,z)=>{let x=.0;for(let k=0;k<400;k++){const d=bare(x,y,z);if(d<1e-5)break;x+=Math.max(.0002,d*.8)}return x};
// a flat panel seated over a patch of the moulding: tilted to match it, and just proud of its highest point
const seat=(y,z,hy,hz,o=.0008)=>{const Q=[];for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++)Q.push([i*hy/2,j*hz/2]);const X=Q.map(([a,b])=>front(y+a,z+b)),n=Q.length,m=X.reduce((s,v)=>s+v,0)/n,ky=Q.reduce((s,q,i)=>s+q[0]*X[i],0)/Q.reduce((s,q)=>s+q[0]**2,0),kz=Q.reduce((s,q,i)=>s+q[1]*X[i],0)/Q.reduce((s,q)=>s+q[1]**2,0),w=K.nrm([-1,ky,kz]),u=K.nrm(K.crs([0,1,0],w)),up=Math.min(...Q.map((q,i)=>X[i]-m-ky*q[0]-kz*q[1]));return frame([m+up-o,y,z],u,K.crs(w,u),w)};
const stackF=(y,dy,o=0)=>{const F=facing([(S(y+dy)+S(y-dy))/2,y,ZC],Math.atan((S(y+dy)-S(y-dy))/(2*dy)),YAW);return frame(F.at(0,0,o),F.u,F.v,F.w)};
export const VC=stackF(.906,.03),RADIO=seat(.7645,ZC,.068,.112,.0012),CUBBY=stackF(.6590,.024),SWITCH=stackF(.6135,.011),ASH=stackF(.5700,.024);
export const VL=on(.905,-.632),VR=on(.903,.655),LIGHT=seat(.8125,-.632,.036,.058,.0004);
const sl=.2;export const PLATE=frame([.090,.4925,0],[0,0,1],K.nrm([1,sl,0]));   // console trim plate, faces up
export const platO=rpoly([[-.094,-.120,.006],[.094,-.120,.006],[.0995,.196,.008],[-.0995,.196,.008]]);
// trim strips, drawn across the dash in (z,y)
const E3=[[-.736,-.3015,mono([[-.74,.790],[-.60,.784],[-.45,.781],[-.30,.781]]),mono([[-.74,.850],[-.60,.843],[-.45,.839],[-.30,.8375]])],[-.2985,.1270,mono([[-.30,.781],[-.20,.788],[-.12,.803],[.13,.803]]),mono([[-.30,.8375],[-.205,.841],[-.165,.852],[-.125,.861],[.13,.861]])],[.1300,.736,mono([[.13,.803],[.30,.803],[.52,.808],[.74,.822]]),mono([[.13,.861],[.30,.861],[.52,.867],[.74,.882]])]];
const SA=E3.map(([a,b,l,u])=>{const P=[];for(let i=0;i<=40;i++){const z=a+(b-a)*i/40;P.push([z,l(z)])}for(let i=40;i>=0;i--){const z=a+(b-a)*i/40;P.push([z,u(z)])}return bake2(poly(P),[-.80,.80],[.74,.94],.002)}),strips=(z,y)=>Math.min(SA[0](z,y),SA[1](z,y),SA[2](z,y));
// a strip laid on the moulding: rounded over at every edge, following the surface underneath exactly
const strip=([a,b,l,u0])=>{let u=u0;const nt=a<-.5?[LIGHT.o[2],.0585,LIGHT.o[1],.0350]:a<0?[RADIO.o[2],.1165,RADIO.o[1],.0665]:null,N=Math.round((b-a)/.0065),cr=[[0,-.0035],[0,.0002],[.0003,.0009],[.0010,.0014]],V=8,m=N+7,k=V+7,lay=(z,y)=>{let x=.36;for(let i=0;i<60;i++){const d=body(x,y,z);if(Math.abs(d)<2e-6)break;x+=d*.9}return x};const f=(i,j)=>{const I=Math.round(i*m),J=Math.round(j*k),ea=Math.min(I,m-I),eb=Math.min(J,k-J),pa=cr[Math.min(3,ea)],pb=cr[Math.min(3,eb)],z=I<=3?a+pa[0]:I>=m-3?b-pa[0]:a+.0010+(b-a-.0020)*(I-3)/(m-6),lo=l(z),hi=u(z),y=J<=3?lo+pb[0]:J>=k-3?hi-pb[0]:lo+.0010+(hi-lo-.0020)*(J-3)/(k-6),w=Math.min(pa[1],pb[1]),x=lay(z,y),e=.003,g=K.nrm([body(x+e,y,z)-body(x-e,y,z),body(x,y+e,z)-body(x,y-e,z),body(x,y,z+e)-body(x,y,z-e)]);return[x+g[0]*w,y+g[1]*w,z+g[2]*w]};const g=K.crease(K.sheet(m,k,f),50);if(!nt)return g;const q=rr2(nt[1]*2,nt[3]*2,.009),h=(x,y,z)=>q(z-nt[0],y-nt[2]);return clip(g,h)};
// cut a sheet along h=0 and keep the outside
const clip=(m,h)=>{const p=[...m.p],n=[...m.n],o=[],at=new Map(),H=k=>h(p[k*3],p[k*3+1],p[k*3+2]),mid=(a,b)=>{const k=a<b?a+'|'+b:b+'|'+a;let v=at.get(k);if(v===undefined){let lo=0,hi=1;const s=H(a)>0;for(let i=0;i<18;i++){const t=(lo+hi)/2,q=[0,1,2].map(c=>p[a*3+c]+(p[b*3+c]-p[a*3+c])*t);(h(...q)>0)===s?lo=t:hi=t}v=p.length/3;for(let c=0;c<3;c++){p.push(p[a*3+c]+(p[b*3+c]-p[a*3+c])*lo);n.push(n[a*3+c]+(n[b*3+c]-n[a*3+c])*lo)}at.set(k,v)}return v};for(let k=0;k<m.i.length;k+=3){const v=[m.i[k],m.i[k+1],m.i[k+2]],s=v.map(q=>H(q)>0),c=s.filter(Boolean).length;if(c===3)o.push(...v);else if(c===1){const i=s.indexOf(true),a=v[i],b=v[(i+1)%3],d=v[(i+2)%3];o.push(a,mid(a,b),mid(a,d))}else if(c===2){const i=s.indexOf(false),a=v[i],b=v[(i+1)%3],d=v[(i+2)%3],e=mid(b,a),f=mid(d,a);o.push(b,d,f,b,f,e)}}return K.pack({p:new Float32Array(p),n:new Float32Array(n),i:new Uint32Array(o)})};
export const vent=[.252,.084,.011],ventS=[.128,.078,.013],ventR=[.106,.066,.013];
export const radioO=[.2380,.1400,.0105],cubO=[.1960,.0490,.005],swO=[.1980,.0230,.004],ashO=[.2000,.0500,.006],lightO=[.122,.076,.012];
const pocket=(F,[w,h,r],d)=>{const q=rr2(w,h,r),e=ext(q,-d,.06,.001),R=hypot(w,h)/2+.03;return(x,y,z)=>{const dx=x-F.o[0],dy=y-F.o[1],dz=z-F.o[2];if(dx*dx+dy*dy+dz*dz>R*R)return hypot(dx,dy,dz)-R+.02;const[u,v,n]=F.to(x,y,z);return e(u,v,n)}};
const P=[pocket(VC,vent,.05),pocket(VL,ventS,.05),pocket(VR,ventR,.05),pocket(RADIO,radioO,.012),pocket(CUBBY,cubO,.006),pocket(SWITCH,swO,.006),pocket(ASH,ashO,.006),pocket(LIGHT,lightO,.008)];
const plq=poly(platO),conCut=(()=>{const tray=rr2(.076,.170,.020);return(x,y,z)=>{if(y<.40||x>.26||x<-.30)return 1;const[u,v,w]=PLATE.to(x,y,z);const a=smax(plq(u,v)-.0008,-w-.003,.001);const t=smax(tray(z+.040,x+.140),.432-y,.012);return Math.min(a,t)}})();
// the passenger airbag door shows as a fine seam
let seam=null;const seamF=()=>{if(seam)return seam;const pts=[];for(let y=.866;y<.915;y+=.006)pts.push([.40,y,.172]);const L=[];for(const p of pts){const F=on(p[1],p[2]);L.push(F.o)}const top=K.curve([[.530,.172],[.585,.180],[.612,.215],[.622,.32],[.620,.46],[.604,.556],[.570,.584],[.535,.586]],10).map(([x,z])=>[x,topB(x,z)-.002,z]);const r=[];for(let y=.925;y>.944-.075;y-=.006)r.push(on(y,.586).o);const all=K.resample([...L,...top,...r],150),[Q]=K.drape(bare,all,14);const segs=[];for(let i=0;i<Q.length-1;i++){const a=Q[i],d=K.sub(Q[i+1],a);segs.push([...a,...d,1/K.dot(d,d)])}
  return seam=(x,y,z)=>{if(z<.14||z>.62||y<.84)return 1;let m=1;for(const s of segs){const px=x-s[0],py=y-s[1],pz=z-s[2],t=clamp((px*s[3]+py*s[4]+pz*s[5])*s[6]),a=px-s[3]*t,b=py-s[4]*t,c=pz-s[5]*t,q=a*a+b*b+c*c;if(q<m)m=q}return Math.sqrt(m)}};
const glove=bake2(poly(rpoly([[.150,.540,.02],[.150,.652,.012],[.62,.652,.012],[.62,.545,.03]])),[.1,.70],[.48,.70],.003);
export function dash(x,y,z){let d=hooded(x,y,z);if(d>.03)return d;
  if(y>.76&&y<.90&&x>.36){const b=bare(x,y,z);d=smax(d,-smax(strips(z,y)-.0011,-b-.0045,.001),.0012)}
  for(const p of P)d=smax(d,-p(x,y,z),.0022);d=smax(d,-conCut(x,y,z),.0022);
  if(d<.02&&z>.1){if(y>.84){d=smax(d,-(seamF()(x,y,z)-.0015),.0016)}else if(y<.67&&x>.44)d=smax(d,-(abs(glove(z,y))-.0014),.0016)}
  // defroster outlet along the glass
  if(x>.70&&y>.90){const a=abs(x-.772+.17*z*z)-.0085,b=abs(z)-.50;d=smax(d,-smax(smax(a,b,.006),.912-y,.003),.004)}
  return d}
export const tasks={
  dash:q=>[['pad',K.thin(K.solid(dash,[-.60,.385,-.80],[.90,1.10,.80],.0019*q,{L:1.35}),.00020*q)]],
  trims:()=>E3.map(e=>['titan',strip(e)]),
};
