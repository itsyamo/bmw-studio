// The selector always depicts this exact model from the opening angle.
import {browserPage,loadStand,engine,settle} from './browser.mjs';
import {resolve} from 'node:path';
import {mkdirSync} from 'node:fs';
import sharp from 'sharp';

const dir=resolve(engine,'assets','bench');
mkdirSync(dir,{recursive:true});
const {browser,page,errors}=await browserPage({width:632,height:424});
try{
  await loadStand(page,'?capture=1');
  const units=await page.evaluate(async()=>{
    const {assemblies}=await import('./bench.js');
    const list=assemblies(stand.workshop);
    return list.families.map(f=>({id:f.units[0].id,dir:f.dir,ids:f.units[0].parts.map(p=>p.data.part_id)}));
  });
  for(const unit of units){
    await page.evaluate(({ids,dir})=>{
      const w=stand.workshop;
      stand.pose({keep:ids});
      w.camera.position.set(...dir).normalize().multiplyScalar(4).add(w.orbit.target);
      w.orbit.update();w.fit('custom',w.order,1.066);w.draw();
    },unit);
    await settle(page);
    await sharp(await page.screenshot()).resize(208,140).webp({quality:88}).toFile(resolve(dir,unit.id+'.webp'));
  }
  console.log(units.length,'bench assemblies');
  if(errors.length)throw Error(errors.join('\n'));
}finally{await browser.close()}
