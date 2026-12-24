import {chromium} from 'playwright-core';
import {resolve} from 'node:path';
import {existsSync} from 'node:fs';
import {open} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
// Tests may point at a freshly extracted launch bundle. Use its own file
// list so missing runtime files cannot be masked by the source checkout.
const app=process.env.M3_REVIEW_ROOT?pathToFileURL(resolve(process.env.M3_REVIEW_ROOT,'tools/assets.mjs')):new URL('../../../tools/assets.mjs',import.meta.url);
const {assetFor,root}=await import(app.href);

export {root};
export const engine=resolve(root,'e46/s54-engine');
const executablePath=[process.env.CHROME,'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/usr/bin/chromium','/usr/bin/google-chrome'].find(p=>p&&existsSync(p));

export async function browserPage({width=1400,height=900,software=false,mobile=false,prefix=''}={}){
  const browser=await chromium.launch({headless:true,executablePath,
    args:['--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader','--disable-background-timer-throttling',
      ...(software?['--use-angle=swiftshader']:[])]});
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile});
  page.setDefaultTimeout(90000);
  const errors=[],requests=[];
  page.on('console',m=>{
    if(['warning','error'].includes(m.type())&&!m.text().includes('GPU stall')){
      console[m.type()==='warning'?'warn':'error'](m.text().slice(0,750));
      if(m.type()==='error')errors.push(m.text());
    }
  });
  page.on('pageerror',e=>{console.error(e);errors.push(e.message);});
  await page.route('**/*',async route=>{
    const u=new URL(route.request().url());
    if(u.host!=='m3.local'||!u.pathname.startsWith(prefix+'/')){
      errors.push('External request '+u.host+u.pathname);
      return route.abort();
    }
    const {headers,status,start,end,file}=await assetFor(u.pathname.slice(prefix.length)+u.search,route.request().headers());
    if(prefix&&headers.Location?.startsWith('/'))headers.Location=prefix+headers.Location;
    requests.push({path:u.pathname,status,start,end});
    if(!file||route.request().method()==='HEAD')return route.fulfill({status,headers,body:''});
    if(status===200)return route.fulfill({path:file,status,headers});
    // The launcher streams videos. In the in-memory browser harness only,
    // return a bounded range so a seek never buffers the entire movie.
    const finish=Math.min(start+2*1024*1024-1,end);
    const body=Buffer.alloc(finish-start+1);
    const fd=await open(file);
    try{await fd.read(body,0,body.length,start);}finally{await fd.close();}
    headers['Content-Range']='bytes '+start+'-'+finish+'/'+headers['Content-Range'].split('/')[1];
    headers['Content-Length']=String(body.length);
    return route.fulfill({body,status,headers});
  });
  return {browser,page,errors,requests};
}
export async function loadStand(page,query=''){
  await page.goto('http://m3.local/e46/s54-engine/'+query);
  await page.waitForFunction(()=>!!window.stand?.workshop||window.standError);
  const err=await page.evaluate(()=>window.standError);
  if(err)throw Error(err);
  await page.evaluate(()=>document.fonts.ready);
}
export async function settle(page){
  await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
}
