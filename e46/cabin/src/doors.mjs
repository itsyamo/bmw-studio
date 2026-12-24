// Door cards and the panels beside the rear seat. Built on the car's right, mirrored to the left.
import * as K from './kit.mjs';import {tuck} from './seat.mjs';import {strap} from './rear.mjs';import {plate,shift,grow,dense} from './bits.mjs';import {wide} from './skin.mjs';
const {sin,cos,PI,abs,hypot,min,max,exp,smin,smax,sst,lerp,clamp,mono,rad,frame,rr2,poly,line,bake2,curve,solid,thin,move,join,lathe,raise,stitch,rrect,mul,add,sub,nrm,crs,rod}=K;
// lines along the door: top of the leather, bottom of the leather
export const Up=mono([[-1.60,.800],[-1.10,.800],[-.62,.784],[-.35,.795],[-.15,.803],[0,.807],[.14,.803],[.24,.788],[.33,.753],[.40,.702],[.46,.640],[.62,.50]]),Lo=mono([[-1.6,.462],[-.62,.462],[-.40,.472],[-.20,.488],[-.14,.471],[-.05,.464],[.10,.472],[.40,.505],[.62,.520]]);
const Zy=mono([[.20,.705],[.28,.694],[.40,.692],[.50,.703],[.60,.714],[.70,.717],[.80,.713],[.87,.709],[.905,.7150],[.93,.7300]]);
const arm=mono([[-1.4,.074],[-.05,.074],[.05,.066],[.12,.046],[.19,.018],[.25,0]]);
const Z0=(x,y)=>{const a=arm(x),t=y>.628?sst(.6330,.6255,y):lerp(1,0,sst(.605,.505,y)**.85);return Zy(y)-a*t-.012*sst(.40,.62,x)*sst(.66,.80,y)};
const Zb=bake2(Z0,[-.72,.68],[.18,.96],.0040),Zin=(x,y)=>Zb(x,y);
const Zu=(x,y)=>Zin(x,y)-.0125*sst(-.002,.020,y-Up(x))-.004,Zl=(x,y)=>Zin(x,y)-.016-.026*sst(.430,.405,y)*sst(.40,.32,x)*sst(-.47,-.40,x)*sst(.24,.30,y);
const X0=-.624,X1=.560;
const ends=(x)=>max(X0-x,x-X1),shut=(x,y,z)=>z-wide(y,x)+.015; // nothing may show through the bodywork
const CUP=[.178,.861],TW=[.318,.863],cup=rr2(.128,.0400,.0185),tw=rr2(.128,.0430,.0200);
const upper=(x,y,z)=>{const q=Up(x)-y+.0012;let d=smax((Zu(x,y)-z)*.95,q*.9,.010);d=smax(smax(d,max(ends(x),shut(x,y,z)),.006),smax(y-.9165,-(z-.700),.001),.014);
  if(d<.03&&y>.82){const c=cup(x-CUP[0]+.25*(y-CUP[1]),y-CUP[1]);d=smax(d,-smax(c,z-Zu(x,y)-.024,.010),.0035);const t=tw(x-TW[0],y-TW[1]);d+=.0016*exp(-((abs(t)/.0010)**2))}return d};
const CON=curve([[-.66,.7660],[-.40,.7725],[-.15,.7760],[.02,.7740],[.085,.7600],[.098,.7350],[.078,.7000],[.050,.6640],[.035,.6400]],8),con=line(CON);
const insert=(x,y,z)=>{let d=smax((Zin(x,y)-z)*.92,smax(y-Up(x)-.010,Lo(x)-.010-y,.002),.004);d=smax(d,max(ends(x)+.0005,shut(x,y,z)),.004);if(abs(d)<.012){d+=tuck(con(x,y),.0022,.0016);d+=.0003*sin(x*170+3*sin(y*43))*sin(y*140)}return d};
const SP=[.452,.585],spk=(x,y)=>hypot(x-SP[0],y-SP[1]);
const lower=(x,y,z)=>{let d=smax((Zl(x,y)-z)*.9,(y-Lo(x)+.0012)*.95,.009);d=smax(smax(d,max(ends(x),shut(x,y,z)),.006),.236-y,.012);
  // map pocket: a slot behind the lip
  const s=smax(smax(abs(y-.4215)-.0085,abs(x+.04)-.325,.008),z-Zl(x,y)-.055,.01);d=smax(d,-s,.004);return d};
