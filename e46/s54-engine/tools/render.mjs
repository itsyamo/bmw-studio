import {browserPage,engine,loadStand,settle} from './browser.mjs';
import {resolve} from 'node:path';
import {mkdirSync} from 'node:fs';
import sharp from 'sharp';
const args=Object.fromEntries(process.argv.slice(2).map(a=>a.split('=')));
const stage=Number(args.stage||7);
const width=Number(args.width||1320),height=Number(args.height||920);
const out=resolve(args.out||resolve(engine,'review'));
mkdirSync(out,{recursive:true});
const {browser,page,errors}=await browserPage({width,height,software:!!args.cpu});
try{
  await loadStand(page,`?stage=${stage}${args.ui?'':'&capture=1'}${args.labels?'&labels=1':''}`);
  if(args.light)await page.evaluate(id=>stand.workshop.lightControls.set({id}),args.light);
  console.log(await page.evaluate(()=>{
    const w=stand.workshop,r=w.renderer,gl=r.getContext();
    return {parts:w.parts.size,clips:w.clips.map(c=>c.name),draws:w.renderStats.calls,
      triangles:w.renderStats.triangles,gpu:gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL||gl.RENDERER)};
  }));
  const jobs=[];
  if(args.all){
    for(const camera of ['front','rear','intake','exhaust','top','bottom','iso','rearIso'])jobs.push([camera,{camera}]);
    jobs.push(['section-longitudinal',{mode:'section',axis:'y',camera:'intake'}],
      ['section-cylinder-1',{mode:'section',axis:'x',camera:'front'}],
      ['exploded',{mode:'exploded',amount:1}]);
    for(const group of await page.evaluate(()=>stand.workshop.groups))jobs.push([group,{group,mode:'exploded',amount:1}]);
  }else{
    for(const camera of (args.camera||'iso').split(',')){
      const options={camera,group:args.group,mode:args.mode,axis:args.axis,select:args.select,keep:args.keep?.split(','),
        hide:args.hide?.split(','),service:!!args.service};
      for(const k of ['theta','amount','zoom','depth','sign','padding','intake','exhaust','step'])if(k in args)options[k]=Number(args[k]);
      jobs.push([args.name||`stage-${stage}${camera==='iso'?'':'-'+camera}${args.ui?'-ui':''}`,options]);
    }
  }
  const only=args.only?.split(',');
  if(only)for(const id of only){
    if(!jobs.some(([name])=>name===id))throw Error('Unknown shot '+id);
  }
  for(const [name,options] of jobs){
    if(only&&!only.includes(name))continue;
    if(!args.ui||args.mode||args.group||args.select)await page.evaluate(opts=>stand.pose(opts),options);
    await settle(page);
    const path=resolve(out,name+'.'+(args.ext||'webp'));
    const shot=await page.screenshot({animations:'disabled',timeout:90000});
    let img=sharp(shot);
    if(args.resize)img=img.resize(+args.resize);
    await img.webp({quality:94}).toFormat(args.ext||'webp').toFile(path);
    console.log(path);
  }
  if(errors.length)throw Error('Browser logged '+errors.length+' errors.');
}finally{await browser.close();}
