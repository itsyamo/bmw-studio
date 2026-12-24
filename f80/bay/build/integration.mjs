// The changes the car viewer needs, as exact replacements. check.mjs applies them in memory; nothing here writes to the viewer's files.
import fs from 'node:fs';
const root=new URL('../../../',import.meta.url);
export const edits={
'f80/index.html':[
  ['<script src="app.js"></script>','<script src="bay/bay.js"></script><script src="app.js"></script>']],
'f80/app.js':[
  // 1. load it, and set the model's own tray and hood pan apart
  ["let stockItems=[],pieceGeo=","let hoodRig=null,stockItems=[],pieceGeo="],
  ["setTables(await loadCar(E,bar));","setTables(await loadCar(E,bar));window.F80Bay?.split(PIECES);"],
  ["for(const q of PIECES){const h=E.geo(q.g);","try{hoodRig=await F80Bay.setup(E,P2)}catch(e){console.warn('Engine bay:',e.message)}for(const q of PIECES){const h=E.geo(q.g);"],
  // 2. everything on the hood swings with it
  ["mat:mm,M:M4.id()})}else if(x.t&&x.t.length)r.push(mkI(x.t,m,x.deg))}","mat:mm,M:M4.id(),lid:x.piece==='hood'})}else if(x.t&&x.t.length)r.push({...mkI(x.t,m,x.deg),lid:p.v==='hood'})}"],
  // 3. hand over the finished list, with the drop and whether the visitor's own model is shown
  ["  E.items=items;E.dirty=true;need()}","  hoodRig?.bind(items,RIDE+dropMM/1000,!!imp);{const b=$('views').querySelector('[data-v=\"bay\"]');if(b)b.hidden=!hoodRig||!!imp}E.items=items;E.dirty=true;need()}"],
  // 4. the view, and a hood that opens and shuts with the camera move; orbiting during the move leaves the hood to finish
  ["const VIEW={front34:","const VIEW={bay:window.F80Bay?.view||[.03,.70,3.05,[1.405,.80,0]],front34:"],
  ["let tw=null,pend=false,pulse=0;","let tw=null,pend=false,pulse=0;\nfunction freeOrbit(){if(tw&&hoodRig&&E.hoodAt!==tw.hood)tw.manual=true;else tw=null}"],
  ["const f0=c.fov,f1=f||.5;let dy","const f0=c.fov,f1=f||.5,h0=E.hoodAt||0,h1=v==='bay'?1:0;let dy"],
  ["tw={s:performance.now(),ms,f:k=>{c.yaw","tw={s:performance.now(),ms,hood:h1,f:k=>{if(hoodRig)E.hoodAt=h0+(h1-h0)*k;if(tw.manual)return;c.yaw"],
  ["pd=0;tw=null;busy=true};","pd=0;freeOrbit();busy=true};"],
  ["e.preventDefault();tw=null;zoom(Math","e.preventDefault();freeOrbit();zoom(Math"],
  ["e.preventDefault();tw=null;k();need()","e.preventDefault();freeOrbit();k();need()"],
  ["far=E.cam.dist>4.4;","far=E.cam.dist>4.4&&!(E.hoodAt>.01);"],
  ["['rear','Rear'],['driver','Inside']","['rear','Rear'],['bay','Engine bay'],['driver','Inside']"],
  // 5. the scripting interface used by the garage and the tests
  ["stop(){tw=null;hot.clear()},","stop(){if(tw&&hoodRig)E.hoodAt=tw.hood;tw=null;hot.clear()},get hasBay(){return !!hoodRig&&!imp},"],
  ["=VIEW[v];inside(!!f);Object.assign(E.cam","=VIEW[v];if(hoodRig)E.hoodAt=v==='bay'?1:0;inside(!!f);Object.assign(E.cam"]]};
// a file with the changes made; as it stands if they are already in
export function patched(file){let s=fs.readFileSync(new URL(file,root),'utf8');if(s.includes('F80Bay')||s.includes('bay/bay.js'))return s;for(const[a,b]of edits[file]){const n=s.split(a).length-1;if(n!==1)throw Error(file+': '+n+' matches for '+a.slice(0,60));s=s.replace(a,()=>b)}return s}
