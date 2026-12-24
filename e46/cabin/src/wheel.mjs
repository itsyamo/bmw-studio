// M three-spoke steering wheel, column, stalks and ignition
import * as K from './kit.mjs';import {cell} from './atlas.mjs';import {key,plate,shift,grow} from './bits.mjs';
const {sin,cos,PI,abs,hypot,rad,exp,min,max,smin,smax,sst,clamp,facing,frame,rpoly,rr2,poly,bake2,solid,thin,move,join,lathe,rod,flat,raise,stitch}=K;
export const HUB=facing([.240,.876,-.355],rad(25));
const R0=.1722,TH=a=>{let d=a;while(d>PI)d-=2*PI;while(d<-PI)d+=2*PI;return d},bump=(a,c,w)=>exp(-((TH(a-c)/w)**2));
const inner=a=>.0160+.0085*(bump(a,rad(24),.115)+bump(a,rad(156),.115))+.0035*(bump(a,rad(-9),.12)+bump(a,rad(189),.12))-.0012*(bump(a,rad(48),.16)+bump(a,rad(132),.16));
const fore=a=>.0148+.0012*(bump(a,rad(25),.16)+bump(a,rad(155),.16));
const SEAM=[57,123,231,309].map(rad);
const rim=(u,v,w)=>{const r=hypot(u,v),a=Math.atan2(v,u),s=r-R0,A=s<0?inner(a):.0158,B=fore(a),x=s/A,y=w/B,q=hypot(x,y),g=hypot(x/A,y/B)||1;let d=q<1e-6?-.01:q*(q-1)/g;d=max(d,-.012);if(d<.004)for(const t of SEAM){const e=abs(TH(a-t))*r;if(e<.004)d+=.0009*exp(-((e/.0007)**2))}
  // the leather is drawn together along the inside, where it is sewn
  if(d<.004&&s<0){const e=abs(w-.0015);if(e<.004&&r<R0-.010)d+=.0007*exp(-((e/.0009)**2))}return d};
const H=[[0,.0640],[.048,.0615],[.085,.0560],[.124,.0470],[.142,.0330],[.1530,.0150],[.1530,-.0060],[.128,-.0145],[.102,-.0265],[.076,-.0520],[.057,-.0850],[.0485,-.1150],[.0470,-.1600]],OUT=K.curve([...H,...H.slice(1).reverse().map(p=>[-p[0],p[1]])],6,true),out=bake2(poly(OUT),[-.19,.19],[-.19,.10],.002);
const top=(u,v)=>-.0035-.004*sst(-.050,-.135,v)+.0055*sst(.135,.158,hypot(u,v))*sst(.0,.06,abs(u)-.05);
const PADC=-.0040,PR=.0785;
const cover=(u,v,w)=>{const q=out(u,v);let d=smax(smax(q,(w-top(u,v))*.98,.010),-w-.034,.012);const r=hypot(u,v-PADC);
  d=smax(d,-(max(r-PR-.0016,-w-.018)),.0015);              // well for the horn pad
  const g=abs(v-.0068);if(abs(u)>.075)d=smax(d,-(smax(g-.0006,-w-.0060,.0004)),.0012); // joint below the key panels
  return d};
const pad=(u,v,w)=>{const y=v-PADC,r=hypot(u,y),q=clamp(r/PR);const t=.0075+.0085*(1-q*q)-.0050*(1-sst(.0270,.0350,hypot(u,v-.0025)));return smax(smax(r-PR,(w-t)*.98,.011),-w-.016,.002)};
const keys=()=>{const L=[],F=frame(HUB.at(0,0,-.0036),HUB.u,HUB.v,HUB.w),qd=(c,a,b,w,h,n,s)=>{const A=[cos(a)*w/2,sin(a)*w/2],B=[cos(b)*h/2,sin(b)*h/2];let P=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>[c[0]+A[0]*i+B[0]*j,c[1]+A[1]*i+B[1]*j,.0016]);const o=grow(rpoly(P,.0016,3),0);L.push(...key(F,c[0],c[1],w,h,n,{P:o,up:.0024,gap:.0008}))};
  const a=rad(11),b=rad(56);qd([-.1055,.0412],a,b,.0140,.0118,'w1');qd([-.1130,.0302],a,b,.0140,.0118,'w2');qd([-.1205,.0192],a,b,.0140,.0118,'w3');qd([-.0868,.0455],a,b,.0140,.0100,'w4');qd([-.0930,.0360],a,b,.0140,.0100,'w5');qd([-.0992,.0265],a,b,.0140,.0100,'w6');qd([-.1054,.0170],a,b,.0140,.0100,'w7');
  const e=rad(-11),f=rad(116);qd([.0935,.0375],e,f,.0140,.0165,'w8');qd([.1015,.0185],e,f,.0140,.0195,'w9');qd([.1120,.0365],e,f,.0130,.0108,'wa');qd([.1168,.0255],e,f,.0130,.0108,'wb');qd([.1216,.0145],e,f,.0130,.0108,'wc');return L};
