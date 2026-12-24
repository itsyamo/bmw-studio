import { lightRig } from './light-rig.js';
import { deploy } from './explosion.js';
import { contactPass } from './occlusion.js';
import * as T from './assets/three.js';

const V = (x=0,y=0,z=0) => new T.Vector3(x,y,z);
const basis = { x: V(1,0,0), y: V(0,0,-1), z: V(0,1,0) };
export const views = {
  iso: V(-.88,.51,1), rearIso: V(.92,.48,-1), front: V(-1), rear: V(1),
  deckIso: V(-.39,1,.54), crossflow: V(.25,.9,-.68),
  intake: V(0,0,1), exhaust: V(0,0,-1), top: V(0,1), bottom: V(0,-1),
};
const accent = new T.Color(0xf58c52);
const mat = new T.Matrix4(), scratch = V();
const targets = new WeakMap();
// Each closed solid belongs to one section family, including instanced
// fasteners. Testing crossings separately within each family keeps the
// cut of the crank distinct from the surrounding iron.
const stockCuts=[
  null,
  [0x596b78,1.0],     // gray iron
  [0xc9d1d4,-1.0],    // light alloy
  [0x9cabbb,.67],     // steels and fasteners
  [0x445661,-.67],    // polymers and coatings
  [0xc8955a,.43],     // copper, bronze
  [0xdad9d0,-.45],    // catalyst, friction material and paper
  [0x5d686f,1.36],    // seals, gaskets and shields
  [0x97adbd,-1.44],   // forged crank and rods
  [0xff9a51,.87]      // selection
];
const highlightLayer=stockCuts.length-1;
function cutLayer(part){
  const m=part.data.material;
  if(m==='cast iron')return 1;
  if(/gasket|heat shield/.test(m))return 7;
  if(/aluminum/.test(m))return 2;
  if(/copper|bronze/.test(m))return 5;
  if(/paper|ceramic|friction/.test(m))return 6;
  if(m==='forged steel'&&part.data.group==='ROT')return 8;
  if(/steel/.test(m))return 3;
  return 4;
}

// Grain lives in the same coordinates as its part. The casting's low
// frequency mottling, fine pits and tool marks remain fixed as it moves.
// Albedo / roughness / surface gradient / ground striations.
// An aggregate sand casting reads differently to a faced or turned surface.
const surface={
  iron:    [.125, .121, .074,0],    head:     [.064,.065,.043,0],
  cast:    [.081, .073, .052,0],    piston:   [.032,.042,.022,.034],
  cover:   [.065, .10,  .045,0],    powder:   [.051,.092,.038,0],
  plastic: [.035, .041, .02, 0],    nylon:    [.028,.038,.012,0],
  rubber:  [.044, .051, .018,0],    hose:     [.055,.064,.022,0],
  skirt:   [.031, .043, .014,.02],  blackbolt:[.046,.054,.019,.022],
  machined:[.018, .037, .007,.071], steel:    [.029,.035,.01, .03],
  journal: [.008, .013, .004,.027], spring:   [.021,.031,.009,.016],
  stainless:[.018,.032, .008,.031], hot:      [.031,.045,.014,.018],
  shield:  [.092, .1,   .032,.033], bronze:   [.025,.041,.014,.024],
  zinc:    [.042, .037, .011,.018], friction: [.14, .113,.052,0],
  ceramic: [.012, .019, .005,0],    wire:     [.026,.052,.017,0],
};
function grain(){
  const dim=256,data=new Uint8Array(dim*dim);
  let seed=1171;
  for(let i=0;i<data.length;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    data[i]=seed>>>24;
  }
  const texture=new T.DataTexture(data,dim,dim,T.RedFormat);
  texture.wrapS=texture.wrapT=T.RepeatWrapping;
  texture.minFilter=T.LinearMipmapLinearFilter;
  texture.magFilter=T.LinearFilter;
  texture.generateMipmaps=true;
  texture.needsUpdate=true;
  return texture;
}
function textured(material,map) {
  const key=material.name;
  if(!surface[key])return;
  const params=new T.Vector4(...surface[key]);
  material.onBeforeCompile=(shader)=>{
    shader.uniforms.castNoise={value:map};
    shader.uniforms.relief={value:params};
    shader.vertexShader='varying vec3 surfaceMM;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nsurfaceMM = position*1000.;');
    shader.fragmentShader='uniform sampler2D castNoise;\nuniform vec4 relief;\nvarying vec3 surfaceMM;\n'+
      shader.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
        // Skewed, independent projections avoid triplanar axis seams. The
        // two pitches correspond to .21 and .31 mm at the finest mip.
        vec2 aUV=surfaceMM.xy+vec2(.57,.89)*surfaceMM.z;
        vec2 bUV=surfaceMM.yz+vec2(-.65,.46)*surfaceMM.x;
        float coarse=texture2D(castNoise,(bUV-.39*aUV)/560.).r-.5;
        float fine=texture2D(castNoise,aUV/54.).r+texture2D(castNoise,bUV/79.).r-1.;
        float grain=fine+.20*coarse;
        // Machine texture is mostly a variation in highlight width.
        float tool=texture2D(castNoise,vec2(surfaceMM.x/31.,(surfaceMM.y+.4*surfaceMM.z)/2310.)).x-.5;
        diffuseColor.rgb*=1.+relief.x*(grain+.18*coarse);
        roughnessFactor=clamp(roughnessFactor+relief.y*grain+relief.w*tool,.09,1.);
      `).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
        vec3 grainX=normalize(dFdx(-vViewPosition)+vec3(1.e-10));
        vec3 grainY=normalize(dFdy(-vViewPosition)+vec3(1.e-10));
        vec3 dg=grainX*dFdx(fine)+grainY*dFdy(fine);
        normal=normalize(normal-dg*relief.z);
      `);
  };
  material.customProgramCacheKey=()=>'s54-surface-3';
}

