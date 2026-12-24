// Rear bench: two shaped places with a centre armrest panel, side bolsters over the wheel arches, low headrests, belts
import * as K from './kit.mjs';import {tuck,lines,sym} from './seat.mjs';import {shift} from './bits.mjs';
const {sin,cos,PI,abs,hypot,min,max,exp,smin,smax,sst,lerp,clamp,mono,rad,frame,rr2,poly,line,bake2,curve,solid,thin,move,join,lathe,raise,stitch,rrect,mul,add,sub,nrm,crs}=K;
export const RB=(()=>{const a=rad(25);return frame([-1.215,.415,0],[0,0,1],[-sin(a),cos(a),0],[cos(a),sin(a),0])})(); // u right, v up, w forward
const UC=.302,CW=.1050; // middle of each place, half width of the centre panel
const top=mono([[0,.585],[.20,.588],[.42,.580],[.52,.560],[.60,.52]]);
const F=bake2((u,v)=>{const a=abs(u),p=a-UC,b=mono([[-.05,.090],[.10,.092],[.22,.086],[.36,.074],[.60,.058]])(v);const side=.030*sst(.085,.185,p)*sst(.50,.30,v)+.020*sst(-.09,-.185,p)*sst(.46,.26,v),mid=a<CW+.02?.012*sst(CW+.012,CW-.006,a):0;return b+side*(a>CW?1:0)+mid-.006*cos(clamp(abs(p)/.17)*PI/2)*(a>CW?1:0)},[-.66,.66],[-.09,.66],.004);
const arch=curve([[-.186,.345],[-.158,.362],[-.120,.398],[-.070,.428],[0,.440],[.070,.428],[.120,.398],[.158,.362],[.195,.340]],7).map(([p,v])=>[p+UC,v]),low=[[CW,.098],[UC+.20,.098]],gapU=[[CW,-.09],[CW,.64]],mir=L=>L.flatMap(P=>[P,P.map(p=>[-p[0],p[1]])]);
const sb=lines(mir([arch,low]),[-.64,.64],[-.08,.64],.0026),sg=line(gapU),pan=lines([[[-CW,.500],[CW,.500]],[[-CW,.330],[CW,.330]]],[-.64,.64],[-.08,.64],.0026),out2=rr2(1.165,1.40,.085);
const back=(x,y,z)=>{const[u,v,w]=RB.to(x,y,z),a=abs(u);let d=smax(smax(out2(u,v-(top(a)-.70)),(w-F(u,v))*.93,.050),-w-.04,.01);if(abs(d)<.014&&w>.0){d+=tuck(sb(u,v))+tuck(abs(a-CW),.0045,.0065);if(a<CW)d+=tuck(pan(u,v),.0022,.0035);d+=.00035*sin(u*180+3*sin(v*41))*sin(v*145+2.4*sin(u*37))}return d*.95};
// cushion: plan (z, x)
const Ty=mono([[-1.30,.418],[-1.18,.424],[-1.02,.440],[-.90,.464],[-.83,.470],[-.78,.455]]);
const T=bake2((u,x)=>{const a=abs(u),p=a-UC;return Ty(x)+.026*sst(.110,.215,p)+(a<CW?.010:.006*sst(-.12,-.19,p))-.012*cos(clamp(abs(p)/.17)*PI/2)*(a>CW?1:0)*sst(-.80,-.92,x)},[-.66,.66],[-1.36,-.70],.004);
const cl=curve([[UC+.150,-1.30],[UC+.158,-1.10],[UC+.172,-.95],[UC+.200,-.86],[UC+.235,-.79]],8),cS=lines(mir([cl,[[CW,-1.40],[CW,-.70]]]),[-.64,.64],[-1.34,-.72],.0026),cP=lines(mir([[[CW,-.965],[UC+.170,-.965]],[[CW,-1.085],[UC+.158,-1.085]]]),[-.64,.64],[-1.34,-.72],.0026),cR=rr2(1.150,.56,.070);
const cush=(x,y,z)=>{const u=z;let d=smax(smax(cR(u,x+1.075),(y-T(u,x))*.95,.052),.285-y,.02);if(abs(d)<.014&&y>.31)d+=tuck(cS(u,x),.0040,.0030)+tuck(cP(u,x),.0024,.0012)+.00035*sin(u*170+3*sin(x*43))*sin(x*140+2.4*sin(u*39));return d*.95};
// upright bolster between the backrest and the side panel
const bol=(x,y,z)=>{const[u,v,w]=RB.to(x,y,z),a=abs(u);const o=rr2(.090,.60,.035)(a-.590,v-.255),f=w-(.125+.030*sst(.55,.10,v));let d=smax(smax(o,f*.95,.040),-w-.03,.01);if(abs(d)<.01&&w>.02)d+=tuck(abs(a-.590+.022),.0012,.0013);return max(d,-max(.596-abs(z),x+.955,y-.705))*.95}; // clear of the wheel arch
const HF=frame(RB.at(0,.628,.020),[0,0,1],nrm(add(RB.v,mul(RB.w,.10))),nrm(add(RB.w,mul(RB.v,-.10)))),hq=bake2(poly(curve(sym([[0,.050],[.070,.049],[.110,.036],[.124,.006],[.118,-.030],[.100,-.050],[0,-.052]]),8,true)),[-.16,.16],[-.09,.09],.003),hs=lines(mir([curve([[.090,.055],[.101,.02],[.103,-.01],[.094,-.055]],6)]),[-.16,.16],[-.09,.09]);
const head=(x,y,z)=>{const[u0,v,w]=HF.to(x,y,z),u=abs(u0)-UC+.015;let d=smax(smax(hq(u,v),(w-.045+.8*u*u)*.95,.045),(-w-.040)*.95,.040);if(abs(d)<.01)d+=tuck(hs(u,v),.0016,.0013);return d*.95};
// webbing laid over a path of points
export const strap=(P,N,wd=.0235,th=.0011)=>K.crease(K.sheet(P.length-1,6,(i,j)=>{const k=Math.round(i*(P.length-1)),p=P[k],n=N[k],t=nrm(sub(P[min(P.length-1,k+1)],P[max(0,k-1)])),s=nrm(crs(t,n)),q=[[-1,0],[-.96,1],[.96,1],[1,0],[.96,-.6],[-.96,-.6]][Math.round(j*6)%6];return add(p,add(mul(s,q[0]*wd),mul(n,q[1]*th)))},{cv:true,flip:true}),40);
const run=(f,P,k=10,lift=.0075)=>{const Q=curve(P,k),[a,n]=K.drape(f,Q,20);let s=n;for(let r=0;r<12;r++)s=s.map((v,i)=>nrm(add(mul(v,2),add(s[max(0,i-1)],s[min(s.length-1,i+1)]))));let q=a.map((p,i)=>add(p,mul(s[i],lift)));for(let r=0;r<4;r++)q=q.map((v,i)=>i&&i<q.length-1?mul(add(mul(v,2),add(q[i-1],q[i+1])),.25):v);return[q,s]};
export const tasks={
  back:q=>[['blk',K.toward(K.sheet(2,2,(i,j)=>RB.at(lerp(-.59,.59,j),lerp(-.18,.60,i),-.020)))],['seat',thin(solid(back,[-1.56,.33,-.60],[-1.06,1.01,.60],.0029*q),.00024*q)],['thS',join([-1,1].flatMap(s=>[-.0032].map(o=>{const P=arch.map(([u,v])=>RB.at(s*u,v+.0034,F(s*u,v)+.002)),[a,n]=K.drape(back,P,18);return stitch(a,n,{len:.0036,gap:.0016,w:.0005,h:.0004})})))]],
  cushion:q=>[['seat',thin(solid(cush,[-1.36,.27,-.60],[-.77,.55,.60],.0029*q),.00024*q)]],
  sides:q=>[['seat',thin(solid((x,y,z)=>bol(x,y,z),[-1.52,.36,.53],[-1.00,.98,.65],.0029*q),.00024*q),{mir:1}],['seat',thin(solid(head,[-1.54,.89,.14],[-1.38,1.07,.43],.0024*q),.00020*q),{mir:1}]],
  belts:()=>{const sh=(x,y,z)=>min(back(x,y,z),bol(x,y,z)),up=(u,v)=>RB.at(u,v,F(min(u,.58),v)+.01),L=[];const[a,n]=run(sh,[RB.at(.455,.600,.012),up(.458,.560),up(.470,.45),up(.490,.32),up(.508,.20),up(.520,.09)],8);const h=RB.at(.452,.640,-.090),m=RB.at(.454,.628,-.030);L.push(['web',strap([h,m,...a],[RB.v,RB.v,...n]),{mir:1}]);
    const B=(()=>{const v=nrm(sub(a[a.length-6],a[a.length-1])),u=[0,0,-1];return frame(add(a[a.length-1],[.006,-.010,0]),u,v)})();L.push(['hard',raise(rrect(.050,.055,.008,4),[[0,-.003],[0,.006],[-.001,.0074],[-.0024,.0078]],B,{deg:50,base:true}),{mir:1}],['gap',K.flat(rrect(.036,.0022,.0008,2,0,.012),B,.0080),{mir:1}]);
    // buckles standing out of the crease
    for(const u of[.150,.225]){const G=frame([-1.108,.470,u],[0,0,1],nrm([.35,.93,0]),nrm([.93,-.35,0]));L.push(['hard',raise(rrect(.026,.062,.006,4),[[0,-.007],[0,.006],[-.0010,.0074],[-.0024,.0078]],G,{deg:50,base:true}),{mir:1}],['red',raise(rrect(.0200,.0130,.0024,3,0,.0215),[[0,.005],[0,.0086],[-.0007,.0091]],G,{deg:50}),{mir:1}])}return L},
};
