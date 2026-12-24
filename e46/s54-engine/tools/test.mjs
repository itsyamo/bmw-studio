// Browser and local media tests. No listening port and no external traffic.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import validator from 'gltf-validator';
import {browserPage,engine,settle} from './browser.mjs';
import {assetFor} from '../../../tools/assets.mjs';
import '../../../tools/assets.test.mjs';

const origin='https://m3.local';
async function studio(options,run){
  const {browser,page,requests,errors}=await browserPage(options);
  try{
    await page.goto(origin+'/#e46/engine');
    await page.waitForFunction(()=>document.documentElement.dataset.ready==='engine');
    const f=page.frames().find(f=>f.url().includes('/s54-engine/'));
    assert.ok(f);
    await f.waitForFunction(()=>!!window.stand?.workshop);
    page.setDefaultTimeout(18000);
    await run(f,selector=>f.locator(selector).click(),page);
    const missing=requests.filter(r=>r.status>=400);
    assert.deepEqual(missing,[],'Unhandled asset request '+JSON.stringify(missing));
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
}
async function visible(f){
  return f.evaluate(()=>stand.workshop.order.filter(p=>p.node.visible).map(p=>p.data.part_id));
}
async function snapshot(f){
  return f.evaluate(()=>{
    const s=stand.state,w=stand.workshop,c=w.camera;
    const parts=w.order.flatMap(p=>p.meshes);
    const intact=w.batches.every(b=>b.sources.every(m=>m.geometry===b.geometry))&&
      parts.every(m=>(!m.locator||m.locator.geometry===m.geometry)&&(!m.passageShell||m.passageShell.geometry===m.geometry));
    return {pose:{...s,frame:null},intact,triangles:parts.reduce((n,m)=>n+m.geometry.index.count/3,0),
      camera:[...c.position.toArray(),c.zoom,...w.orbit.target.toArray()].map(x=>Number(x.toFixed(6))),
      overflow:document.documentElement.scrollWidth-innerWidth};
  });
}
async function quality(f,click,expected){
  await f.evaluate(()=>stand.play(false));
  await f.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
  const before=await snapshot(f);
  await click('#quality');
  await f.waitForFunction(()=>!document.querySelector('#quality').disabled);
  const after=await snapshot(f);
  assert.equal(after.triangles,expected);
  assert.equal(after.overflow,0);
  assert.ok(after.intact);
  assert.deepEqual(after.pose,before.pose);
  assert.deepEqual(after.camera,before.camera);
}

if(!process.argv.includes('--ui')){
  test('Khronos validation and parts manifest',async()=>{
    const names=(await readFile(resolve(engine,'S54_parts.csv'),'utf8')).trim().split(/\r?\n/).slice(1).map(l=>l.split(',')[0]);
    assert.equal(new Set(names).size,1891);
    for(const [file,count] of [['realtime',1491332],['full',3111750],['passages',0]]){
      const bytes=await readFile(resolve(engine,'assets/S54_'+file+'.glb'));
      const report=await validator.validateBytes(bytes,{maxIssues:100});
      assert.equal(report.issues.numErrors,0,JSON.stringify(report.issues.messages.slice(0,3)));
      assert.equal(report.issues.numWarnings,0);
      if(!count)continue;
      const glb=JSON.parse(bytes.toString('utf8',20,20+bytes.readUInt32LE(12)));
      const solids=glb.nodes.filter(q=>q.mesh!==undefined);
      assert.equal(solids.length,names.length);
      assert.deepEqual(new Set(solids.map(q=>q.extras.part_id)),new Set(names));
      let drawn=0;
      for(const {mesh,extras:q} of solids){
        assert.ok(q.service_actions.length);
        if(!q.flexible)assert.ok(!q.service_actions.at(-1).hide_at_start,q.part_id);
        for(const primitive of glb.meshes[mesh].primitives)drawn+=glb.accessors[primitive.indices].count/3;
      }
      assert.equal(drawn,count);
      assert.deepEqual(glb.animations.map(a=>a.channels.length),[938,3533]);
    }
  });
}
test('Stand, parts search, refit, section, live geometry swap, exploded groups and passages',()=>studio(
  {width:1480,height:942},async(f,click,page)=>{
    assert.equal((await visible(f)).length,1891);
    const chosen='ROT_piston_c4';
    await f.locator('#query').fill(chosen);
    await click('[data-part="'+chosen+'"]');
    await click('[data-op=solo]');
    assert.deepEqual(await visible(f),[chosen]);
    await click('[data-op=solo]');
    await click('[data-op=remove]');
    assert.match(await f.locator('#notice').textContent(),/First remove/);
    assert.ok((await visible(f)).includes(chosen),'Blocked piston must stay in place');
    await f.locator('#query').fill('OIL_handle');
    await click('[data-part="OIL_handle"]');
    await click('[data-op=remove]');
    assert.ok(!(await visible(f)).includes('OIL_handle'));
    await click('[data-op=remove]');
    assert.ok((await visible(f)).includes('OIL_handle'));
    await f.locator('#query').fill('');
    await click('[data-mode=section]');
    await click('#flip');
    await f.evaluate(()=>stand.seek(.2));
    await quality(f,click,3111750);
    assert.match(await f.locator('#download').getAttribute('href'),/S54_full/);
    await click('[data-mode=exploded]');
    const groups=await f.evaluate(()=>stand.workshop.groups);
    assert.equal(groups.length,15);
    for(const group of groups){
      await f.locator('#breakdown').selectOption(group);
      const shown=await visible(f);
      assert.ok(shown.length>0&&shown.every(id=>id.startsWith(group+'_')),group);
    }
    await f.locator('#breakdown').selectOption('');
    await click('#flowEntry');
    await f.waitForFunction(()=>stand.state.passages);
    await quality(f,click,1491332);
    for(const i of [0,1,2,3]){
      await click('button[data-circuit="'+i+'"]');
      assert.equal(await f.evaluate(()=>stand.state.passages.system),i);
    }
    await click('[data-core=bank2]');
    await click('#seeHost');
    assert.equal(await f.evaluate(()=>stand.state.selected),'EXH_header_rear');
    // Force a parse failure before the first geometry change.
    await page.route('**/S54_full.glb',r=>r.fulfill({body:'{}',status:200,contentType:'model/gltf-binary'}));
    await quality(f,click,1491332);
    assert.equal(await f.locator('#quality').getAttribute('aria-pressed'),'false');
    assert.match(await f.locator('#notice').textContent(),/current model/);
  }));

test('Timing, VANOS, teardown, assembly bench and narrow screens',()=>studio(
  {width:390,height:844,mobile:true},async(f,click,page)=>{
    await click('#timingTab');
    await f.evaluate(()=>stand.seek(490/720));
    assert.match(await f.locator('#inLift').textContent(),/12\.00/);
    await click('[data-study=one]');
    await f.locator('#cylNumber').selectOption('4');
    await click('#fireAt');
    assert.equal((await snapshot(f)).pose.time,600);
    await f.evaluate(()=>stand.setPhase(70,128));
    assert.deepEqual((await snapshot(f)).pose.vanos,{intake:70,exhaust:128});
    await quality(f,click,3111750);
    await click('#defaults');
    assert.deepEqual((await snapshot(f)).pose.vanos,{intake:130,exhaust:83});
    await click('[data-study=head]');
    await f.locator('#liftGraph').press('ArrowRight');
    await click('#removal');
    assert.equal(await f.locator('#tree [data-step]').count(),14);
    assert.equal(await f.locator('#operation option').count(),554);
    await f.locator('#operation').selectOption('283');
    const before=(await snapshot(f)).pose;
    await click('#workbench');
    assert.ok((await snapshot(f)).pose.bench);
    const cards=f.locator('#tree [data-bench]');
    const n=await cards.count();
    assert.ok(n>5);
    for(let i=0;i<n;i++){
      await cards.nth(i).click();
      assert.ok(await f.locator('#operation option').count());
      const finite=await f.evaluate(()=>{
        stand.seek(.6);
        return stand.workshop.camera.position.toArray().every(Number.isFinite);
      });
      assert.ok(finite);
    }
    await click('#removal');
    assert.equal((await snapshot(f)).pose.playhead,before.playhead);
    await f.evaluate(()=>stand.seek(1));
    assert.deepEqual(await visible(f),['BLK_block']);
    await click('#assemblies');
    await click('#timingTab');
    for(const [width,height] of [[820,410],[360,740],[320,680]]){
      await page.setViewportSize({width,height});
      await settle(page);
      await f.waitForFunction(w=>innerWidth===w,width);
      assert.equal((await snapshot(f)).overflow,0);
      const bb=await f.locator('#model').boundingBox();
      assert.ok(bb.width>235&&bb.height>100);
    }
  }));

test('Resume a gallery diagram or paused film in the live assembly',()=>studio(
  {width:1320,height:885},async(f,click)=>{
    await click('#openGallery');
    const g=await (await f.locator('#reviewFrame').elementHandle()).contentFrame();
    const tab=name=>g.getByRole('button',{name,exact:true}).click();
    async function inspect(section,index,time){
      if(!await f.locator('#gallery').isVisible())await click('#openGallery');
      await tab(section);
      await g.locator('#strip button').nth(index).click();
      if(time!=null){
        await g.locator('#player').evaluate(async(v,seconds)=>{
          await v.play();v.pause();
          await new Promise((done,fail)=>{
            const timer=setTimeout(()=>fail(Error('Failed to seek')),10000);
            v.onseeked=()=>{clearTimeout(timer);done();};
            v.currentTime=seconds;
          });
        },time);
        assert.deepEqual(await g.locator('#player').evaluate(v=>[v.videoWidth,v.videoHeight,Math.round(v.duration)]),
          [1920,1080,index?84:24]);
      }
      await g.locator('#openView').click();
      await f.locator('#gallery').waitFor({state:'hidden'});
      await f.waitForFunction(()=>!stand.state.playing);
    }
    await inspect('Exploded',3);
    assert.equal(await f.evaluate(()=>stand.workshop.focusGroup),'ROT');
    await inspect('Films',0,14.3);
    assert.ok(Math.abs((await snapshot(f)).pose.time-429)<.1);
    await inspect('Films',1,28.8);
    const paused=(await snapshot(f)).pose;
    assert.ok(paused.service&&Math.abs(paused.time-4.8)<.01);
    await click('#openGallery');
    await tab('Checks & files');
    const files=await g.locator('#checks a[download]').evaluateAll(links=>links.map(l=>new URL(l.href).pathname));
    assert.ok(files.some(f=>f.endsWith('/ACCEPTANCE.md')));
    for(const path of files)assert.equal((await assetFor(path)).status,200,path);
    await g.locator('#exit').click();
    await f.locator('#gallery').waitFor({state:'hidden'});
    assert.equal((await snapshot(f)).pose.time,paused.time);
  }));
