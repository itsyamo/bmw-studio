// Recreate gallery work-in-progress and inspection stills from the delivered glTF files.
import {browserPage,loadStand,engine,settle} from './browser.mjs';
import sharp from 'sharp';
import {resolve} from 'node:path';

const jobs=[
  [],
  [['section',{mode:'section',camera:'intake',axis:'y'}],['rot',{group:'ROT',theta:40}]],
  [['section',{mode:'section',camera:'front',axis:'x'}]],
  [['section',{mode:'section',camera:'intake',axis:'y'}],['timing',{group:'TIM,VAN',camera:'iso'}]],
  [['front',{camera:'front'}],['exhaust',{camera:'exhaust'}],['rearIso',{camera:'rearIso'}]],
  []
];
const {browser,page,errors}=await browserPage({width:2020,height:1414});
async function save(name){
  await settle(page);
  await sharp(await page.screenshot({animations:'disabled'})).webp({quality:94}).toFile(resolve(engine,'review',name+'.webp'));
  console.log(name);
}
const requested=process.argv.slice(2).map(Number);
try{
  for(const [i,options] of jobs.entries()){
    if(requested.length&&!requested.includes(i+1))continue;
    const label='stage-'+(i+1);
    await loadStand(page,'?stage='+(i+1)+'&capture=1');
    for(const [tag,option] of [['',{camera:'iso'}],...options]){
      await page.evaluate(o=>stand.pose(o),option);
      await save(label+(tag?'-'+tag:''));
    }
  }
  if(!requested.length||requested.includes(7)){
    await loadStand(page,'?capture=1&mode=passages');
    for(const [i,key] of ['cooling','intake','head','exhaust'].entries()){
      await page.evaluate(index=>{
        document.querySelector('[data-circuit="'+index+'"]').click();
        if(stand.state.passages.system!==index)throw Error('Missing passage '+index);
        stand.workshop.draw();
      },i);
      await save('passages-'+key);
    }
  }
  if(errors.length)throw Error(errors.join('\n'));
}finally{await browser.close();}
