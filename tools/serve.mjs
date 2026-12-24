// Usage: node tools/serve.mjs [port] [--open]. No dependencies or build step.
import {createServer} from 'node:http';
import {createReadStream} from 'node:fs';
import {spawn} from 'node:child_process';
import {pipeline} from 'node:stream/promises';
import {assetFor} from './assets.mjs';

const args=process.argv.slice(2);
const port=Number(args.find(x=>x!=='--open')||8046);
if(!Number.isInteger(port)||port<1024||port>65535)throw Error('Use a port from 1024 to 65535.');
const address='http://127.0.0.1:'+port+'/';
const signature='M3-Studio-local';
const open=()=>{
  console.log('M3 Studio    '+address);
  if(!args.includes('--open'))return;
  const [program,...params]=process.platform==='win32'?['rundll32.exe','url.dll,FileProtocolHandler']:
    process.platform==='darwin'?['open']:['xdg-open'];
  const child=spawn(program,[...params,address],{stdio:'ignore',windowsHide:true,detached:true});
  child.on('error',()=>console.log('Open the link above in your browser.'));
  child.unref();
};
const server=createServer(async(req,res)=>{
  if(!['127.0.0.1:'+port,'localhost:'+port].includes(req.headers.host)){
    res.writeHead(403);res.end();return;
  }
  if(!['GET','HEAD'].includes(req.method)){
    res.writeHead(405,{Allow:'GET, HEAD'});res.end();return;
  }
  try{
    const {status,headers,file,start,end}=await assetFor(req.url,req.headers);
    res.writeHead(status,{...headers,'X-M3-App':signature});
    if(!file||req.method==='HEAD'||end<start){res.end();return;}
    await pipeline(createReadStream(file,{start,end}),res);
  }catch{
    if(!res.headersSent){res.writeHead(500);res.end();}
    else res.destroy();
  }
});
server.on('error',async err=>{
  if(err.code==='EADDRINUSE'){
    try{
      const check=await fetch(address,{method:'HEAD',redirect:'error',signal:AbortSignal.timeout(1800)});
      if(check.headers.get('x-m3-app')===signature){open();return;}
    }catch{}
    console.error('Port '+port+' is in use. Run "node tools/serve.mjs '+(port===8046?8047:8046)+' --open" to choose another port.');
  }else console.error(err.message);
  process.exitCode=1;
});
server.listen(port,'127.0.0.1',()=>{
  open();
  console.log('Keep this window open while you use the studio. Ctrl+C stops the local site.');
});
