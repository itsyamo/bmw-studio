// Exercise a repository-style path without opening a port or calling GitHub.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {browserPage,settle} from '../e46/s54-engine/tools/browser.mjs';

test('Project site keeps the chooser, linked films and 3D scenes under its repository path',async()=>{
  const prefix='/m3-parts-fitter',base='https://m3.local'+prefix+'/';
  const {page,browser,errors,requests}=await browserPage({prefix,width:1290,height:840});
  const ready=async(mode,key)=>{
    await page.waitForFunction(([mode,key])=>document.querySelector('#fail')?.hidden===false||
      (document.documentElement.dataset.ready===mode&&window.M3Studio?.active?.key===key),[mode,key]);
    assert.ok(await page.isHidden('#fail'),await page.locator('#fail p').textContent());
    await settle(page);
  };
  try{
    await page.goto(base);
    await ready('cars','e46');
    for(const key of ['f80','g80']){
      await page.click('#choices button[data-car="'+key+'"]');
      await ready('cars',key);
      assert.equal(await page.locator('#galleryLink').evaluate(a=>a.href),base+'review/#'+key.toUpperCase()+'-Factory');
    }
    await page.click('#galleryLink');
    await page.waitForFunction(()=>location.hash==='#G80-Factory'&&document.querySelector('#still')?.naturalWidth>0);
    const links=await page.evaluate(async()=>{
      const results=[];
      for(let i=0;i<groups.length;i++){
        show(i);
        for(let j=0;j<groups[i].items.length;j++){
          select(j);
          const item=groups[i].items[j];
          if(item.video){
            await new Promise((ok,reject)=>{
              video.onerror=()=>reject(Error(item.id));
              video.onloadedmetadata=()=>{video.currentTime=video.duration*.5};
              video.addEventListener('seeked',ok,{once:true});
            });
          }else await still.decode();
          results.push([item.id,document.querySelector('#open').href]);
        }
        await Promise.all([...document.querySelectorAll('#reel img')].map(img=>img.decode()));
      }
      return results;
    });
    assert.equal(links.length,45);
    for(const [id,url] of links)assert.ok(url.startsWith(base+'#'),id);
    const shots=new Map(links);
    await page.goto(shots.get('S54-teardown'));
    await ready('engine','s54');
    const stand=await page.evaluate(()=>M3Studio.active.win.stand.state);
    assert.ok(stand.service&&!stand.playing&&Math.abs(stand.time-7)<.01);
    await page.goto(shots.get('G80-After-Rain'));
    await ready('shoot','g80');
    const [t,href]=await page.evaluate(()=>[M3Studio.shoot.position,M3Studio.shoot.shotURL()]);
    assert.ok(Math.abs(t-6)<.03);
    assert.ok(href.startsWith(base+'#g80/shoot?'));
    assert.deepEqual(errors,[]);
    assert.deepEqual(requests.filter(r=>r.status>=400),[]);
  }finally{await browser.close()}
});