// Cache a small sample of the actual surface for camera fitting. This keeps
// the long diagonal accessories from dominating the framing at oblique angles.
function support(geom) {
  if(targets.has(geom))return targets.get(geom);
  const p=geom.attributes.position, points=[];
  geom.computeBoundingBox();
  if(p.count>512){
    for(const x of [-1,0,1]) for(const y of [-1,0,1]) for(const z of [-1,0,1]){
      if(!x&&!y&&!z)continue;
      let best=-Infinity, index=0;
      for(let i=0;i<p.count;i++){
        const d=x*p.getX(i)+y*p.getY(i)+z*p.getZ(i);
        if(d>best){best=d;index=i;}
      }
      points.push(V().fromBufferAttribute(p,index));
    }
  }else for(let i=0;i<p.count;i++)points.push(V().fromBufferAttribute(p,i));
  targets.set(geom,points);
  return points;
}

function ambientShadow() {
  const c=document.createElement('canvas');c.width=c.height=256;
  const ctx=c.getContext('2d');
  const grad=ctx.createRadialGradient(128,128,0,128,128,128);
  for(const [at,alpha] of [[0,.36],[.44,.22],[.76,.06],[1,0]])grad.addColorStop(at,`rgba(22,31,43,${alpha})`);
  ctx.fillStyle=grad;ctx.fillRect(0,0,256,256);
  const shadow=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({
    map:new T.CanvasTexture(c),transparent:true,depthWrite:false,toneMapped:false,
  }));
  shadow.rotation.x=-Math.PI/2;
  return shadow;
}

