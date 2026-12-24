// Real in-memory browser tests for the shared app. Run after npm ci in e46/s54-engine.
// node --test tools/studio.test.mjs    (no port or external requests)
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {browserPage,settle} from '../e46/s54-engine/tools/browser.mjs';
import {linkFor,readBuild} from '../garage/build-links.js';
import {dimensions} from '../garage/export.js';

const home='https://m3.local/';
const rk='rk-tunes-s58-front-mount-intake';
const grille='autotecknic-g8x-m3-m4-dry-carbon-competition-sport-front-grille';

test('Links keep paint and fit options, skip incompatible parts, never include a model or local identifiers',()=>{
  const catalog={hood:{s:['hood']},bonnet:{s:['hood']},suspension:{s:['susp']}};
  const state={v:2,paint:-1,hex:'#191ABC',coat:3,oem:1,trim:2,full:1,on:{hood:{f:0,z:1},suspension:{f:2,z:0,mm:32}}};
  const url=new URL(linkFor(home+'#e46/engine','f80',{...state,mine:1,name:'secret.glb'}));
  assert.ok(url.hash.startsWith('#f80/parts?p=191ABC'));
  assert.ok(!/mine|secret|glb/.test(url.href));
  const query=url.hash.split('?')[1];
  assert.deepEqual(readBuild(query,catalog),{build:state,skipped:0});
  const bad=readBuild(query+'~bonnet.0.3~toString~__proto__.0.1~old.4.2',catalog);
  assert.equal(bad.skipped,4);
  assert.deepEqual(Object.keys(bad.build.on),['suspension','bonnet']);
  assert.equal(readBuild('p=bogus',catalog),null);
  assert.equal(readBuild('p=2&coat=4',catalog).build.coat,undefined);
  assert.equal(readBuild('p=2&coat=',catalog).build.coat,undefined);
  assert.equal(readBuild('p=2&coat=0',catalog).build.coat,0);
  assert.equal(readBuild('b='+'a~'.repeat(100),catalog),null);
  for(const size of [1280,1920,2560])for(const frame of [2.39,16/9,1,9/16,.4467]){
    const [w,h]=dimensions(frame,size);
    assert.ok(Math.max(w,h)===size&&!(w%2||h%2)&&Math.abs(w/h-frame)<.006);
  }
});

async function session(config,run){
  const {browser,page,requests,errors}=await browserPage(config);
  try{
    page.setDefaultTimeout(16000);
    const ready=async(mode,key)=>{
      await page.waitForFunction(([mode,key])=>{
        const app=window.M3Studio;
        return (document.documentElement.dataset.ready===mode&&app?.active?.key===key)||document.querySelector('#fail')?.hidden===false;
      },[mode,key],{timeout:120000});
      assert.ok(await page.isHidden('#fail'),await page.locator('#fail p').textContent());
      await settle(page);
      return page.frames().find(f=>f.url()===home+(key==='s54'?'e46/s54-engine':key)+'/');
    };
    const go=async(mode,key,control='#modes [data-go="'+mode+'"]')=>{
      await page.click(control);
      return ready(mode,key);
    };
    const open=async(key,mode='parts')=>{
      if(!await page.locator('#choices').isVisible())await page.click('#cars');
      await page.click('#choices [data-car="'+key+'"]');
      const f=await ready('cars',key);
      return mode==='cars'?f:go(mode,key);
    };
    await run({page,ready,open,go,requests,errors});
    assert.deepEqual(requests.filter(r=>r.status>=400),[]);
    assert.deepEqual(errors,[]);
  }finally{await browser.close()}
}
const parts=f=>f.evaluate(()=>Object.keys(fit.S().on));
const waitHood=(f,h)=>f.waitForFunction(h=>Math.abs(fit.E.hoodAt-h)<1e-5,h);
const camera=f=>f.evaluate(()=>{
  const c=fit.E.cam;
  return [c.yaw,c.pitch,c.dist,c.tgt,c.fov,!!c.in,fit.E.hoodAt??0];
});
async function interrupt(f){
  await f.evaluate(()=>{
    fit.go('bay',660);
    fit.E.cv.dispatchEvent(new WheelEvent('wheel',{deltaY:1}));
  });
  await waitHood(f,1);
  await f.evaluate(()=>{fit.go('front34',550);fit.E.cv.dispatchEvent(new WheelEvent('wheel',{deltaY:1}))});
  await waitHood(f,0);
}

