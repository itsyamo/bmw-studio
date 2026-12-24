// M sport front seat, built on the car's right; the left one is its mirror image
import * as K from './kit.mjs';import {plate,shift,key,grow} from './bits.mjs';
const {sin,cos,PI,abs,hypot,min,max,exp,smin,smax,sst,lerp,clamp,mono,rad,frame,rpoly,rr2,poly,line,bake2,curve,solid,thin,move,join,lathe,rod,raise,stitch,rrect,mul,add,sub,nrm,crs}=K;
export const Z0=.370;
export const sym=P=>[...P,...P.slice(1,-1).reverse().map(p=>[-p[0],p[1]])];
// a sewn line: the leather dives into a narrow crease and swells either side of it
export const tuck=(d,a=.0040,b=.0016)=>d>.05?0:a*exp(-d/.0105)+b*exp(-((d/.0015)**2));
export const lines=(L,U,V,h=.0022)=>{const F=L.map(P=>line(P));return bake2((u,v)=>{let m=1;for(const f of F)m=min(m,f(u,v));return m},U,V,h)};
export const BK=(()=>{const a=rad(20.5);return frame([-.388,.402,Z0],[0,0,1],[-sin(a),cos(a),0],[cos(a),sin(a),0])})(); // u outboard, v up the back, w forward
// ---- backrest
const BO=curve(sym([[0,.612],[.075,.611],[.145,.604],[.188,.584],[.213,.545],[.225,.485],[.231,.425],[.243,.375],[.257,.305],[.262,.235],[.252,.145],[.226,.050],[.205,-.030],[0,-.034]]),6,true),bo=bake2(poly(BO),[-.32,.32],[-.09,.67],.004);
const Cv=mono([[-.03,.056],[.10,.062],[.20,.067],[.32,.060],[.45,.050],[.62,.036]]),Bv=mono([[-.03,.042],[.08,.064],[.20,.083],[.29,.076],[.37,.052],[.44,.022],[.52,.004],[.62,0]]);
const front=bake2((u,v)=>{const a=abs(u);return Cv(v)+Bv(v)*sst(.118,.206,a)-.004*cos(clamp(a/.135)*PI/2)*sst(.0,.1,v)+.0035*exp(-(((v-.256)/.034)**2))*(1-sst(.09,.14,a))},[-.32,.32],[-.09,.67],.005);
const m2=P=>[P,P.map(p=>[-p[0],p[1]])];
const ARCH=curve([[0,.4840],[.046,.4745],[.086,.4480],[.116,.4100],[.1330,.3700],[.1390,.3200],[.1385,.2200],[.1360,.1000],[.1330,-.0300]],8),SHO=curve([[.1270,.3860],[.158,.3830],[.190,.3890],[.222,.4010],[.262,.4150]],6),SIDE=curve([[0,.5990],[.090,.5975],[.148,.5890],[.184,.5680],[.203,.5320],[.213,.4800],[.2190,.4250],[.2290,.3700],[.2390,.3000],[.2430,.2300],[.2350,.1450],[.2130,.0600],[.1950,-.0300]],8);
const PL=[[[-.1385,.3180],[.1385,.3180]],[[-.1380,.1960],[.1380,.1960]]];
const sb=lines([...m2(ARCH),...m2(SHO),...PL],[-.30,.30],[-.06,.64]),ss=lines(m2(SIDE),[-.30,.30],[-.06,.64]);
export const back=(x,y,z)=>{const[u,v,w]=BK.to(x,y,z),q=bo(u,v),f=(w-front(u,v))*.86;let d=smax(smax(q,f,.062),-w-.046,.020);if(abs(d)<.012&&w>-.01){d+=tuck(sb(u,v))+tuck(ss(u,v),.0016,.0013);d+=.00035*sin(u*190+3*sin(v*41))*sin(v*150+2.4*sin(u*37))}return d*.95};
// ---- cushion: plan (u, x)
const CO=curve(sym([[0,-.408],[.120,-.406],[.190,-.392],[.222,-.340],[.248,-.240],[.264,-.130],[.268,-.030],[.254,.040],[.205,.080],[.110,.094],[0,.098]]),6,true),co=bake2(poly(CO),[-.34,.34],[-.47,.16],.004);
const Tx=mono([[-.45,.408],[-.36,.402],[-.25,.408],[-.12,.426],[-.02,.445],[.03,.449],[.10,.440]]),Bx=mono([[-.42,.030],[-.32,.052],[-.20,.063],[-.08,.058],[0,.036],[.05,.013],[.10,0]]);
const topc=bake2((u,x)=>{const a=abs(u);return Tx(x)+Bx(x)*sst(.128,.215,a)-.005*cos(clamp(a/.15)*PI/2)+.0045*exp(-(((x-.028)/.040)**2))*(1-sst(.12,.18,a))},[-.34,.34],[-.47,.16],.005);
const CS=curve([[.1420,-.42],[.1460,-.30],[.1500,-.16],[.1550,-.04],[.1680,.020],[.1880,.062],[.2050,.110]],8),CSO=curve([[.2060,-.400],[.2260,-.320],[.2430,-.210],[.2490,-.110],[.2460,-.020],[.2310,.036],[.2120,.075]],8);
const cp=line([[-.1555,-.0360],[.1555,-.0360]]),cs=lines([...m2(CS),[[-.1500,-.1720],[.1500,-.1720]]],[-.32,.32],[-.45,.13]),cso=lines(m2(CSO),[-.32,.32],[-.45,.13]);
export const cush=(x,y,z)=>{const u=z-Z0,q=co(u,x),f=(y-topc(u,x))*.95;let d=smax(smax(q,f,.066),.318-y,.020);if(abs(d)<.012&&y>.34){d+=tuck(cs(u,x))+tuck(cso(u,x),.0014,.0013)+tuck(cp(u,x),.0055,.0050);d+=.00035*sin(u*170+3*sin(x*43))*sin(x*140+2.4*sin(u*39))}return d*.95};
// ---- headrest on two posts
const HR=(()=>{const a=rad(9);const w=nrm(add(mul(BK.w,cos(a)),mul(BK.v,-sin(a)))),v=crs(w,[0,0,1]);return frame(BK.at(0,.7230,.022),[0,0,1],v[1]>0?v:mul(v,-1),w)})();
const ho=bake2(poly(curve(sym([[0,.0890],[.058,.0865],[.103,.0690],[.1300,.0290],[.1310,-.0190],[.1120,-.0620],[.070,-.0815],[0,-.0850]]),8,true)),[-.18,.18],[-.13,.13],.003),hs=lines(m2(curve([[.093,.085],[.1050,.050],[.1105,0],[.1050,-.045],[.0900,-.085]],8)),[-.18,.18],[-.13,.13]);
export const head=(x,y,z)=>{const[u,v,w]=HR.to(x,y,z),q=ho(u,v);let d=smax(smax(q,(w-(.052-.012*(u/.13)**2-.006*(v/.09)**2))*.95,.060),(-w-(.046-.018*(u/.13)**2))*.95,.055);if(abs(d)<.010)d+=tuck(hs(u,v),.0022,.0014);return d*.95};
// ---- plastic: back shell, side bases, front handle, fold lever
const so=bake2(poly(curve(sym([[0,.590],[.120,.584],[.176,.560],[.201,.500],[.214,.410],[.236,.300],[.243,.220],[.231,.130],[.205,.030],[0,.022]]),6,true)),[-.30,.30],[-.05,.66],.004);
const shell=(x,y,z)=>{const[u,v,w]=BK.to(x,y,z);const t=-.052-.014*sst(.26,.05,abs(u))*sst(.0,.12,v)*sst(.62,.45,v);let d=smax(smax(so(u,v),(-w+t)*.96,.028),w+.020,.004);if(abs(d)<.004&&w<-.04){const e=abs(rr2(.300,.300,.045)(u,v-.235));if(e<.004)d+=.0016*exp(-((e/.0010)**2))}return d};
const baseP=curve([[-.430,.350],[-.420,.392],[-.392,.408],[-.340,.392],[-.270,.352],[-.180,.336],[-.060,.332],[.030,.334],[.062,.322],[.064,.286],[.040,.262],[-.060,.246],[-.250,.244],[-.390,.252],[-.428,.290]],5,true),bp=bake2(poly(baseP),[-.50,.13],[.18,.46],.003);
const base=(x,y,z)=>{const u=z-Z0,a=abs(u),q=bp(x,y),h=.2790-.012*sst(-.20,.06,x)-.022*sst(-.32,-.43,x);let d=smax(smax(q,(a-h)*.97,.012),.2280+(x>.0?0:0)-a-.0*y,.004);const frontBar=smax(smax(abs(x-.030)-.022,abs(y-.290)-.030,.010),a-.262,.012);d=smin(d,frontBar,.014);return d};
const pan=(x,y,z)=>smax(smax(abs(z-Z0)-.232,abs(x+.17)-.215,.01),abs(y-.312)-.024,.01);
const buckle=(()=>{const u=-.2790,A=[-.330,.330,Z0+u],B=[-.300,.468,Z0+u+.006],d=nrm(sub(B,A)),s=nrm(crs(d,[1,0,0]));return frame(B,nrm(crs(s,d)),d,s)})();
const along=(f,F,P,lift)=>{const Q=P.map(p=>F(p[0],p[1])),[a,n]=K.drape(f,Q,18);return stitch(a,n,{len:.0036,gap:.0016,w:.00050,h:.00042,lift})},off=(P,s)=>P.map((p,i)=>{const a=P[max(0,i-1)],b=P[min(P.length-1,i+1)],l=hypot(b[0]-a[0],b[1]-a[1])||1;return[p[0]+(b[1]-a[1])/l*s,p[1]-(b[0]-a[0])/l*s]});
const onB=(u,v)=>BK.at(u,v,front(u,v)+.002),onC=(u,x)=>[x,topc(u,x)+.002,Z0+u],inB=P=>P.filter(p=>p[1]>.01&&hypot(p[0])<.3);
export const tasks={
  back:q=>[['seat',thin(solid(back,[-.700,.34,Z0-.30],[-.20,1.01,Z0+.30],.0020*q),.00022*q),{mir:1}],
    ['thS',join([-1,1].flatMap(s=>[...[-.0030,.0030].map(o=>along(back,onB,inB(off(SIDE,o)).filter(p=>p[1]<.575).map(p=>[p[0]*s,p[1]]),.0001)),along(back,onB,off(ARCH,-.0032).filter(p=>p[1]>.36).map(p=>[p[0]*s,p[1]]),.0001),along(back,onB,off(SHO.slice(0,-6),.0032).map(p=>[p[0]*s,p[1]]),.0001)])),{mir:1}]],
  cushion:q=>[['seat',thin(solid(cush,[-.45,.29,Z0-.31],[.13,.54,Z0+.31],.0020*q),.00022*q),{mir:1}],['thS',join([-1,1].flatMap(s=>[-.0030,.0030].map(o=>along(cush,onC,off(CSO,o).slice(4,-8).map(p=>[p[0]*s,p[1]]),.0001)))),{mir:1}]],
  head:q=>[['seat',thin(solid(head,[-.79,.94,Z0-.16],[-.50,1.18,Z0+.16],.0018*q),.00018*q),{mir:1}],['chr',join([-.062,.062].map(u=>rod([BK.at(u,.585,-.004),BK.at(u,.620,-.002),HR.at(u,-.060,0)],.0058,{n:14}))),{mir:1}],['hard',join([-.062,.062].map(u=>lathe([[.0135,-.004],[.0135,.0035],[.0118,.0056],[.0062,.0060]],frame(BK.at(u,.6085,-.004),BK.u,mul(BK.w,-1),BK.v),24))),{mir:1}]],
  plastic:q=>[['hard',thin(solid(shell,[-.76,.36,Z0-.28],[-.38,1.00,Z0+.28],.0034*q),.00022*q),{mir:1}],['hard',thin(solid(base,[-.45,.22,Z0-.30],[.09,.43,Z0+.30],.0030*q),.00020*q),{mir:1}],['blk',thin(solid(pan,[-.42,.27,Z0-.25],[.07,.35,Z0+.25],.006),.0004),{mir:1}],
    // switches on the outer side, fold lever at the shoulder, rails
    ...(()=>{const F=frame([-.055,.300,Z0+.2688],[-1,0,0],[0,1,0],[0,0,1]);return[['rub',raise(rpoly([[-.026,-.007,.006],[.022,-.010,.007],[.024,.009,.007],[-.026,.007,.006]]),[[0,-.004],[0,.0085],[-.0008,.0102],[-.0022,.0108]],F,{deg:50}),{mir:1}],['rub',raise(rrect(.0120,.0420,.0055,4,.0410,.0040),[[0,-.004],[0,.0085],[-.0008,.0102],[-.0022,.0108]],F,{deg:50}),{mir:1}],['hard',lathe([[.0150,.0005],[.0150,.0012],[.0143,.0016],[0,.0016]],shift(F,-.0620,-.004),28),{mir:1}]]})(),
    ['hard',thin(solid((x,y,z)=>{const[u,v,w]=BK.to(x,y,z);const a=rr2(.034,.150,.016)(w+.012,v-.425);return smax(smax(a,abs(u-.2360+.018*sst(.36,.50,v))-.0105,.006),-(smax(rr2(.014,.070,.007)(w+.012,v-.405),.2380-.018*sst(.36,.50,v)-u,.003)),.003)},[-.66,.62,Z0+.17],[-.44,.92,Z0+.27],.0022*q),.00012*q),{mir:1}],
    ['sat',join([-.205,.205].map(u=>K.crease(K.sheet(1,8,(a,b)=>{const P=[[-.017,0],[.017,0],[.017,.016],[.010,.016],[.010,.026],[-.010,.026],[-.010,.016],[-.017,.016]][Math.round(b*8)%8];return[lerp(-.46,.10,a),.206+P[1],Z0+u+P[0]]},{cv:true}),30))),{mir:1}]],
  buckle:()=>[1,-1].flatMap(s=>{const F=buckle,m=g=>s<0?K.mirror(g):g;return[['hard',m(raise(rrect(.0300,.1050,.0080,4,0,-.0500),[[0,-.0085],[0,.0065],[-.0010,.0080],[-.0026,.0085]],F,{deg:50,base:true}))],['red',m(raise(rrect(.0240,.0150,.0030,3,0,-.0070),[[0,.006],[0,.0092],[-.0008,.0098]],F,{deg:50}))],['gap',m(K.flat(rrect(.0170,.0016,.0005,2,0,.0010),F,.00862))]]}),
};
