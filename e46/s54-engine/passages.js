// These surfaces are the capped negative spaces extracted by check_passages.py.
// They are reference layers, separate from the mechanical hierarchy.
import * as T from './assets/three.js';

const circuits=[
  ['Cooling',['volute','inlet','exhaust','head','return'],
    'The pump feeds both sides of the block. The jackets open at 24 points in the deck. Three outlets on the head feed the return rail.'],
  ['Intake',['plenum'],
    'The plenum distributes intake air to six individual throttles. The six bellmouths, fittings and hoses are removed here to expose the cavity.'],
  ['Cylinder head',['ports'],
    'Each chamber has two intake and two exhaust valves. In the bare head the ports open into the chambers. A smaller secondary-air gallery connects the exhaust branches.'],
  ['Exhaust',['bank1','bank2'],
    'Three primaries merge into each US-market catalyst housing. The oxygen sensors, temperature probe and catalyst inserts are removed here.'],
];
const regions={
  volute:['Pump discharge','The volute opens into two curved passages beside the timing tunnel. Each exits through a separate front-cover gasket.'],
  inlet:['Block · intake side','The left-hand transfer widens inside the block. Its jacket meets twelve openings in the deck alongside the cylinder barrels.'],
  exhaust:['Block · exhaust side','The opposite jacket meets the other twelve deck openings, the coolant drain and the large core plug.'],
  head:['Head water jacket','The water space wraps around the port walls. Dry webs keep the head bolt holes and locating dowels separate.'],
  return:['Coolant return rail','Three bosses connect to outlets in the head. The rail runs below the throttles on the intake side.'],
  plenum:['Intake plenum','The inlet turns toward the six runners. Smaller openings serve the idle and ventilation connections.'],
  ports:['Ports and chambers','Look from below to find the six combustion chambers. Turn to the exhaust side to see the secondary-air cross drilling.'],
  bank1:['Cylinders 1–3','The three forward primaries merge into the front catalyst housing. Two oxygen sensor ports straddle the substrate.'],
  bank2:['Cylinders 4–6','The three rear primaries feed the second catalyst housing. The additional port accepts the temperature probe.'],
};

function casing(part,material){
  const node=new T.Group();
  node.position.copy(part.start);
  node.quaternion.copy(part.q);
  node.scale.copy(part.scale);
  const meshes=part.meshes.map(original=>{
    const shell=new T.Mesh(original.geometry,material);
    original.passageShell=shell;
    if(original!==part.node){
      shell.position.copy(original.position);
      shell.quaternion.copy(original.quaternion);
      shell.scale.copy(original.scale);
    }
    shell.renderOrder=5;
    node.add(shell);
    return shell;
  });
  return {node,meshes};
}

