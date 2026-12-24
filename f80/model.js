// Loads the car model's pieces and textures.
const T={};let PIECES=[];
async function loadCar(E,say=()=>{}){
  const img=async(n,k,cl)=>{const b=await(await fetch(n)).blob();T[k]=E.tex(await createImageBitmap(b),cl)};
  say(.1);const[j,nb]=await Promise.all([fetch('car.json').then(r=>r.json()),fetch('normals.bin').then(r=>r.ok?r.arrayBuffer():null).catch(()=>null)]);say(.35);
  await Promise.all([['t_trim.jpg','trim'],['t_trim_orm.jpg','trimO'],['t_lamp.jpg','lamp'],['t_lamp_orm.jpg','lampO'],['t_lamp_n.png','lampN'],['t_drl.png','drl'],['t_tail_red.jpg','tailR'],['t_tail_smoke.jpg','tailS'],['t_tail_black.jpg','tailB'],['t_tail_glow.jpg','tailG'],['t_under.jpg','under'],['t_tyre.jpg','tyre'],['floor.png','floor',1]].map(a=>img(...a).catch(e=>{if(a[1]!=='floor')throw e})));
  if(T.floor)E.floor=T.floor;say(.6);
  const s=atob(j.bin),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);const pad=n=>n+3&~3;
  PIECES=j.pieces.map(m=>{let o=m.off;const qp=new Uint16Array(u.buffer,o,m.nv*3);o+=pad(m.nv*6);const qn=new Int8Array(u.buffer,o,m.nv*4);o+=pad(m.nv*4);const uv=new Float32Array(u.buffer,o,m.nv*2);o+=pad(m.nv*8);const i=m.w===2?new Uint16Array(u.buffer,o,m.ni):new Uint32Array(u.buffer,o,m.ni);
    const p=new Float32Array(m.nv*3),n=new Float32Array(m.nv*3);for(let k=0;k<m.nv;k++)for(let c=0;c<3;c++){p[k*3+c]=m.lo[c]+qp[k*3+c]/65535*m.sc[c];n[k*3+c]=qn[k*4+c]/127}
    return{slot:m.slot,mat:m.mat,g:{p,n,uv,i},ctr:m.lo.map((l,c)=>l+m.sc[c]/2)}});
  smoothPanels(PIECES.filter(q=>q.mat==='paint'||q.slot==='roof').map(q=>q.g),nb);
  splitTrim();
  say(.75);return j.tables}
// The window surrounds and B-pillars share a mesh with the wheel wells. Pull them out so they can wear gloss Shadow Line black.
function splitTrim(){const q=PIECES.find(q=>q.slot==='body'&&q.mat==='trim'),{p,i}=q.g,at=new Map(),up=[],find=a=>{while(up[a]!==a)a=up[a]=up[up[a]];return a},id=new Int32Array(p.length/3);
  for(let k=0;k<id.length;k++){const s=[0,1,2].map(c=>Math.round(p[k*3+c]*2e3)).join();if(!at.has(s)){at.set(s,up.length);up.push(up.length)}id[k]=at.get(s)}
  for(let t=0;t<i.length;t+=3){up[find(id[i[t]])]=find(id[i[t+1]]);up[find(id[i[t+1]])]=find(id[i[t+2]])}
  const low=new Map(),mid=new Map();for(let k=0;k<id.length;k++){const r=find(id[k]);low.set(r,Math.min(low.get(r)??9,p[k*3+1]));mid.set(r,Math.min(mid.get(r)??9,Math.abs(p[k*3+2])))}
  const a=[],b=[];for(let t=0;t<i.length;t+=3){const r=find(id[i[t]]);(low.get(r)>.88&&mid.get(r)>.585?a:b).push(i[t],i[t+1],i[t+2])}
  q.g={...q.g,i:new Uint32Array(b)};PIECES.push({...q,slot:'shadow',g:{...q.g,i:new Uint32Array(a)}})}