export class Workshop {
  constructor(canvas,dirty,capture=false){
    this.canvas=canvas;
    this.dirty=dirty;
    this.capture=capture;
    this.scene=new T.Scene();
    this.camera=new T.OrthographicCamera(-1,1,1,-1,.001,30);
    this.camera.position.set(-1,1,1);
    this.renderer=new T.WebGLRenderer({canvas, antialias:true, alpha:true, stencil:true,
      powerPreference:'high-performance',preserveDrawingBuffer:capture});
    const r=this.renderer;
    r.setPixelRatio(capture?1:Math.min(devicePixelRatio,1.65));
    r.toneMapping=T.ACESFilmicToneMapping;
    r.toneMappingExposure=.93;
    r.shadowMap.enabled=true;
    r.shadowMap.type=T.PCFShadowMap;
    r.autoClear=false;
    this.orbit=new T.OrbitControls(this.camera,canvas);
    Object.assign(this.orbit,{enableDamping:false, minZoom:.08,maxZoom:160,zoomToCursor:true,
      screenSpacePanning:true,zoomSpeed:1.1,rotateSpeed:.74});
    this.orbit.addEventListener('change',dirty);
    this.ray=new T.Raycaster();
    this.parts=new Map();
    this.drawables=[];
    this.stage=new T.Group();
    this.scene.add(this.stage);
    this.shadow=ambientShadow();
    this.scene.add(this.shadow);
    this.sectionPlane=new T.Plane();
    this.lighting();
    this.prepareSection();
    this.contact=new URLSearchParams(location.search).has('noAO')?null:contactPass(r,capture);
    this.resize();
  }
  lighting(){ this.env=lightRig(this); }
  async load(url,progress){
    const gltf=await new T.GLTFLoader().loadAsync(url,progress);
    this.root=gltf.scene.getObjectByName('S54_ROOT');
    this.meta=this.root.userData;
    this.clips=gltf.animations;
    const textures=grain(), materials=new Set();
    this.root.traverse(node=>{
      const data=node.userData;
      if(!data.part_id)return;
      const meshes=[];
      node.traverse(m=>{
        if(!m.isMesh)return;
        meshes.push(m);
        m.castShadow=m.receiveShadow=!m.material.transparent;
        if(!materials.has(m.material)){
          materials.add(m.material);
          textured(m.material,textures);
          if(m.material.transparent)m.material.depthWrite=false;
        }
      });
      const part={node,data,meshes,hidden:false,removed:false,
        start:node.position.clone(),scale:node.scale.clone(),q:node.quaternion.clone(),
        dir:V(...data.removal_direction).multiplyScalar(data.removal_distance_mm/1000)};
      for(const m of meshes)m.workPart=part;
      this.parts.set(data.part_id,part);
    });
    this.materials=[...materials];
    this.stage.add(this.root);
    this.root.updateMatrixWorld(true);
    this.order=[...this.parts.values()].sort((a,b)=>a.data.sequence-b.data.sequence);
    this.groups=Object.keys(this.meta.groups).filter(key=>this.partsHas(key));
    this.tracks=this.clips.map(clip=>clip.tracks.map(track=>{
      const [id,prop]=track.name.split('.');
      const part=this.parts.get(id);
      if(!part)throw Error('Invalid track '+track.name);
      if(prop==='position'&&clip===gltf.animations[0])part.translates=true;
      return {part,prop,sample:track.createInterpolant(),motion:part.data.motion};
    }));
    this.batch();
    for(const m of this.drawables){
      const layer=cutLayer(m.workPart||m.sources[0].workPart);
      m.layers.enable(layer);
    }
    this.setExploded(0);
    this.applyClip(0,0);
    const bounds=this.bounds();
    this.center=bounds.getCenter(V());
    this.dim=bounds.getSize(V());
    this.shadow.position.copy(this.center);
    this.shadow.position.y=bounds.min.y-.014;
    this.shadow.scale.set(this.dim.x*1.66,this.dim.z*1.68,1);
    this.fit('iso');
    await this.env;
  }
  // Both editions have a matching hierarchy. Swap the geometry in place
  // only after checking the entire file. The viewer keeps its camera, pose,
  // selected mesh, material settings, stencil, batches and animated tracks.
  async swapDetail(url,progress){
    const asset=await new T.GLTFLoader().loadAsync(url,progress);
    const root=asset.scene.getObjectByName('S54_ROOT');
    const next=new Map(),found=new Set();
    if(root?.userData.stage!==7)throw Error('Expected the finished engine');
    root.traverse(node=>{
      const id=node.userData.part_id;
      if(!id)return;
      const p=this.parts.get(id),incoming=[];
      node.traverse(m=>{if(m.isMesh)incoming.push(m);});
      if(!p||found.has(id)||incoming.length!==p.meshes.length||
         node.position.distanceTo(p.start)>.000001||node.quaternion.angleTo(p.q)>.001||
         node.scale.distanceTo(p.scale)>.000001)throw Error('Incompatible engine part '+id);
      found.add(id);
      for(const [i,m] of incoming.entries()){
        const old=p.meshes[i],key=old.geometry;
        if(!m.geometry.getAttribute('position')||m.material.name!==(old.originalMaterial||old.material).name||
           (next.has(key)&&next.get(key)!==m.geometry))throw Error('Incompatible surface '+id);
        next.set(key,m.geometry);
      }
    });
    if(found.size!==this.parts.size)throw Error('Incomplete engine file');
    for(const p of this.order)for(const m of p.meshes){
      m.geometry=next.get(m.geometry);
      if(m.locator)m.locator.geometry=m.geometry;
      if(m.passageShell)m.passageShell.geometry=m.geometry;
    }
    for(const b of this.batches){
      b.geometry=b.sources[0].geometry;
      b.boundingSphere=b.boundingBox=null;
    }
    for(const old of next.keys())old.dispose();
    this.dirty();
  }
  partsHas(key){return this.order.some(p=>p.data.group===key);}
  // Hardware, springs and chain links remain independent in the GLB. Only
  // the render pass is instanced. Ray hits map back to the original nodes.
  batch(){
    this.batches=[];
    const byGeo=new Map();
    for(const part of this.order)for(const mesh of part.meshes){
      const key=mesh.geometry.uuid+mesh.material.uuid;
      if(!byGeo.has(key))byGeo.set(key,[]);
      byGeo.get(key).push(mesh);
    }
    for(const list of byGeo.values()){
      const first=list[0];
      if(list.length<3||first.material.transparent){this.drawables.push(...list);continue;}
      const b=new T.InstancedMesh(first.geometry,first.material,list.length);
      b.instanceMatrix.setUsage(T.DynamicDrawUsage);
      b.castShadow=b.receiveShadow=true;
      b.frustumCulled=false;
      b.sources=list;
      b.hits=[];
      for(const m of list){
        m.layers.disableAll();
        // The source transform continues to be updated for inspection.
      }
      this.stage.add(b);
      this.drawables.push(b);
      this.batches.push(b);
    }
  }
  updateBatches(){
    this.root.updateMatrixWorld(true);
    for(const b of this.batches){
      let n=0;
      for(const m of b.sources)if(m.workPart.node.visible&&m.workPart!==this.selected){
        b.setMatrixAt(n,m.matrixWorld);
        b.hits[n++]=m.workPart;
      }
      b.count=n;
      b.visible=n>0;
      b.instanceMatrix.needsUpdate=true;
      b.boundingSphere=null;
    }
  }
  prepareSection(){
    // Closed, nonintersecting solids leave an odd number of crossings where
    // the plane cuts material. A single double-sided pass finds that parity,
    // leaving the inside of tubes and oilways open.
    this.crossings=new T.Scene();
    this.crossings.matrixWorldAutoUpdate=false;
    this.crossingMaterial=new T.MeshBasicMaterial({
      colorWrite:false,depthWrite:false,depthTest:false,stencilWrite:true,
      stencilFunc:T.AlwaysStencilFunc,side:T.DoubleSide,stencilZPass:this.renderer.getContext().INVERT,
      clippingPlanes:[this.sectionPlane]});
    this.proxies=new WeakMap();
    this.cutLists=stockCuts.map(()=>[]);
    this.cutBounds=new T.Box3();
    this.cutFinish='machined';
    this.hatching={value:0};
    const reset=T.ReplaceStencilOp,quad=new T.PlaneGeometry(12,12);
    this.caps=stockCuts.map((style,layer)=>{
      const [color,slope]=style||[0xd88c51,1];
      const cap=new T.Mesh(quad,new T.MeshBasicMaterial({
        color,side:T.DoubleSide,toneMapped:false,stencilWrite:true,
        stencilRef:0,stencilFunc:T.NotEqualStencilFunc,
        stencilFail:reset,stencilZFail:reset,stencilZPass:reset,
      }));
      cap.renderOrder=layer*2+1;
      cap.material.onBeforeCompile=shader=>this.finishCap(shader,slope);
      return cap;
    });
  }
  finishCap(shader,slope){
      Object.assign(shader.uniforms,{hatching:this.hatching,slope:{value:slope}});
      shader.vertexShader='varying vec2 cutMM;\n'+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\n cutMM=position.xy*1000.;');
      shader.fragmentShader='uniform float hatching,slope; varying vec2 cutMM;\n'+shader.fragmentShader.replace(
        '#include <color_fragment>',`#include <color_fragment>
        // A scale-locked pattern stays on the cutting plane as it moves.
        // Filter the grain and hatch against the actual screen footprint.
        vec2 v=vec2(1.,slope);
        float along=dot(cutMM,normalize(v));
        float grain=fract(sin(dot(floor(cutMM*3.8),vec2(15.13,83.71)))*1379.72)-.5;
        float span=max(.0001,fwidth(along));
        float hatch=abs(fract(along/6.4+.5)-.5)*6.4;
        float rule=(1.-smoothstep(.16-span*.55,.23+span*.55,hatch))*(1.-smoothstep(1.45,4.,span));
        float milled=.90+.086*cos(along*.063)+.055*cos(along*.0168)+.062*grain
          +.057*sin(along*4.72)*(1.-smoothstep(.09,1.18,span));
        float shine=mix(milled,.97-.69*rule,clamp(hatching,0.,1.));
        if(hatching>=0.)diffuseColor.rgb*=shine;
        `);
  }
  cut(axis,value=0,flip=1){
    const enabled=Boolean(axis);
    this.section=enabled;
    if(enabled){
      this.sectionPlane.set(basis[axis].clone().multiplyScalar(flip),-value*.001*flip);
      for(const cap of this.caps){
        this.sectionPlane.coplanarPoint(cap.position);
        cap.quaternion.setFromUnitVectors(V(0,0,1),this.sectionPlane.normal);
        cap.updateMatrixWorld(true);
      }
    }
    if(this.renderer.localClippingEnabled!==enabled){
      this.renderer.localClippingEnabled=enabled;
      for(const m of this.materials){
        m.clippingPlanes=enabled?[this.sectionPlane]:null;
        m.clipShadows=enabled;
        m.needsUpdate=true;
      }
      if(this.selected)this.highlight(this.selected,true);
    }
    this.dirty();
  }
  highlight(part,force=false){
    if(!force&&part===this.selected)return;
    if(this.selected)for(const mesh of this.selected.meshes){
      mesh.material.dispose();
      if(mesh.locator){
        mesh.remove(mesh.locator);
        mesh.locator.material.dispose();
        mesh.locator=null;
      }
      mesh.material=mesh.originalMaterial;
      mesh.layers.mask=mesh.cutMask;
    }
    this.selected=part;
    if(part)for(const mesh of part.meshes){
      mesh.cutMask=mesh.layers.mask;
      mesh.inBatch=mesh.cutMask===0;
      mesh.layers.set(highlightLayer);
      mesh.layers.enable(0);
      mesh.originalMaterial=mesh.material;
      mesh.material=mesh.material.clone();
      mesh.material.onBeforeCompile=mesh.originalMaterial.onBeforeCompile;
      mesh.material.customProgramCacheKey=mesh.originalMaterial.customProgramCacheKey;
      mesh.material.emissive.copy(accent).multiplyScalar(.32);
      mesh.material.color.lerp(accent,.47);
      mesh.material.clippingPlanes=this.section?[this.sectionPlane]:null;
      // Only the selected item gets an X-ray tint where another surface
      // covers it. Use a separate depth test so the visible metal stays lit.
      if(this.which===1){
        const ink=new T.MeshBasicMaterial({color:0xff9950,transparent:true,opacity:.42,
          depthFunc:T.GreaterDepth,depthWrite:false,toneMapped:false});
        mesh.locator=new T.Mesh(mesh.geometry,ink);
        mesh.locator.renderOrder=20;
        mesh.add(mesh.locator);
      }
    }
    this.dirty();
  }
  pick(e){
    const rect=this.canvas.getBoundingClientRect();
    const pt=new T.Vector2(2*(e.clientX-rect.left)/rect.width-1,1-2*(e.clientY-rect.top)/rect.height);
    this.ray.setFromCamera(pt,this.camera);
    if(this.passages)return this.passages.pick(this.ray);
    const candidates=this.drawables.filter(m=>m.isInstancedMesh?m.count:m.workPart.node.visible);
    if(this.selected?.node.visible)for(const m of this.selected.meshes)if(m.inBatch)candidates.push(m);
    for(const h of this.ray.intersectObjects(candidates,false)){
      if(this.section&&this.sectionPlane.distanceToPoint(h.point)<0)continue;
      return h.object.workPart||h.object.hits[h.instanceId];
    }
    return null;
  }
  bounds(parts=this.order,matrix=null){
    if(this.passages)this.passages.layer.updateMatrixWorld(true);
    this.root.updateMatrixWorld(true);
    const bounds=new T.Box3();
    for(const p of parts){
      if(!p.node.visible)continue;
      for(const mesh of p.meshes){
        mat.copy(mesh.matrixWorld);
        if(matrix)mat.premultiply(matrix);
        for(const point of support(mesh.geometry))bounds.expandByPoint(scratch.copy(point).applyMatrix4(mat));
      }
    }
    return bounds;
  }
  fit(name='custom',parts=this.order,padding=1){
    const c=this.camera;
    const dir=(views[name]||c.position.clone().sub(this.orbit.target)).clone().normalize();
    c.up.set(0,1,0);
    if(Math.abs(dir.y)>.99999)c.up.set(0,0,-Math.sign(dir.y));
    c.position.copy(dir).multiplyScalar(6);
    c.lookAt(0,0,0);c.updateMatrixWorld(true);
    let bounds=this.bounds(parts,c.matrixWorldInverse);
    if(bounds.isEmpty())bounds=new T.Box3(V(-.4,-.35,-6.4),V(.4,.35,-5.6));
    const center=bounds.getCenter(V()).applyMatrix4(c.matrixWorld);
    const dimensions=bounds.getSize(V());
    // Keep the entire assembly above the lower toolbars. Symmetric framing
    // otherwise hides the sump and the bottom row of fasteners on phones.
    const phone=this.width<590;
    const extra=!this.capture&&!document.getElementById('extra').hidden;
    const playingService=this.which===1;
    const top=this.capture||playingService?0:(phone?51:58);
    const bottom=this.capture||playingService?0:extra?(innerWidth<=840?99:128):(phone?53:72);
    const fill=this.capture?.91:(phone?.92:.90);
    const roomY=Math.max(this.height*.48,this.height-top-bottom);
    const roomX=this.width-(!this.capture&&phone&&extra?35:0)-(this.calloutSpace?.()||0);
    const h=Math.max(dimensions.x*this.height/Math.max(roomX,1),dimensions.y*this.height/roomY,.009)/fill*padding;
    if(bottom!==top)center.addScaledVector(V(0,1,0).applyQuaternion(c.quaternion),h*(top-bottom)/(2*this.height));
    this.orthoH=h;
    c.zoom=1;
    this.projection();
    c.position.copy(center).addScaledVector(dir,6);
    this.orbit.target.copy(center);
    this.orbit.update();
    this.dirty();
  }
  projection(){
    const c=this.camera,h=(this.orthoH||1)/2,w=h*this.width/this.height;
    Object.assign(c,{left:-w,right:w,top:h,bottom:-h});
    c.updateProjectionMatrix();
  }
  resize(){
    this.width=Math.max(this.canvas.clientWidth,1);
    this.height=Math.max(this.canvas.clientHeight,1);
    this.renderer.setSize(this.width,this.height,false);
    this.projection();
    this.dirty();
  }
  zoom(f){const c=this.camera;c.zoom=T.MathUtils.clamp(c.zoom*f,.08,160);c.updateProjectionMatrix();this.dirty();}
  setExploded(amount,group){deploy(this,amount,group);}
  applyClip(which,t,phase={intake:130,exhaust:83}){
    const clip=this.clips[which];
    if(this.which!==which||this.lastExplode!==this.explode){
      for(const p of this.order){
        p.node.position.copy(p.start);p.node.quaternion.copy(p.q);p.node.scale.copy(p.scale);
      }
      this.lastExplode=this.explode;
      this.which=which;
    }
    if(clip)for(const {part,prop,sample,motion} of this.tracks[which]){
      let when=t;
      if(which===0&&motion.side){
        const delta=motion.side==='intake'?130-phase.intake:phase.exhaust-83;
        if(delta)when=(t+delta/720)%1;
      }
      part.node[prop].fromArray(sample.evaluate(clip.duration*when));
    }
    if(which===0)for(const p of this.order){
      const m=p.data.motion;
      if(!m.travel)continue;
      const delta=m.side==='intake'?130-phase.intake:phase.exhaust-83;
      p.node.position.copy(p.start);p.node.position.x+=delta*.0005*m.travel;
    }
    for(const p of this.order){
      const shown=p.node.scale.x>0&&!p.hidden&&!p.removed&&(!this.only||this.only(p))&&
        (!this.focusGroup||this.focusGroup===p.data.group);
      p.node.visible=shown;
      if(this.explode){
        const moves=p.translates;
        if((!moves&&!p.data.motion.travel)||!clip)p.node.position.copy(p.start);
        p.node.position.add(p.shift);
      }
    }
    this.dirty();
  }
  // A solid wholly on either side has even parity, so its stencil pass
  // can be skipped. Use current world transforms, including moving valves
  // and hidden, repeated or individually selected hardware.
  gatherCuts(unified){
    const lists=this.cutLists,box=this.cutBounds,plane=this.sectionPlane;
    for(const list of lists)list.length=0;
    this.cutCalls=0;
    const hits=m=>{
      if(!m.workPart.node.visible||!m.visible)return false;
      if(!m.geometry.boundingBox)m.geometry.computeBoundingBox();
      box.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld);
      box.expandByScalar(1e-6);
      return box.intersectsPlane(plane);
    };
    const queue=m=>{
      if(!m.visible||!m.layers.mask)return;
      if(m.isInstancedMesh){
        if(!m.sources.some(src=>src.workPart!==this.selected&&hits(src)))return;
      }else if(!hits(m))return;
      const layer=unified?0:31-Math.clz32(m.layers.mask);
      // Share geometry and instance transforms with the shaded pass, but
      // leave its material, hierarchy, picking and layer masks untouched.
      let proxy=this.proxies.get(m);
      if(!proxy){
        proxy=m.isInstancedMesh?new T.InstancedMesh(m.geometry,this.crossingMaterial,0)
          :new T.Mesh(m.geometry,this.crossingMaterial);
        proxy.frustumCulled=false;
        this.proxies.set(m,proxy);
      }
      proxy.geometry=m.geometry;
      if(m.isInstancedMesh){proxy.count=m.count;proxy.instanceMatrix=m.instanceMatrix;}
      proxy.matrixWorld.copy(m.matrixWorld);
      proxy.renderOrder=layer*2;
      lists[layer].push(proxy);
      this.cutCalls++;
    };
    for(const m of this.drawables)queue(m);
    if(this.selected)for(const m of this.selected.meshes)if(m.inBatch)queue(m);
    // Each material's stencil draws immediately before its cap resets the
    // stencil. Submitting them together resolves the multisampled color
    // and depth buffers only once for the whole section.
    const visible=this.crossings.children;
    visible.length=0;
    for(let i=0;i<lists.length;i++)if(lists[i].length)visible.push(...lists[i],this.caps[i]);
  }
  axes(){
    const inv=this.camera.quaternion.clone().invert();
    return Object.entries(basis).map(([axis,unit])=>{
      const u=unit.clone().applyQuaternion(inv);
      return {axis,x:u.x,y:-u.y,z:u.z};
    }).sort((a,b)=>a.z-b.z);
  }
  draw(){
    this.updateBatches();
    const r=this.renderer;
    this.contact?.start(this.camera);
    r.clear();
    const showShadow=this.lights?.shadows!==false&&!this.explode&&!this.only&&this.camera.position.y>this.orbit.target.y+.4;
    this.shadow.visible=showShadow&&!this.section&&!this.passages&&!this.cutout;
    r.shadowMap.enabled=this.lights?.shadows!==false&&!this.section&&!this.explode;
    if(this.section){
      const unified=this.cutFinish==='amber';
      this.gatherCuts(unified);
      this.hatching.value=unified?-1:(this.cutFinish==='drawing'?1:0);
      if(this.cutCalls)r.render(this.crossings,this.camera);
    }
    r.render(this.scene,this.camera);
    this.renderStats={...r.info.render};
    this.contact?.finish();
  }
}
