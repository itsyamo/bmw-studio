// Modelling tools for the E46 cabin. Metres, car space: +x forward, y up, +z the car's right.
// Solids are signed distance functions f(x,y,z) (negative inside), so every edge can carry a moulded radius.
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import path from 'node:path';
const here=path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/,'$1'));
export const site=path.resolve(here,'../../..');
const {MeshoptSimplifier:MS}=await import(pathToFileURL(path.join(site,'g80/node_modules/meshoptimizer/index.js')).href);await MS.ready;

export const {PI,sin,cos,abs,min,max,sqrt,hypot,exp}=Math,rad=a=>a*PI/180;
export const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x,sst=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)},lerp=(a,b,t)=>a+(b-a)*t;
export const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],mul=(a,s)=>[a[0]*s,a[1]*s,a[2]*s],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],crs=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],nrm=a=>{const l=hypot(...a)||1;return[a[0]/l,a[1]/l,a[2]/l]},mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
// ---- blends: smooth union, smooth intersection, smooth cut
export const smin=(a,b,k)=>{const h=k-abs(a-b);return h<=0?min(a,b):min(a,b)-h*h/(4*k)},smax=(a,b,k)=>{const h=k-abs(a-b);return h<=0?max(a,b):max(a,b)+h*h/(4*k)},cut=(a,b,k=.002)=>smax(a,-b,k);
// ---- curves
// natural cubic spline through [[t,v],...]
export function spl(P){const n=P.length,t=P.map(p=>p[0]),v=P.map(p=>p[1]);if(n<3)return x=>v[0]+(v[1]-v[0])*clamp((x-t[0])/(t[1]-t[0]));const h=[],a=[],l=[1],m=[0],z=[0],c=Array(n).fill(0),b=[],d=[];for(let i=0;i<n-1;i++)h[i]=t[i+1]-t[i];for(let i=1;i<n-1;i++)a[i]=3*((v[i+1]-v[i])/h[i]-(v[i]-v[i-1])/h[i-1]);for(let i=1;i<n-1;i++){l[i]=2*(t[i+1]-t[i-1])-h[i-1]*m[i-1];m[i]=h[i]/l[i];z[i]=(a[i]-h[i-1]*z[i-1])/l[i]}for(let i=n-2;i>=0;i--){c[i]=z[i]===undefined?0:z[i]-(m[i]||0)*c[i+1];b[i]=(v[i+1]-v[i])/h[i]-h[i]*(c[i+1]+2*c[i])/3;d[i]=(c[i+1]-c[i])/(3*h[i])}
  return x=>{if(x<=t[0])return v[0]+b[0]*(x-t[0])*.0;if(x>=t[n-1])return v[n-1];let i=0;while(x>t[i+1])i++;const q=x-t[i];return v[i]+q*(b[i]+q*(c[i]+q*d[i]))}}
// monotone version for profiles that must not overshoot
export function mono(P){const n=P.length,t=P.map(p=>p[0]),v=P.map(p=>p[1]),s=[],m=[];for(let i=0;i<n-1;i++)s[i]=(v[i+1]-v[i])/(t[i+1]-t[i]);m[0]=s[0];m[n-1]=s[n-2];for(let i=1;i<n-1;i++)m[i]=s[i-1]*s[i]<=0?0:2/(1/s[i-1]+1/s[i]);
  return x=>{if(x<=t[0])return v[0];if(x>=t[n-1])return v[n-1];let i=0;while(x>t[i+1])i++;const h=t[i+1]-t[i],q=(x-t[i])/h,q2=q*q,q3=q2*q;return v[i]*(2*q3-3*q2+1)+h*m[i]*(q3-2*q2+q)+v[i+1]*(3*q2-2*q3)+h*m[i+1]*(q3-q2)}}
// smooth curve through points (centripetal-ish Catmull-Rom), closed or open; k points per span
export function curve(P,k=8,closed=false){const n=P.length,o=[],g=i=>closed?P[(i+n)%n]:P[clamp(i,0,n-1)],m=closed?n:n-1;for(let i=0;i<m;i++){const a=g(i-1),b=g(i),c=g(i+1),d=g(i+2);for(let j=0;j<k;j++){const t=j/k,t2=t*t,t3=t2*t;o.push(b.map((_,q)=>.5*(2*b[q]+(c[q]-a[q])*t+(2*a[q]-5*b[q]+4*c[q]-d[q])*t2+(3*b[q]-a[q]-3*c[q]+d[q])*t3)))}}if(!closed)o.push(P[n-1].slice());return o}
// polygon with rounded corners [[x,y,r],...]
export function rpoly(P,r0=.004,seg=6){const o=[],n=P.length;for(let i=0;i<n;i++){const a=P[(i+n-1)%n],b=P[i],c=P[(i+1)%n],la=hypot(a[0]-b[0],a[1]-b[1]),lc=hypot(c[0]-b[0],c[1]-b[1]),A=[(a[0]-b[0])/la,(a[1]-b[1])/la],C=[(c[0]-b[0])/lc,(c[1]-b[1])/lc],th=Math.acos(clamp(A[0]*C[0]+A[1]*C[1],-1,1)),want=(b[2]??r0)/Math.tan(th/2),t=min(want,la*.49,lc*.49),R=t*Math.tan(th/2);if(R<1e-5||th>3.12){o.push([b[0],b[1]]);continue}
    const bis=nrm([A[0]+C[0],A[1]+C[1],0]),D=R/sin(th/2),O=[b[0]+bis[0]*D,b[1]+bis[1]*D],p=[b[0]+A[0]*t,b[1]+A[1]*t],q=[b[0]+C[0]*t,b[1]+C[1]*t];let a0=Math.atan2(p[1]-O[1],p[0]-O[0]),a1=Math.atan2(q[1]-O[1],q[0]-O[0]),da=a1-a0;while(da>PI)da-=2*PI;while(da<-PI)da+=2*PI;for(let j=0;j<=seg;j++)o.push([O[0]+R*cos(a0+da*j/seg),O[1]+R*sin(a0+da*j/seg)])}return o}
