// Render deterministic silent MP4s directly from the delivered glTF animation.
// FFMPEG can point to an absolute path. No web server or live screen grab.
import {browserPage,loadStand,engine} from './browser.mjs';
import {resolve} from 'node:path';
import {mkdirSync} from 'node:fs';
import {once} from 'node:events';
import {spawn} from 'node:child_process';
import sharp from 'sharp';

const opt=Object.fromEntries(process.argv.slice(2).map(arg=>arg.split('=')));
const dir=resolve(opt.out||resolve(engine,'review'));
const width=Number(opt.width||1920),height=width*9/16,artH=Math.round(height*8/9);
const fps=Number(opt.rate||30),service=opt.movie==='teardown',draft=Boolean(opt.draft);
const length=service?84:24,base='S54-'+(service?'teardown':'cycle');
const start=Number(opt.first||0),end=Number(opt.last||length);
const seconds=end-start;
if(!Number.isInteger(height)||height%2||!Number.isInteger(seconds*fps)||fps<1||fps>120||start<0||seconds<=0||end>length)throw Error('Check size and frame range');
mkdirSync(dir,{recursive:true});
const {browser,page,errors}=await browserPage({width,height:artH});
let ff,completed;
try{
  await loadStand(page,'?capture=1');
  console.log(await page.evaluate(async({width,height,service})=>{
    const w=stand.workshop,gl=w.renderer.getContext(),scene=document.getElementById('model');
    const {follow}=await import('./director.js');
    // Drawing is explicit below. Avoid triggering a duplicate rAF for each frame.
    w.dirty=()=>{};
    if(service)stand.switchClip(true);
    const film=document.createElement('canvas');
    film.width=width;film.height=height;
    const ctx=film.getContext('2d',{alpha:false});
    const brand=new Image();brand.src='../../garage/mark.svg';await brand.decode();
    await Promise.all([510,580,680].map(i=>document.fonts.load(i+' 27px Inter')));
    const scale=width/1920;
    ctx.scale(scale,scale);
    const bg=ctx.createRadialGradient(824,384,42,904,481,1210);
    bg.addColorStop(0,'#f1f3f5');bg.addColorStop(.49,'#d9dfe5');bg.addColorStop(1,'#99a4b0');
    const chapter=service?w.meta.phases:['Power','Exhaust','Intake','Compression'];
    const fire=[1,5,3,6,2,4];
    const pad=x=>String(x).padStart(2,'0');
    const label=(text,x,y,size,color='#edf0f3',align='left',weight=580)=>{
      ctx.fillStyle=color;ctx.textBaseline='middle';ctx.textAlign=align;
      ctx.font=weight+' '+size+'px Inter';
      ctx.fillText(text,x,y);
    };
    const lerp=(a,b,t)=>a+(b-a)*t;
    const mix=(a,b,t)=>a.map((v,i)=>lerp(v,b[i],t));
    function camera([x,y,z,az,el,h]){
      const {camera:c,orbit:o}=w,r=Math.PI/180;
      o.target.set(x*.001,z*.001,-y*.001);
      c.up.set(0,1,0);c.zoom=1;
      c.position.set(Math.sin(az*r)*Math.cos(el*r),Math.sin(el*r),Math.cos(az*r)*Math.cos(el*r)).multiplyScalar(6).add(o.target);
      w.orthoH=h*.001;
      w.projection();o.update();
    }
    let last=-1;
    function cycle(t){
      const k=Math.min(3,Math.floor(t*4)),u=t*4-k;
      if(last!==k){
        w.cut(k===1||k===3?'y':null);
        w.only=[
          p=>p.data.group==='ROT',
          p=>['ROT','BLK','HED','TIM','VAN','IGN','OIL'].includes(p.data.group),
          p=>p.data.group==='HED'&&/Cylinder | followers| cam$/.test(p.data.subassembly),
          p=>['ROT','BLK','HED','TIM','VAN','IGN','OIL'].includes(p.data.group),
        ][k];
        last=k;
      }
      const shots=[
        [[218,0,75,-39,21,468],[227,0,68,-9,9,378]],
        [[206,0,92,-5,5,791],[141,0,141,1,0,515]],
        [[155,-25,295,-30,24,249],[40,-17,289,-62,12,253]],
        [[54,0,197,-4,5,282],[190,0,89,0,0,783]],
      ];
      w.applyClip(0,t);
      camera(mix(...shots[k],u*.38+u*u*(3-2*u)*.62));
      return k;
    }
    function chrome(t,k){
      // The light field is kept clear of labels, including cropped macro views.
      ctx.fillStyle='#111419';ctx.fillRect(0,960,1920,120);
      ctx.fillStyle='#343c47';ctx.fillRect(0,960,1920,4);
      ctx.fillStyle='#fc6555';ctx.fillRect(0,960,1920*t,4);
      ctx.drawImage(brand,47,1001,46,38);
      label('S54B32',108,1023,30,'#f9fafc','left',680);
      ctx.fillStyle='#414852';ctx.fillRect(256,996,1,51);
      label(service?'DISASSEMBLY   /   '+pad(k+1)+' OF 14':'720° CYCLE   /   '+(k+1)+' OF 4',293,1003,19,'#a6b4c5','left',680);
      label(service?chapter[k]:'Cylinder 1 · '+chapter[k].toLowerCase(),292,1040,30);
      if(service){
        for(let i=0;i<14;i++){
          const pos=1088+i*40;
          ctx.fillStyle=i===k?'#fc6555':i<k?'#ccd3db':'#4e5661';
          ctx.fillRect(pos,1019,32,5);
        }
        const sec=Math.floor(t*84);
        label(pad(Math.floor(sec/60))+':'+pad(sec%60)+' / 01:24',1870,1023,29,'#e8edf2','right');
      }else{
        label('FIRING ORDER',1126,1022,19,'#acb7c4','left',680);
        for(let i=0;i<6;i++){
          const active=i===Math.floor(t*6)%6;
          ctx.fillStyle=active?'#f56353':'#2b3139';
          ctx.beginPath();ctx.roundRect(1306+i*61,996,50,50,9);ctx.fill();
          label(String(fire[i]),1331+i*61,1023,24,active?'#fff':'#d6dee7','center',680);
        }
        label(Math.round(t*720)+'°',1870,1023,40,'#f5f7fa','right',680);
      }
    }
    window.filmFrame=seconds=>{
      const t=Math.min(1,Math.max(0,seconds/(service?84:24)));
      let k;
      if(service){
        w.applyClip(1,t);
        follow(w,t*14);
        k=Math.min(13,Math.floor(t*14));
      }else k=cycle(t);
      w.draw();
      ctx.fillStyle=bg;
      ctx.fillRect(0,0,1920,960);
      ctx.drawImage(scene,0,0,1920,960);
      chrome(t,k);
      return film.toDataURL('image/jpeg',.975).split(',')[1];
    };
    return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL||gl.RENDERER);
  },{width,height,service}));
  if(!draft){
    ff=spawn(process.env.FFMPEG||'ffmpeg',['-hide_banner','-loglevel','warning','-nostdin','-y',
      '-framerate',String(fps),'-f','image2pipe','-c:v','mjpeg','-i','pipe:0','-an',
      '-vf','scale=in_range=pc:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p',
      '-c:v','libx264','-threads','4','-crf',opt.crf||'16','-preset','medium','-movflags','+faststart',
      '-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',
      '-metadata','title=S54B32 · '+(service?'Disassembly':'720 degree cycle'),resolve(dir,base+'.mp4')],
      {stdio:['pipe','ignore','inherit'],windowsHide:true});
    completed=once(ff,'close');
    ff.stdin.on('error',e=>{if(e.code!=='EPIPE')throw e;});
    await once(ff,'spawn');
  }
  const times=draft?(opt.times?opt.times.split(',').map(Number):Array.from({length:service?28:16},(_,i)=>(i+.24)*(service?3:1.5))):
    Array.from({length:Math.round(seconds*fps)},(_,i)=>start+seconds*i/(seconds*fps-1));
  const before=performance.now();
  let poster=false;
  for(const [i,seconds] of times.entries()){
    const bytes=Buffer.from(await page.evaluate(t=>window.filmFrame(t),seconds),'base64');
    if(draft)await sharp(bytes).webp({quality:90}).toFile(resolve(dir,base+'-'+i+'.webp'));
    else {
      if(!poster&&seconds>=(service?.1:2.5)){
        await sharp(bytes).resize(1280).webp({quality:93}).toFile(resolve(dir,base+'.webp'));
        poster=true;
      }
      if(!ff.stdin.write(bytes))await once(ff.stdin,'drain');
    }
    if(i===0||i===times.length-1||(i+1)%90===0)console.log(base,i+1,'/',times.length,Math.round(performance.now()-before)/1000,'seconds');
  }
  if(ff){
    ff.stdin.end();
    const [code]=await completed;
    if(code!==0)throw Error('FFmpeg failed '+code);
  }
  if(errors.length)throw Error(errors.join('\n'));
}finally{if(ff?.exitCode===null)ff.kill();await browser.close();}
