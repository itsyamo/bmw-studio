// Adapter for both the WebGL fitter and the Three.js G80. The original
// scene, meshes and current build stay mounted throughout a photo session.
import { finishPalette } from './palette.js';
import { comparison } from './comparison.js';
const moving=new Set(['wheels','caps','lugs','valve','tire']);
const copyCam=c=>({...c,tgt:c.tgt.slice()});
// Instrument motion is a visualization. The selected speed is exact for the
// shot. Engine speed and indicated gear follow a simple six-speed schedule.
export function clusterState(road){
  const mph=Math.round((road?.speed||0)/.44704);
  const gear=mph?1+[18,37,58,80,105].filter(t=>mph>=t).length:0;
  const rpm=!road?0:!mph?780:Math.round(Math.max(900,mph*[0,216,133,91,68,56,47][gear]));
  return {mph,gear,rpm,running:!!road};
}
export function connectCar(entry){
  const doc=entry.doc,win=entry.win,fit=win.fit,E=fit.E;
  const stage=doc.getElementById('stage'),isG=entry.key==='g80';
  const title=doc.querySelector('#ttl h1');
  let session,mode,muted=false;
  const palette=finishPalette(entry),compare=comparison(entry,refine);
  function label(){
    const name=entry.key.toUpperCase()+' M3';
    if(title)title.textContent=name;
    const hint=doc.getElementById('sub');
    if(hint)hint.textContent='6-speed manual · '+(mode==='explore'?'Drag to orbit · Scroll or pinch to zoom':'Select a marker or choose a part');
  }
  const rotors=new Map(),radius=new Map(),hubs=[];
  function rebuildWheels(){
    // Only the first three brake draws are on the hub (disc, holes, hat).
    // The pistons, fixed caliper and ribs must stay put on the upright.
    rotors.clear();radius.clear();hubs.length=0;
    const brakes={};
    for(const it of E.items)if(it.M&&it.slot==='tire')radius.set(Math.sign(it.M[12]),it.M[13]);
    for(const it of E.items){
      if(it.slot==='wheels'&&it.M){
        const m=it.M,x=m[12],y=radius.get(Math.sign(x)),z=m[14];
        if(!hubs.some(h=>x*h[0]>0&&z*h[2]>0))hubs.push([x,y,z]);
      }
    }
    for(const it of E.items){
      if(!it.M||Math.abs(it.M[12])<.9)continue;
      if(!moving.has(it.slot)){
        if(!['brF','brR'].includes(it.slot))continue;
        const key=it.slot+Math.sign(it.M[14]);
        brakes[key]=(brakes[key]||0)+1;
        if(brakes[key]>3)continue;
      }
      rotors.set(it,new Float32Array(it.M));
      it.M=new Float32Array(it.M);
    }
  }
  function spin(distance){
    for(const [item,m] of rotors){
      const angle=-distance/Math.max(.22,radius.get(Math.sign(m[12]))||m[13])*Math.sign(m[0]);
      const c=Math.cos(angle),s=Math.sin(angle),out=item.M;
      for(let i=0;i<3;i++){
        out[i]=c*m[i]+s*m[4+i];
        out[4+i]=c*m[4+i]-s*m[i];
      }
      const node=item.node;
      if(node){node.matrix.fromArray(out);node.matrixWorldNeedsUpdate=true}
    }
  }
  function refine(n=1){
    if(isG){
      for(let i=0;i<n;i++)if(!E.refine(true))break;
      if(n)E.shift0?.();
    }else{
      if(n>1)E.mv=-1e8;
      for(let i=0;i<n&&E.more;i++)E.draw(0);
    }
  }
  function draw(camera,road=null,detail=0){
    if(!session)return;
    if(camera){
      const {hood=0,panels,...view}=camera;
      if(isG)E.panels=panels||[0,0,0,0,0];
      if(!!view.in!==!!E.cam.in)fit.inside?.(!!view.in);
      Object.assign(E.cam,copyCam(view));
      if(isG||fit.hasBay)E.hoodAt=hood;
    }
    if(road||E.road){
      spin(road?.distance||0);
      if(road)road.hubs=hubs;
    }
    if(E.dials&&(road||E.road))E.dials(clusterState(road));
    E.road=road;
    E.q=detail>0?1:session.preview;
    if(!isG)E.still=0;
    E.draw(0);
    if(detail>1)refine(detail-1);
    return E.cv;
  }
  function start(){
    if(session)return;
    fit.stop();
    session={cam:copyCam(E.cam),hood:E.hoodAt,panels:E.panels?.slice(),q:E.q,preview:Math.min(1,Math.max(.58,Math.sqrt(1140000/(E.cv.clientWidth*E.cv.clientHeight)))),
      cabin:stage.classList.contains('in'),lift:E.lift};
    if(E.cam.in)fit.inside?.(false);
    if(isG||fit.hasBay)E.hoodAt=0;
    if(isG)E.panels=[0,0,0,0,0];
    E.lift=0;
    rebuildWheels();
  }
  function end(){
    if(!session)return;
    spin(0);E.dials?.(clusterState(null));E.road=null;
    for(const [it,m] of rotors)it.M=m;
    rotors.clear();
    E.q=session.q;E.lift=session.lift;E.hoodAt=session.hood;
    if(isG)E.panels=session.panels;
    if(session.cabin!==!!E.cam.in)fit.inside?.(session.cabin);
    Object.assign(E.cam,session.cam);
    session=null;
    fit.refresh();
  }
  function updateView(next){
    if(!next||mode===next)return;
    mode=next;label();fit.hideAccess?.();palette.close();compare.close();compare.sync();
    if(next==='cars'){
      // Always show the whole, current build in the picker.
      if(isG)fit.doors([0,0,0,0,0],true);
      if(!muted)fit.go('front34',410);
    }
  }
  return {
    get canvas(){return E.cv},
    get partCount(){return Object.keys(fit.S().on).length},
    get initial(){return {...copyCam(session?.cam||E.cam),hood:session?.hood??E.hoodAt??0,panels:session?.panels}},
    get hinges(){return isG&&!fit.imported},
    get cabin(){return fit.hasCabin},
    get bay(){return isG?!fit.imported:fit.hasBay},
    views:fit.VIEW,
    get current(){return copyCam(E.cam)},
    get custom(){return fit.imported},
    mode:updateView,start,end,draw,refine,
    sleep(){muted=true;fit.stop();palette.close();compare.close()},
    wake(){muted=false;label();if(mode==='cars')fit.go('front34',420)},
    card(){fit.look('front34')}
  };
}