export const rrect=(w,h,r,seg=6,cx=0,cy=0)=>rpoly([[cx-w/2,cy-h/2],[cx+w/2,cy-h/2],[cx+w/2,cy+h/2],[cx-w/2,cy+h/2]],r,seg);
export const circ=(r,n=48,cx=0,cy=0)=>Array.from({length:n},(_,i)=>[cx+r*cos(i/n*2*PI),cy+r*sin(i/n*2*PI)]);
// ---- flat distances
export function poly(P){const n=P.length,A=new Float64Array(n*5);for(let i=0;i<n;i++){const a=P[i],b=P[(i+1)%n];A.set([a[0],a[1],b[0]-a[0],b[1]-a[1],1/((b[0]-a[0])**2+(b[1]-a[1])**2||1e-20)],i*5)}
  return(x,y)=>{let d=1e9,s=1;for(let i=0;i<n*5;i+=5){const wx=x-A[i],wy=y-A[i+1],ex=A[i+2],ey=A[i+3];let t=(wx*ex+wy*ey)*A[i+4];t=t<0?0:t>1?1:t;const bx=wx-ex*t,by=wy-ey*t,q=bx*bx+by*by;if(q<d)d=q;const c1=wy>=0,c2=wy<ey,c3=ex*wy>ey*wx;if((c1&&c2&&c3)||(!c1&&!c2&&!c3))s=-s}return s*sqrt(d)}}
export function line(P,closed=false){const m=closed?P.length:P.length-1,A=new Float64Array(m*5);for(let i=0;i<m;i++){const a=P[i],b=P[(i+1)%P.length];A.set([a[0],a[1],b[0]-a[0],b[1]-a[1],1/((b[0]-a[0])**2+(b[1]-a[1])**2||1e-20)],i*5)}
  return(x,y)=>{let d=1e9;for(let i=0;i<m*5;i+=5){const wx=x-A[i],wy=y-A[i+1];let t=(wx*A[i+2]+wy*A[i+3])*A[i+4];t=t<0?0:t>1?1:t;const bx=wx-A[i+2]*t,by=wy-A[i+3]*t,q=bx*bx+by*by;if(q<d)d=q}return sqrt(d)}}
export const rr2=(w,h,r)=>{const a=w/2-r,b=h/2-r;return(x,y)=>{const qx=abs(x)-a,qy=abs(y)-b;return hypot(max(qx,0),max(qy,0))+min(max(qx,qy),0)-r}};
// any flat function resampled onto a cubic B-spline grid: fast, and curvature-smooth at the grid scale
export function bake2(f,[u0,u1],[v0,v1],h=.003){const N=Math.ceil((u1-u0)/h)+4,M=Math.ceil((v1-v0)/h)+4,G=new Float64Array(N*M);for(let i=0;i<N;i++)for(let j=0;j<M;j++)G[i*M+j]=f(u0+(i-1)*h,v0+(j-1)*h);const H=1/h;
  return(u,v)=>{let a=(u-u0)*H+1,b=(v-v0)*H+1;a=a<1?1:a>N-2.001?N-2.001:a;b=b<1?1:b>M-2.001?M-2.001:b;const i=a|0,j=b|0,x=a-i,y=b-j,X=1-x,Y=1-y,x2=x*x,y2=y*y,a0=X*X*X/6,a1=(3*x2*x-6*x2+4)/6,a3=x2*x/6,a2=1-a0-a1-a3,b0=Y*Y*Y/6,b1=(3*y2*y-6*y2+4)/6,b3=y2*y/6,b2=1-b0-b1-b3;let o=(i-1)*M+j-1,r=a0*(G[o]*b0+G[o+1]*b1+G[o+2]*b2+G[o+3]*b3);o+=M;r+=a1*(G[o]*b0+G[o+1]*b1+G[o+2]*b2+G[o+3]*b3);o+=M;r+=a2*(G[o]*b0+G[o+1]*b1+G[o+2]*b2+G[o+3]*b3);o+=M;return r+a3*(G[o]*b0+G[o+1]*b1+G[o+2]*b2+G[o+3]*b3)}}