test('One studio retains three builds, engine position, cameras and lighting through the whole workflow',()=>session({width:1380,height:864},async({page,ready,go,open,requests})=>{
  // Provide in-memory clipboard feedback without changing the OS clipboard.
  await page.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{value:{
    async writeText(text){window.top.savedLink=text;}
  }}));
  await page.goto(home);
  const e=await ready('cars','e46');
  assert.deepEqual(await parts(e),[]);
  assert.equal(await e.evaluate(()=>fit.PARTS.length),96);
  await go('parts','e46','#entry [data-go=parts]');
  await interrupt(e);
  const fitted=await e.evaluate(()=>{
    const items=['hood','grille','roundel','susp'].map(sec=>fit.PARTS.find(p=>p.sec===sec));
    for(const p of items)fit.put(p);
    fit.look('bay');
    return items.map(p=>p.h);
  });
  assert.deepEqual(await parts(e),fitted);
  await page.waitForFunction(()=>document.getElementById('tally').textContent==='4');
  await e.click('#bh');await e.click('#sh');
  const url=await page.evaluate(()=>savedLink);
  assert.ok(url.startsWith(home+'#e46/parts?'));
  await e.click('#bh');
  await e.click('#c0');
  assert.equal(await e.getAttribute('#c0','aria-pressed'),'true');
  await e.click('#c1');
  assert.deepEqual(await parts(e),fitted);
  await go('explore','e46');
  await e.click('[data-v=driver]');
  await e.waitForFunction(()=>!!fit.E.cam.in);
  await e.click('[data-v=gauges]');
  await e.evaluate(()=>fit.look('gauges'));
  const fromCabin=await camera(e);
  await go('shoot','e46');
  await page.click('[data-camera=photo]');
  await go('explore','e46');
  assert.deepEqual(await camera(e),fromCabin);
  await e.click('#views [data-v=front34]:visible');
  await e.click('#views [data-v=bay]:visible');
  await waitHood(e,1);
  await e.click('#bayDetail');
  const stand=await ready('engine','s54');
  await stand.evaluate(()=>{window.stand.seek(.318);window.stand.view('iso')});
  const before=await stand.evaluate(()=>stand.state.playhead);
  await go('shoot','s54');
  assert.equal(await page.inputValue('#action'),'step');
  assert.ok(await page.isHidden('[data-camera=roller]'));
  await page.click('[data-camera=photo]');
  await page.selectOption('#preset','top');
  await page.click('#options');
  await page.selectOption('#paper','clear');
  const still=page.waitForEvent('download');await page.click('#still');
  const png=await still;
  assert.match(png.suggestedFilename(),/S54-top.+png/);
  const bytes=await readFile(await png.path());
  assert.equal(bytes[25],6,'PNG with alpha');
  await go('engine','s54');
  assert.ok(Math.abs(await stand.evaluate(()=>stand.state.playhead)-before)<1e-6);
  await stand.click('#back');
  await ready('explore','e46');
  assert.equal(await e.evaluate(()=>fit.E.hoodAt),1);
  assert.deepEqual(await parts(e),fitted);
  const f=await open('f80');
  assert.deepEqual(await parts(f),[]);
  assert.equal(await f.evaluate(()=>fit.PARTS.length),185);
  await f.locator('.row .hd').first().click();
  const chosen=await parts(f);
  assert.equal(chosen.length,1);
  await f.evaluate(()=>{fit.S().trim=2;fit.S().full=1;fit.sync()});
  await f.click('#bh');await f.click('#sh');
  const urlF=await page.evaluate(()=>savedLink);
  assert.match(urlF,/#f80\/parts\?.*full=1&trim=2/);
  await f.click('#bh');
  await page.click('#lights .m3-light-btn');
  await page.click('[data-ml=golden]');
  await page.evaluate(()=>M3Studio.lighting.ready);
  await page.keyboard.press('Escape');
  assert.equal(await f.evaluate(()=>M3Lighting.active.value.id),'golden');
  const g=await open('g80');
  assert.deepEqual(await parts(g),[]);
  assert.equal(await g.evaluate(()=>fit.PARTS.length),204);
  assert.equal(await g.evaluate(()=>M3Lighting.active.value.id),'golden');
  await interrupt(g);
  await g.click('[data-t=Engine]');
  await g.click('.row[data-h="'+rk+'"] .hd');
  await waitHood(g,1);
  await g.click('[data-t=Front]');
  await g.click('.row[data-h="'+grille+'"] .hd');
  await waitHood(g,0);
  assert.deepEqual(await parts(g),[rk,grille]);
  await g.click('#bh');await g.click('#sh');
  const urlG=await page.evaluate(()=>savedLink);
  assert.ok(urlG.startsWith(home+'#g80/parts?')&&urlG.includes(rk)&&urlG.includes(grille));
  await g.click('#bh');
  await go('engine','s54');
  await stand.click('#back');
  await ready('parts','g80');
  assert.deepEqual(await parts(g),[rk,grille]);
  assert.deepEqual(await parts(f),chosen);
  assert.deepEqual(await parts(e),fitted);
  assert.equal(await page.locator('#surfaces iframe').count(),4);
  assert.equal(await page.locator('#surfaces iframe.live').count(),1);
  for(const [frame,key,link,build] of [[e,'e46',url,fitted],[f,'f80',urlF,chosen],[g,'g80',urlG,[rk,grille]]]){
    await frame.evaluate(()=>{fit.S().on={};fit.refresh()});
    await page.evaluate(url=>{location.hash=new URL(url).hash},link);
    await ready('parts',key);
    await page.waitForFunction(()=>!location.hash.includes('?'));
    assert.deepEqual(await parts(frame),build);
    assert.equal(await frame.evaluate(()=>M3Lighting.active.value.id),'golden');
  }
  assert.deepEqual(await f.evaluate(()=>[fit.S().full,fit.S().trim]),[1,2]);
  assert.equal(requests.filter(r=>r.path==='/g80/car.glb').length,1);
  assert.equal(requests.filter(r=>r.path.endsWith('.mp3')).length,0);
  await page.reload();
  const g2=await ready('parts','g80');
  assert.deepEqual(await parts(g2),[]);
  assert.equal(await g2.evaluate(()=>M3Lighting.active.value.id),'golden');
}));


