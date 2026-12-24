import * as T from './assets/three.js';

// Altitude and azimuth in the latitude-longitude photographs. A separate
// sun/softbox casts shadows in the direction of the selected environment.
const rigs={
  studio:  {env:.60, lamp:[0xfff4e5,2.54,134,52], sky:[0xf9faff,0xc8bbaa,.21], rim:[0xecf5ff,1.68], fill:[0xffecdb,.20], sun:-133, radius:3.35, ev:.94},
  daylight:{env:1.05,lamp:[0xfff4e0,3.80,145,33], sky:[0xcde6ff,0xb6a99a,.42], rim:[0xd9eaff,.48], fill:[0xfff5ea,.12], sun:31.6, radius:1.1, ev:.94},
  golden:  {env:1.12,lamp:[0xffac64,3.40,53,12],  sky:[0x899ed3,0xb0745d,.34], rim:[0xffd29d,.32], fill:[0xb7cfff,.42], sun:36.4, radius:2.2, ev:1.02},
  alpine:  {env:.94, lamp:[0xfff6e9,3.4,133,42], sky:[0xc9e4ff,0x929782,.39], rim:[0xc8dbff,.44], fill:[0xfff2e4,.24], sun:36.4, radius:1.18, ev:.95},
  city:    {env:1.12,lamp:[0xc0d9ff,1.78,151,45], sky:[0x91afdb,0x605644,.26], rim:[0xffb175,1.35], fill:[0x9ebffa,.33], sun:-147, radius:2.8, ev:.86},
  garage:  {env:.96, lamp:[0xf2f8ff,1.92,151,50], sky:[0xbdd6e0,0x846849,.23], rim:[0xffbf87,1.26], fill:[0xacc8f0,.19], sun:-152, radius:2.8, ev:.87}
};
const rad=Math.PI/180;
function aim(light,azimuth,elevation) {
  const a=azimuth*rad,h=elevation*rad;
  light.position.set(Math.cos(a)*Math.cos(h),Math.sin(h),Math.sin(a)*Math.cos(h)).multiplyScalar(3.15).add(light.target.position);
}

export function lightRig(stage) {
  const {scene,renderer,canvas}=stage;
  const key=new T.DirectionalLight(),rim=new T.DirectionalLight(),fill=new T.DirectionalLight();
  const sky=new T.HemisphereLight();
  key.castShadow=true;
  Object.assign(key.shadow.camera,{left:-.975,right:.975,top:.975,bottom:-.975,near:.3,far:6});
  const size=stage.capture?4096:innerWidth<600?1024:2048;
  key.shadow.mapSize.set(size,size);
  key.shadow.bias=-.000075;
  key.shadow.normalBias=.00058;
  key.target.position.set(.175,.145,0);
  stage.key=key;
  scene.add(key,key.target,sky,rim,fill);
  const cache=new Map();
  let current=0;
  function getEnvironment(url) {
    if(!cache.has(url)){
      const source=new T.HDRLoader().loadAsync(url).then(tex=>{
        tex.mapping=T.EquirectangularReflectionMapping;
        return tex;
      }).catch(err=>{cache.delete(url);throw err});
      cache.set(url,source);
    }
    return cache.get(url);
  }
  async function update(settings){
    const seq=++current;
    const {id,rotation,intensity,shadows,exposure,url}=settings;
    const rig=rigs[id], [color,energy,az,alt]=rig.lamp;
    const angles=az-rotation;
    if(!scene.environment||stage.lightURL!==url) {
      const tex=await getEnvironment(url);
      if(seq!==current)return;
      stage.lightURL=url;
      scene.environment=tex;
      // Free the least recently used map and the associated specular mip chain.
      if(cache.size>2)for(const [other,promise] of cache){
        if(other===url)continue;
        cache.delete(other);
        promise.then(t=>{if(t!==scene.environment)t.dispose()},()=>{});
        if(cache.size<=2)break;
      }
    }
    stage.lights=settings;
    scene.environmentRotation.y=(rig.sun-angles)*rad;
    const ambient=settings.fill??1;
    scene.environmentIntensity=rig.env*ambient;
    renderer.toneMappingExposure=rig.ev*Math.pow(2,exposure);
    sky.color.set(rig.sky[0]);sky.groundColor.set(rig.sky[1]);sky.intensity=rig.sky[2]*ambient;
    key.color.set(color);key.intensity=energy*intensity;
    const tint=window.M3Lighting?.keyTint?.(settings.warmth);
    if(tint)key.color.multiply(new T.Color(...tint));
    key.shadow.radius=rig.radius;
    aim(key,angles,alt);
    rim.color.set(rig.rim[0]);rim.intensity=rig.rim[1];
    fill.color.set(rig.fill[0]);fill.intensity=rig.fill[1]*ambient;
    aim(rim,angles+169,32);aim(fill,angles+92,-8);
    const view=canvas.parentElement;
    view.dataset.light=id;
    view.style.setProperty('--hotspot',Math.round(50+22*Math.cos(angles*rad))+'%');
    stage.dirty();
  }
  const lighting=window.M3Lighting;
  if(lighting){
    stage.lightControls=lighting.mount({target:document.querySelector('#standLight'),onChange:update});
    return stage.lightControls.ready;
  }
  return update({id:'studio',url:'assets/studio.hdr',intensity:1,rotation:0,exposure:0,shadows:true});
}
