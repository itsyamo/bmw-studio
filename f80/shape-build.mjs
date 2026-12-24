// Makes normals.bin for the F80 and E46 pages. Run it again if a car.json changes:  node f80/shape-build.mjs
// Calmer reflections: rebuilds the shading normals of painted panels from the panels themselves, so a wide door skin is not bent by its thin rolled edge, then evens
// out the ripple and carries the curve across the gaps to the next panel. Points never move, so parts still fit. Creases and folds keep their shape.
import fs from 'node:fs';
const V={add:(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sub:(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],mul:(a,s)=>[a[0]*s,a[1]*s,a[2]*s],dot:(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],crs:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],nrm(a){const l=Math.hypot(...a)||1;return[a[0]/l,a[1]/l,a[2]/l]}};
// list: every painted piece at once. turns: how far the smoothing reaches. soft: radians; bends sharper than this are left alone. gap: metres; panels closer than this count as neighbours
function fair(list,{turns=110,soft=.17,gap=.013}={}){
  const P=[],N=[],F=[],ids=[],cl=(x,a,b)=>Math.min(b,Math.max(a,x));
  for(const g of list){const n=g.p.length/3,at=new Map(),id=new Int32Array(n);ids.push(id);
    for(let i=0;i<n;i++){const a=i*3,k=Math.round(g.p[a]*1e4)+'|'+Math.round(g.p[a+1]*1e4)+'|'+Math.round(g.p[a+2]*1e4),m=V.nrm([g.n[a],g.n[a+1],g.n[a+2]]);let l=at.get(k);if(!l)at.set(k,l=[]);let j=l.find(j=>V.dot(V.nrm(N[j]),m)>.94);if(j==null){j=N.length;N.push(m);P.push([g.p[a],g.p[a+1],g.p[a+2]]);F.push([0,0,0]);l.push(j)}else N[j]=V.add(N[j],m);id[i]=j}}
  const c=N.length,E=new Map(),X=new Float64Array(c*3),D=new Float64Array(c*3),W=new Float64Array(c),rim=new Uint8Array(c),big=new Float64Array(c);
  // each edge is weighted by the triangles beside it (cotangents); each corner's normal by the size of the faces that meet there
  list.forEach((g,s)=>{const id=ids[s];for(let t=0;t<g.i.length;t+=3){const q=[0,1,2].map(k=>id[g.i[t+k]]);if(q[0]===q[1]||q[1]===q[2]||q[0]===q[2])continue;
    let f=V.crs(V.sub(P[q[1]],P[q[0]]),V.sub(P[q[2]],P[q[0]]));if(V.dot(f,N[q[0]])+V.dot(f,N[q[1]])+V.dot(f,N[q[2]])<0)f=V.mul(f,-1);const ar=Math.hypot(...f);
    for(let k=0;k<3;k++){const a=q[k],b=q[(k+1)%3],o=P[q[(k+2)%3]],u=V.sub(P[a],o),v=V.sub(P[b],o),w=cl(V.dot(u,v)/(Math.hypot(...V.crs(u,v))||1e-9),.05,4),h=a<b?a*c+b:b*c+a,e=E.get(h);if(e){e[0]+=w;e[1]++}else E.set(h,[w,1]);
      if(ar>1e-10&&V.dot(f,V.nrm(N[a]))/ar>.5){F[a]=V.add(F[a],V.mul(f,ar**.35));big[a]+=ar}}}});
  for(let j=0;j<c;j++)X.set(V.nrm(big[j]?F[j]:N[j]),j*3);
  for(const[h,e]of E)if(e[1]===1){rim[h/c|0]=1;rim[h%c]=1}
  // neighbours across a shut line
  if(gap){const cell=new Map(),ck=(x,y,z)=>x+'|'+y+'|'+z,near=new Set();P.forEach((p,j)=>{const k=ck(...p.map(v=>Math.floor(v/gap)));cell.get(k)?.push(j)??cell.set(k,[j])});
    P.forEach((p,j)=>{const q=p.map(v=>Math.floor(v/gap));for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(let d=-1;d<2;d++)for(const i of cell.get(ck(q[0]+a,q[1]+b,q[2]+d))||[]){if(i<=j)continue;const h=j*c+i;if(E.has(h)||Math.hypot(...V.sub(P[i],p))>gap||X[i*3]*X[j*3]+X[i*3+1]*X[j*3+1]+X[i*3+2]*X[j*3+2]<.95)continue;near.add(h)}});for(const h of near)E.set(h,[1.2,0])}
  const m=E.size,A=new Int32Array(m),B=new Int32Array(m),Wa=new Float64Array(m),Wb=new Float64Array(m);let z=0;for(const[h,e]of E){const a=h/c|0,b=h%c,d=Math.acos(cl(X[a*3]*X[b*3]+X[a*3+1]*X[b*3+1]+X[a*3+2]*X[b*3+2],-1,1)),w=e[0]*Math.exp(-d*d/(soft*soft));A[z]=a*3;B[z]=b*3;W[a]+=Wa[z]=rim[a]&&e[1]>1?0:w;W[b]+=Wb[z]=rim[b]&&e[1]>1?0:w;z++}
  for(let r=0;r<turns*2;r++){const s=r&1?-.52:.5;D.fill(0);for(let e=0;e<m;e++){const a=A[e],b=B[e],wa=Wa[e],wb=Wb[e];for(let k=0;k<3;k++){const d=X[b+k]-X[a+k];D[a+k]+=d*wa;D[b+k]-=d*wb}}
    for(let j=0;j<c;j++){if(!W[j])continue;const o=j*3,f=s/W[j],x=X[o]+D[o]*f,y=X[o+1]+D[o+1]*f,q=X[o+2]+D[o+2]*f,l=Math.sqrt(x*x+y*y+q*q)||1;X[o]=x/l;X[o+1]=y/l;X[o+2]=q/l}}
  list.forEach((g,s)=>{const id=ids[s];for(let i=0;i<id.length;i++)for(let k=0;k<3;k++)g.n[i*3+k]=X[id[i]*3+k]})}
