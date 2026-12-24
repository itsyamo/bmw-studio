// Carpet, mats, pedals, foot rest, kick panels
import * as K from './kit.mjs';import {cell} from './atlas.mjs';import {plate,shift,dense} from './bits.mjs';
const {sin,cos,PI,abs,hypot,min,max,exp,smin,smax,sst,lerp,clamp,mono,rad,frame,rr2,rpoly,solid,thin,move,join,lathe,raise,rrect,mul,add,sub,nrm,crs,rod,sheet,toward}=K;
const toe=mono([[.46,.205],[.56,.226],[.64,.292],[.72,.374],[.80,.472],[.86,.590],[.93,.760]]),tun=mono([[-.95,.300],[-.70,.322],[-.50,.350],[.30,.380],[.95,.42]]);
export const Y=(x,z)=>{const a=abs(z);let y=max(.205,toe(x));if(x<-.74)y=lerp(y,.370,sst(-.770,-.815,x));y=K.smax(y,lerp(.10,tun(x),sst(.185,.105,a)),.05);y=K.smax(y,lerp(.10,.338,sst(.612,.672,a)),.03);return y+.0010*sin(x*37+2*sin(z*29))*sin(z*41+x*13)};
const carpet=()=>{const m=toward(sheet(120,96,(i,j)=>{const x=lerp(.900,-.98,i),z=lerp(-1,1,j)*lerp(lerp(.690,.715,sst(.86,.74,x)),.598,sst(-.80,-.90,x));return[x,Y(x,z),z]}),[0,3,0]);return thin(m,.0004,{nw:.012,cell:.5})};
const mat=(s,front)=>{const P=front?rpoly([[.585,.270,.03],[.600,.040,.03],[.592,-.270,.03],[.178,-.285,.03],[.165,.120,.05],[.172,.455,.05],[.565,.470,.05]].map(([z,x,r])=>[s*z,x,r]),.03,6):rpoly([[.560,-.585,.02],[.560,-.745,.02],[.165,-.745,.02],[.165,-.585,.02]].map(([z,x,r])=>[s*z,x,r]),.02,5);let A=0;P.forEach((p,i)=>{const q=P[(i+1)%P.length];A+=p[0]*q[1]-q[0]*p[1]});const Q=dense(A<0?P.slice().reverse():P,.03);
  const F=frame([0,0,0],[0,0,1],[1,0,0],[0,1,0]),g=p=>[p[2],Y(p[2],p[0]),p[0]];const lift=m=>{const p=m.p.slice();for(let k=0;k<p.length;k+=3)p[k+1]+=Y(p[k],p[k+2])-.001;return thin(K.crease({...m,p},50),.0003,{nw:.01})};
  const L=[['mat',lift(raise(Q,[[0,.001],[0,.0070],[-.002,.0085]],F,{fill:9}))],['web',rod(Q.map(([z,x])=>[x,Y(x,z)+.0066,z]),.0036,{n:7,closed:true})]];
  if(front){const o=[-.215,Y(-.215,s*.50)+.0088,s*.515];L.push(['mlog',K.flat(rrect(.062,.017,.0006,2),frame(o,[0,0,1],[1,0,0],[0,1,0]),0,cell('m3'))])}if(front&&s<0)L.push(['rub',lift(plate(rrect(.230,.150,.018,5,s*.345,.255),F,.004,.0102,.0012))]);return L};
const ped=(o,w,h,tilt,ribs,mat='rub',vertical=false)=>{const t=rad(tilt),v=[sin(t),cos(t),0],n=[-cos(t),sin(t),0],F=frame(o,[0,0,1],v,n),L=[[mat==='rub'?'rub':mat,raise(rrect(w,h,.008,4),[[0,-.008],[0,.0030],[-.0012,.0048],[-.0030,.0054]],F,{deg:50,base:true})]];for(let i=0;i<ribs;i++){const q=(i+.5)/ribs-.5;L.push(['rub',raise(vertical?rrect(.0038,h*.86,.0016,2,q*w*.86,0):rrect(w*.80,.0038,.0016,2,0,q*h*.86),[[0,.0045],[0,.0066],[-.0008,.0074]],F,{deg:50})])}return[L,F]};
export const tasks={
  carpet:()=>[['rug',carpet()]],
  mats:()=>[...mat(-1,1),...mat(1,1),...mat(-1,0),...mat(1,0)],
  pedals:()=>{const[a,A]=ped([.560,.352,-.418],.066,.056,38,5),[b,B]=ped([.560,.358,-.322],.076,.056,38,5),[g]=ped([.590,.330,-.222],.054,.205,42,7,'hard',true),[r]=ped([.600,.318,-.548],.078,.235,46,6,'sat',true);const armr=(F,z)=>['blk',rod([F.at(0,.010,-.006),[.640,.395,z],[.700,.470,z],[.735,.600,z]],(t,q)=>[cos(q)*.0085,sin(q)*.0050],{n:10})];return[...a,...b,...g,...r,armr(A,-.418),armr(B,-.322)]},
  kick:()=>[['rug',toward(sheet(8,12,(i,j)=>[lerp(.525,.900,i),lerp(.18,.80,j),.6950-.020*i])),{mir:1}],['rug',toward(sheet(4,20,(i,j)=>[.900,lerp(.55,.86,i),lerp(-.69,.69,j)]))]],
};
