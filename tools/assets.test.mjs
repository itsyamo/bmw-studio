// Shared launcher contract. All tests operate on local requests in memory.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {root,assetFor} from './assets.mjs';
import {collection,stageFile,thumbnail} from '../e46/s54-engine/review/collection.js';

const engine='/e46/s54-engine/',review=engine+'review/';
async function ok(path){
  const result=await assetFor(path);
  assert.equal(result.status,200,path);
  assert.ok(result.end>=result.start,path);
  assert.equal(Number(result.headers['Content-Length']),result.end+1);
  assert.ok(result.headers['Content-Type'],path);
  assert.equal(result.headers['Cross-Origin-Resource-Policy'],'same-origin');
  return result;
}
test('All studio entry points use the shared launcher',async()=>{
  for(const p of ['/','/e46/','/f80/','/g80/','/review/',engine,review]){
    assert.match((await ok(p+'?cache=1')).headers['Content-Type'],/^text\/html/);
    if(p!=='/'){
      const redirect=await assetFor(p.slice(0,-1));
      assert.equal(redirect.status,308);
      assert.equal(redirect.headers.Location,p);
    }
  }
  for(const p of ['/e46/cabin/cabin.js','/e46/cabin/cabin.bin','/e46/cabin/face.webp','/e46/cabin/keys.webp',
    '/garage/vendor/codec.js','/garage/mark.svg','/garage/comparison.js','/garage/takes.js','/lighting/controls.js'])await ok(p);
});
test('Review stills, film posters and shot links refer to the deployable site',async()=>{
  const text=await readFile((await ok('/review/collection.js')).file,'utf8');
  const groups=JSON.parse(text.replace(/^const groups=/,'').trim().slice(0,-1));
  const all=groups.flatMap(group=>group.items);
  assert.equal(all.length,45);
  assert.equal(all.filter(item=>item.video).length,6);
  assert.equal(new Set(all.map(item=>item.id)).size,all.length);
  for(const item of all){
    assert.match(item.url,/^#(e46|f80|g80)\/(engine|shoot)\?/);
    for(const src of [item.src,item.thumb,item.poster]){
      const file=new URL(src,'https://m3.local/review/');
      assert.equal(file.origin,'https://m3.local');
      await ok(file.pathname);
    }
  }
  await ok('/review/credits.txt');
});
test('Only final sound effects and runtime bay meshes can be fetched',async()=>{
  for(const car of ['e46','f80','g80']){
    const {headers}=await ok('/garage/audio/'+car+'.mp3');
    assert.equal(headers['Content-Type'],'audio/mpeg');
    assert.ok(Number(headers['Content-Length'])>64000);
  }
  for(const path of ['/e46/bay/motor.bin','/e46/bay/frame.bin','/e46/bay/bay.js','/garage/rolling-sound.js',
    '/f80/bay/bay.js','/f80/bay/bay.bin','/f80/interior/interior.js','/f80/interior/detail.bin',
    '/f80/interior/legends.webp','/f80/interior/idrive.webp'])await ok(path);
  for(const path of ['/garage/audio/originals/source.wav','/garage/audio/e46.dat','/garage/audio/mix.py',
    '/garage/audio/invalid.mp3','/garage/audio/originals/e46.mp3','/e46/bay/build.py','/g80/work/test.log',
    '/f80/bay/build/build.mjs','/f80/bay/review/1-default.jpg','/f80/interior/src/pack.py']){
    assert.equal((await assetFor(path)).status,404);
  }
});
test('All gallery stills, movies, posters, thumbnails, checkpoints and downloads exist',async()=>{
  const files=new Set();
  for(const [,items] of Object.values(collection))for(const {file,video} of items){
    files.add(review+file);
    files.add(review+thumbnail(file));
    if(video)files.add(review+file.replace('.mp4','.webp'));
  }
  for(let i=1;i<=7;i++)for(const type of ['','parts','dimension_log']){
    files.add(new URL(stageFile(i,type),'https://m3.local'+review).pathname);
  }
  for(const path of ['README.md','ACCEPTANCE.md','REFERENCES.md','S54_engine.blend','S54_callouts.csv',
    'assets/S54_full.glb','assets/S54_passages.glb','assets/three.js'])files.add(engine+path);
  assert.ok(files.size>125);
  for(const path of files)await ok(path);
});
test('No build inputs, private references, source models or local working files are served',async()=>{
  for(const p of ['/.git/config','/.gitignore','/g80/work/test.log','/tools/serve.mjs','/e46/cabin/src/README.md',
    '/g80/src/studio/engine.ts',engine+'S54-schematics/parts-key.csv',engine+'S54-engine-modeler-prompt.md',
    engine+'model/datums.json',engine+'node_modules/three/package.json',engine+'work/audit-final.txt',
    engine+'assets/../S54-schematics/parts-key.csv',engine+'review/%2e%2e%2fS54-schematics%2fparts-key.csv',
    '/%2e%2e%5cindex.html',engine+'assets/..%5cmodel%5cbuild.py','/garage/.hidden.js','/index.html%00']){
    const r=await assetFor(p);
    assert.equal(r.status,404,p);assert.equal(r.file,undefined,p);
  }
  assert.equal((await assetFor('/%xx')).status,400);
});
test('Byte ranges, seeks and cache validation use actual media file sizes',async()=>{
  for(const name of ['S54-cycle.mp4','S54-teardown.mp4']){
    const path=review+name,{headers,end}=await ok(path),size=end+1;
    assert.ok(size>1000000);
    const tag=headers.ETag;
    assert.equal((await assetFor(path,{'if-none-match':tag})).status,304);
    for(const [range,lo,hi] of [['0-0',0,0],['300-475',300,475],['-61',size-61,end],['4096-',4096,end],['7-'+(size*2),7,end]]){
      const r=await assetFor(path,{range:'bytes='+range,'if-range':tag});
      assert.equal(r.status,206,range);
      assert.equal(r.headers['Content-Range'],`bytes ${lo}-${hi}/${size}`);
      assert.equal(r.start,lo);assert.equal(r.end,hi);
      assert.equal(Number(r.headers['Content-Length']),hi-lo+1);
    }
    for(const range of ['bytes='+size+'-','bytes=-','bytes=-0','bytes=9-8','bytes=1-2,3-4']){
      const r=await assetFor(path,{range});
      assert.equal(r.status,416);assert.equal(r.headers['Content-Range'],'bytes */'+size);
    }
    assert.equal((await assetFor(path,{range:'bytes=1-4','if-range':'outdated'})).status,200);
  }
});
test('Reported dimensions agree with the delivered log',async()=>{
  const read=file=>readFile(resolve(root,'.'+engine+file),'utf8');
  const text=await read('S54_dimension_log.csv');
  const exact=(text.match(/,exact\r?$/gm)||[]).length;
  const estimates=(text.match(/,estimated\r?$/gm)||[]).length;
  for(const name of ['ACCEPTANCE.md','index.html','review/review.js']){
    const summary=await read(name);
    for(const n of [exact,estimates])assert.ok(summary.includes(n.toLocaleString('en-US')),name+' needs updated counts');
  }
  const issues=await read('S54_callouts.csv');
  assert.equal(issues.match(/,included,/g).length,469);
  assert.equal(issues.match(/,omitted,/g).length,41);
});
