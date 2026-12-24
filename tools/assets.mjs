// A small, explicit list of files shared by the local launcher and browser checks.
// Source diagrams, source models outside the review, caches and work logs stay private.
import {fileURLToPath} from 'node:url';
import {extname,resolve,sep} from 'node:path';
import {realpath,stat} from 'node:fs/promises';

export const root=fileURLToPath(new URL('../',import.meta.url));
const base=await realpath(root);
const types={
  '.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8',
  '.js':'text/javascript; charset=utf-8','.md':'text/plain; charset=utf-8','.txt':'text/plain; charset=utf-8',
  '.csv':'text/csv; charset=utf-8','.json':'application/json','.jpg':'image/jpeg','.png':'image/png',
  '.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2','.mp4':'video/mp4',
  '.mp3':'audio/mpeg','.hdr':'application/octet-stream','.bin':'application/octet-stream','.blend':'application/octet-stream',
  '.glb':'model/gltf-binary'
};
const patterns=[
  /^\/(?:index\.html|README\.md)$/,
  /^\/review\/(?:index\.html|collection\.js|credits\.txt|media\/[\w-]+\.(?:png|webp|mp4))$/,
  /^\/(?:garage|lighting)\/[\w-]+\.(?:svg|webp|jpg|hdr|css|js|md)$/,
  /^\/garage\/audio\/(?:e46|f80|g80)\.mp3$/,
  /^\/garage\/(?:photos\/[\w-]+\.webp|vendor\/(?:codec\.js|Mediabunny-LICENSE\.txt))$/,
  /^\/(?:e46|f80|g80)\/(?:index\.html|[\w-]+\.(?:js|css|bin|png|jpg|glb|hdr|webp)|(?:car|cabin|tables|wheel)\.json|README\.md)$/,
  /^\/f80\/interior\/(?:interior\.js|detail\.bin|(?:legends|idrive)\.webp|README\.md)$/,
  /^\/f80\/bay\/(?:bay\.(?:js|bin)|README\.md)$/,
  /^\/g80\/fonts\/(?:[\w-]+\.woff2|OFL\.txt)$/,
  /^\/g80\/(?:meshoptimizer-LICENSE\.md|three-LICENSE\.txt)$/,
  /^\/e46\/bay\/(?:bay\.js|(?:frame|motor)\.bin|placement\.csv|README\.md)$/,
  /^\/e46\/cabin\/(?:cabin\.(?:js|bin)|(?:face|keys)\.webp)$/,
  /^\/e46\/s54-engine\/(?:index\.html|[\w-]+\.(?:js|css)|S54_engine\.blend|S54_(?:parts|callouts|dimension_log)\.csv|(?:ACCEPTANCE|README|REFERENCES)\.md)$/,
  /^\/e46\/s54-engine\/assets\/(?:[\w-]+\.(?:glb|hdr|js|woff2|txt)|bench\/[\w-]+\.webp)$/,
  /^\/e46\/s54-engine\/review\/(?:[\w-]+\.(?:webp|png|mp4|csv|glb|html|css|js)|thumbs\/[\w-]+\.webp)$/
];
const error=(status,headers={})=>({status,headers:{'Content-Length':'0',...headers}});
export async function assetFor(url,request={}){
  let path;
  try{path=decodeURIComponent(url.split(/[?#]/,1)[0]);}catch{return error(400);}
  if(path.endsWith('/'))path+='index.html';
  if(!patterns.some(p=>p.test(path))){
    if(/^\/(?:review|g80|f80|e46(?:\/s54-engine(?:\/review)?)?)$/.test(path))return error(308,{Location:path+'/'});
    return error(404);
  }
  let file,info;
  try{
    const local=resolve(base,'.'+path);
    file=await realpath(local);
    if(!file.startsWith(base+sep)||file!==local)return error(404);
    info=await stat(file);
    if(!info.isFile())return error(404);
  }catch{return error(404);}
  const tag='"'+info.size.toString(16)+'-'+Math.floor(info.mtimeMs).toString(16)+'"';
  const headers={
    'Content-Type':types[extname(file)]||'application/octet-stream',
    'Cache-Control':'private, no-cache',
    'X-Content-Type-Options':'nosniff',
    'Cross-Origin-Resource-Policy':'same-origin',
    'Accept-Ranges':'bytes',
    'ETag':tag,
    'Last-Modified':info.mtime.toUTCString()
  };
  if(request['if-none-match']===tag)return {status:304,headers};
  let status=200,start=0,end=info.size-1;
  const range=request.range;
  if(range&&(!request['if-range']||[tag,headers['Last-Modified']].includes(request['if-range']))){
    const m=/^bytes=(\d*)-(\d*)$/.exec(range);
    const fail=()=>error(416,{'Content-Range':'bytes */'+info.size});
    if(!m||(!m[1]&&!m[2]))return fail();
    if(!m[1])start=Math.max(0,info.size-Number(m[2]));
    else {
      start=Number(m[1]);
      if(m[2])end=Math.min(end,Number(m[2]));
    }
    if(start>end)return fail();
    status=206;
    headers['Content-Range']=`bytes ${start}-${end}/${info.size}`;
  }
  headers['Content-Length']=String(end-start+1);
  return {status,headers,file,start,end};
}
