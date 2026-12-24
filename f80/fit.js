// Measured surfaces of the car, and the geometry tools that build parts onto them. Metres: +x forward, y up, +z is the car's right side.
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),sst=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
const lin=h=>{const n=parseInt(h.slice(1),16);return[n>>16&255,n>>8&255,n&255].map(c=>(c/255)**2.2)};
const WB=1.399,TRF=.333,TRR=.3385;let FT=null,TOT=0;
const dec=t=>{const s=atob(t.d),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);const q=new Uint16Array(u.buffer),f=new Float32Array(q.length);for(let i=0;i<f.length;i++)f[i]=t.v[0]+q[i]/65535*(t.v[1]-t.v[0]);return{...t,f}};
// smooth (cubic B-spline) lookup, so parts inherit clean curvature
function look2(t,u,v,mir){const[N,M]=t.n;let a=(u-t.a[0])/(t.a[1]-t.a[0])*(N-1),b=(v-t.b[0])/(t.b[1]-t.b[0])*(M-1);const i=Math.floor(a),j=Math.floor(b),x=a-i,y=b-j;const w=t=>{const s=1-t;return[s*s*s/6,(3*t*t*t-6*t*t+4)/6,(3*s*s*s-6*s*s+4)/6,t*t*t/6]},A=w(x),B=w(y);let r=0;
  for(let k=0;k<4;k++){let I=i-1+k;if(I<0)I=mir?-I:0;if(I>N-1)I=N-1;for(let l=0;l<4;l++){let J=clamp(j-1+l,0,M-1);if(mir===2&&j-1+l<0)J=1-j-l;r+=A[k]*B[l]*t.f[I*M+J]}}return r}
function setTables(t){FT={...t};for(const k of['skin','front','back','side','top'])FT[k]=dec(t[k]);TOT=t.tot;const n=t.ns,b=t.bot.slice();
  for(let k=0;k<30;k++){const c=b.slice();for(let i=1;i<n-1;i++)b[i]=(c[i-1]+2*c[i]+c[i+1])/4}FT.bs=b;
  let s=0;for(let i=0;i<=600;i++){const q=i/600*TOT*.4;if(raw(q,.25)[0]<1.815){s=q;break}}FT.sF=s;for(let i=0;i<=600;i++){const q=TOT-i/600*TOT*.4;if(raw(q,.28)[0]>-1.80){s=TOT-q;break}}FT.sR=s;
  const gs=(a,k,m)=>{for(let r=0;r<k;r++){const c=a.slice();for(let i=0;i<a.length;i++){const l=i?c[i-1]:(m?c[1]:c[0]),h=i<a.length-1?c[i+1]:(m?c[a.length-2]:c[i]);a[i]=(l+2*c[i]+h)/4}}return a};
  FT.lp=Array.from({length:201},(_,i)=>Math.max(...[.185,.205,.23,.26].map(y=>look2(FT.skin,i/200*FT.sF*1.05,y,1))));gs(FT.lp,260,1);FT.ly=Array.from({length:201},(_,i)=>at1(b,i/200*FT.sF*1.05/TOT*(n-1)));gs(FT.ly,260,1);
  FT.edge=[];for(let i=0;i<=40;i++){const z=i/40*.66;let x=-2.45;while(x<-2&&deckT(x,z)[1]<.985)x+=.004;FT.edge.push([x,deckT(x+.012,z)[1],deckT(x+.12,z)[1]])}
  for(const c of[0,1,2]){const a=FT.edge.map(e=>e[c]);const n0=a.length;for(let r=0;r<40;r++){const q=a.slice();for(let i=0;i<n0;i++)a[i]=((i?q[i-1]:q[1])+2*q[i]+(i<n0-1?q[i+1]:2*q[i]-q[i-1]))/4}FT.edge.forEach((e,i)=>e[c]=a[i])}}