// surface through a table: rows [[v,[..values at us]],...]
export function table(us,rows,[u0,u1],[v0,v1],h=.01){const R=rows.map(r=>[r[0],spl(us.map((u,i)=>[u,r[1][i]]))]);return bake2((u,v)=>spl(R.map(r=>[r[0],r[1](clamp(u,us[0],us[us.length-1]))]))(v),[u0,u1],[v0,v1],h)}
// ---- frames. A panel facing the occupants: u right, v up, w out toward them
export const facing=(o,pitch=0,yaw=0,roll=0)=>{const n=[-cos(pitch)*cos(yaw),sin(pitch),-cos(pitch)*sin(yaw)];let u=nrm(crs([0,1,0],n)),v=crs(n,u);if(roll){const c=cos(roll),s=sin(roll);[u,v]=[add(mul(u,c),mul(v,s)),add(mul(v,c),mul(u,-s))]}return frame(o,u,v,n)};
export const frame=(o,u,v,w=crs(u,v))=>{const[ox,oy,oz]=o,[a,b,c]=u,[d,e,f]=v,[g,h,i]=w;return{o,u,v,w,left:dot(crs(u,v),w)<0,at:(x,y,z=0)=>[ox+a*x+d*y+g*z,oy+b*x+e*y+h*z,oz+c*x+f*y+i*z],dir:(x,y,z)=>[a*x+d*y+g*z,b*x+e*y+h*z,c*x+f*y+i*z],to:(x,y,z)=>{x-=ox;y-=oy;z-=oz;return[a*x+b*y+c*z,d*x+e*y+f*z,g*x+h*y+i*z]},
  sdf:q=>(x,y,z)=>{x-=ox;y-=oy;z-=oz;return q(a*x+b*y+c*z,d*x+e*y+f*z,g*x+h*y+i*z)}}};