test('Engine review links reopen the corresponding part, section and film time without loading arbitrary files',()=>session({width:1230,height:834},async({page,ready})=>{
  const see=async(file,at=0)=>{
    await page.goto(home+'#e46/engine?inspect='+encodeURIComponent(file)+'&at='+at);
    await page.waitForFunction(()=>location.hash==='#e46/engine'||document.querySelector('#fail')?.hidden===false);
    const f=await ready('engine','s54');
    return f.evaluate(()=>{
      // The renderer can redraw the same pose after a resize.
      const {frame,...pose}=stand.state;
      return {...pose,group:stand.workshop.focusGroup};
    });
  };
  let s=await see('S54-Six-Cylinders.mp4',3);
  assert.equal(s.section.station,'y');
  assert.equal(s.time,270);
  assert.equal(s.playing,false);
  s=await see('S54-teardown.mp4',42);
  assert.equal(s.time,7);
  assert.ok(s.service&&s.guided&&!s.playing);
  s=await see('HED.webp');
  assert.equal(s.group,'HED');
  assert.equal(s.mode,'exploded');
  s=await see('passages-cooling.webp');
  assert.equal(s.passages.system,0);
  s=await see('section-cylinder-1.webp');
  assert.equal(s.section.station,'x');
  s=await see('S54-cycle.mp4',18.5);
  assert.equal(s.section.station,'y');
  assert.equal(s.time,555);
  s=await see('S54-exhaust.png');
  assert.equal(s.currentView,'rearIso');
  assert.equal(s.mode,'assembled');
  const invalid=await see('../outside.glb');
  assert.deepEqual(invalid,s);
  assert.match(await page.textContent('#message'),/Could not open/);
}));

test('Direct S54 shoot uses the initialized workshop, restores the stand and switches subjects',()=>session({width:1080,height:760},async({page,ready,go})=>{
  await page.goto(home+'#e46/shoot/s54');
  const f=await ready('shoot','s54');
  await page.evaluate(()=>M3Studio.shoot.play(false));
  assert.equal(await page.inputValue('#preset'),'sweep');
  assert.equal(await page.locator('#shoot').getAttribute('data-subject'),'engine');
  assert.ok(await f.isHidden('aside'));
  assert.ok(await f.isVisible('#model'));
  await go('engine','s54');
  assert.ok(await f.isVisible('aside'));
  assert.ok(await f.isVisible('#transport'));
  await go('shoot','s54');
  await page.click('#subject');
  const e=await ready('shoot','e46');
  assert.ok(await page.isVisible('[data-camera=roller]'));
  await page.click('#subject');
  await ready('shoot','s54');
  assert.equal(await page.evaluate(()=>M3Studio.state.filmStand),true);
  await page.keyboard.press('Escape');await ready('engine','s54');
  assert.deepEqual(await parts(e),[]);
}));

