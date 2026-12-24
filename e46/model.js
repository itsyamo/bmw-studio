// Loads the car model's pieces and textures.
const T={};let PIECES=[];
async function loadCar(E,say=()=>{}){
  const img=async(n,k,cl)=>{const b=await(await fetch(n)).blob();T[k]=E.tex(await createImageBitmap(b),cl)};
  say(.1);const[j,nb]=await Promise.all([fetch('car.json').then(r=>r.json()),fetch('normals.bin').then(r=>r.ok?r.arrayBuffer():null).catch(()=>null)]);say(.35);
await Promise.all([['t_logo.jpg','logo'],['t_tail.jpg','tail'],['t_mstripe.jpg','mstripe'],['t_w67.jpg','w67'],['t_tyre.jpg','tyre'],['floor.png','floor',1]].map(a=>img(...a).catch(e=>{if(a[1]!=='floor')throw e})));
  if(T.floor)E.floor=T.floor;say(.6);
  const s=atob(j.bin),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);const pad=n=>n+3&~3;
  PIECES=j.pieces.map(m=>{let o=m.off;const qp=new Uint16Array(u.buffer,o,m.nv*3);o+=pad(m.nv*6);const qn=new Int8Array(u.buffer,o,m.nv*4);o+=pad(m.nv*4);const uv=new Float32Array(u.buffer,o,m.nv*2);o+=pad(m.nv*8);const i=m.w===2?new Uint16Array(u.buffer,o,m.ni):new Uint32Array(u.buffer,o,m.ni);
    const p=new Float32Array(m.nv*3),n=new Float32Array(m.nv*3);for(let k=0;k<m.nv;k++)for(let c=0;c<3;c++){p[k*3+c]=m.lo[c]+qp[k*3+c]/65535*m.sc[c];n[k*3+c]=qn[k*4+c]/127}
    return{slot:m.slot,mat:m.mat,g:{p,n,uv,i},ctr:m.lo.map((l,c)=>l+m.sc[c]/2)}});
  smoothPanels(PIECES.filter(q=>q.mat==='paint'||q.slot==='roof').map(q=>q.g),nb);
  say(.75);return j.tables}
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