// ---- solids
export const ball=(x0,y0,z0,r)=>(x,y,z)=>hypot(x-x0,y-y0,z-z0)-r;
export const rbox=(hx,hy,hz,r=.002)=>(x,y,z)=>{const a=abs(x)-hx+r,b=abs(y)-hy+r,c=abs(z)-hz+r;return hypot(max(a,0),max(b,0),max(c,0))+min(max(a,b,c),0)-r};
// a flat outline pushed through w, both rims rounded
export const ext=(q,w0,w1,r=.002)=>(u,v,w)=>{const a=q(u,v)+r,b=max(w0-w,w-w1)+r;return hypot(max(a,0),max(b,0))+min(max(a,b),0)-r};
export const caps=(a,b,ra,rb=ra)=>{const d=sub(b,a),L=dot(d,d);return(x,y,z)=>{const px=x-a[0],py=y-a[1],pz=z-a[2],t=clamp((px*d[0]+py*d[1]+pz*d[2])/L);return hypot(px-d[0]*t,py-d[1]*t,pz-d[2]*t)-(ra+(rb-ra)*t)}};
export const cyl=(r,h,e=.001)=>(x,y,z)=>{const a=hypot(x,y)-r+e,b=abs(z)-h+e;return hypot(max(a,0),max(b,0))+min(max(a,b),0)-e};
// ---- meshing: surface nets on a sparse grid, then every point is pulled onto the true surface and takes its true normal
export function solid(f,lo,hi,h,{L=1.3,pull=3,eps=.35}={}){
  const B=8,n=[0,1,2].map(c=>Math.ceil((hi[c]-lo[c])/h/B)*B),act=[],half=.8661*h;
  const big=64,walk=(i,j,k,s)=>{if(i>=n[0]||j>=n[1]||k>=n[2])return;const d=f(lo[0]+(i+s/2)*h,lo[1]+(j+s/2)*h,lo[2]+(k+s/2)*h);if(abs(d)>L*half*(s+2.5))return;if(s===B){act.push(i,j,k);return}const q=s/2;for(let a=0;a<2;a++)for(let b=0;b<2;b++)for(let c=0;c<2;c++)walk(i+a*q,j+b*q,k+c*q,q)};
  for(let i=0;i<n[0];i+=big)for(let j=0;j<n[1];j+=big)for(let k=0;k<n[2];k+=big)walk(i,j,k,big);
  const X=n[0]+1,Y=n[1]+1,id=(i,j,k)=>(k*Y+j)*X+i,cell=new Map(),P=[],E=[],N1=B+1,V=new Float64Array(N1**3),at=(a,b,c)=>V[(c*N1+b)*N1+a];
  for(let q=0;q<act.length;q+=3){const[I,J,K]=[act[q],act[q+1],act[q+2]];let neg=0;for(let c=0,o=0;c<N1;c++)for(let b=0;b<N1;b++)for(let a=0;a<N1;a++,o++){const d=V[o]=f(lo[0]+(I+a)*h,lo[1]+(J+b)*h,lo[2]+(K+c)*h);if(d<0)neg++}if(!neg||neg===V.length)continue;
    for(let c=0;c<B;c++)for(let b=0;b<B;b++)for(let a=0;a<B;a++){const v0=at(a,b,c),s=v0<0;let x=0,y=0,z=0,m=0;
      const ed=(a0,b0,c0,ax)=>{const p=at(a0,b0,c0),r=ax===0?at(a0+1,b0,c0):ax===1?at(a0,b0+1,c0):at(a0,b0,c0+1);if(p<0===r<0)return;const t=p/(p-r);x+=a0+(ax===0?t:0);y+=b0+(ax===1?t:0);z+=c0+(ax===2?t:0);m++};
      for(let u=0;u<2;u++)for(let v=0;v<2;v++){ed(a,b+u,c+v,0);ed(a+u,b,c+v,1);ed(a+u,b+v,c,2)}
      if(m){cell.set(id(I+a,J+b,K+c),P.length/3);P.push(lo[0]+(I+x/m)*h,lo[1]+(J+y/m)*h,lo[2]+(K+z/m)*h)}
      if(s!==at(a+1,b,c)<0)E.push(0,I+a,J+b,K+c,s?1:0);if(s!==at(a,b+1,c)<0)E.push(1,I+a,J+b,K+c,s?1:0);if(s!==at(a,b,c+1)<0)E.push(2,I+a,J+b,K+c,s?1:0)}}
  const T=[];for(let q=0;q<E.length;q+=5){const[ax,i,j,k,s]=[E[q],E[q+1],E[q+2],E[q+3],E[q+4]];const c=ax===0?[id(i,j,k),id(i,j-1,k),id(i,j-1,k-1),id(i,j,k-1)]:ax===1?[id(i,j,k),id(i,j,k-1),id(i-1,j,k-1),id(i-1,j,k)]:[id(i,j,k),id(i-1,j,k),id(i-1,j-1,k),id(i,j-1,k)],g=c.map(e=>cell.get(e));if(g.some(e=>e===undefined))continue;const[A,Bb,C,D]=s?g:[g[3],g[2],g[1],g[0]];
    const d2=(p,r)=>(P[p*3]-P[r*3])**2+(P[p*3+1]-P[r*3+1])**2+(P[p*3+2]-P[r*3+2])**2;d2(A,C)<=d2(Bb,D)?T.push(A,Bb,C,A,C,D):T.push(A,Bb,D,Bb,C,D)}
  const nv=P.length/3,p=new Float32Array(P),nn=new Float32Array(nv*3),e=h*eps;
  for(let k=0;k<nv;k++){let x=P[k*3],y=P[k*3+1],z=P[k*3+2],gx,gy,gz;const x0=x,y0=y,z0=z;for(let r=0;r<=pull;r++){gx=(f(x+e,y,z)-f(x-e,y,z))/(2*e);gy=(f(x,y+e,z)-f(x,y-e,z))/(2*e);gz=(f(x,y,z+e)-f(x,y,z-e))/(2*e);if(r===pull)break;const g=gx*gx+gy*gy+gz*gz;if(g<1e-4)break;const s=clamp(f(x,y,z)/g,-h*.6,h*.6);x-=gx*s;y-=gy*s;z-=gz*s;const dx=x-x0,dy=y-y0,dz=z-z0,l=hypot(dx,dy,dz);if(l>h*.9){const c=h*.9/l;x=x0+dx*c;y=y0+dy*c;z=z0+dz*c}}
    p[k*3]=x;p[k*3+1]=y;p[k*3+2]=z;const l=hypot(gx,gy,gz)||1;nn[k*3]=gx/l;nn[k*3+1]=gy/l;nn[k*3+2]=gz/l}
  return{p,n:nn,i:new Uint32Array(T)}}
// fewer triangles where the surface is calm. err: how far it may move, metres
// Works in blocks of about a hand's width, because the simplifier counts in single precision; later rounds use shifted blocks so no seams stay behind
export function thin(m,err=.00012,{nw=.030,cell=.22}={}){err*=1.8;if(!m.i.length)return m;let[lo,hi]=bounds(m);const big=max(hi[0]-lo[0],hi[1]-lo[1],hi[2]-lo[2]),rounds=big>cell*1.3?[0,.5,.25]:[0];
  for(const r of rounds){const B=new Map(),{p,n,i}=m;for(let k=0;k<i.length;k+=3){const c=big>cell*1.3?[0,1,2].map(q=>Math.floor((p[i[k]*3+q]-lo[q])/cell+r)).join():'';let l=B.get(c);if(!l)B.set(c,l=[]);l.push(i[k],i[k+1],i[k+2])}const out=[];
    for(const l of B.values()){const map=new Map(),V=[],ix=new Uint32Array(l.length);for(let k=0;k<l.length;k++){let v=map.get(l[k]);if(v===undefined){map.set(l[k],v=V.length);V.push(l[k])}ix[k]=v}const P=new Float32Array(V.length*3),N=new Float32Array(V.length*3);V.forEach((v,k)=>{for(let q=0;q<3;q++){P[k*3+q]=p[v*3+q]-lo[q];N[k*3+q]=n[v*3+q]}});const s=MS.getScale(P,3),[o]=MS.simplifyWithAttributes(ix,P,3,N,3,[nw/s,nw/s,nw/s],null,min(36,ix.length),err,B.size>1?['ErrorAbsolute','LockBorder']:['ErrorAbsolute']);for(const v of o)out.push(V[v])}
    m=pack({...m,i:new Uint32Array(out)})}return m}
