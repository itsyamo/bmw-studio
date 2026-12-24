// Loads the car, its measured surfaces and the page's own textures.
const T={},WHEEL={};let PIECES=[];
async function loadCar(E,say=()=>{}){
  const img=async(n,k,cl)=>{T[k]=E.tex(await createImageBitmap(await(await fetch(n)).blob()),cl)},json=async n=>(await fetch(n)).json();
  const[tables,wheel]=await Promise.all([json('tables.json'),json('wheel.json'),img('t_wheel.jpg','wheel'),img('t_badge.jpg','badge'),E.load('./',say,window.M3Lighting?.read?.().id)]);
  PIECES=E.pieces;T.tread=E.tex(treadArt());
  for(const[k,m]of Object.entries(wheel)){const s=atob(m.d),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);const pad=n=>n+3&~3;let o=0;
    const qp=new Uint16Array(u.buffer,o,m.nv*3);o+=pad(m.nv*6);const qn=new Int8Array(u.buffer,o,m.nv*4);o+=pad(m.nv*4);const uv=new Float32Array(u.buffer,o,m.nv*2);o+=pad(m.nv*8);const i=m.w===2?new Uint16Array(u.buffer,o,m.ni):new Uint32Array(u.buffer,o,m.ni);
    const p=new Float32Array(m.nv*3),n=new Float32Array(m.nv*3);for(let k=0;k<m.nv;k++)for(let c=0;c<3;c++){p[k*3+c]=m.lo[c]+qp[k*3+c]/65535*m.sc[c];n[k*3+c]=qn[k*4+c]/127}WHEEL[k]={p,n,uv,i}}
  return tables}
