// The six lights. Each is a photographed environment (Poly Haven, CC0) plus one key light that casts shadows:
// the sun is taken out of the photograph, where it would only ever be a blur, and put back as a light of its own.
// Studio is built here: a dark room with softboxes drawn over a very dim sky, so the paint shows clean, readable highlights.
import * as T from 'three'
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js'
import { U } from './real.js'

const D = Math.PI / 180
// turn     where the photograph sits around the car, in radians. Outdoors it follows from az, the side the sun should come from
// az, el   where the key light stands, in degrees: 0 is ahead of the car, 90 its right. Without el the sun keeps its real height
// e        its strength on a surface facing it. Without e it is measured from the photograph
// soft     how far the key spreads, in radians: half a degree outdoors, a softbox indoors
// room     x, y, z and radius of the space the reflections come from, so they slide along the car. Radius 0 is open air
// meter    how far the exposure closes for a white car in full sun, as a photographer would. polar: a polariser on the lens thins reflections in the glass
// ground   what the car stands on; mirror is how polished it is
export const MODES = {
  studio: { kind: 0, turn: 4.32, gain: [.16, .165, .175], cap: 6, az: -62, el: 58, e: [1.7, 1.66, 1.6], soft: .24, gloss: 0, room: [0, 1, 0, 7.5], expose: .94, mirror: 1.05, rough: .10, haze: .035, sharp: 0, polar: .6 },
  daylight: { kind: 1, gain: [1.2, 1.26, 1.42], sat: 1.22, cap: 11, az: -30, k: 1.35, soft: .010, gloss: 1, room: [0, 0, 0, 0], expose: 1.95, mirror: 0, tripod: [-1.1, 1.58, -1.5, 42], haze: .0, sharp: 1, meter: .30 },
  golden: { kind: 2, gain: [.60, .56, .58], cap: 8, az: -100, el: 11, e: [7.6, 4.3, 1.9], soft: .014, gloss: 1, room: [0, 0, 0, 0], expose: .95, mirror: 0, tripod: [0, 1.6, 0, 60], haze: .0, sharp: 1, meter: .34 },
  alpine: { kind: 4, gain: [1.04,1.08,1.02], sat: 1.08, cap: 11, az: -48, k: 1.12, soft: .012, gloss: 1, room: [0,0,0,0], expose: 1.24, mirror: 0, tripod: [0,1.6,0,85], haze: .025, sharp: 1, meter: .28 },
  city: { kind: 5, turn: -.24, gain: [.54,.69,.92], sat: .92, cap: 24, az: -46, el: 45, e: [1.34,1.56,2.1], soft: .18, gloss: .13, room: [0,0,0,0], expose: 1.34, mirror: .67, rough: .17, tripod: [0,1.68,0,60], haze: .08, sharp: .8, meter: .16 },
  garage: { kind: 3, turn: 3.0, gain: [.92, .957, 1.08], sat: .86, cap: 64, az: -40, el: 66, e: [1.5, 1.46, 1.3], soft: .16, gloss: 0, room: [0, 1.54, 0, 14], expose: 1.22, mirror: .54, rough: .245, tripod: [0, 2.08, 0, 14], haze: .0, sharp: 0 }
}
const QUAD = 'varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}'
export const EQUI = `
vec2 equi(vec3 d){return vec2(atan(d.z,d.x)*.15915494+.5,asin(clamp(d.y,-1.,1.))*.31830989+.5);}
vec3 unequi(vec2 q){float a=(q.x-.5)*6.2831853,e=(q.y-.5)*3.14159265;return vec3(cos(a)*cos(e),sin(e),sin(a)*cos(e));}
// a point of a photograph turned by a about the vertical
vec3 turned(vec3 d,float a){float c=cos(a),s=sin(a);return vec3(c*d.x-s*d.z,d.y,s*d.x+c*d.z);}`
// What the car sees all round it, before blurring for rough surfaces
const COMPOSE = `
varying vec2 st;uniform sampler2D hdr;uniform vec3 gain,uSunDir,uSunE;uniform float cap,turn,sat,uKey;uniform int kind;
${EQUI}
float fill(float least,float more){return uKey<1.?mix(least,1.,uKey):1.+(uKey-1.)*more;}
float slab(vec2 p,vec2 h,float e){vec2 d=smoothstep(h+e,h-e,abs(p));return d.x*d.y;}
void main(){
  vec3 d=unequi(st),c;
  if(kind==0){
    // softboxes in world directions, seen from a metre above the ground in the middle of the car. The photograph is only a dim, blurred fill
    vec3 w=normalize(d);
    vec3 sky=min(textureLod(hdr,equi(turned(w,turn)),0.).rgb,vec3(cap));
    float up=smoothstep(-.02,.55,w.y);
    c=sky*gain*mix(.55,.85,up);
    // the wall behind everything: lighter low down, where the floor light washes it
    c=mix(c,vec3(.17,.178,.195)*mix(1.,.28,smoothstep(.0,.42,w.y)),.86);
    if(w.y>.02){
      vec2 q=w.xz/w.y;                                   // one metre overhead
      float a=slab(q-vec2(0.,-.06),vec2(.34,.74),.05);   // the main box runs the length of the car
      float tube=.86+.14*cos(q.x*26.);
      c+=vec3(1.,.985,.965)*a*(5.0-1.6*length(q))*tube*fill(.0,1.3);
      // a thin cool strip each side draws the shoulder line
      for(float s=-1.;s<2.;s+=2.){float g=slab(q-vec2(s*1.62,.0),vec2(.13,2.6),.07);c+=vec3(.90,.96,1.05)*g*2.8*fill(.5,.6);}
    }
    // a pale band right round the room, crisp below and fading upward, runs along the shoulder of the car from every side
    c+=vec3(.95,.985,1.03)*1.25*fill(.5,.6)*smoothstep(.20,.245,w.y)*smoothstep(.72,.30,w.y)*(.75+.25*cos(2.*atan(w.z,w.x)));
    // tall cards ahead and behind, and a low one off each flank
    float k;vec2 p;
    k=-w.z;if(k>.05){p=w.xy/k;c+=vec3(1.,.99,.97)*(slab(p-vec2(-.92,.44),vec2(.24,.34),.09)*3.1+slab(p-vec2(1.15,.5),vec2(.16,.38),.09)*1.7);}
    k=w.z;if(k>.05){p=w.xy/k;c+=vec3(.93,.97,1.04)*(slab(p-vec2(.95,.46),vec2(.22,.36),.09)*2.9+slab(p-vec2(-1.05,.46),vec2(.2,.34),.09)*2.2);}
    k=abs(w.x);if(k>.05){p=vec2(w.z,w.y)/k;c+=vec3(.97,.985,1.)*slab(p-vec2(0.,.30),vec2(1.15,.055),.05)*2.3;}
    if(w.y<0.){float r=length(w.xz)/-w.y;c=mix(c,vec3(.205,.21,.22)*(1./(1.+r*r*.05)),smoothstep(0.,.07,-w.y));}
  }else{
    c=textureLod(hdr,st,0.).rgb;float m=max(c.r,max(c.g,c.b));c*=min(1.,cap/max(m,1e-4));c*=gain;c=mix(vec3(dot(c,vec3(.3,.6,.1))),c,sat);
    if(kind==3||kind==5)c*=mix(1.,fill(.22,1.4),smoothstep(.9,4.,max(c.r,max(c.g,c.b)))); // the lamps and the open door are the key light in here
    if(kind==2){ // the last sun warms the haze round it and the clouds above
      float a=max(0.,dot(d,uSunDir)),low=exp(-max(0.,d.y)*3.6);float g=dot(c,vec3(.3,.6,.1));
      c=mix(c,g*vec3(1.40,.97,.66),(.34+.34*smoothstep(.0,.95,a))*(d.y>0.?1.:.55));
      if(d.y>-.02)c+=vec3(1.,.50,.19)*(3.4*pow(a,30.)+1.25*pow(a,3.)*low+.50*low);
    }
  }
  gl_FragColor=vec4(max(c,0.),1.);
}`

