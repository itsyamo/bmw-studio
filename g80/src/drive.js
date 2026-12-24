// Coordinate bridge from the G80 Studio scene to the fitted-car road.
// Sharing uniforms keeps the pavement, straight and reflected views on one time sample.
import * as T from 'three'

export const SHIFT = -.0895
const road = globalThis.M3Road
const v = value => ({ value })
export const drive = { uRoad:v(new T.Vector4()), uDrive:v(new T.Vector4()), uWeather:v(new T.Vector4()), uVista:v(null), uTar:v(null) }
const coords = `
vec3 rdPoint(vec3 p){return vec3(-p.z${SHIFT},p.y,p.x);}
vec3 rdDir(vec3 d){return vec3(-d.z,d.y,d.x);}
`
export const SURFACE = road ? road.surface + coords + `
#ifdef ROAD_MIRRORS
${road.mirror}
#endif
` : ''
export const BEFORE_ENV = road ? `
  if(uRoad.x>.5){
    vec3 d = transformDirectionByInverseViewMatrix(reflect(-geometryViewDir,geometryNormal),viewMatrix);
    radiance=rdReflection(radiance,rdPoint(vWpos),rdDir(d),material.roughness);
    #ifdef USE_CLEARCOAT
      d=transformDirectionByInverseViewMatrix(reflect(-geometryViewDir,geometryClearcoatNormal),viewMatrix);
      clearcoatRadiance=rdReflection(clearcoatRadiance,rdPoint(vWpos),rdDir(d),material.clearcoatRoughness);
    #endif
  }
` : ''
export const BEFORE_OUTPUT = road ? `
  if(uRoad.x>.5)outgoingLight=rdShade(outgoingLight,rdPoint(vWpos),rdDir(nWorld));
  #ifdef ROAD_MIRRORS
  if(uRoad.x>.5 && abs(cameraPosition.x)<.82&&cameraPosition.y<1.34&&cameraPosition.z>-.45&&cameraPosition.z<1.68){
    // The source has both mirrors as islands of larger shared materials.
    // Work in the fixed car frame to keep their masks stable when lowered.
    vec3 qM=vWpos+vec3(0.,uCargo.y,0.);
    bool innerM=abs(qM.x)<.141&&qM.y>1.18&&qM.y<1.245&&abs(dot(qM,vec3(-.346092,.012755,.938114))+.30649)<.00055;
    bool outerM=abs(qM.x)>.855&&abs(qM.x)<1.031&&qM.y>.95&&qM.y<1.082&&
      abs(dot(vec3(-abs(qM.x),qM.yz),vec3(.322608,.032056,.945990))+.70901)<.00065;
    if(innerM||outerM)outgoingLight=rdMirrorView(rdPoint(cameraPosition+vec3(0.,uCargo.y,0.)),rdPoint(qM),81);
  }
  #endif
` : ''
export const BACKDROP = road ? road.ground + coords : ''
export const PAVEMENT = road ? `if(uRoad.x>.5){
    c=rdScene(rdPoint(eye),rdDir(d),pixel);
    vec3 sh=lit(p);
    c*=mix(vec3(1.),sh*mix(vec3(1.),sh,.35),down);
  }else ` : ''
export const SPIN = road?.radial || 'vec3 rdWheels(sampler2D t,vec2 st,vec3 c){return c;}'

export class Drive {
  constructor() {
    this.maps = road?.resources(image => {
      const t = new T.Texture(image)
      t.flipY = false
      t.wrapS = t.wrapT = T.RepeatWrapping
      t.minFilter = T.LinearMipMapLinearFilter
      t.needsUpdate = true
      return t
    }, t => t.dispose())
  }
  apply(e) {
    if (!road || (!road.stage(e.set,e.road) && !drive.uRoad.value.x)) return
    const r = road.stage(e.set,e.road) ? this.maps.get(e.set,e.road) : null
    const [travel, light, weather] = road.values(e.road, e.set, !!r?.sky, -1)
    // Develop() already meters the photograph, including the user's exposure.
    travel[3] = 1/e.rig.mode.expose
    drive.uRoad.value.fromArray(travel)
    drive.uDrive.value.fromArray(light)
    drive.uWeather.value.fromArray(weather)
    drive.uVista.value = r?.sky || null
    drive.uTar.value = r?.tar || null
    e.ground.u.polish.value = e.road ? weather[0] * 1.04 : e.rig.mode.mirror
    e.ground.u.rough.value = e.road ? .22 - weather[0]*.144 : e.rig.mode.rough || .2
    const p = e.frame.p, eye = e.eyeAt
    const discs = road.discs(e.road,[SHIFT-eye.z,eye.y,eye.x],e.VP)
    if (discs?.length===2) {
      const [a,b] = discs
      p.uSpin.value.set(a.angle,b.angle,a.blend,b.blend)
      p.uRim0.value.fromArray(a.H)
      p.uRim1.value.fromArray(b.H)
    } else p.uSpin.value.set(0,0,0,0)
  }
}