export function pack(m){const map=new Int32Array(m.p.length/3).fill(-1),K=[];const i=new Uint32Array(m.i.length);for(let k=0;k<i.length;k++){const v=m.i[k];if(map[v]<0){map[v]=K.length;K.push(v)}i[k]=map[v]}const pick=(a,c)=>{const o=new Float32Array(K.length*c);K.forEach((v,k)=>{for(let q=0;q<c;q++)o[k*c+q]=a[v*c+q]});return o};return{p:pick(m.p,3),n:pick(m.n,3),i,...(m.uv?{uv:pick(m.uv,2)}:{})}}
// keep only triangles whose middle passes the test
export const keep=(m,t)=>{const o=[];for(let k=0;k<m.i.length;k+=3){const a=m.i[k]*3,b=m.i[k+1]*3,c=m.i[k+2]*3,p=m.p;if(t((p[a]+p[b]+p[c])/3,(p[a+1]+p[b+1]+p[c+1])/3,(p[a+2]+p[b+2]+p[c+2])/3))o.push(m.i[k],m.i[k+1],m.i[k+2])}return pack({...m,i:new Uint32Array(o)})};
// break up long edges, so baked light has enough points to follow
export function split(m,len=.03){let p=[...m.p],n=[...m.n],uv=m.uv?[...m.uv]:null,i=[...m.i];for(let pass=0;pass<8;pass++){const mid=new Map(),o=[];let any=false;const L=(a,b)=>hypot(p[a*3]-p[b*3],p[a*3+1]-p[b*3+1],p[a*3+2]-p[b*3+2]),half=(a,b)=>{const k=a<b?a*4194304+b:b*4194304+a;let v=mid.get(k);if(v===undefined){v=p.length/3;for(let c=0;c<3;c++)p.push((p[a*3+c]+p[b*3+c])/2);const q=nrm([0,1,2].map(c=>n[a*3+c]+n[b*3+c]));n.push(...q);if(uv)uv.push((uv[a*2]+uv[b*2])/2,(uv[a*2+1]+uv[b*2+1])/2);mid.set(k,v)}return v};
    for(let k=0;k<i.length;k+=3){const v=[i[k],i[k+1],i[k+2]],e=[0,1,2].map(q=>L(v[q],v[(q+1)%3])>len);const c=e[0]+e[1]+e[2];if(!c){o.push(...v);continue}any=true;const h=[0,1,2].map(q=>e[q]?half(v[q],v[(q+1)%3]):-1);if(c===3)o.push(v[0],h[0],h[2],h[0],v[1],h[1],h[2],h[1],v[2],h[0],h[1],h[2]);else if(c===2){const s=e.indexOf(false),a=v[s],b=v[(s+1)%3],d=v[(s+2)%3],h1=h[(s+1)%3],h2=h[(s+2)%3];o.push(d,h2,h1,a,b,h1,a,h1,h2)}else{const s=e.indexOf(true),a=v[s],b=v[(s+1)%3],d=v[(s+2)%3];o.push(a,h[s],d,h[s],b,d)}}i=o;if(!any)break}
  return{p:new Float32Array(p),n:new Float32Array(n),i:new Uint32Array(i),...(uv?{uv:new Float32Array(uv)}:{})}}
// ---- built directly, for the small regular things
// grid of points f(i/ni,j/nj); cu/cv close the grid. Normals come from the grid itself
export function sheet(ni,nj,f,{cu=false,cv=false,flip=false,uv=null}={}){const A=cu?ni:ni+1,B=cv?nj:nj+1,p=[],I=[],t=[];for(let i=0;i<A;i++)for(let j=0;j<B;j++){p.push(...f(i/ni,j/nj));if(uv)t.push(...uv(i/ni,j/nj))}for(let i=0;i<ni;i++)for(let j=0;j<nj;j++){const a=i*B+j,b=(i+1)%A*B+j,c=(i+1)%A*B+(j+1)%B,d=i*B+(j+1)%B;flip?I.push(a,c,b,a,d,c):I.push(a,b,c,a,c,d)}return smooth({p:new Float32Array(p),i:new Uint32Array(I),...(uv?{uv:new Float32Array(t)}:{})})}
export function smooth(m){const n=new Float32Array(m.p.length),p=m.p,K=new Map(),key=k=>Math.round(p[k*3]*1e5)+','+Math.round(p[k*3+1]*1e5)+','+Math.round(p[k*3+2]*1e5);for(let k=0;k<m.i.length;k+=3){const[a,b,c]=[m.i[k],m.i[k+1],m.i[k+2]],A=[p[a*3],p[a*3+1],p[a*3+2]],w=crs(sub([p[b*3],p[b*3+1],p[b*3+2]],A),sub([p[c*3],p[c*3+1],p[c*3+2]],A));for(const v of[a,b,c])for(let q=0;q<3;q++)n[v*3+q]+=w[q]}
  for(let k=0;k<n.length/3;k++){const s=key(k),e=K.get(s);if(e)for(let q=0;q<3;q++)e[q]+=n[k*3+q];else K.set(s,[n[k*3],n[k*3+1],n[k*3+2]])}for(let k=0;k<n.length/3;k++)n.set(nrm(K.get(key(k))),k*3);return{...m,n}}
