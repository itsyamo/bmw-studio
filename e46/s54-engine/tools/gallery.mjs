import {engine} from './browser.mjs';
import {resolve} from 'node:path';
import {mkdirSync,existsSync} from 'node:fs';
import sharp from 'sharp';
import {collection,thumbnail} from '../review/collection.js';
const base=resolve(engine,'review');
mkdirSync(resolve(base,'thumbs'),{recursive:true});
const seen=new Set();
for(const [,items] of Object.values(collection)){
  for(const {file,video} of items){
    if(seen.has(file))continue;
    if(video&&process.argv.includes('--stills'))continue;
    if(!existsSync(resolve(base,file)))throw Error('Missing '+file);
    const poster=video?file.replace('.mp4','.webp'):file;
    await sharp(resolve(base,poster)).resize(260,174,{fit:'cover'}).webp({quality:88}).toFile(resolve(base,thumbnail(file)));
    seen.add(file);
  }
}
console.log(seen.size,'gallery thumbnails');