test('Manual A and B framing, clean mode, speaker, cancel, still and full roller export',()=>session({width:1200,height:810},async({page,ready,go,requests})=>{
  await page.goto(home+'#e46/shoot');
  const e=await ready('shoot','e46');
  await page.click('[data-camera=roller]');
  await page.click('[data-scene=tunnel]');
  await page.evaluate(()=>M3Studio.lighting.ready);
  await page.selectOption('#seconds','4');
  await page.selectOption('#preset','path');
  assert.equal(await page.getAttribute('#sound','aria-pressed'),'false');
  assert.equal(requests.filter(r=>r.path.endsWith('.mp3')).length,0);
  const {x,y,width,height}=await page.locator('#matte').boundingBox();
  const drag=async(end,distance)=>{
    await page.click('[data-end="'+end+'"]');
    await page.mouse.move(x+.5*width,y+.5*height);
    await page.mouse.down();
    await page.mouse.move(x+.5*width+distance,y+.53*height,{steps:3});
    await page.mouse.up();
  };
  await drag(0,64);
  await drag(1,-81);
  const moves=await page.evaluate(()=>M3Studio.shoot.path);
  assert.ok(moves[0].yaw<0&&moves[1].yaw>0);
  await page.click('#grid');await page.keyboard.press('h');
  assert.ok(await page.isHidden('.studio-bar'));
  await page.keyboard.press('Escape');assert.ok(await page.isVisible('.studio-bar'));
  await page.click('#sound');await page.click('#motion');
  await page.waitForFunction(()=>M3Studio.shoot.sound.hush!=null);
  assert.equal(requests.filter(r=>r.path==='/garage/audio/e46.mp3').length,1);
  await page.click('#motion');assert.equal(await page.evaluate(()=>!!M3Studio.shoot.sound.hush),false);
  await page.click('#film');await page.waitForSelector('#producing:not([hidden])');
  await page.click('#cancelFilm');
  await page.waitForFunction(()=>!M3Studio.shoot.busy);
  assert.ok(await page.isEnabled('#lights button.m3-light-btn'));
  await page.click('#options');await page.selectOption('#shutter','0');
  await page.selectOption('#size','1280');await page.click('#options');
  await page.selectOption('#ratio','wide');
  await page.selectOption('#preset','wheelrun');
  await page.evaluate(()=>M3Studio.shoot.play(false));
  const movie=page.waitForEvent('download',{timeout:240000});
  await page.click('#film');
  const download=await movie,bytes=await readFile(await download.path());
  assert.ok(bytes.length>100000);
  if(download.suggestedFilename().endsWith('.mp4')){
    assert.ok(bytes.includes(Buffer.from('vide'))&&bytes.includes(Buffer.from('soun')));
  }else{
    assert.ok(bytes.includes(Buffer.from('V_VP'))&&bytes.includes(Buffer.from('A_OPUS')));
  }
  await page.click('#sound');
  await page.click('#film');await page.waitForSelector('#producing:not([hidden])');
  await page.evaluate(()=>M3Studio.open('parts'));
  await ready('parts','e46');
  await page.waitForFunction(()=>!M3Studio.shoot.busy);
  assert.equal(await page.evaluate(()=>M3Studio.shoot.sound.hush),null);
  assert.ok(await e.isVisible('#panel'));
  assert.equal(await e.evaluate(()=>!!fit.E.road),false);
  await go('shoot','e46');await page.selectOption('#preset','path');
  assert.deepEqual(await page.evaluate(()=>M3Studio.shoot.path),moves);
  await page.click('[data-camera=photo]');
  assert.ok(await page.isHidden('#film'));
  await page.selectOption('#ratio','portrait');
  await settle(page);
  const snap=page.waitForEvent('download');
  await page.click('#still');
  const png=await readFile(await (await snap).path());
  assert.equal(png.readUInt32BE(16),720);assert.equal(png.readUInt32BE(20),1280);
}));