const at1=(a,i)=>{const k=Math.floor(clamp(i,0,a.length-1.001)),t=i-k;return a[k]+(a[k+1]-a[k])*t};
function raw(s,y){let k=1;if(s<0){s=-s;k=-1}if(s>TOT){s=2*TOT-s;k=-k}const i=s/TOT*(FT.ns-1),d=look2(FT.skin,s,y,1);return[at1(FT.rx,i)+at1(FT.nx,i)*d,y,k*(at1(FT.rz,i)+at1(FT.nz,i)*d)]}
const lipBase=s=>{const k=s<0?-1:1,a=Math.abs(s),i=a/TOT*(FT.ns-1),q=a/(FT.sF*1.05)*200,d=at1(FT.lp,q);return[[at1(FT.rx,i)+at1(FT.nx,i)*d,0,k*(at1(FT.rz,i)+at1(FT.nz,i)*d)],at1(FT.ly,q)]};
const nout=s=>{let k=1;if(s<0){s=-s;k=-1}if(s>TOT){s=2*TOT-s;k=-k}const i=s/TOT*(FT.ns-1);return V.nrm([at1(FT.nx,i),0,k*at1(FT.nz,i)])};
const mk=(f,h,ref)=>(a,b,o=0)=>{const p=f(a,b),u=V.sub(f(a+h,b),f(a-h,b)),v=V.sub(f(a,b+h),f(a,b-h));let n=V.nrm(V.crs(u,v));if(V.dot(n,ref(a,b,p))<0)n=V.mul(n,-1);const r=V.add(p,V.mul(n,o));r.n=n;return r};
const skin=mk((s,y)=>raw(s,y),.012,s=>nout(s)),skinN=(s,y)=>skin(s,y).n,botAt=s=>{s=Math.abs(s);if(s>TOT)s=2*TOT-s;return at1(FT.bs,s/TOT*(FT.ns-1))};
const front=mk((z,y)=>[look2(FT.front,Math.abs(z),y,1),y,z],.012,()=>[1,0,0]),back=mk((z,y)=>[look2(FT.back,Math.abs(z),y,1),y,z],.012,()=>[-1,0,0]);
const side=mk((x,y)=>[x,y,look2(FT.side,x,y)],.012,()=>[0,0,1]),deckT=mk((x,z)=>[x,look2(FT.top,x,Math.abs(z),2),z],.012,()=>[0,1,0]);
const edge=z=>{const a=clamp(Math.abs(z)/.66*40,0,39.99),i=Math.floor(a),t=a-i,E=FT.edge;return[0,1,2].map(c=>E[i][c]+(E[i+1][c]-E[i][c])*t)};
// ---- mesh helpers. A "soup" is a flat list of triangle corners.
function finish(t,deg=38){const n=t.length,P=new Float32Array(n*3),N=new Float32Array(n*3),c=Math.cos(deg*Math.PI/180),mp=new Map(),ks=new Array(n),fn=[];
  for(let i=0;i<n;i+=3){const w=V.crs(V.sub(t[i+1],t[i]),V.sub(t[i+2],t[i]));fn.push([w,V.nrm(w)])}
  for(let i=0;i<n;i++){const p=t[i],k=Math.round(p[0]*2e4)*73856093^Math.round(p[1]*2e4)*19349663^Math.round(p[2]*2e4)*83492791;ks[i]=k;let l=mp.get(k);if(!l)mp.set(k,l=[]);l.push(i/3|0)}
  for(let i=0;i<n;i++){P.set(t[i],i*3);if(t[i].pn){N.set(t[i].pn,i*3);continue}const f=fn[i/3|0];let s=[0,0,0];for(const j of mp.get(ks[i]))if(V.dot(fn[j][1],f[1])>c)s=V.add(s,fn[j][0]);N.set(V.nrm(s),i*3)}
  return{p:P,n:N}}
const mir=t=>{const o=[];for(let i=0;i<t.length;i+=3)for(const j of[0,2,1]){const p=t[i+j],r=[p[0],p[1],-p[2]];if(p.pn)r.pn=[p.pn[0],p.pn[1],-p.pn[2]];o.push(r)}return o},both=t=>t.concat(mir(t));
function tube(ni,nj,f,cap=true){const g=[];for(let i=0;i<=ni;i++){const r=[];for(let j=0;j<nj;j++)r.push(f(i/ni,j));g.push(r)}const o=[];
  for(let i=0;i<ni;i++)for(let j=0;j<nj;j++){const k=(j+1)%nj;o.push(g[i][j],g[i+1][j],g[i+1][k],g[i][j],g[i+1][k],g[i][k])}
  if(cap)for(const[r,s]of[[g[0],1],[g[ni],0]]){const m=[0,1,2].map(c=>r.reduce((a,p)=>a+p[c],0)/nj);for(let j=0;j<nj;j++){const k=(j+1)%nj;s?o.push(m,r[j],r[k]):o.push(m,r[k],r[j])}}return o}
