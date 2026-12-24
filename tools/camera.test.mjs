import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readSequence,newCut} from '../garage/reel.js';
import {reels,cutAt,shutterSample,shotPose,compose,freshMove,roadPose} from '../garage/camera.js';

test('The shutter never double exposes two camera cuts',()=>{
  for(const duration of [4,8,12,18,24])for(let count=1;count<=8;count++){
    for(const passes of [3,10])for(const shutter of [45,90,180]){
      const width=shutter/(360*24);
      for(let edit=0;edit<=count;edit++)for(const shift of [-.003,0,.003]){
        const t=Math.max(0,Math.min(duration,duration*edit/count+shift));
        const index=cutAt(t/duration,count).index;
        let previous;
        for(let i=0;i<passes;i++){
          const seconds=shutterSample(t,duration,count,width,(i+.5)/passes);
          assert.ok(seconds>=0&&seconds<=duration);
          assert.equal(cutAt(seconds/duration,count).index,index);
          if(i)assert.ok(Math.abs(seconds-previous-width/passes)<1e-10);
          previous=seconds;
        }
      }
    }
  }
});
test('A reel consists of consecutive moves at the requested local time',()=>{
  for(const chassis of ['e46','f80','g80'])for(const [key,cuts] of Object.entries(reels)){
    for(const [index,name] of cuts.entries())for(const u of [0,.5,.999]){
      const pose=shotPose(chassis,key,(index+u)/cuts.length);
      const expected=shotPose(chassis,name,u);
      for(const p of ['dist','yaw','pitch','fov'])assert.ok(Math.abs(pose[p]-expected[p])<1e-8);
      assert.ok(pose.tgt[1]+Math.sin(pose.pitch)*pose.dist>.04);
    }
    assert.equal(cutAt(0,cuts.length).index,0);
    assert.equal(cutAt(1,cuts.length).local,1);
  }
});
test('Reframing a saved photo does not mutate the current car or camera',()=>{
  const car={views:{},get initial(){return shotPose('g80','profile',.5)}};
  const before=car.initial;
  const settings={type:'photo',height:0,side:'other',lens:100};
  const pose=compose(car,'g80','free',.5,settings,{...freshMove(),right:.5},null);
  assert.equal(pose.yaw,-before.yaw);
  assert.notDeepEqual(pose.tgt,before.tgt);
  assert.deepEqual(car.initial,before);
  const still=roadPose('e46','express',{speed:0,shutter:90},12);
  assert.equal(still.distance,0);
  const roller=roadPose('e46','express',{speed:60,shutter:90},12);
  assert.ok(Math.abs(roller.distance-321.8688)<1e-8);
});


test('Saved sequences are bounded, validated and isolated from live camera state',()=>{
  const defaults=reels.roadreel,choices=new Set([...defaults,'driver']);
  const restore=data=>readSequence(data,choices,defaults);
  const fallback=defaults.map(newCut);
  for(const invalid of [null,'[','[]','[{}]',JSON.stringify(Array(9).fill({id:'driver'}))]){
    assert.deepEqual(restore(invalid),fallback);
  }
  const saved=restore(JSON.stringify([
    {id:'driver',move:{yaw:.5,pitch:.5,up:-5,dolly:.91,command:'unset'}},
    {id:'path'},{id:'back'},{id:'__proto__'},{id:'track',move:{yaw:null,dolly:'5'}}]));
  assert.deepEqual(saved.map(c=>c.id),['driver','wheelrun','track','rise','track']);
  assert.deepEqual(saved[0].move,{yaw:.5,pitch:.5,up:0,right:0,dolly:.91});
  assert.deepEqual(saved[4],newCut('track'));
  saved[4].move.up=.7;
  assert.equal(saved[2].move.up,0);
  assert.deepEqual(restore(JSON.stringify(saved)),saved);
});


import {takeLink,readTake} from '../garage/takes.js';
test('Shot links cover paths, cuts, lights and stock photos without storing a file, credential or audio state',()=>{
  const initial={yaw:.6,pitch:.78,dist:.54,fov:.6,tgt:[0,1,0],in:true,hood:0,panels:[0,0,1,0,0]};
  const car={cabin:true,views:{driver:[0,0,0,[],1.2]},initial,private:'custom-vehicle.glb'};
  const light={id:'city',exposure:.8,rotation:-90,intensity:1,fill:.6,warmth:0,shadows:false};
  const build={v:2,paint:-1,hex:'#A56F99',coat:1,full:1,oem:0,trim:1,hide:2,on:{lip:{f:1,z:0}}};
  const settings={lens:65,height:4,speed:77,wet:71,shutter:64,aspect:'wide',duration:12,
    side:'other',track:'tunnel',lights:'auto',grade:'print',grid:false};
  const path=[freshMove(),{...freshMove(),dolly:1.39,up:-.2}];
  const catalog={lip:{s:['lip']}};
  const cuts=[{id:'driver',move:path[0]},{id:'pass',move:path[1]}];
  const room={chassis:'f80',position:1.35,path,pan:freshMove(),car,selected:{photo:'free',cinema:'path',roller:'roadreel'}};
  for(const type of ['photo','roller','cinema']){
    room.settings={...settings,type};
    room.isPath=type==='cinema';room.reel={cuts:type==='roller'?cuts:null};
    const url=new URL(takeLink('https://person:pass@m3.local/?private=1#f80/parts',room,
      {...build,lastFile:'download.glb'},{...light,label:'private',url:'internal.hdr'}));
    assert.ok(url.href.startsWith('https://m3.local/#f80/shoot?'));
    assert.doesNotMatch(decodeURIComponent(url.href),/private|\.glb|\.hdr|sound|audio|person/);
    const query=url.hash.split('?')[1],result=readTake(query,car,catalog);
    assert.ok(result);assert.deepEqual(result.build,build);
    assert.deepEqual(result.light,light);assert.deepEqual(result.settings,room.settings);
    assert.equal(result.position,room.position);assert.equal(result.preset,room.selected[type]);
    if(type==='photo')assert.deepEqual(result.initial,initial);
    if(type==='roller')assert.deepEqual(result.cuts,cuts);
    if(type==='cinema')assert.deepEqual(result.path,path);
    const q=new URLSearchParams(query);
    const d=JSON.parse(q.get('take'));
    for(const bad of [{v:100},{preset:'bad'},{speed:'80'},{height:-200},{t:1000},
      {pan:[4,.25,0,5,5]},{light:{...light,id:'unlisted'}},{duration:125}]){
      q.set('take',JSON.stringify({...d,...bad}));
      assert.equal(readTake(q.toString(),car,catalog),null);
    }
    assert.equal(readTake(query,car,{}),null);
  }
  assert.equal(readTake('take=bad',car,catalog),null);
  assert.equal(takeLink('https://m3.local/',{...room,car:{custom:true}},build,light),null);
});
