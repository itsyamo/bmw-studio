// Centre console: trim plate, shift lever and boot, window switches, hazard keys, handbrake, armrest
import * as K from './kit.mjs';import * as D from './dash.mjs';import {cell} from './atlas.mjs';import {key,plate,shift,grow,dense as bitDense} from './bits.mjs';
const {sin,cos,PI,abs,hypot,min,max,exp,smin,smax,sst,lerp,clamp,frame,rpoly,rr2,poly,bake2,ext,solid,thin,move,join,sheet,lathe,rod,flat,raise,stitch,rrect,mul,add,nrm,crs}=K,{PLATE:P,platO}=D;
// ---- boot: a stitched hem on the plate, then leather gathered up the lever
const HEM=rpoly([[-.0510,-.0540,.018],[.0510,-.0540,.018],[.0560,.0900,.020],[-.0560,.0900,.020]],.02,10),CV=.0190,hd=poly(HEM);
const lev=nrm([-.10,1,-.02]),B0=[.128,.5025,0],NECK=add(B0,mul(lev,.082)),KN=add(B0,mul(lev,.136));
const onRay=(a)=>{let r=.02;const c=cos(a),s=sin(a);for(let k=0;k<30;k++){const d=hd(c*r,s*r+CV);if(abs(d)<1e-6)break;r-=d}return r};
const RAY=Array.from({length:97},(_,i)=>onRay(i/96*2*PI)),rayAt=t=>{const q=((t%1)+1)%1*96,i=q|0;return lerp(RAY[i],RAY[i+1],q-i)};
const boot=()=>{const nr=P.to(...NECK),m=104,n=30,f=(i,j)=>{const a=i*2*PI,r0=rayAt(i)-.0135,c=cos(a),s=sin(a);const h=j<.08?0:(j-.08)/.92,H=lerp(.0024,nr[2],h**.92),k=1-h,z=k**1.55; // slack near the bottom, tight at the top
    const fold=(.0050*sin(a*5+h*5.2+.6)+.0032*sin(a*9-h*7+1.9)+.0022*sin(a*3+h*13))*sst(.02,.35,h)*sst(1.02,.72,h)*(1-.35*abs(c)),buck=.0024*sin(h*24+2.2*sin(a*2+.8))*sst(.22,.5,h)*sst(1.0,.78,h);
    const r=lerp(.0158,r0,z)+fold+buck,cx=lerp(nr[0],0,z),cy=lerp(nr[1],CV,z);return P.at(cx+c*r,cy+s*r,H+(j<.08?-.0012+.0012*j/.08:0))};
  return sheet(m,n,f,{cu:true})};
const hem=()=>raise(HEM,[[0,.0002],[0,.0016],[-.0006,.0025],[-.0018,.0029],[-.0055,.0028],[-.0064,.0020],[-.0073,.0028],[-.0135,.0027]],P,{deg:60});
// the trim plate: rings from its rim in to the boot, so light has points to follow
const face=()=>{const pr=[[0,-.003],[0,.0005],[.00027,.0011],[.0009,.0014]],R=pr.map(([s])=>bitDense(grow(platO,-.0006-s),.009)),n=R[0].length,k=13,q=R[3].map(p=>{const a=Math.atan2(p[1]-CV,p[0]),r=rayAt(a/2/PI)-.0004;return[cos(a)*r,sin(a)*r+CV]});return K.crease(K.sheet(n,3+k,(i,j)=>{const I=Math.round(i*n)%n,J=Math.round(j*(3+k));if(J<=3)return P.at(...R[J][I],pr[J][1]);const t=(J-3)/k;return P.at(lerp(R[3][I][0],q[I][0],t),lerp(R[3][I][1],q[I][1],t),.0014)},{cu:true}),50)};
const along=(Q,lift)=>{const O=[...Q,Q[0]].map(p=>P.at(p[0],p[1],lift)),N=O.map(()=>P.w);return[O,N]},dense=Q=>{const o=[];Q.forEach((a,i)=>{const b=Q[(i+1)%Q.length],l=hypot(a[0]-b[0],a[1]-b[1]),k=Math.max(1,Math.round(l/.004));for(let j=0;j<k;j++)o.push([a[0]+(b[0]-a[0])*j/k,a[1]+(b[1]-a[1])*j/k])});return o};
// ---- knob, leather with a gloss cap
const KF=frame(KN,...(()=>{const w=nrm([-.50,.86,-.10]),u=nrm(crs([1,.45,0],w)),v=crs(w,u);return[mul(u,1),v,w]})());
const kd=(x,y,z)=>{const[u,v,w]=KF.to(x,y,z);const e=hypot(u/.0232,v/.0250,(w+.004)/.0245),g=hypot(u/.0232**2,v/.0250**2,(w+.004)/.0245**2)||1,b=e<1e-5?-.02:e*(e-1)/g;const t=K.caps(KN,add(B0,mul(lev,.070)),.0165,.0128)(x,y,z);let d=smin(b,t,.020);
  d=smax(d,w-.0132,.004);d=smax(d,-(max(hypot(u,v)-.0186,.0120-w)),.0008);if(abs(d)<.004){const s=abs(z-(KN[2]+ (y-KN[1])*lev[2]));if(s<.004&&x<KN[0]+.03)d+=.0007*exp(-((s/.0006)**2))}return d};
