// Small moulded parts used all over the cabin: keys, plates, knobs, vents, screws
import * as K from './kit.mjs';import {cell} from './atlas.mjs';
const {rrect,raise,flat,frame,lathe,rod,join,sheet,sin,cos,PI}=K;
// a printed key standing in its slot: [material, mesh] pairs
export const key=(F,cx,cy,w,h,name,{r=.0011,up=.0021,lo=-.001,gap=.0007,P=null,soft=.0005,seg=3}={})=>{const o=P||rrect(w,h,Math.min(r,h/2.1),seg,cx,cy);return[['leg',raise(o,[[0,lo],[0,up-soft],[-soft*.35,up-soft*.28],[-soft*1.2,up]],F,{deg:55,uv:cell(name,cx,cy,w,h)})],...(gap?[['gap',flat(P?grow(P,gap):rrect(w+gap*2,h+gap*2,Math.min(r,h/2.1)+gap,3,cx,cy),F,.00018)]]:[])]};
export const grow=(P,s)=>{const n=P.length;let A=0;for(let i=0;i<n;i++){const a=P[i],b=P[(i+1)%n];A+=a[0]*b[1]-b[0]*a[1]}const g=A<0?-s:s;return P.map((p,i)=>{const a=P[(i+n-1)%n],b=P[(i+1)%n],e=K.nrm([b[0]-a[0],b[1]-a[1],0]);return[p[0]+e[1]*g,p[1]-e[0]*g]})};
export const dense=(P,l=.011)=>{const o=[];P.forEach((a,i)=>{const b=P[(i+1)%P.length],k=Math.max(1,Math.round(Math.hypot(a[0]-b[0],a[1]-b[1])/l));for(let j=0;j<k;j++)o.push([a[0]+(b[0]-a[0])*j/k,a[1]+(b[1]-a[1])*j/k])});return o};
export const plate=(P,F,lo,up,soft=.0008,o={})=>{const X=P.map(p=>p[0]),Y=P.map(p=>p[1]),W=Math.max(...X)-Math.min(...X),H=Math.max(...Y)-Math.min(...Y),big=Math.max(W,H)>.04;return raise(big?dense(P):P,[[0,lo],[0,up-soft],[-soft*.3,up-soft*.3],[-soft,up]],F,{deg:50,fill:big?Math.max(2,Math.min(8,Math.round(Math.max(W,H)/.024))):0,...o})};
export const patch=(F,cx,cy,w,h,name,up)=>['leg',flat(rrect(w,h,.0006,2,cx,cy),F,up,cell(name,cx,cy,w,h))];
// ribbed thumb wheel seen edge-on, turning about u (dir 0) or v (dir 1)
export const thumb=(F,cx,cy,w,h,{up=.0028,n=11,dir=1}={})=>{const L=[];const len=dir?h:w,wid=dir?w:h,R=(len*len/4+up*up)/(2*up);const T=(a,b,c)=>dir?F.at(cx+b,cy+a,c):F.at(cx+a,cy+b,c);const m=n*4;return sheet(m,3,(i,j)=>{const a=(i-.5)*len,q=(i*m)%4,rib=q===0||q===1?0:-.00055,z=Math.sqrt(R*R-a*a)-R+up+rib,b=[-.5,-.5,.5,.5][Math.round(j*3)]*wid;return T(a,b,j===0||j===1&&0?-.002:Math.round(j*3)===3?-.002:z)},{flip:!!dir})};
// air vent: frame with openings, slats, grips. ops: [[cx,w],...], h opening height
export const slats=(F,cx,cy,w,h,n=7,{tilt=-.10,at=-.0035,deep=.013,grip=.021}={})=>{const L=[],G=[];const p=h/n;for(let i=0;i<n;i++){const v=cy-h/2+(i+.5)*p,c=cos(tilt),s=sin(tilt),pr=[[-.0,.00075],[.0009,.0003],[.0009,-.0003],[0,-.00075],[-deep,-.0005],[-deep,.0005]];L.push(K.crease(K.sheet(1,6,(a,b)=>{const q=pr[Math.round(b*6)%6];return F.at(cx+(a-.5)*w,v+q[1]*c+q[0]*s,at+q[0]*c-q[1]*s)},{cv:true,flip:true}),40));if(i===(n>>1)&&grip)G.push(K.raise(rrect(grip,.0042,.0016,3,cx,v),[[0,at-.004],[0,at+.0032],[-.0004,at+.0040],[-.0009,at+.0043]],F,{deg:50}))}
  // blades behind, standing up
  for(let i=1;i<6;i++){const u=cx-w/2+i*w/6;L.push(K.crease(K.sheet(1,4,(a,b)=>{const q=[[-.0006,-.030],[-.0006,-.017],[.0006,-.017],[.0006,-.030]][Math.round(b*4)%4];return F.at(u+q[0],cy+(a-.5)*h,q[1])},{cv:true}),30))}
  return[['hard',join(L)],['hard',join(G)]]};
export const knob=(F,prof,n=36,mat='hard')=>[mat,lathe(prof,F,n)];
export const shift=(F,x,y,z=0)=>frame(F.at(x,y,z),F.u,F.v,F.w);