export class LightRig {
  constructor(r) {
    this.r = r; this.pmrem = new T.PMREMGenerator(r); this.maps = new Map(); this.turn = 0; this.now = null
    this.small = Math.min(screen.width, screen.height) < 700 || r.capabilities.maxTextureSize < 8192
    this.u = { hdr: { value: null }, gain: { value: new T.Vector3() }, uSunDir: { value: new T.Vector3(0, 1, 0) }, uSunE: { value: new T.Vector3() }, cap: { value: 8 }, turn: { value: 0 }, sat: { value: 1 }, uKey: { value: 1 }, kind: { value: 0 } }
    this.scene = new T.Scene(); this.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
    const q = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ uniforms: this.u, vertexShader: QUAD, fragmentShader: COMPOSE, depthTest: false, depthWrite: false })); q.frustumCulled = false; this.scene.add(q)
    this.key = new T.DirectionalLight(0xffffff, 1); this.key.castShadow = true
    const s = this.key.shadow; s.mapSize.setScalar(this.small ? 1536 : 2560); Object.assign(s.camera, { left: -3.1, right: 3.1, top: 3.1, bottom: -3.1, near: 1, far: 15 }); s.bias = -.0002; s.normalBias = .011; s.radius = 1.6; s.autoUpdate = false
    this.dir = new T.Vector3(0, 1, 0); this.fresh = 0
  }
  read(url) {
    if (!this.maps.has(url)) {
      const p = new HDRLoader().loadAsync(url).then((t) => { t.wrapS = T.RepeatWrapping; t.sun = sunIn(t); return t })
      p.catch(() => this.maps.delete(url)); this.maps.set(url, p)
      // the photographs are large: hold two at a time
      if (this.maps.size > 2) { const [k, old] = this.maps.entries().next().value; this.maps.delete(k); old.then((t) => t.dispose(), () => {}) }
    }
    return this.maps.get(url)
  }
  // indoors the key light is a softbox or a lamp, so the reflections change with its strength. The sun is not in the photograph any more
  keyed(id, key) { return [0,3,5].includes(MODES[id].kind) ? key : 1 }
  // draws the environment for a light and prepares it for reflections
  compose(id, hdr, key = 1) {
    const m = MODES[id], { r, u } = this, w = Math.min(hdr.image.width, this.small ? 1024 : 2048), W = m.kind ? w : 1024 * (this.small ? 1 : 2)
    const s = hdr.sun; this.base = aim(m.az, m.el ?? Math.asin(s.dir.y) / D)
    this.spin = m.turn ?? Math.atan2(s.dir.z, s.dir.x) - Math.atan2(this.base.z, this.base.x)
    this.power = (m.e ? new T.Vector3(...m.e) : s.power.clone()).multiplyScalar(m.k || 1)
    u.hdr.value = hdr; u.gain.value.set(...m.gain); u.cap.value = m.cap; u.kind.value = m.kind; u.turn.value = this.spin; u.sat.value = m.sat ?? 1; u.uKey.value = this.inside = this.keyed(id, key)
    u.uSunDir.value.copy(this.base).applyAxisAngle(Y, m.kind ? -this.spin : 0); u.uSunE.value.copy(this.power)
    const keep = [r.toneMapping, r.getRenderTarget()]; r.toneMapping = T.NoToneMapping
    const put = (w, o = {}) => { const t = new T.WebGLRenderTarget(w, w / 2, { type: T.HalfFloatType, depthBuffer: false, wrapS: T.RepeatWrapping, ...o }); r.setRenderTarget(t); r.render(this.scene, this.cam); return t }
    const flat = put(W); flat.texture.mapping = T.EquirectangularReflectionMapping
    const env = this.pmrem.fromEquirectangular(flat.texture); flat.dispose()
    const wide = put(W, { generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter })
    // a tiny copy to read back: where the light comes from, for the shadow on the ground
    const n = 128, tiny = new T.WebGLRenderTarget(n, n / 2, { type: T.FloatType, depthBuffer: false }), px = new Float32Array(n * n / 2 * 4)
    const blit = this.blit ??= mini(); blit.u.map.value = wide.texture; blit.u.lod.value = Math.log2(W / n); r.setRenderTarget(tiny); r.render(blit.scene, this.cam)
    try { r.readRenderTargetPixels(tiny, 0, 0, n, n / 2, px) } catch { px.fill(1) } if (!px.some((v) => v > 0)) px.fill(1)
    tiny.dispose(); r.toneMapping = keep[0]; r.setRenderTarget(keep[1])
    this.env?.dispose(); this.wide?.dispose(); this.env = env; this.wide = wide; this.id = id; this.mode = m
    this.survey(px, n, n / 2)
  }
  // irradiance on open ground, the colour of the ground itself, and a list of directions weighted by how much light they send
  survey(px, w, h) {
    const E = [0, 0, 0], low = [0, 0, 0, 0], cdf = []; let sum = 0
    for (let y = 0; y < h; y++) {
      const el = ((y + .5) / h - .5) * Math.PI, dw = Math.cos(el) * Math.PI / h * 2 * Math.PI / w
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4, k = Math.max(0, Math.sin(el)) * dw
        if (el > 0) { for (let c = 0; c < 3; c++) E[c] += px[i + c] * k; sum += (px[i] + px[i + 1] + px[i + 2]) * k } else if (el < -.5 && el > -1.3) { for (let c = 0; c < 3; c++) low[c] += px[i + c] * dw; low[3] += dw }
        cdf.push(sum)
      }
    }
    this.E = new T.Vector3(...E); this.under = new T.Vector3(low[0] / low[3], low[1] / low[3], low[2] / low[3]); this.table = { px, w, h, cdf, sum }
  }
  samples(n) {
    const { px, w, h, cdf, sum } = this.table, out = [], tot = [0, 0, 0]
    for (let i = 0; i < n; i++) {
      const t = (i + .5) / n * sum; let a = 0, b = cdf.length - 1; while (a < b) { const m = (a + b) >> 1; if (cdf[m] < t) a = m + 1; else b = m }
      const x = a % w, y = (a / w) | 0, jx = halton(i + 1, 2), jy = halton(i + 1, 3), el = Math.max(.07, ((y + jy) / h - .5) * Math.PI), az = ((x + jx) / w - .5) * 2 * Math.PI, o = a * 4, s = px[o] + px[o + 1] + px[o + 2] || 1
      const c = [px[o] / s, px[o + 1] / s, px[o + 2] / s]; c.forEach((v, k) => { tot[k] += v })
      out.push({ d: new T.Vector3(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el)).applyAxisAngle(Y, this.around()), c })
    }
    for (const s of out) s.c = s.c.map((v, k) => v / Math.max(1e-6, tot[k]))
    return out
  }
  // how far the photograph is turned in the scene, with the visitor's own turn on top
  around() { return (this.mode.kind ? this.spin : 0) + this.turn }
  place(scene, set) {
    const m = this.mode; this.turn = set.rotation * D
    scene.environment = this.env.texture; scene.environmentIntensity = set.fill ?? 1; scene.environmentRotation.set(0, this.around(), 0)
    this.dir.copy(this.base).applyAxisAngle(Y, this.turn); this.strength = this.power.clone().multiplyScalar(set.intensity)
    const rgb = globalThis.M3Lighting?.keyTint?.(set.warmth)
    if (rgb) this.strength.multiply(new T.Vector3(...rgb))
    const k = Math.max(this.strength.x, this.strength.y, this.strength.z, 1e-4)
    this.key.color.setRGB(this.strength.x / k, this.strength.y / k, this.strength.z / k, T.LinearSRGBColorSpace); this.key.intensity = k; this.key.castShadow = set.shadows
    U.uGloss.value = m.gloss; U.uPolar.value = m.polar ?? 1; U.uRoom.value.set(...m.room); this.exposure = m.expose * 2 ** set.exposure
    this.sample(0, 1)
  }
  // the key light for sample i of n while the picture is refined: another point on the sun, or on the softbox
  sample(i) {
    const s = this.mode.soft, r = i ? Math.sqrt(halton(i, 5)) * s : 0, a = 2 * Math.PI * halton(i, 7), d = this.dir
    const x = P.set(-d.z, 0, d.x).normalize(), y = Q.crossVectors(d, x)
    this.key.position.copy(d).addScaledVector(x, Math.cos(a) * r).addScaledVector(y, Math.sin(a) * r).normalize().multiplyScalar(8)
    this.key.target.position.set(0, .55, 0); this.key.position.y += .55; this.key.target.updateMatrixWorld(); this.key.shadow.needsUpdate = true
  }
  cone(n) { // n directions across the key light, for its shadow on the ground
    const d = this.dir, x = new T.Vector3(-d.z, 0, d.x).normalize(), y = new T.Vector3().crossVectors(d, x), out = []
    for (let i = 0; i < n; i++) { const r = Math.sqrt((i + .5) / n) * Math.max(this.mode.soft, .008), a = i * 2.399963; out.push({ d: d.clone().addScaledVector(x, Math.cos(a) * r).addScaledVector(y, Math.sin(a) * r).normalize(), c: [1 / n, 1 / n, 1 / n] }) }
    return out
  }
}
const Y = new T.Vector3(0, 1, 0), P = new T.Vector3(), Q = new T.Vector3()
export const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b) } return r }
const aim = (az, el) => new T.Vector3(Math.sin(az * D) * Math.cos(el * D), Math.sin(el * D), -Math.cos(az * D) * Math.cos(el * D))
function mini() {
  const u = { map: { value: null }, lod: { value: 0 } }, scene = new T.Scene(), q = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ uniforms: u, vertexShader: QUAD, fragmentShader: 'varying vec2 st;uniform sampler2D map;uniform float lod;void main(){gl_FragColor=vec4(textureLod(map,st,lod).rgb,1.);}', depthTest: false, depthWrite: false }))
  q.frustumCulled = false; scene.add(q); return { u, scene }
}
// the brightest spot in the sky, and how much light it adds above everything round it
function sunIn(t) {
  const { width: w, height: h, data } = t.image, half = half_(), cap = 11; let top = 0, at = 0; const f = data instanceof Uint16Array ? (i) => half[data[i]] : (i) => data[i]
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x += 2) { const i = (y * w + x) * 4, v = f(i) + f(i + 1) + f(i + 2); if (v > top) { top = v; at = i / 4 } }
  // rows run from the top of the picture down
  const dirOf = (x, y) => { const a = ((x + .5) / w - .5) * 2 * Math.PI, e = (.5 - (y + .5) / h) * Math.PI; return new T.Vector3(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)) }
  const cx = at % w, cy = (at / w) | 0, R = Math.round(w / 24), power = new T.Vector3()
  for (let y = Math.max(0, cy - R); y < Math.min(h, cy + R); y++) {
    const dw = Math.cos((.5 - (y + .5) / h) * Math.PI) * Math.PI / h * 2 * Math.PI / w
    for (let X = cx - R; X < cx + R; X++) { const x = (X + w) % w, i = (y * w + x) * 4, r = f(i), g = f(i + 1), b = f(i + 2), m = Math.max(r, g, b); if (m > cap) { const k = (1 - cap / m) * dw; power.x += r * k; power.y += g * k; power.z += b * k } }
  }
  return { dir: dirOf(cx, cy), power }
}
let table
const half_ = () => table ??= Float32Array.from({ length: 65536 }, (_, i) => T.DataUtils.fromHalfFloat(i))