const thread=()=>{const L={thB:[],thR:[],thL:[]},n=300;for(const[k,t,o]of[['thB',.62,-.0002],['thR',-.62,.0002]]){const P=[],N=[];for(let i=0;i<=n;i++){const a=i/n*2*PI,A=inner(a),r=R0-A-.0001,c=cos(a),s=sin(a);P.push([r*c,r*s,.0015+o]);N.push([-c,-s,.02])}
    const S=stitch(P,N,{len:.0056,gap:-.0006,w:.00055,h:.00075,tilt:t,lift:.0002});L[k].push(K.keep(S,(u,v)=>{const a=Math.atan2(v,u);return!(abs(TH(a-rad(2)))<.17||abs(TH(a-rad(178)))<.17||abs(TH(a+PI/2))<.31)}))}
  return[['thB',move(join(L.thB),HUB)],['thR',move(join(L.thR),HUB)]]};
const col=frame(HUB.at(0,-.004,0),HUB.u,HUB.v,HUB.w);
const shroud=(u,v,w)=>{const t=sst(-.05,-.20,w),q=K.rbox(.0520+.006*t,.0440+.004*t,.100,.017)(u,v+.004*t,w+.145);return smax(q,-(abs(v-.006)-.0005),.0008)};
const stalk=(s)=>{const P=[],n=16;for(let i=0;i<=n;i++){const t=i/n;P.push(col.at(s*(.040+.1130*t),.0120+.0060*t+.002*sin(t*PI),-.0640+.0140*t*t))}return rod(P,(t,a)=>{const k=sst(.30,.62,t),e=t>.985?.90:1,A=(.0060+.0070*k)*e,B=(.0048+.0016*k)*e,c=cos(a),d=sin(a),p=.72;return[Math.sign(c)*abs(c)**p*B,Math.sign(d)*abs(d)**p*A]},{n:20,up:[0,0,1]})};
const tag=(s,n)=>{const c=col.at(s*.1290,.0175,-.0508),d=K.nrm(K.sub(col.at(s*.153,.0180,-.050),col.at(s*.106,.0170,-.0545))),u=s>0?d:K.mul(d,-1),w=K.nrm(K.sub(HUB.w,K.mul(u,K.dot(HUB.w,u)))),v=K.crs(w,u);return['leg',flat(K.rrect(.030,.0080,.001,2),frame(K.add(c,K.mul(w,.0064-.0052)),u,v,w),0,cell(n))]};
export const tasks={
  rim:q=>[['rim',move(thin(solid(rim,[-.196,-.196,-.020],[.196,.196,.020],.00125*q,{L:1.5}),.00009*q),HUB)],...thread()],
  hub:q=>[['hard',move(thin(solid(cover,[-.165,-.172,-.040],[.165,.072,.014],.00115*q),.00010*q),HUB)],['pad',move(thin(solid(pad,[-.082,-.088,-.02],[.082,.080,.020],.0012*q),.00010*q),HUB)],...keys(),
    ['blk',lathe([[.0262,.0080],[.0262,.0118],[.0252,.0126]],shift(HUB,0,.0025),44)],['chr',lathe([[.0254,.0118],[.0252,.0130],[.0243,.0137],[.0236,.0134]],shift(HUB,0,.0025),44)],['bmw',raise(K.circ(.0238,40,0,.0025),[[0,.0128],[-.0008,.0135]],HUB,{fill:4,deg:60,uv:(x,y)=>[.5+x/.0476,.5+(y-.0025)/.0476]})],
    ...(()=>{const F=shift(HUB,0,-.1385,top(0,-.1385));return[['chr',plate(K.rrect(.0222,.0104,.0016,3),F,-.001,.0010,.0004)],['leg',flat(K.rrect(.0208,.0092,.0010,3),F,.00108,cell('wm',0,0,.0208,.0092))]]})()],
  column:q=>[['hard',move(thin(solid(shroud,[-.062,-.060,-.250],[.062,.052,-.040],.0018*q),.00014*q),col)],['hard',join([stalk(-1),stalk(1)])],tag(-1,'hib'),tag(1,'wip'),
    ...(()=>{const F=frame(col.at(.057,-.018,-.115),K.nrm(K.add(K.mul(HUB.w,-.55),K.mul(HUB.u,.0))),HUB.v,K.nrm(K.add(HUB.u,K.mul(HUB.w,.62)))),G=frame(F.o,K.nrm(K.crs(HUB.v,F.w)),HUB.v,F.w);return[['hard',lathe([[.0185,-.03],[.0185,.004],[.0170,.0060],[.0140,.0062]],G,32)],['chr',lathe([[.0140,.0062],[.0138,.0074],[.0125,.0078],[.0118,.0060],[0,.0058]],G,32)],['blk',plate(rpoly([[-.0032,-.0115,.002],[.0032,-.0115,.002],[.0032,.0115,.002],[-.0032,.0115,.002]]),G,.004,.0400,.0012)],['chr',flat(K.rrect(.0030,.0090,.0005,2),G,.0402)]]})()],
};
