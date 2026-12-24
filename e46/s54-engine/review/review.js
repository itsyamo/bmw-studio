import {collection,stageFile,thumbnail} from './collection.js';

const $=id=>document.getElementById(id);
const embedded=parent!==window&&new URLSearchParams(location.search).has('embed');
const strip=$('strip'),photo=$('still'),video=$('player'),glass=$('glass');
const query=new URLSearchParams(location.search);
const last=new Map(),pad=n=>String(n).padStart(2,'0');
let section='',list=[],index=0,zoom=false,drag,x=0,y=0,skipClick=false;
const buttons=new Map(),frame=$('frame');
for(const [key,[label]] of Object.entries(collection)){
  const b=document.createElement('button');
  b.type='button';b.setAttribute('aria-label',label);
  const compact={stages:'Stages',checks:'Files'}[key];
  if(compact)b.innerHTML='<span>'+label+'</span><span class="compact">'+compact+'</span>';
  else b.textContent=label;
  b.onclick=()=>open(key);
  buttons.set(key,b);
  $('sections').append(b);
}

function close(){
  if(embedded)parent.postMessage('s54-gallery-close',location.origin);
  else location.href=$('exit').href;
}
if(embedded){
  $('exit').onclick=e=>{e.preventDefault();close();};
  addEventListener('message',e=>{
    if(e.source!==parent||e.origin!==location.origin)return;
    if(e.data==='s54-pause')video.pause();
    else if(buttons.has(e.data?.reviewSection))open(e.data.reviewSection);
  });
}
$('toStages').onclick=()=>open('stages');
$('openView').onclick=()=>{
  const file=list[index].file;
  const seconds=video.hidden?0:video.currentTime;
  video.pause();
  if(embedded&&query.get('stage')==='7'){
    parent.postMessage({inspectFile:file,seconds},location.origin);
  }else{
    const url=new URL('../',location.href);
    url.search=new URLSearchParams({inspect:file,at:seconds.toFixed(4)});
    if(embedded)window.open(url,'_blank','noopener');
    else location.href=url;
  }
};
document.addEventListener('visibilitychange',()=>{if(document.hidden)video.pause();});
function open(key){
  if(!buttons.has(key))key='photos';
  if(section===key)return;
  video.pause();
  section=key;
  for(const [id,button] of buttons)button.setAttribute('aria-pressed',String(id===key));
  buttons.get(key).scrollIntoView({block:'nearest',inline:'nearest'});
  if(!embedded&&location.hash!==('#'+key))history.replaceState(null,'','#'+key);
  list=collection[key][1];
  $('checks').hidden=list.length!==0;
  $('gallery').hidden=!list.length;
  document.body.dataset.chapter=key;
  if(!list.length){$('checks').scrollTop=0;return;}
  strip.replaceChildren();
  list.forEach(({title,file,stage,code,video},i)=>{
    const button=document.createElement('button');
    button.type='button';button.title=title;button.setAttribute('aria-label',stage?'Stage '+stage+' · '+title:title);
    button.innerHTML=`<img src="${thumbnail(file)}" width="84" height="56" alt=""><span>
      <small>${stage?'Stage '+code:code||(video?'Film ':'')+pad(i+1)}</small>${title}</span>`;
    button.onclick=()=>select(i);
    strip.append(button);
  });
  select(last.get(key)||0);
}
function select(i){
  index=(i+list.length)%list.length;
  last.set(section,index);
  const item=list[index],{file,title,caption,stage}=item;
  zoomTo(false);
  $('fault').hidden=true;
  $('again').href=file;
  $('again').target='_blank';$('again').rel='noopener';
  video.pause();
  video.hidden=!item.video;glass.hidden=!!item.video;
  $('zoomToggle').hidden=!!item.video;
  if(item.video){
    video.poster=file.replace('.mp4','.webp');
    video.src=file;video.load();
  }else{
    photo.alt=title;
    photo.src=file;
  }
  $('serial').textContent=stage?'Stage '+pad(stage)+'   /   '+item.count.toLocaleString('en-US')+(stage===1?' datums':' parts'):
    (item.code||collection[section][0])+'   /   '+pad(index+1)+' of '+pad(list.length);
  $('title').textContent=title;
  $('captionText').textContent=caption;
  $('captionText').hidden=!caption;
  $('download').href=file;
  $('stageNote').hidden=!stage;
  $('openView').hidden=!!stage;
  if(stage){
    $('question').textContent=item.question;
    $('links').innerHTML=`<a href="../?stage=${stage}" target="_blank" rel="noopener" title="Open the checkpoint in a separate tab">View in 3D ↗</a>`+
      [['','GLB'],['parts','Parts list'],['dimension_log','Dimensions']].map(([path,name])=>
        `<a href="${stageFile(stage,path)}" download>${name}</a>`).join('');
  }
  [...strip.children].forEach((button,i)=>button.setAttribute('aria-pressed',String(i===index)));
  strip.children[index].scrollIntoView({block:'nearest',inline:'nearest'});
}