// The 666M wheel: baked shading, plus each point's distance below the machined face and that face's slope.
let OEM=null;
async function loadWheel(){const j=await(await fetch('wheel.json')).json(),pad=n=>n+3&~3,un=m=>{const s=atob(m.bin),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u};
  const rd=(m,ex,uv)=>{const u=un(m);let o=0;const qp=new Uint16Array(u.buffer,o,m.nv*3);o=pad(m.nv*6);const qn=new Int8Array(u.buffer,o,m.nv*4);o+=m.nv*4;let qe,t;if(ex){qe=new Int8Array(u.buffer,o,m.nv*2);o+=pad(m.nv*2)}if(uv){t=new Float32Array(u.buffer,o,m.nv*2);o+=m.nv*8}const i=new Uint16Array(u.buffer,o,m.ni);
    const p=new Float32Array(m.nv*3),n=new Float32Array(m.nv*3),e=ex?new Float32Array(m.nv*3):null;for(let k=0;k<m.nv;k++){for(let c=0;c<3;c++){p[k*3+c]=m.lo[c]+qp[k*3+c]/65535*m.sc[c];n[k*3+c]=qn[k*4+c]/127}if(ex){e[k*3]=qn[k*4+3]/127;e[k*3+1]=qe[k*2]/2e4;e[k*3+2]=qe[k*2+1]/100}}return{p,n,i,...(ex?{ex:e}:{}),...(uv?{uv:t}:{})}};
  OEM={rim:rd(j.rim,1,0),cap:rd(j.cap,0,1),join:j.join,hub:j.hub,lug:j.lug}}