for(const[car,opt]of[['f80',{turns:140}],['e46',{turns:220}]]){
  const dir=new URL('../'+car+'/',import.meta.url),j=JSON.parse(fs.readFileSync(new URL('car.json',dir))),b=Buffer.from(j.bin,'base64'),u=new Uint8Array(b),pad=n=>n+3&~3,take=(T,o,n)=>new T(u.slice(o,o+n*T.BYTES_PER_ELEMENT).buffer);
  const L=j.pieces.filter(m=>m.mat==='paint'||m.slot==='roof').map(m=>{let o=m.off;const qp=take(Uint16Array,o,m.nv*3);o+=pad(m.nv*6);const qn=take(Int8Array,o,m.nv*4);o+=pad(m.nv*4)+pad(m.nv*8);const i=take(m.w===2?Uint16Array:Uint32Array,o,m.ni),p=new Float32Array(m.nv*3),n=new Float32Array(m.nv*3);for(let k=0;k<m.nv;k++)for(let c=0;c<3;c++){p[k*3+c]=m.lo[c]+qp[k*3+c]/65535*m.sc[c];n[k*3+c]=qn[k*4+c]/127}return{p,n,i}});
  fair(L,opt);
  // each normal folded onto a square: two 16-bit numbers
  const out=new Int16Array(L.reduce((a,g)=>a+g.p.length/3*2,0));let o=0;for(const g of L)for(let k=0;k<g.n.length;k+=3){const[x,y,z]=g.n.subarray(k,k+3),s=Math.abs(x)+Math.abs(y)+Math.abs(z);let a=x/s,c=y/s;if(z<0)[a,c]=[(1-Math.abs(c))*(a<0?-1:1),(1-Math.abs(a))*(c<0?-1:1)];out[o++]=Math.round(a*32767);out[o++]=Math.round(c*32767)}
  fs.writeFileSync(new URL('normals.bin',dir),Buffer.from(out.buffer));console.log(car,L.length+' pieces',out.length/2+' points',out.byteLength+' bytes')}