function position(){
  const maxX=Math.max(0,(photo.clientWidth*2.45-glass.clientWidth)/2);
  const maxY=Math.max(0,(photo.clientHeight*2.45-glass.clientHeight)/2);
  x=Math.max(-maxX,Math.min(x,maxX));
  y=Math.max(-maxY,Math.min(y,maxY));
  photo.style.transform=zoom?`translate(${x}px,${y}px) scale(2.45)`:'';
}
function zoomTo(on,point){
  zoom=on;
  x=0;y=0;drag=null;
  if(on&&point){
    const r=photo.getBoundingClientRect();
    x=(r.left+r.width/2-point.clientX)*1.45;
    y=(r.top+r.height/2-point.clientY)*1.45;
  }
  position();
  glass.classList.toggle('big',on);
  $('zoomToggle').setAttribute('aria-label',on?'Fit image':'Zoom in');
  $('zoomToggle').querySelector('use').setAttribute('href',on?'#minus':'#zoom');
}
glass.onpointerdown=e=>{
  if(e.button!==0||drag)return;
  drag={id:e.pointerId,start:e.clientX,top:e.clientY,x,y};
  skipClick=false;
  glass.setPointerCapture(e.pointerId);
};
glass.onpointermove=e=>{
  if(e.pointerId!==drag?.id)return;
  const dx=e.clientX-drag.start,dy=e.clientY-drag.top;
  if(Math.abs(dx)+Math.abs(dy)>5)skipClick=true;
  if(zoom){x=drag.x+dx;y=drag.y+dy;position();}
};
glass.onpointerup=e=>{
  if(e.pointerId!==drag?.id)return;
  const dx=e.clientX-drag.start,dy=e.clientY-drag.top;
  drag=null;
  if(!skipClick)zoomTo(!zoom,e);
  else if(!zoom&&Math.abs(dx)>Math.max(44,Math.abs(dy)*1.5))select(index+(dx<0?1:-1));
};
glass.onlostpointercapture=()=>{drag=null;};
$('zoomToggle').onclick=()=>zoomTo(!zoom);
$('prev').onclick=()=>select(index-1);
$('next').onclick=()=>select(index+1);
new ResizeObserver(position).observe(frame);
photo.onerror=video.onerror=()=>{$('fault').hidden=false;};
addEventListener('keydown',e=>{
  if(e.key==='Escape'){
    if(document.fullscreenElement)return;
    e.preventDefault();
    if(zoom)zoomTo(false);else close();
  }
  if(!list.length||e.target===video||e.ctrlKey||e.altKey||e.metaKey)return;
  if(['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){
    e.preventDefault();
    select({ArrowLeft:index-1,ArrowRight:index+1,Home:0,End:list.length-1}[e.key]);
  }
});
$('results').innerHTML=[
  ['Bores','6 × 87 mm. Adjacent axes are 91 mm apart, spanning 455 mm.'],
  ['Rotating assembly','91 mm travel on all six pistons, 139 mm rod centers, 60 mm mains and 49 mm crankpins.'],
  ['TDC volume','51.54 cc at full detail and 51.45 cc in the web model. Both round to 11.5:1 compression.'],
  ['Interference','Both editions passed 580 crank and cam poses each. No intersections exceeded 0.0001 mm³ on the test grid, including the valve and piston checks.'],
  ['Animation','Each file passed 185,890 pose checks against the motion model. The cams turn once for two crank revolutions.'],
  ['Part integrity','1,891 closed parts from 704 mesh masters. The two GLBs preserve their identities, hierarchy, locations and metadata.'],
  ['Resolution','1,491,332 triangles for interactive viewing and 3,111,750 at full detail, including instances.'],
  ['Disassembly','14 chapters and 554 release events. Continuous checks found no crossings between rigid parts. Flexible items can collapse or hide.'],
  ['Passages','105 probes in nine cavities. All 24 deck openings and both timing-cover feeds align through their gaskets.'],
  ['Catalog','469 of 510 diagram positions mapped. The remaining 41 have a reason in the diagram index.'],
  ['Dimensions','13,672 records. The 1,495 exact entries include catalog values and alternatives. The 12,177 estimates include construction tools and positioning data. No surfaces were measured on a specific engine.']
].map(([a,b])=>`<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');
$('downloads').innerHTML=[
  ['assets/S54_realtime.glb','Interactive model','GLB'],
  ['assets/S54_full.glb','Full-detail model','GLB'],
  ['S54_engine.blend','Blender project','BLEND'],
  ['S54_parts.csv','Parts list','CSV'],
  ['S54_dimension_log.csv','Dimension log','CSV'],
  ['S54_callouts.csv','Diagram index','CSV'],
  ['ACCEPTANCE.md','Checks and limits','MD'],
  ['REFERENCES.md','References','MD']
].map(([file,name,type])=>`<a download href="../${file}">${name}<small>${type}</small><svg><use href="#save"/></svg></a>`).join('');
open(location.hash.slice(1));
addEventListener('hashchange',()=>open(location.hash.slice(1)));