// a left-handed frame turns triangles inside out: put them right again
export const righted=(I,F)=>{if(F.left)for(let k=0;k<I.length;k+=3){const t=I[k+1];I[k+1]=I[k+2];I[k+2]=t}return I};
// hard edges where faces turn more than deg
export function crease(m,deg=35){const c=cos(rad(deg)),F=[],p=m.p,at=new Map(),P=[],N=[],U=[],I=[];const key=k=>Math.round(p[k*3]*1e5)+','+Math.round(p[k*3+1]*1e5)+','+Math.round(p[k*3+2]*1e5);for(let k=0;k<m.i.length;k+=3){const[a,b,d]=[m.i[k],m.i[k+1],m.i[k+2]],A=[p[a*3],p[a*3+1],p[a*3+2]],w=crs(sub([p[b*3],p[b*3+1],p[b*3+2]],A),sub([p[d*3],p[d*3+1],p[d*3+2]],A));F.push([w,nrm(w)]);for(const v of[a,b,d]){const s=key(v);let l=at.get(s);if(!l)at.set(s,l=[]);l.push(k/3)}}
  const seen=new Map();for(let k=0;k<m.i.length;k++){const v=m.i[k],f=F[k/3|0];if(hypot(...f[0])<1e-14)continue;let s=[0,0,0];for(const j of at.get(key(v)))if(dot(F[j][1],f[1])>c)s=add(s,F[j][0]);s=nrm(s);const id=v+'|'+s.map(q=>Math.round(q*200)).join();let o=seen.get(id);if(o===undefined){o=P.length/3;P.push(p[v*3],p[v*3+1],p[v*3+2]);N.push(...s);if(m.uv)U.push(m.uv[v*2],m.uv[v*2+1]);seen.set(id,o)}I.push(o)}
  const T=[];for(let k=0;k+2<I.length;k+=3)T.push(I[k],I[k+1],I[k+2]);return{p:new Float32Array(P),n:new Float32Array(N),i:new Uint32Array(T),...(m.uv?{uv:new Float32Array(U)}:{})}}
export function ears(P){const n=P.length;let A=0;for(let i=0;i<n;i++){const a=P[i],b=P[(i+1)%n];A+=a[0]*b[1]-b[0]*a[1]}const ix=[...P.keys()];if(A<0)ix.reverse();const cr=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]),o=[];let g=0;while(ix.length>3&&g++<9000){let ok=false;for(let i=0;i<ix.length;i++){const m=ix.length,a=P[ix[(i+m-1)%m]],b=P[ix[i]],c=P[ix[(i+1)%m]];if(cr(a,b,c)<=1e-14)continue;let cl=true;for(const j of ix){const p=P[j];if(p===a||p===b||p===c)continue;if(cr(a,b,p)>=-1e-14&&cr(b,c,p)>=-1e-14&&cr(c,a,p)>=-1e-14){cl=false;break}}if(cl){o.push(ix[(i+m-1)%m],ix[i],ix[(i+1)%m]);ix.splice(i,1);ok=true;break}}if(!ok)ix.splice(0,1)}if(ix.length===3)o.push(...ix);return o}
// outline raised in rings: prof [[outset,w],...], negative steps inward, from the base up, closed on top. Frame F puts it in the car
export function raise(P,prof,F,{deg=40,uv=null,base=false,fill=0}={}){let A=0;const n=P.length;for(let i=0;i<n;i++){const a=P[i],b=P[(i+1)%n];A+=a[0]*b[1]-b[0]*a[1]}if(A<0)P=P.slice().reverse();const M=P.map((p,i)=>{const a=P[(i+n-1)%n],b=P[(i+1)%n],e1=nrm([p[0]-a[0],p[1]-a[1],0]),e2=nrm([b[0]-p[0],b[1]-p[1],0]);let m=[-(e1[1]+e2[1]),e1[0]+e2[0]];const l=hypot(...m)||1,k=-max(.35,(m[0]*-e1[1]+m[1]*e1[0])/l);return[m[0]/l/k,m[1]/l/k]}),p=[],q=[],I=[];
  const ring=(s,w)=>{P.forEach((c,i)=>{const x=c[0]+M[i][0]*s,y=c[1]+M[i][1]*s;p.push(...F.at(x,y,w));q.push(...(uv?uv(x,y):[0,0]))})};prof.forEach(r=>ring(...r));for(let r=0;r<prof.length-1;r++)for(let i=0;i<n;i++){const k=(i+1)%n,a=r*n+i,b=r*n+k,c=a+n,d=b+n;I.push(a,b,d,a,d,c)}
  const top=(prof.length-1)*n,L=P.map((c,i)=>[c[0]+M[i][0]*prof[prof.length-1][0],c[1]+M[i][1]*prof[prof.length-1][0]]);if(fill){const w=prof[prof.length-1][1],o=[0,1].map(q=>L.reduce((s,c)=>s+c[q],0)/n),at=(c,k)=>{const x=o[0]+(c[0]-o[0])*k,y=o[1]+(c[1]-o[1])*k;p.push(...F.at(x,y,w));q.push(...(uv?uv(x,y):[0,0]))};for(let r=1;r<fill;r++){L.forEach(c=>at(c,1-r/fill));for(let i=0;i<n;i++){const k=(i+1)%n,a=top+(r-1)*n+i,b=top+(r-1)*n+k;I.push(a,b,b+n,a,b+n,a+n)}}at(o,1);const e=top+(fill-1)*n;for(let i=0;i<n;i++)I.push(e+i,e+(i+1)%n,e+n)}const t=fill?[]:ears(L);for(let k=0;k<t.length;k+=3)I.push(top+t[k],top+t[k+1],top+t[k+2]);if(base)for(let k=0;k<t.length;k+=3)I.push(t[k],t[k+2],t[k+1]);
  return crease({p:new Float32Array(p),i:new Uint32Array(righted(I,F)),...(uv?{uv:new Float32Array(q)}:{})},deg)}
