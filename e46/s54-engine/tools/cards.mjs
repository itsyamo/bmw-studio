// Re-render the picker cards from the actual stock models at the same angle.
import {browserPage,loadStand,root,settle} from './browser.mjs';
import sharp from 'sharp';
import {resolve} from 'node:path';
import {mkdirSync} from 'node:fs';
const dest=resolve(root,'garage','photos');
mkdirSync(dest,{recursive:true});
const {browser,page,errors}=await browserPage({width:1040,height:592});
try{
  for(const id of process.argv.slice(2).length?process.argv.slice(2):['e46','f80','g80','s54']){
    if(id==='s54'){
      await page.setViewportSize({width:740,height:690});
      await loadStand(page,'?capture=1&stage='+(process.env.STAND_STAGE||7));
      await page.evaluate(async()=>{
        await window.M3Lighting.active.set({id:'garage',exposure:.45},false);
        stand.pose({camera:'iso',padding:1.035});
      });
      await settle(page);
    }else{
      await page.goto('http://m3.local/'+id+'/');
      await page.waitForSelector('#load',{state:'detached'});
      await page.addStyleTag({content:'main,#stage{display:block!important;width:100vw!important;height:100dvh!important}#panel,#stage>:not(canvas){display:none!important}'});
      await page.evaluate(async id=>{
        if(window.M3Lighting?.active)await M3Lighting.active.set({id:'studio'},false);
        window.dispatchEvent(new Event('resize'));
        const button=document.querySelector('#views [data-v="front34"]')||document.querySelector('#views button');
        button?.click();
      },id);
      await page.waitForTimeout(1600);
      await page.evaluate(()=>window.M3Vehicle?.card?.());
      await page.waitForTimeout(1650);
      await settle(page);
    }
    const name=resolve(dest,id+'.webp');
    const shot=await page.screenshot();
    await sharp(shot).resize(id==='s54'?580:760).webp({quality:94}).toFile(name);
    console.log(name);
  }
  if(errors.length)process.exitCode=1;
}finally{await browser.close()}