// The cabin: each point carries the daylight that reaches it.
let CAB=null;
async function loadCabin(E){const img=async(n,k)=>{const b=await(await fetch(n)).blob();T[k]=E.tex(await createImageBitmap(b))};const[j]=await Promise.all([fetch('cabin.json').then(r=>r.json()),...[['t_gauge.jpg','gauge'],['t_screen.jpg','screen'],['t_climate.jpg','climate'],['t_knob.jpg','knob'],['t_badge.jpg','badge'],['t_perf.png','perf']].map(a=>img(...a))]);
  const s=atob(j.bin),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);const pad=n=>n+3&~3;
  CAB=j.parts.map(m=>{let o=m.off;const qp=new Uint16Array(u.buffer,o,m.nv*3);o+=pad(m.nv*6);const qn=new Int8Array(u.buffer,o,m.nv*4);o+=m.nv*4;let uv;if(m.uv){uv=new Float32Array(u.buffer,o,m.nv*2);o+=m.nv*8}const i=m.w===2?new Uint16Array(u.buffer,o,m.ni):new Uint32Array(u.buffer,o,m.ni);
    const p=new Float32Array(m.nv*3),n=new Float32Array(m.nv*3),ex=new Float32Array(m.nv*3);for(let k=0;k<m.nv;k++){for(let c=0;c<3;c++){p[k*3+c]=m.lo[c]+qp[k*3+c]/65535*m.sc[c];n[k*3+c]=qn[k*4+c]/127}ex[k*3]=qn[k*4+3]/127}return{m:m.m,g:{p,n,ex,i,...(uv?{uv}:{})}}})
  if(window.F80Interior)try{CAB=await F80Interior.load(E,CAB)}
  catch(error){console.warn('Using the base F80 cabin.',error)}
}
// GLB reader: geometry, node transforms, base colour textures
async function readGLB(buf,eng){
  const dv=new DataView(buf);if(dv.getUint32(0,true)!==0x46546C67)throw Error('That file is not a .glb. On Sketchfab, choose the GLB format when downloading.');
  let off=12,js,bin;while(off<dv.byteLength){const l=dv.getUint32(off,true),t=dv.getUint32(off+4,true);if(t===0x4E4F534A)js=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,off+8,l)));else if(t===0x004E4942)bin=off+8;off+=8+l}
  const bad=(js.extensionsRequired||[]).filter(x=>/draco|meshopt/i.test(x));if(bad.length)throw Error('This model is compressed ('+bad.join(', ')+'), which this page cannot read. Export it as an uncompressed .glb.');
  const CT={5120:Int8Array,5121:Uint8Array,5122:Int16Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array},NC={SCALAR:1,VEC2:2,VEC3:3,VEC4:4};
  const acc=(i,fl)=>{const a=js.accessors[i],n=NC[a.type],T=CT[a.componentType],out=new(fl?Float32Array:Uint32Array)(a.count*n);if(a.bufferView==null)return out;const bv=js.bufferViews[a.bufferView],st=bv.byteStride||n*T.BYTES_PER_ELEMENT,b0=bin+(bv.byteOffset||0)+(a.byteOffset||0);const nm=a.normalized?({5120:127,5121:255,5122:32767,5123:65535})[a.componentType]:1;
    const g={5120:'getInt8',5121:'getUint8',5122:'getInt16',5123:'getUint16',5125:'getUint32',5126:'getFloat32'}[a.componentType];for(let k=0;k<a.count;k++)for(let c=0;c<n;c++)out[k*n+c]=dv[g](b0+k*st+c*T.BYTES_PER_ELEMENT,true)/nm;return out};
  const texs=await Promise.all((js.images||[]).map(async im=>{if(im.bufferView==null)return null;const bv=js.bufferViews[im.bufferView];try{return eng.tex(await createImageBitmap(new Blob([new Uint8Array(buf,bin+(bv.byteOffset||0),bv.byteLength)],{type:im.mimeType}),{resizeWidth:1024,resizeHeight:1024}))}catch{return null}}));
  const mats=(js.materials||[]).map(m=>{const p=m.pbrMetallicRoughness||{},sg=m.extensions?.KHR_materials_pbrSpecularGlossiness,c=(sg?.diffuseFactor||p.baseColorFactor||[1,1,1,1]),t=(sg?.diffuseTexture||p.baseColorTexture)?.index;
    return{name:m.name||'',c:c.slice(0,3),...(m.alphaMode==='BLEND'?{glass:1,a:Math.min(.95,Math.max(.12,c[3]))}:{}),m:sg?0:p.metallicFactor??1,r:sg?1-(sg.glossinessFactor??1):p.roughnessFactor??1,k:0,e:(m.emissiveFactor||[0,0,0]).map(x=>x*.6),t:t!=null?texs[js.textures[t].source]:null}});
  const out=[];const walk=(i,P)=>{const n=js.nodes[i];let L=n.matrix?new Float32Array(n.matrix):M4.mul(M4.mul(M4.tr(...(n.translation||[0,0,0])),M4.quat(n.rotation||[0,0,0,1])),M4.sc(...(n.scale||[1,1,1])));const W=M4.mul(P,L);
    if(n.mesh!=null)for(const pr of js.meshes[n.mesh].primitives){if((pr.mode??4)!==4||pr.attributes.POSITION==null)continue;const g={p:acc(pr.attributes.POSITION,1)};g.i=pr.indices!=null?acc(pr.indices):null;
      if(pr.attributes.NORMAL!=null)g.n=acc(pr.attributes.NORMAL,1);else{g.n=new Float32Array(g.p.length);const N=(g.i||g.p).length/(g.i?1:3);for(let k=0;k<N;k+=3){const q=[0,1,2].map(j=>g.i?g.i[k+j]:k+j),a=q.map(j=>[g.p[j*3],g.p[j*3+1],g.p[j*3+2]]),nn=V.crs(V.sub(a[1],a[0]),V.sub(a[2],a[0]));q.forEach(j=>{for(let c=0;c<3;c++)g.n[j*3+c]+=nn[c]})}}
      if(pr.attributes.TEXCOORD_0!=null)g.uv=acc(pr.attributes.TEXCOORD_0,1);
      out.push({g,M:W,mat:{...(mats[pr.material]||{c:[.6,.6,.6],m:0,r:.6})}})}
    (n.children||[]).forEach(c=>walk(c,W))};
  js.scenes[js.scene||0].nodes.forEach(n=>walk(n,M4.id()));if(!out.length)throw Error('No geometry found in that file.');return out;
}
