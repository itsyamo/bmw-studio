// Pack only the latitudes used by the elevated road. Encode positive HDR
// values logarithmically before compression so lights retain headroom.
// Run with a directory containing the unmodified Poly Haven 4K HDRIs.
import sharp from 'sharp';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../../../',import.meta.url));
const light=Function(readFileSync(resolve(root,'f80/light.js'),'utf8')+';return Light')();
const source=process.argv[2]||'.';
const maps = [
  ['alps',resolve(source,'alps_field_4k.hdr'),1.47],
  ['river',resolve(source,'shanghai_riverside_4k.hdr'),1.78],
  ['evening',resolve(root,'lighting/golden.hdr'),1.33],
  ['bund',resolve(source,'shanghai_bund_4k.hdr'),1.58]
];
for(const [name,file,gain] of maps){
  const {w,h,d}=light.parse(readFileSync(file),4096);
  const raw={width:w,height:h/2,channels:3};
  const b=Buffer.alloc(raw.width*raw.height*3),start=w*h/8*3;
  for(let i=0;i<b.length;i++){
    b[i]=Math.min(255,Math.round(255/Math.log(65)*Math.log1p(Math.max(0,d[i+start]*gain)*8)));
  }
  const info=await sharp(b,{raw}).webp({quality:94,effort:5,smartSubsample:true}).toFile(resolve(root,'garage',name+'.webp'));
  console.log(name,info.width,info.height,info.size);
}