export class Passages {
  constructor(workshop,ui,{fit,inspect}){
    this.w=workshop;
    this.ui=ui;
    this.fit=fit;
    this.inspect=inspect;
    this.index=0;
    this.key='';
    this.hosts=new Map();
    this.items=new Map();
    this.material=new T.MeshStandardMaterial({
      color:0x8b9aaa,transparent:true,opacity:.15,roughness:.41,metalness:.33,
      depthWrite:false,
    });
    this.material.onBeforeCompile=s=>{
      s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
        // Preserve a little more of the casing at grazing angles.
        float edge=pow(max(0.0,1.0-abs(dot(normal,normalize(vViewPosition)))),2.0);
        diffuseColor.a*=mix(0.56,1.55,edge);
        #include <opaque_fragment>`);
    };
    ui.circuits.innerHTML=circuits.map(([name],i)=>`<button data-circuit="${i}">${name}</button>`).join('');
    ui.circuits.onclick=e=>{
      const k=e.target.closest('button')?.dataset.circuit;
      if(k!=null)this.show(+k);
    };
    ui.cores.onclick=e=>{
      const b=e.target.closest('button');
      if(b)this.select(b.dataset.core);
    };
    ui.shellAmount.oninput=()=>this.opacity();
    ui.allCores.onclick=()=>this.show(this.index);
  }
  load(){
    if(!this.pending)this.pending=new T.GLTFLoader().loadAsync('assets/S54_passages.glb').then(file=>{
      const root=file.scene.getObjectByName('S54_PASSAGES');
      if(!root||root.children.length!==Object.keys(regions).length)throw Error('Invalid passage overlay');
      for(const node of [...root.children]){
        const {code:key,host}=node.userData;
        if(!regions[key]||!this.w.parts.has(host))throw Error('Missing housing for '+key);
        node.castShadow=node.receiveShadow=true;
        node.material.emissive.copy(node.material.color).multiplyScalar(.078);
        const region={node,meshes:[node],host,key,color:'#'+node.material.color.getHexString(),
          data:{display_name:regions[key][0]}};
        this.items.set(key,region);
        node.region=region;
        if(!this.hosts.has(host)){
          const shape=casing(this.w.parts.get(host),this.material);
          this.hosts.set(host,shape);
          root.add(shape.node);
        }
      }
      this.layer=file.scene;
      this.layer.visible=false;
      this.w.scene.add(this.layer);
    }).catch(e=>{this.pending=null;throw e;});
    return this.pending;
  }
  open(){
    this.w.passages=this;
    this.w.stage.visible=false;
    this.layer.visible=true;
    this.show(this.index,this.key);
  }
  close(){
    this.w.passages=null;
    this.w.stage.visible=true;
    if(this.layer)this.layer.visible=false;
    this.w.dirty();
  }
  select(key){
    this.show(circuits.findIndex(([,list])=>list.includes(key)),key===this.key?'':key);
  }
  show(index,key=''){
    const [title,all,body]=circuits[index];
    const {ui}=this;
    this.index=index;
    this.key=key;
    const visible=key?[key]:all;
    this.draw=[];
    this.parts=[];
    const hosts=new Set();
    for(const [k,part] of this.items){
      part.node.visible=visible.includes(k);
      if(part.node.visible){
        this.draw.push(part.node);
        this.parts.push(part);
        hosts.add(part.host);
      }
    }
    for(const [code,shape] of this.hosts){
      shape.node.visible=hosts.has(code);
    }
    this.layer.updateMatrixWorld(true);
    for(const b of ui.circuits.children)b.setAttribute('aria-pressed',String(+b.dataset.circuit===index));
    ui.coreTitle.textContent=key?regions[key][0]:title;
    ui.coreInfo.textContent=key?regions[key][1]:body;
    if(ui.cores.dataset.circuit!==String(index)){
      ui.cores.innerHTML=all.map(k=>`<button data-core="${k}"><i style="background:${this.items.get(k).color}"></i>${regions[k][0]}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg></button>`).join('');
      ui.cores.dataset.circuit=index;
    }
    for(const b of ui.cores.children)b.setAttribute('aria-pressed',String(b.dataset.core===key));
    ui.allCores.hidden=!key||all.length===1;
    ui.seeHost.hidden=hosts.size!==1;
    if(hosts.size===1){
      this.host=[...hosts][0];
      ui.seeHost.onclick=()=>this.inspect(this.host);
      ui.seeHost.textContent='Inspect '+this.w.parts.get(this.host).data.display_name.toLowerCase();
    }
    this.opacity();
    ui.flowPanel.scrollTop=0;
    const camera=key==='inlet'||index===3?'rearIso':key==='head'?'deckIso':index===2?'crossflow':'iso';
    this.fit(camera,this.parts,this.w.width<590?1.2:1.12);
  }
  opacity(){
    const q=+this.ui.shellAmount.value;
    this.ui.shellValue.textContent=q+'%';
    this.material.opacity=q/100;
    this.material.visible=q>0;
    this.w.dirty();
  }
  pick(ray){
    return ray.intersectObjects(this.draw,false)[0]?.object.region||null;
  }
}