function sheet(ni,nj,f){const o=[],g=[];for(let i=0;i<=ni;i++){g.push([]);for(let j=0;j<=nj;j++)g[i].push(f(i/ni,j/nj))}for(let i=0;i<ni;i++)for(let j=0;j<nj;j++)o.push(g[i][j],g[i+1][j],g[i+1][j+1],g[i][j],g[i+1][j+1],g[i][j+1]);return o}
// flat plate with eased edges
function plate(pts,t){const n=pts.length,c=[0,1,2].map(k=>pts.reduce((a,p)=>a+p[k],0)/n),L=Math.hypot(...t),e=Math.min(L*.35,.0022),dir=V.mul(t,1/L);const ring=(k,s)=>pts.map((p,i)=>{const a=pts[(i+n-1)%n],b=pts[(i+1)%n];let m=V.sub(V.add(V.nrm(V.sub(a,p)),V.nrm(V.sub(b,p))),[0,0,0]);const l=Math.hypot(...m);let q=p;if(s){const inw=l>.05?V.mul(m,1/l):V.nrm(V.sub(c,p));const sg=V.dot(inw,V.sub(c,p))<0?-1:1;q=V.add(p,V.mul(inw,s*sg))}return V.add(q,V.mul(dir,k))});
  const R=[ring(-L/2,e),ring(-L/2+e,0),ring(L/2-e,0),ring(L/2,e)],o=[];for(let r=0;r<3;r++)for(let i=0;i<n;i++){const k=(i+1)%n;o.push(R[r][i],R[r+1][i],R[r+1][k],R[r][i],R[r+1][k],R[r][k])}
  const u=V.nrm(Math.abs(dir[1])>.9?[1,0,0]:V.crs([0,1,0],dir)),v=V.crs(dir,u),P2=pts.map((p,i)=>{const q=[V.dot(p,u),V.dot(p,v)];q.i=i;return q});for(const tr of ears(P2)){const[a,b,d]=tr.map(q=>q.i);o.push(R[0][a],R[0][d],R[0][b],R[3][a],R[3][b],R[3][d])}return o}
const rod=(a,b,r,n=10)=>{const d=V.nrm(V.sub(b,a)),u=V.nrm(V.crs(d,Math.abs(d[1])>.9?[1,0,0]:[0,1,0])),v=V.crs(d,u);return tube(1,n,(i,j)=>{const c=Math.cos(j/n*6.2832),s=Math.sin(j/n*6.2832);return V.add(V.mix(a,b,i),V.add(V.mul(u,c*r),V.mul(v,s*r)))})};
const revolve=(pr,n=72)=>sheet(n,pr.length-1,(u,v)=>{const p=pr[Math.round(v*(pr.length-1))],a=u*6.283185;return[p[0]*Math.cos(a),p[0]*Math.sin(a),p[1]]});
const xf=(t,M)=>t.map(p=>M4.pt(M,p));
function round(P,r=.02,k=5){const o=[],n=P.length;for(let i=0;i<n;i++){const a=P[(i+n-1)%n],b=P[i],c=P[(i+1)%n],rr=b[2]??r;const la=Math.hypot(a[0]-b[0],a[1]-b[1]),lc=Math.hypot(c[0]-b[0],c[1]-b[1]),ra=Math.min(rr,la*.48)/la,rc=Math.min(rr,lc*.48)/lc;const p=[b[0]+(a[0]-b[0])*ra,b[1]+(a[1]-b[1])*ra],q=[b[0]+(c[0]-b[0])*rc,b[1]+(c[1]-b[1])*rc];
  for(let j=0;j<=k;j++){const t=j/k,s=1-t;o.push([s*s*p[0]+2*s*t*b[0]+t*t*q[0],s*s*p[1]+2*s*t*b[1]+t*t*q[1]])}}return o}
