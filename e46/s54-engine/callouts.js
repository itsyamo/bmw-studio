// Each label tracks a particular part in the live scene. Choose short,
// uncrossed leaders from the margins even when looking end-on.
const anchors=[
  ['BLK_block','Block'],['ROT_piston_c3','Pistons'],['ROT_crankshaft','Crankshaft'],
  ['HED_head','Cylinder head'],['OIL_pan','Oil system'],['TIM_case','Timing drive'],
  ['VAN_housing','VANOS'],['IGN_coil_c4','Ignition'],['INT_collector','Intake'],
  ['FUE_injectionrail','Fuel rail'],['EXH_header_rear','Exhaust'],['COL_pump','Cooling'],
  ['ACC_altrotor','Accessories'],['REA_clutch','Flywheel & clutch'],
  ['ELE_harness','Wiring'],['CCV_separator','Ventilation'],
];

// Shortest assignment of label elbows to projected part centers, with
// Euclidean costs. Swapping two crossing lines shortens their total length.
// Hungarian algorithm, at most 16 rows and columns.
function match(entries,slots){
  const n=entries.length;
  const u=new Float64Array(n+1),v=u.slice();
  const rows=new Int32Array(n+1),from=rows.slice(),used=rows.slice(),min=u.slice();
  for(let i=1;i<=n;i++){
    rows[0]=i;
    used.fill(0);min.fill(Infinity);
    let j=0;
    do{
      used[j]=1;
      const a=rows[j],point=entries[a-1];
      let next=0,delta=Infinity;
      for(let k=1;k<=n;k++){
        if(used[k])continue;
        const slot=slots[k-1];
        const cost=Math.hypot(point.x-slot.elbow,point.y-slot.row)-u[a]-v[k];
        if(cost<min[k]){min[k]=cost;from[k]=j;}
        if(min[k]<delta){delta=min[k];next=k;}
      }
      for(let k=0;k<=n;k++){
        if(used[k]){u[rows[k]]+=delta;v[k]-=delta;}
        else min[k]-=delta;
      }
      j=next;
    }while(rows[j]);
    do{const k=from[j];rows[j]=rows[k];j=k;}while(j);
  }
  return slots.map((slot,i)=>({...slot,entry:entries[rows[i+1]-1]}));
}

export function callouts(w,ui,jump,labelsOnly){
  const host=document.createElement('div');
  host.id='callouts';
  const pad=labelsOnly?32:18;
  host.innerHTML='<svg aria-hidden="true"></svg>';
  ui.view.insertBefore(host,ui.view.querySelector('.identity'));
  const parts=[];
  const svg=host.firstChild;
  for(const [key,name] of anchors){
    const part=w.parts.get(key);
    if(!part)continue;
    const {group}=part.data;
    const btn=document.createElement('button');
    const path=document.createElementNS('http://www.w3.org/2000/svg','path');
    btn.textContent=name;
    btn.title='Explode '+w.meta.groups[group].toLowerCase();
    btn.onclick=()=>jump(group);
    btn.dataset.focus=group;
    host.append(btn);svg.append(path);
    for(const t of ['focus','mouseenter'])btn.addEventListener(t,()=>path.classList.add('hot'));
    for(const t of ['blur','mouseleave'])btn.addEventListener(t,()=>path.classList.remove('hot'));
    const mesh=part.meshes[0];
    mesh.geometry.computeBoundingBox();
    const center=mesh.geometry.boundingBox.getCenter(part.start.clone());
    parts.push({btn,path,part,mesh,center,point:center.clone()});
  }
  let show=true;
  function available(){
    return (!w.capture||labelsOnly)&&w.width>=800&&w.height>=508&&
      !w.passages&&w.which===0&&!w.focusGroup&&w.explode>=.61&&!w.only&&parts.length>3;
  }
  w.calloutSpace=()=>show&&available()?(labelsOnly?260:222):0;
  ui.names.onclick=()=>{
    show=!show;
    ui.names.setAttribute('aria-pressed',String(show));
    w.fit('custom');
  };
  return ()=>{
    ui.names.hidden=!available();
    if(host.hidden=!available()||!show||w.camera.zoom>1.34)return;
    const {width,height,camera}=w;
    const safe=[];
    for(const p of parts){
      const ndc=p.point.copy(p.center).applyMatrix4(p.mesh.matrixWorld).project(camera);
      p.x=(ndc.x+1)*width*.5;
      p.y=(1-ndc.y)*height*.5;
      const ok=p.part.node.visible&&p.x>38&&p.x<width-38&&p.y>12&&p.y<height-12;
      p.btn.hidden=!ok;
      p.path.style.display=ok?'':'none';
      if(ok)safe.push(p);
    }
    safe.sort((a,b)=>a.x-b.x);
    const mid=Math.ceil(safe.length/2),slots=[];
    for(const side of [0,1]){
      const entries=safe.slice(side?mid:0,side?safe.length:mid).sort((a,b)=>a.y-b.y);
      const top=labelsOnly?height*.09:side?218:Math.min(157,height*.28);
      const bottom=height-(labelsOnly?height*.09:side?115:92);
      const step=Math.min((bottom-top)/Math.max(entries.length-1,1),Math.max(37,height/13));
      let last=top-step;
      for(let i=0;i<entries.length;i++){
        const {y}=entries[i];
        const max=bottom-step*(entries.length-1-i);
        const row=Math.min(Math.max(y,last+step),max);
        last=row;
        const inset=labelsOnly?Math.max(196,width*.126):137;
        slots.push({side,row:Math.round(row),elbow:side?width-inset:inset});
      }
    }
    for(const {side,row,elbow,entry:{btn,path,x,y}} of match(safe,slots)){
      const start=side?width-pad:pad;
      const px=Math.round(x),py=Math.round(y);
      btn.style.transform=`translate(${start}px,${row}px) translate(${side?'-100%':'0'},-50%)`;
      path.setAttribute('d',`M${start} ${row}H${Math.round(elbow)}L${px} ${py}m-2 0a2 2 0 1 0 4 0a2 2 0 1 0 -4 0`);
    }
  };
}