// flat or gently domed sheet inside an outline, with uv
export const flat=(P,F,w=0,uv=(x,y)=>[x,y])=>{const t=ears(P),n=P.length,p=new Float32Array(n*3),nn=new Float32Array(n*3),u=new Float32Array(n*2);P.forEach((c,i)=>{p.set(F.at(c[0],c[1],w),i*3);nn.set(F.w,i*3);u.set(uv(c[0],c[1]),i*2)});return{p,n:nn,uv:u,i:new Uint32Array(righted(t,F))}};
export const lathe=(pr,F,n=48,{deg=35,uv=null}={})=>{const p=[],I=[],t=[],m=pr.length;for(let i=0;i<=n;i++)for(let j=0;j<m;j++){const a=i/n*2*PI,x=pr[j][0]*cos(a),y=pr[j][0]*sin(a);p.push(...F.at(x,y,pr[j][1]));if(uv)t.push(...uv(x,y))}for(let i=0;i<n;i++)for(let j=0;j<m-1;j++){const a=i*m+j,b=a+m;I.push(a,b,b+1,a,b+1,a+1)}return crease({p:new Float32Array(p),i:new Uint32Array(righted(I,F)),...(uv?{uv:new Float32Array(t)}:{})},deg)};
// round or shaped rod along a path. r may be a function of (t) or a section function (t,angle)->[a,b]
export function rod(P,r,{n=12,closed=false,cap=true,up=[0,1,0]}={}){const m=P.length,p=[],I=[];let u0=null;const T=P.map((_,i)=>nrm(sub(P[closed?(i+1)%m:min(m-1,i+1)],P[closed?(i+m-1)%m:max(0,i-1)])));
  for(let i=0;i<m;i++){let u=u0||crs(T[i],up);if(hypot(...u)<1e-3)u=crs(T[i],[1,0,0]);u=nrm(sub(u,mul(T[i],dot(u,T[i]))));u0=u;const v=crs(T[i],u),t=i/(m-1||1);for(let j=0;j<n;j++){const a=j/n*2*PI,[x,y]=typeof r==='function'?(q=>Array.isArray(q)?q:[cos(a)*q,sin(a)*q])(r(t,a)):[cos(a)*r,sin(a)*r];p.push(...add(P[i],add(mul(u,x),mul(v,y))))}}
  const R=closed?m:m-1;for(let i=0;i<R;i++)for(let j=0;j<n;j++){const a=i*n+j,b=i*n+(j+1)%n,c=(i+1)%m*n+j,d=(i+1)%m*n+(j+1)%n;I.push(a,b,d,a,d,c)}if(cap&&!closed)for(const e of[0,m-1]){const o=p.length/3;p.push(...P[e]);for(let j=0;j<n;j++){const a=e*n+j,b=e*n+(j+1)%n;e?I.push(o,a,b):I.push(o,b,a)}}
  return crease({p:new Float32Array(p),i:new Uint32Array(I)},50)}