const speaker=(x,y,z)=>{const r=spk(x,y),t=Zin(x,min(y,.60))-.020;return smax(smax(r-.0800,(t+.010*(r/.08)**2-z),.012),-(smax(abs(r-.0660)-.0009,z-t-.012,.0005)),.001)};
// aluminium-look pull: springs from the leather at the front, sweeps down and becomes the edge of the armrest
const HP=curve([[.2900,.7680,.7160],[.2840,.7560,.6930],[.2660,.7300,.6750],[.2350,.6950,.6600],[.1900,.6620,.6480],[.1300,.6380,.6410],[.0500,.6240,.6385],[-.0800,.6165,.6370],[-.2500,.6130,.6370],[-.4200,.6120,.6375],[-.5600,.6120,.6400]],9);
const pull=()=>rod(HP,(t,a)=>{const k=sst(0,.06,t)*sst(1.0,.97,t),c=cos(a),s=sin(a),p=.80,A=lerp(.007,lerp(.0165,.0125,sst(.35,.8,t)),k),B=lerp(.006,.0085,k);return[Math.sign(c)*abs(c)**p*B,Math.sign(s)*abs(s)**p*A]},{n:22,up:[0,0,1]});
// small triangle that carries the mirror
const sail=()=>{const P=[[.5950,.9010,.7480],[.4350,.9040,.7450],[.4350,.9980,.6990]];const n=nrm(crs(sub(P[1],P[0]),sub(P[2],P[0]))),w=n[2]>0?mul(n,-1):n,u=nrm(sub(P[1],P[0])),F=frame(P[0],u,crs(w,u),w);const Q=P.map(p=>{const q=F.to(...p);return[q[0],q[1]]});return raise(dense(K.rpoly(Q.map(p=>[...p,.010])),.012),[[0,-.010],[0,.0036],[-.0010,.0052],[-.0030,.0060]],F,{deg:50,fill:4})};
// ---- beside the rear seat: narrows inward over the wheel arch
const wellK=x=>sst(-.80,-.985,x),Zq=bake2((x,y)=>{const a=wellK(x),s=sst(.7280,.7080,y);return min(lerp(Zy(y)-.006,.5620,s*a)-.028*sst(.700,.640,y)*(1-a)*sst(.52,.62,y),wide(y,x)-.026)},[-1.66,-.58],[.18,1.0],.005);
const qx0=-1.62,qx1=-.632,qe=(x,y,z)=>max(qx0-x,x-qx1,shut(x,y,z),-max(.596-z,x+.955,y-.705));
const Uq=mono([[-1.6,.806],[-1.0,.806],[-.63,.788]]);
const qUp=(x,y,z)=>{let d=smax((Zq(x,y)-.0125*sst(-.002,.018,y-Uq(x))-z)*.9,Uq(x)-y+.0012,.010);d=smax(smax(d,qe(x,y,z),.006),smax(y-lerp(.9215,.9560,sst(-.66,-.80,x)),.690-z,.001),.014);return d};
const QL=line(curve([[-.66,.765],[-.80,.7700],[-.93,.7650],[-.985,.745]],8));
const qIn=(x,y,z)=>{let d=smax((Zq(x,y)-z)*.8,smax(y-Uq(x)-.01,.470-y,.002),.004);d=smax(d,qe(x,y,z)+.0005,.004);if(abs(d)<.012)d+=tuck(QL(x,y),.0020,.0014)+.0003*sin(x*170+3*sin(y*43))*sin(y*140);return d};
const qLo=(x,y,z)=>{let d=smax((Zq(x,y)-.014-z)*.8,y-.4788,.009);d=smax(smax(d,qe(x,y,z),.006),.236-y,.012);return d};
const tris=(f,n)=>f;
export const tasks={
  upper:q=>[['pad',thin(solid(upper,[X0-.01,.62,.62],[X1+.01,.925,.775],.0022*q),.00018*q),{mir:1}],['mesh',thin(solid((x,y,z)=>{const t=tw(x-TW[0],y-TW[1])+.0022;return smax(t,(Zu(x,y)-.0008+.0006-z),.001)},[TW[0]-.07,TW[1]-.025,.67],[TW[0]+.07,TW[1]+.025,.72],.0022),.0002),{mir:1}],
    ['chr',(()=>{const P=curve([[.2160,.8580],[.2050,.8570],[.1800,.8555],[.1520,.8545],[.1290,.8545],[.1190,.8560]],6).map(([x,y],i,a)=>[x,y,Zu(x,y)-.0035-.0040*sin(i/(a.length-1)*PI)]);return rod(P,(t,a)=>{const k=sst(0,.12,t)*sst(1,.93,t),w=lerp(.0045,lerp(.0060,.0092,sst(.5,.95,t)),k);return[cos(a)*.0034,sin(a)*w]},{n:16,up:[0,0,1]})})(),{mir:1}],['blk',thin(solid((x,y,z)=>smax(cup(x-CUP[0]+.25*(y-CUP[1]),y-CUP[1])+.004,Zu(x,y)+.0195-z,.004),[CUP[0]-.075,CUP[1]-.03,.68],[CUP[0]+.075,CUP[1]+.03,.76],.0024),.0002),{mir:1}],['hard',sail(),{mir:1}]],
  insert:q=>[['door',thin(solid(insert,[X0-.01,.44,.60],[X1+.01,.83,.775],.0023*q,{L:3.6}),.00020*q),{mir:1}],['thS',(()=>{const o=CON.slice(4,-3).map((p,i,a)=>{const b=a[min(a.length-1,i+1)],c=a[max(0,i-1)],l=hypot(b[0]-c[0],b[1]-c[1])||1,x=p[0]-(b[1]-c[1])/l*.0034,y=p[1]+(b[0]-c[0])/l*.0034;return[x,y,Zin(x,y)-.002]}),[a,n]=K.drape(insert,o,16);return stitch(a,n,{len:.0036,gap:.0016,w:.0005,h:.0004})})(),{mir:1}],['titan',pull(),{mir:1}]],
  lower:q=>[['pad',thin(solid(lower,[X0-.01,.225,.60],[X1+.01,.53,.775],.0024*q),.00020*q),{mir:1}],['mesh',thin(solid((x,y,z)=>smax(speaker(x,y,z),spk(x,y)-.0655,.0005),[SP[0]-.085,SP[1]-.085,.655],[SP[0]+.085,SP[1]+.085,.735],.0024),.0002),{mir:1}],['hard',thin(solid((x,y,z)=>smax(speaker(x,y,z),.0668-spk(x,y),.0005),[SP[0]-.085,SP[1]-.085,.655],[SP[0]+.085,SP[1]+.085,.735],.0022),.0002),{mir:1}]],
  quarter:q=>[['pad',thin(solid(qUp,[qx0-.01,.76,.55],[qx1+.01,.97,.775],.0028*q),.00022*q),{mir:1}],['door',thin(solid(qIn,[qx0-.01,.44,.54],[qx1+.01,.83,.775],.0028*q),.00022*q),{mir:1}],['pad',thin(solid(qLo,[-1.10,.225,.53],[qx1+.01,.49,.775],.0028*q),.00022*q),{mir:1}],
    // front belt: out of the slot in the pillar, down to its latch, and on to the sill
    ...(()=>{const A=[-.668,1.095,.640],P=curve([[-.688,1.106,.654],[-.674,1.100,.638],[-.662,1.060,.640],[-.655,.960,.667],[-.652,.860,.684],[-.650,.70,.690],[-.648,.52,.690],[-.646,.36,.690],[-.640,.27,.694]],8),N=P.map(()=>nrm([.30,0,-.95]));const L=frame([-.6505,.735,.6865],nrm([.95,0,.30]),[0,1,0],nrm([.30,0,-.95])),H=frame([-.674,1.118,.6390],nrm([.95,0,.30]),nrm([.1,1,-.35]));const HF=frame(H.o,H.u,H.v,nrm(crs(H.u,H.v)));const flip=HF.w[2]>0?frame(H.o,mul(H.u,-1),H.v,mul(HF.w,-1)):HF;return[['web',strap(P,N),{mir:1}],['hard',raise(rrect(.058,.050,.009,4),[[0,-.004],[0,.0055],[-.001,.0070],[-.0025,.0075]],L,{deg:50,base:true}),{mir:1}],['chr',raise(rrect(.030,.034,.004,3,0,-.0360),[[0,-.0012],[0,.0012],[-.0004,.0016]],L,{deg:50,base:true}),{mir:1}],['hard',raise(rrect(.060,.034,.013,5),[[0,-.016],[0,.0060],[-.0015,.0085],[-.0040,.0095]],flip,{deg:55,fill:3}),{mir:1}]]})()],
};