// ---- armrest: top cushion with a scoop that clears the handbrake
const ARM=K.curve([[.074,-.300],[.0745,-.210],[.072,-.158],[.052,-.138],[.018,-.137],[-.010,-.148],[-.032,-.174],[-.050,-.200],[-.069,-.214],[-.076,-.238],[-.076,-.300],[-.074,-.405],[-.055,-.425],[0,-.428],[.055,-.425],[.074,-.405]],6,true),arm=bake2(poly(ARM),[-.12,.12],[-.46,-.07],.003);
const armTop=(x,z)=>.5935-.10*z*z*8-.05*(x+.26)**2*3;
const rest=(x,y,z)=>{const q=arm(z,x);let d=smax(smax(q,(y-armTop(x,z))*.97,.030),.5365-y,.012);if(abs(d)<.006){const s=abs(y-(armTop(x,z)-.0235));if(s<.005)d+=.0015*exp(-((s/.0009)**2));d-=.0006*exp(-(((s-.0045)/.003)**2))}return d};
const boxy=(x,y,z)=>{const q=rr2(.128,.215,.022)(z,x+.318);return smax(smax(q+(.5365-y)*.06,y-.5370,.004),.40-y,.004)};
// ---- handbrake
const HA=[-.300,.463,-.044],HB=[-.082,.512,-.046],hdv=nrm(K.sub(HB,HA)),HF=frame(HA,[0,0,1],nrm(crs(hdv,[0,0,1])),hdv),HL=hypot(...K.sub(HB,HA));
const grip=(x,y,z)=>{const[u,v,w]=HF.to(x,y,z),t=w/HL;const a=.0128-.0012*sst(.55,.75,t)+.0010*sst(.85,1,t),b=.0150+.0016*sin(clamp(t,.35,1)*PI*3.0)*sst(.4,.5,t);const q=hypot(u/a,v/b)-1;let d=q*min(a,b)*.9;d=smax(d,w-HL,.009);d=smax(d,.085-w,.002);if(abs(d)<.003){const s=abs(v+.0135);if(s<.003)d+=.0005*exp(-((s/.0006)**2))}return d};
const gaiter=()=>sheet(56,18,(i,j)=>{const a=i*2*PI,c=cos(a),s=sin(a),t=j,w=lerp(-.012,.118,t);const cz=lerp(-.040,-.045,t),r=lerp(1,0,t**.7),rx=lerp(.0130,.052,r),rz=lerp(.0145,.0300,r),f=(1+.09*sin(a*6+t*9)*sin(t*PI)+.07*sin(t*34+sin(a*2))*sin(t*PI));const p=HF.at(0,0,w),base=[lerp(-.235,p[0],sst(0,1,t)),lerp(.4495,p[1],t**.85),cz];const up=lerp(0,1,t);return add(base,add([c*rx*f*(1-.55*up),c*rx*f*.75*up,0],[0,0,s*rz*f]))},{cu:true,flip:true});
const HZ=frame([-.0780,.4690,.0385],[0,0,1],nrm([1,.16,0]));
const sw=(u,n)=>[['blk',raise(rrect(.0232,.0560,.0030,3,u,-.0400),[[0,-.001],[0,.0010],[-.0005,.0015],[-.0016,.0012]],P,{deg:50})],...[-.0270,-.0530].flatMap(v=>{const F=shift(P,u,v,.0012);const G=frame(F.at(0,0,0),F.u,nrm(add(F.v,mul(F.w,.16))),nrm(add(F.w,mul(F.v,-.16))));return key(G,0,0,.0178,.0225,n,{up:.0042,r:.0016,soft:.0009})})];
export const tasks={
  plate:()=>[['titan',face()],['lea',hem()],['lea',boot()],['thK',join([-.0040,-.0088].map(s=>stitch(...along(dense(grow(HEM,s)),.0029),{len:.0030,gap:.0013,w:.00045,h:.0004})))],...sw(-.0775,'win'),...sw(.0775,'wir')],
  knob:q=>[['lea',thin(solid(kd,[KN[0]-.05,KN[1]-.075,-.05],[KN[0]+.05,KN[1]+.04,.05],.0010*q),.00007*q)],['gls',lathe([[.0186,.0100],[.0186,.0128],[.0180,.0138],[.0174,.0141]],KF,44)],['cap',raise(K.circ(.0174,44),[[0,.0141],[-.0060,.0148],[-.0115,.0151]],KF,{fill:2,deg:70,uv:cell('kn',0,0,.0400,.0400)})],['chr',lathe([[.0192,.0104],[.0192,.0120],[.0187,.0124]],KF,44)]],
  brake:q=>[['lea',move(thin(solid((u,v,w)=>grip(...HF.at(u,v,w)),[-.02,-.024,.078],[.02,.024,HL+.006],.0011*q),.00008*q),HF)],['chr',lathe([[.0068,-.004],[.0068,.0040],[.0058,.0052],[0,.0056]],frame(HB,HF.u,HF.v,HF.w),24)],['lea',gaiter()]],
  rest:q=>[['lea',thin(solid(rest,[-.44,.525,-.085],[-.09,.605,.085],.0016*q),.00012*q)],['hard',thin(solid(boxy,[-.44,.395,-.08],[-.20,.545,.08],.0022*q),.00015*q)],['thK',(()=>{const Q=ARM.map(p=>[p[1],armTop(p[1],p[0])-.0190,p[0]]);const[a,n]=K.drape(rest,[...Q,Q[0]]);return stitch(a,n,{len:.0036,gap:.0016})})()],
    ['hard',plate(rrect(.0980,.0350,.0050),HZ,-.022,.0012,.0014)],...key(shift(HZ,-.0185,0,.0012),0,0,.0400,.0170,'haz',{up:.0026}),...key(shift(HZ,.0255,0,.0012),0,0,.0240,.0170,'loc',{up:.0026})],
};