test('Phone G80 manual, panel motion, camera, paint and lighting persist across modes',()=>session({width:390,height:844,mobile:true},async({page,ready,go})=>{
  await page.goto(home+'#g80/explore');
  const g=await ready('explore','g80');
  async function barFits(){
    await settle(page);
    const chk=await g.evaluate(()=>['views','foot','finishBar'].map(id=>{
      const el=document.getElementById(id);
      return el.clientWidth>=el.scrollWidth-1||id+' clipped '+el.clientWidth+'/'+el.scrollWidth;
    }));
    assert.deepEqual(chk,[true,true,true]);
  }
  await barFits();
  await g.click('#paintEdit');
  await g.click('#coats [data-coat="3"]');
  await g.fill('#colorHex','#472eaa');await g.press('#colorHex','Enter');
  await g.click('#closeSheet');
  assert.deepEqual(await g.evaluate(()=>[fit.S().hex,fit.S().coat,fit.S().paint]),['#472eaa',3,-1]);
  await g.click('#c0');assert.match(await g.getAttribute('#paintEdit','aria-label'),/Isle of Man/);
  await g.click('#paintEdit');await g.click('#coats [data-coat="2"]');
  assert.equal(await g.getAttribute('#c1','aria-pressed'),'true');
  await g.press('#closeSheet','Escape');
  assert.ok(await g.isHidden('#finishSheet'));
  assert.equal(await page.evaluate(()=>M3Studio.state.mode),'explore');
  await g.click('#colorNext');assert.equal(await g.evaluate(()=>fit.S().paint),0);
  assert.equal(await g.evaluate(()=>fit.S().coat),undefined);
  await page.setViewportSize({width:320,height:700});await barFits();
  await g.click('#access');await g.press('#dismiss','Escape');
  assert.ok(await g.isHidden('#openings'));
  assert.equal(await page.evaluate(()=>M3Studio.state.mode),'explore');
  await g.click('#access');await g.click('[data-panel="doors"]');await g.click('#dismiss');
  await g.waitForFunction(()=>fit.E.panels.slice(0,4).every(v=>v===1));
  await barFits();
  await g.click('#access');await g.click('#shut');await g.click('#dismiss');
  await g.waitForFunction(()=>fit.E.panels.every(v=>v===0));
  const closed=await g.evaluate(()=>{
    const wing=fit.PARTS.find(p=>p.v==='wing');fit.put(wing,true);fit.sync();fit.E.draw();
    const a=fit.E.items.filter(i=>i.on==='trunk'&&!i.hide);
    return [a.length,a.every(i=>i.node.parent===fit.E.on.trunk),a[0].node.matrixWorld.elements.slice()];
  });
  assert.ok(closed[0]>=3&&closed[1]);
  await g.click('#access');await g.click('[data-panel="4"]');await g.click('#dismiss');
  await g.waitForFunction(()=>fit.E.panels[4]===1);
  const raised=await g.evaluate(()=>fit.E.items.find(i=>i.on==='trunk'&&!i.hide).node.matrixWorld.elements.slice());
  assert.notDeepEqual(raised,closed[2]);
  await go('shoot','g80');await page.click('[data-camera=roller]');
  await page.evaluate(()=>M3Studio.shoot.play(false));
  await g.waitForFunction(()=>fit.E.panels.every(v=>v===0));
  await go('explore','g80');
  assert.equal(await g.evaluate(()=>fit.E.panels[4]),1);
  await g.click('#access');await g.click('#shut');await g.click('#dismiss');
  await g.click('#views .o [data-v="driver"]');await g.click('#views .i [data-v="shifter"]');
  await g.waitForFunction(()=>fit.E.instruments.keys.visible);
  await barFits();
  assert.deepEqual(await g.evaluate(()=>{
    const meshes=fit.E.instruments.keys.children;
    return ['Gaiter','Manual grip','Six-speed insert','Lever collar'].map(n=>meshes.some(m=>m.material.name===n));
  }),[true,true,true,true]);
  await page.setViewportSize({width:844,height:390});await barFits();
  await g.click('#views .i [data-v=front34]');await barFits();
  await page.evaluate(()=>M3Studio.lighting.set({id:'garage',fill:.71,warmth:-50,intensity:1.17,shadows:false}));
  assert.deepEqual(await g.evaluate(()=>{const s=fit.E.set;return [s.id,s.fill,s.warmth,s.shadows]}),['garage',.71,-50,false]);
  await go('parts','g80');await barFits();
  await page.setViewportSize({width:390,height:844});await barFits();
  await g.click('#paintEdit');await g.click('[data-swatch="2"]');
  await g.click('#coats [data-coat="3"]');
  await g.click('#closeSheet');
  await page.reload();
  const fresh=await ready('parts','g80');
  assert.deepEqual(await fresh.evaluate(()=>[fit.S().paint,fit.S().coat??null,Object.keys(fit.S().on)]),[0,null,[]]);
  await fresh.click('#last [data-past]');
  assert.deepEqual(await fresh.evaluate(()=>[fit.S().paint,fit.S().coat]),[2,3]);
}));

test('Lighting rejects a damaged room, reports the error, then makes the last selection live',()=>session({width:1100,height:786},async({page,ready})=>{
  await page.goto(home+'#e46/explore');
  const e=await ready('explore','e46');
  const damaged='**/lighting/alpine.hdr';
  await page.route(damaged,r=>r.fulfill({contentType:'application/octet-stream',body:'broken hdr'}));
  await page.evaluate(()=>M3Studio.lighting.set({id:'alpine'}));
  assert.deepEqual(await page.evaluate(()=>[!!M3Studio.lighting.failure,M3Studio.lighting.value.id,document.documentElement.dataset.light]),[true,'studio','studio']);
  assert.equal(await e.evaluate(()=>M3Lighting.active.value.id),'studio');
  await page.unroute(damaged);
  await page.evaluate(()=>M3Studio.lighting.set({id:'alpine'}));
  assert.equal(await page.evaluate(()=>M3Studio.lighting.value.id),'alpine');
  await page.evaluate(async()=>{
    const l=M3Studio.lighting;
    await Promise.all([l.set({id:'city'}),l.set({id:'daylight'}),l.set({id:'garage',warmth:25,fill:1.48})]);
    await l.ready;
  });
  assert.deepEqual(await e.evaluate(()=>{const s=fit.E.set;return [s.id,s.fill,s.warmth]}),['garage',1.48,25]);
}));