// a run of stitches along points on a surface. each: position, normal
export function stitch(P,N,{len=.0034,gap=.0014,w=.00052,h=.0005,tilt=0,lift=.0001}={}){let d=[0];for(let i=1;i<P.length;i++)d.push(d[i-1]+hypot(...sub(P[i],P[i-1])));const T=d[d.length-1],n=max(1,Math.floor(T/(len+gap))),p=[],nn=[],I=[];let k=0;const at=s=>{while(k<d.length-2&&d[k+1]<s)k++;const t=clamp((s-d[k])/(d[k+1]-d[k]||1));return[mix(P[k],P[k+1],t),nrm(mix(N[k],N[k+1],t))]};
  for(let i=0;i<n;i++){const s=(i+.5)*T/n;k=0;const[a]=at(max(0,s-len/2)),[b]=at(min(T,s+len/2)),[c,q]=at(s);let t=nrm(sub(b,a)),v=nrm(crs(q,t));if(tilt){t=nrm(add(mul(t,cos(tilt)),mul(v,sin(tilt))));v=nrm(crs(q,t))}const o=p.length/3,pt=(x,y,z)=>{p.push(...add(c,add(mul(t,x),add(mul(v,y),mul(q,z+lift)))))},no=(x,y,z)=>nn.push(...nrm(add(mul(t,x),add(mul(v,y),mul(q,z)))));
    pt(-len/2,0,-h*.5);no(-.7,0,.7);pt(len/2,0,-h*.5);no(.7,0,.7);pt(0,-w,-h*.2);no(0,-.85,.5);pt(0,w,-h*.2);no(0,.85,.5);pt(0,0,h);no(0,0,1);
    for(const g of[[0,2,4],[2,1,4],[1,3,4],[3,0,4]])I.push(...g.map(e=>e+o))}
  return{p:new Float32Array(p),n:new Float32Array(nn),i:new Uint32Array(I)}}
// drop a path onto a solid: walks each point to the surface and reads the normal there
export function drape(f,P,steps=12,e=.0006){const N=[];const Q=P.map(p=>{let[x,y,z]=p,g;for(let k=0;k<steps;k++){g=[(f(x+e,y,z)-f(x-e,y,z))/(2*e),(f(x,y+e,z)-f(x,y-e,z))/(2*e),(f(x,y,z+e)-f(x,y,z-e))/(2*e)];const l=dot(g,g)||1,d=clamp(f(x,y,z)/l,-.01,.01);x-=g[0]*d;y-=g[1]*d;z-=g[2]*d}N.push(nrm(g));return[x,y,z]});return[Q,N]}
// ---- placing
export const mirror=m=>{const p=m.p.slice(),n=m.n.slice(),i=m.i.slice();for(let k=2;k<p.length;k+=3){p[k]=-p[k];n[k]=-n[k]}for(let k=0;k<i.length;k+=3){const t=i[k+1];i[k+1]=i[k+2];i[k+2]=t}return{...m,p,n,i}};
export const move=(m,F)=>{const p=new Float32Array(m.p.length),n=new Float32Array(m.n.length);for(let k=0;k<p.length;k+=3){p.set(F.at(m.p[k],m.p[k+1],m.p[k+2]),k);n.set(F.dir(m.n[k],m.n[k+1],m.n[k+2]),k)}return{...m,p,n,i:F.left?Uint32Array.from(righted([...m.i],F)):m.i}};
export const join=L=>{L=L.flat(9).filter(m=>m&&m.i.length);const nv=L.reduce((s,m)=>s+m.p.length/3,0),ni=L.reduce((s,m)=>s+m.i.length,0),uv=L.some(m=>m.uv),o={p:new Float32Array(nv*3),n:new Float32Array(nv*3),i:new Uint32Array(ni),...(uv?{uv:new Float32Array(nv*2)}:{})};let a=0,b=0;for(const m of L){o.p.set(m.p,a*3);o.n.set(m.n,a*3);if(m.uv)o.uv.set(m.uv,a*2);for(let k=0;k<m.i.length;k++)o.i[b+k]=m.i[k]+a;a+=m.p.length/3;b+=m.i.length}return o};
export const bounds=m=>{const lo=[9,9,9],hi=[-9,-9,-9];for(let k=0;k<m.p.length;k++){lo[k%3]=min(lo[k%3],m.p[k]);hi[k%3]=max(hi[k%3],m.p[k])}return[lo,hi]};
export const rng=(s=7)=>()=>(s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296;
// turn an open sheet so it faces a point
export const toward=(m,q=[-.45,.92,0])=>{let s=0;for(let k=0;k<m.i.length;k+=3){const g=c=>[m.p[m.i[k+c]*3],m.p[m.i[k+c]*3+1],m.p[m.i[k+c]*3+2]],a=g(0),b=g(1),d=g(2),w=crs(sub(b,a),sub(d,a));s+=dot(w,nrm(sub(q,a)))}if(s>0)return m;const i=m.i.slice(),n=m.n.slice();for(let k=0;k<i.length;k+=3){const t=i[k+1];i[k+1]=i[k+2];i[k+2]=t}for(let k=0;k<n.length;k++)n[k]=-n[k];return{...m,i,n}};
export const resample=(P,n)=>{const d=[0];for(let i=1;i<P.length;i++)d.push(d[i-1]+hypot(...sub(P[i],P[i-1])));const T=d[d.length-1],o=[];let k=0;for(let i=0;i<=n;i++){const s=T*i/n;while(k<P.length-2&&d[k+1]<s)k++;const t=clamp((s-d[k])/(d[k+1]-d[k]||1));o.push(mix(P[k],P[k+1],t))}return o};
