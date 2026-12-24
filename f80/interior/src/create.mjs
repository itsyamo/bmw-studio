// node src/create.mjs <scratch-directory> [wheel console dash doors]
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
import {writeFile,mkdir} from 'node:fs/promises'
import {K,bodies,atlas} from './common.mjs'
import {idrive} from './idrive.mjs'
const root=fileURLToPath(new URL('../',import.meta.url))
const tmp=process.argv[2]
if(!tmp)throw Error('The second argument is the scratch directory.')
await mkdir(tmp,{recursive:true})
const stages=process.argv.length===3?['wheel','console','dash','doors']:process.argv.slice(3)
for(const name of stages){
  const lib=await import('./'+name+'.mjs')
  lib[name]()
}
const chunks=[],rows=[]
let size=0,triangles=0
function take(a){
  const b=Buffer.from(a.buffer,a.byteOffset,a.byteLength)
  chunks.push(b);size+=b.length
}
for(const [name,list] of bodies){
  const g=K.join(list)
  if(g.i.some(i=>i*3>=g.p.length))throw Error('Out of range index '+name)
  rows.push({name,offset:size,n:g.p.length/3,i:g.i.length,uv:!!g.uv})
  take(g.p);take(g.n)
  if(g.uv)take(g.uv)
  take(g.i);triangles+=g.i.length/3
}
await writeFile(resolve(tmp,'cockpit.bin'),Buffer.concat(chunks))
await writeFile(resolve(tmp,'meshes.json'),JSON.stringify({stages,rows}))
await atlas(resolve(root,'legends.webp'))
if(stages.includes('dash'))await idrive(resolve(root,'idrive.webp'))
console.log(stages.join(' '),triangles,'triangles',rows.length,'materials')