test('F80 six-speed cockpit, leather comparison and S55 bay survive a round trip through filming',()=>session({width:1290,height:822},async({page,ready,go})=>{
  await page.goto(home+'#f80/parts');
  const f=await ready('parts','f80');
  assert.deepEqual(await f.evaluate(()=>[F80Interior.ready,fit.hasBay,fit.S().hide,fit.S().trim,fit.S().full,fit.E.hoodAt,fit.E.gl.getError()]),[true,true,0,0,0,0,0]);
  await f.click('[data-t=Interior]');
  await f.waitForFunction(()=>fit.E.cam.in);
  for(const k of ['driver','steering','gauges','stack','shifter','pedals','door','copilot','seats','back','rearseat']){
    assert.equal(await f.locator('#views .i [data-v='+k+']').isVisible(),true,k);
    await f.evaluate(k=>{fit.stop();fit.look(k);fit.refresh()},k);
    await settle(page);
    assert.equal(await f.evaluate(()=>fit.E.gl.getError()),0,k);
  }
  await f.click('[data-c=hide][data-i="2"]');
  await f.click('[data-c=full][data-i="1"]');
  await f.click('[data-c=trim][data-i="2"]');
  const sample=()=>f.evaluate(()=>{
    const it=fit.E.items.find(x=>x.slot==='cabinN'&&x.L&&x.mat.gr&&x.mat.r===.5&&x.mat.c[0]>.08);
    return it?.mat.c;
  });
  const red=await sample();
  assert.ok(red&&red[0]>red[1]*4,'Sakhir Orange on the actual seat');
  await f.click('#c0');
  const stock=await sample();
  assert.ok(Math.abs(stock[0]-stock[1])<.03,'Silverstone while comparing');
  await f.click('#c1');
  assert.deepEqual(await sample(),red);
  const built=await f.evaluate(()=>fit.S());
  const code=new URL(linkFor(home,'f80',built)).hash.split('?')[1];
  assert.equal(readBuild(code,{}).build.hide,2);
  assert.equal(readBuild('p=0&hide=-2',{}).build.hide,undefined);
  await f.click('#views [data-v=front34]:visible');
  await f.click('#views [data-v=bay]');
  await waitHood(f,1);
  await go('shoot','f80');
  await page.click('[data-camera=cinema]');
  const shots=await page.locator('#preset option').evaluateAll(items=>items.map(i=>i.value));
  for(const id of ['bay','steering','pedals','shifter','gauges'])assert.ok(shots.includes(id),id);
  await page.selectOption('#preset','bay');
  await page.click('[data-camera=roller]');
  await page.selectOption('#preset','steering');
  await page.evaluate(()=>{M3Studio.shoot.play(false);M3Studio.shoot.refresh()});
  await f.waitForFunction(()=>fit.E.cam.in&&fit.E.road,undefined,{timeout:8000});
  assert.equal(await f.evaluate(()=>fit.E.cam.in),true);
  await go('explore','f80');
  await waitHood(f,1);
  assert.deepEqual(await f.evaluate(()=>[fit.S().hide,fit.S().trim,fit.S().full,fit.E.gl.getError()]),[2,2,1,0]);
  await page.reload();
  const again=await ready('explore','f80');
  assert.deepEqual(await again.evaluate(()=>[fit.S().hide,fit.S().trim,fit.S().full,fit.E.hoodAt]),[0,0,0,0]);
}));

test('Custom reels retain cut order, camera edits and per-cut framing on desktop and phone',()=>session({width:1260,height:786},async({page,ready})=>{
  await page.goto(home+'#e46/shoot');
  await ready('shoot','e46');
  const items=()=>page.evaluate(()=>M3Studio.shoot.reel.cuts?.map(c=>[c.id,c.move.dolly]));
  await page.click('[data-camera=roller]');
  await page.selectOption('#preset','roadreel');
  const initial=await items();
  await page.click('#editCuts');
  await page.locator('#cutList button').nth(1).click();
  await page.selectOption('#cutCamera','driver');
  await page.click('#cutAfter');
  assert.equal((await items())[2][0],'driver');
  await page.click('#cutAdd');
  assert.equal((await items()).length,initial.length+1);
  await page.click('#cutRemove');
  assert.equal((await items()).length,initial.length);
  await page.locator('#cutList button').nth(2).click();
  await page.locator('#matte').hover();await page.mouse.wheel(0,-88);
  await page.waitForFunction(()=>M3Studio.shoot.reel.cuts[2].move.dolly!==1);
  const edited=await items();
  assert.equal(edited.filter(c=>c[1]!==1).length,1);
  for(const [width,height] of [[390,844],[320,680],[821,393]]){
    await page.setViewportSize({width,height});await settle(page);
    assert.ok(await page.evaluate(()=>{
      const d=document.querySelector('.shot-deck');
      const b=document.querySelector('#editCuts').getBoundingClientRect();
      return d.scrollWidth<=d.clientWidth+1&&b.right<=innerWidth+1&&b.bottom<=innerHeight+1;
    }),'cut controls fit '+width+' x '+height);
  }
  await page.click('#editCuts');
  await page.click('[data-camera=cinema]');
  await page.click('[data-camera=roller]');
  assert.deepEqual(await items(),edited);
  await page.reload();await ready('shoot','e46');
  await page.click('[data-camera=roller]');
  await page.selectOption('#preset','roadreel');
  assert.deepEqual(await items(),edited);
  await page.click('#editCuts');await page.click('#cutReset');
  assert.deepEqual(await items(),initial);
}));