function ears(P){const n=P.length;let A=0;for(let i=0;i<n;i++){const a=P[i],b=P[(i+1)%n];A+=a[0]*b[1]-b[0]*a[1]}const ix=[...P.keys()];if(A<0)ix.reverse();const cr=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]),o=[];let g=0;
  while(ix.length>3&&g++<4000){let ok=false;for(let i=0;i<ix.length;i++){const m=ix.length,a=P[ix[(i+m-1)%m]],b=P[ix[i]],c=P[ix[(i+1)%m]];if(cr(a,b,c)<=1e-12)continue;let cl=true;for(const j of ix){const p=P[j];if(p===a||p===b||p===c)continue;if(cr(a,b,p)>=-1e-12&&cr(b,c,p)>=-1e-12&&cr(c,a,p)>=-1e-12){cl=false;break}}if(cl){o.push([a,b,c]);ix.splice(i,1);ok=true;break}}if(!ok)ix.splice(0,1)}
  if(ix.length===3)o.push(ix.map(i=>P[i]));return o}
// thin skin over a shape drawn on the car
function patch(map,P,off=.003,lim=.03){const o=[],st=ears(P);while(st.length){const[a,b,c]=st.pop(),l=[[a,b],[b,c],[c,a]].map(([p,q])=>Math.hypot(p[0]-q[0],p[1]-q[1])),m=Math.max(...l);if(m>lim){const i=l.indexOf(m),t=[a,b,c],p=t[i],q=t[(i+1)%3],r=t[(i+2)%3],h=[(p[0]+q[0])/2,(p[1]+q[1])/2];st.push([p,h,r],[h,q,r])}else for(const q of[a,b,c]){const r=map(q[0],q[1],off);r.pn=r.n;o.push(r)}}return o}
// a moulded panel: skin plus rolled edge back to the body
function panel(map,P,h=.008,lim=.03,e=.004){const n=P.length;let A=0;for(let i=0;i<n;i++){const a=P[i],b=P[(i+1)%n];A+=a[0]*b[1]-b[0]*a[1]}const s=A<0?-1:1,inn=P.map((p,i)=>{const a=P[(i+n-1)%n],b=P[(i+1)%n],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return[p[0]-(b[1]-a[1])/l*e*s,p[1]+(b[0]-a[0])/l*e*s]});const o=patch(map,inn,h,lim);const R=[[P,-.012],[P,h*.45],[P.map((p,i)=>[p[0]*.6+inn[i][0]*.4,p[1]*.6+inn[i][1]*.4]),h*.85],[inn,h]].map(([Q,k])=>Q.map(q=>map(q[0],q[1],k)));
  for(let r=0;r<3;r++)for(let i=0;i<n;i++){const k=(i+1)%n;o.push(R[r][i],R[r+1][i],R[r+1][k],R[r][i],R[r+1][k],R[r][k])}return o}
function dens(P,closed,d=.02){const o=[];for(let i=0;i<P.length-(closed?0:1);i++){const a=P[i],b=P[(i+1)%P.length],n=Math.max(1,Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/d));for(let k=0;k<n;k++)o.push([a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n])}if(!closed)o.push(P[P.length-1]);return o}
function band(map,P,w,h=.004,closed=false,base=-.006){P=dens(P,closed);const n=P.length,m=closed?n:n-1;return tube(m,6,(t,j)=>{const i=Math.round(t*m)%n,a=P[closed?(i+n-1)%n:Math.max(0,i-1)],b=P[closed?(i+1)%n:Math.min(n-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,nx=-(b[1]-a[1])/l*w/2,ny=(b[0]-a[0])/l*w/2,[k,q]=[[1,base],[1,h*.55],[.62,h],[-.62,h],[-1,h*.55],[-1,base]][j];return map(P[i][0]+nx*k,P[i][1]+ny*k,q)},!closed)}
const neg=P=>P.map(p=>[-p[0],...p.slice(1)]),duo=(f,P,...a)=>f(P,...a).concat(f(neg(P),...a));
const box=(c,h)=>plate([[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>[c[0]+a*h[0],c[1]+b*h[1],c[2]]),[0,0,2*h[2]]);
// ---- outlines measured on this car, straight on, metres from the centre line
const SH={
  mid:round([[-.305,.352,.05],[-.372,.312,.04],[-.420,.212,.02],[-.40,.196,.02],[.40,.196,.02],[.420,.212,.02],[.372,.312,.04],[.305,.352,.05]],.03),
  refl:round([[.4935,.4675,.004],[.5075,.4455,.004],[.7185,.4455,.004],[.7205,.4675,.004]],.004),
  diff:round([[-.445,.347,.02],[-.545,.245,.02],[.545,.245,.02],[.445,.347,.02]],.02),
  plate:round([[-.1525,.852],[-.1525,.700],[.1525,.700],[.1525,.852]],.010)
};