test('S54 section caps retain the selected material, meshes and cut when a scan finishes',()=>session({width:1350,height:852},async({page,ready,go})=>{
  await page.goto(home+'#e46/engine');
  const f=await ready('engine','s54');
  await f.click('[data-mode=section]');
  const positions=await f.evaluate(()=>{
    const pick=document.getElementById('plane'),stations=[];
    for(const opt of pick.options){
      if(opt.disabled)continue;
      pick.value=opt.value;pick.dispatchEvent(new Event('change'));
      const {station,axis,depth}=stand.state.section;
      stations.push([station,axis,depth,document.getElementById('measure').textContent.startsWith('≈')]);
    }
    return stations;
  });
  assert.deepEqual(positions,[
    ['y','y',0,false],['inlet','y',-60,true],['outlet','y',60,true],
    ...[0,91,182,273,364,455].map((x,i)=>[i?'bore'+(i+1):'x','x',x,false]),
    ...[-45.5,45.5,136.5,227.5,318.5,409.5,500.5].map((x,i)=>['main'+(i+1),'x',x,true]),
    ['cams','z',352.65,true],['z','z',217,true],['crank','z',0,false],['sump','z',-60,true]
  ]);
  await f.selectOption('#plane','x');
  await f.selectOption('#cutFinish','drawing');
  await f.evaluate(()=>{
    const q=document.querySelector('#amount');
    q.value='181.5';q.dispatchEvent(new Event('input'));
    if(stand.state.section.station!=='custom')throw Error('Free cut misreported as a named station');
    q.value='182';q.dispatchEvent(new Event('input'));
    if(stand.state.section.station!=='bore3')throw Error('Cylinder 3 station missed');
    const w=stand.workshop;
    const sample=w.order.find(p=>p.meshes[0].layers.mask===0);
    w.highlight(sample);w.draw();w.highlight(w.parts.get('BLK_block'));w.draw();w.highlight(null);
    stand.seek(.377);
  });
  const shape=()=>f.evaluate(()=>{
    const w=stand.workshop;
    return [w.section,w.cutFinish,w.camera.layers.mask,w.sectionPlane.normal.toArray(),w.sectionPlane.constant,
      stand.state.playhead,w.parts.size,w.renderer.getContext().getError(),
      w.order.filter(p=>p.meshes.some(m=>m.layers.mask!==0&&!m.layers.isEnabled(0))).length];
  });
  const before=await shape();
  assert.deepEqual(before.slice(0,3),[true,'drawing',1]);
  assert.deepEqual(before.slice(6),[1891,0,0]);
  await go('shoot','s54');
  await page.click('[data-camera=cinema]');
  for(const preset of ['cutRun','deckScan','boreScan']){
    await page.selectOption('#preset',preset);
    await page.evaluate(()=>{const s=M3Studio.shoot;s.play(false);s.position=s.settings.duration*.43;s.refresh()});
    await settle(page);
    assert.equal((await shape())[0],true);
  }
  await go('engine','s54');
  assert.deepEqual(await shape(),before);
  await f.click('#flip');await settle(page);
  assert.equal((await shape())[4],-before[4]);
  await f.selectOption('#cutFinish','amber');
  assert.equal((await shape())[1],'amber');
}));


test('Reopen the same shot and build, keep saved reels, reject malformed links, and reload to factory',()=>session({width:390,height:844,mobile:true},async({page,ready,go})=>{
  await page.goto(home+'#f80/shoot');
  const f=await ready('shoot','f80');
  await page.evaluate(async()=>{
    const {shoot,lighting,active}=M3Studio,fit=active.win.fit;
    await lighting.set({id:'studio',rotation:-19,warmth:-20,fill:.93});
    const part=fit.PARTS.find(p=>p.v==='susp');
    fit.put(part);fit.sync();
    shoot.choose('roller');shoot.selected.roller='roadreel';shoot.choose('roller');
    shoot.play(false);
    shoot.settings.shutter=64;shoot.settings.speed=77;shoot.settings.aspect='wide';
    shoot.settings.track='tunnel';shoot.settings.wet=71;shoot.settings.grade='chrome';
    shoot.reel.cuts[2]={id:'gauges',move:{...shoot.reel.cuts[2].move,dolly:.91}};
    shoot.position=4.8;shoot.sync();shoot.layout();
  });
  const fitted=await parts(f);assert.equal(fitted.length,1);
  await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:async()=>{throw Error('blocked')}}}));
  await page.click('#copyShot');
  const link=await page.inputValue('#shotLink input');
  assert.ok(link.includes('#f80/shoot?p='));
  await page.click('#shotLink button');
  assert.ok(await page.isHidden('#shotLink'));
  await page.evaluate(async()=>{
    await M3Studio.lighting.set({id:'studio',rotation:45,fill:1});
    localStorage.setItem(M3Studio.shoot.reel.key,JSON.stringify(M3Studio.shoot.reel.cuts.slice(0,2)));
  });
  await page.goto('about:blank');
  await page.goto(link);
  const joined=await ready('shoot','f80');
  await joined.waitForFunction(()=>fit.E.cam.in&&fit.E.road,undefined,{timeout:12000});
  assert.deepEqual(await parts(joined),fitted);
  assert.deepEqual(await page.evaluate(()=>{
    const s=M3Studio.shoot,k=s.settings;
    return [s.playing,s.position,s.reel.current.id,s.reel.current.move.dolly,k.shutter,k.wet,
      k.aspect,k.speed,k.grade,k.track,M3Studio.lighting.value.fill,M3Studio.lighting.value.rotation,
      JSON.parse(localStorage.getItem('m3.lighting.v1')).rotation,
      JSON.parse(localStorage.getItem(s.reel.key)).length,document.querySelector('#sound').getAttribute('aria-pressed')];
  }),[false,4.8,'gauges',.91,64,71,'wide',77,'chrome','tunnel',.93,-19,45,2,'false']);
  assert.equal(new URL(page.url()).hash,'#f80/shoot');
  await page.reload();
  const fresh=await ready('shoot','f80');
  assert.equal((await parts(fresh)).length,0);
  assert.equal(await page.evaluate(()=>M3Studio.lighting.value.rotation),45);
  await page.goto(home+'#f80/shoot?p=3&take=invalid');
  await page.waitForFunction(()=>location.hash==='#f80/shoot');
  await ready('shoot','f80');
  assert.equal(await fresh.evaluate(()=>fit.S().paint),0);
  await go('parts','f80');
  await fresh.click('[data-t=Interior]');
  await fresh.selectOption('#moreViews','pedals');
  assert.equal(await fresh.getAttribute('.i [data-v=pedals]','aria-pressed'),'true');
  assert.ok(await fresh.evaluate(()=>document.querySelector('#views').clientHeight<=48));
  await fresh.click('.i [data-v=shifter]');
  assert.equal(await fresh.inputValue('#moreViews'),'');
  await fresh.click('.i [data-v=front34]');
  assert.ok(await fresh.isHidden('#moreViews'));
  await fresh.click('[data-c=hide][data-i="2"]');
  await fresh.waitForFunction(()=>fit.E.cam.in);
  await fresh.click('#c0');
  await fresh.click('#splitView');
  await page.waitForSelector('#comparison .splitFrame:visible');
  const [w,h,count]=await page.evaluate(()=>{
    const [l,r]=document.querySelectorAll('#comparison canvas');
    if(l.width!==r.width||l.height!==r.height)throw Error('Comparison frames do not line up');
    const pixels=c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data;
    const a=pixels(l),b=pixels(r);
    let red=0;
    for(let i=0;i<a.length;i+=4)if(b[i]-b[i+1]>50&&a[i]-a[i+1]<20)red++;
    return [l.width,l.height,red];
  });
  assert.ok(count>w*h*.02,'Sakhir Orange viewport must differ from stock Silverstone');
  await page.locator('#comparison input').press('Home');
  assert.equal(await page.inputValue('#comparison input'),'0');
  await page.click('#comparison .center');
  assert.equal(await page.inputValue('#comparison input'),'500');
  const file=page.waitForEvent('download');
  await page.click('#comparison .save');
  const png=await readFile(await (await file).path());
  assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[w,h]);
  await page.keyboard.press('Escape');
  await page.waitForSelector('#comparison',{state:'detached'});
  assert.equal(await fresh.getAttribute('#c0','aria-pressed'),'true');
  assert.equal(await fresh.evaluate(()=>fit.S().hide),2);
  assert.equal(await page.evaluate(()=>M3Studio.state.mode),'parts');
}));
