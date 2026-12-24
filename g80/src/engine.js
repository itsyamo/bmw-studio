// Draws the car and the fitted parts. Grew out of the renderer in G80 Studio: light.js holds the lights, shade.js and ground.js the
// ground under the car, real.js the surfaces and frame.js the exposure and the refinement while nothing moves.
// The page works in fitter axes (metres, +x forward, +y up, +z the car's right). Studio's are turned a quarter: +x right, -z forward.
import * as T from 'three'
import { LightRig, halton } from './light.js'
import { GroundShade, CAST } from './shade.js'
import { Ground } from './ground.js'
import { Frame } from './frame.js'
import { U, twin } from './real.js'
import { loadCar, woven, gltfLoader, HOOD_OPEN } from './car.js'
import { finish, dress, METER } from './finish.js'
import { cockpit } from './cockpit.js'
import { M4 } from './math.js'

import { Drive, SHIFT } from './drive.js'
export { SHIFT }
const F = new T.Matrix4().set(0, 0, 1, 0, 0, 1, 0, 0, -1, 0, 0, SHIFT, 0, 0, 0, 1), Fi = F.clone().invert()
const at = (p) => new T.Vector3(p[0], p[1], p[2]).applyMatrix4(F)
const X = new T.Vector3()
const clear = (g) => { while (g.children.length) g.remove(g.children[g.children.length - 1]) }

export class Engine {
  constructor(cv) {
    this.cv = cv
    const r = this.r = new T.WebGLRenderer({ canvas: cv, antialias: false, alpha: false, powerPreference: 'high-performance' })
    r.toneMapping = T.NoToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap
    this.scene = new T.Scene(); this.camera = new T.PerspectiveCamera(25, 1, .032, 100)
    const small = this.small = Math.min(screen.width, screen.height) < 700
    this.drive = new Drive(); this.rig = new LightRig(r); this.ground = new Ground(small); this.shade = new GroundShade(r, small); this.frame = new Frame(r, small)
    this.scene.add(this.ground.quad, this.rig.key, this.rig.key.target); this.set = null; this.stale = true
    // Fitted pieces are attached to the sprung body, the hood, the trunk lid or the unsprung wheels.
    const group = (parent) => { const g = new T.Group(); g.matrixAutoUpdate = false; parent.add(g); return g }
    this.sprung = new T.Group(); this.scene.add(this.sprung)
    this.on = { body: group(this.sprung), ground: group(this.scene), hood: null }
    this.on.body.matrix.copy(F); this.on.ground.matrix.copy(F)
    this.loose = new T.Group(); this.sprung.add(this.loose)
    this.cam = { yaw: .75, pitch: .2, dist: 6.4, tgt: [-.1, .62, 0], fov: .5 }
    this.panels = [0, 0, 0, 0, 0]
    this.pieces = []; this.items = []; this.q = 1; this.drop = 0; this.hoodAt = 0; this.VP = M4.id(); this.target = new T.Vector3()
  }
  async load(base = './', say = () => {}, id = 'studio', url) {
    this.base = base
    const [c] = await Promise.all([loadCar(this.sprung, base, say), this.rig.read(this.lamp(id, url)).catch(() => {})])
    this.instruments = cockpit(c.car,c.pieces)
    dress(c.car)
    Object.assign(this, { car: c.car, pieces: c.pieces, glow: c.glow, hood: c.hood })
    this.hinges = ['FL', 'FR', 'RL', 'RR', 'Trunk'].map(name => c.car.getObjectByName(name))
    this.beamMaterials = new Map()
    c.car.traverse(o => {
      const m = o.material
      if (m && ['Projector','Running','Tail','RedGlass'].includes(m.name))
        this.beamMaterials.set(m,m.emissiveIntensity)
    })
    this.scene.updateMatrixWorld(true)
    for (const p of this.pieces) p.rest = p.mesh.matrixWorld.clone()
    const h = this.on.hood = new T.Group(); h.matrixAutoUpdate = false
    h.matrix.copy(this.hood.matrixWorld).invert().multiply(F); this.hood.add(h)
    const t = this.on.trunk = new T.Group()
    t.matrixAutoUpdate = false
    t.matrix.copy(this.hinges[4].matrixWorld).invert().multiply(F)
    this.hinges[4].add(t)
    return this.pieces
  }
  // prepares every shader side by side while the loading bar is still up, instead of one after the other on the first frame
  async warm() {
    const r = this.r; this.fit(1); this.frame.size(4, 4); r.setRenderTarget(this.frame.hdr); const done = r.compileAsync(this.scene, this.camera); r.setRenderTarget(null)
    await Promise.race([done, new Promise((ok) => setTimeout(ok, 15000))])
  }
  // bounds of the named pieces in fitter axes
  box(slot, style) {
    const b = new T.Box3(), v = new T.Vector3()
    for (const p of this.pieces) if (p.slot === slot && (!style || p.style === style)) { const a = p.geo.attributes.position, m = Fi.clone().multiply(p.rest); for (let i = 0; i < a.count; i++) b.expandByPoint(v.fromBufferAttribute(a, i).applyMatrix4(m)) }
    return { lo: b.min.toArray(), hi: b.max.toArray(), ctr: b.getCenter(new T.Vector3()).toArray() }
  }
  geo(g) {
    const b = new T.BufferGeometry(), A = (n, d, s) => b.setAttribute(n, new T.BufferAttribute(d, s))
    A('position', g.p, 3); A('normal', g.n, 3); if (g.i) b.setIndex(new T.BufferAttribute(g.i, 1))
    if (g.uv) A('uv', g.uv, 2)
    else {
      // lay the weave out in metres, looking square at each facet
      const uv = new Float32Array(g.p.length / 3 * 2), p = g.p
      for (let i = 0; i < p.length; i += 9) {
        const a = [p[i + 3] - p[i], p[i + 4] - p[i + 1], p[i + 5] - p[i + 2]], c = [p[i + 6] - p[i], p[i + 7] - p[i + 1], p[i + 8] - p[i + 2]]
        const n = [a[1] * c[2] - a[2] * c[1], a[2] * c[0] - a[0] * c[2], a[0] * c[1] - a[1] * c[0]].map(Math.abs), k = n[1] >= n[0] && n[1] >= n[2] ? 1 : n[0] >= n[2] ? 0 : 2
        for (let j = 0; j < 3; j++) { const o = i + j * 3, t = o / 3 * 2; uv[t] = k === 2 ? p[o] : p[o + 2]; uv[t + 1] = k === 1 ? p[o] : p[o + 1] }
      }
      A('uv', uv, 2)
    }
    return { geo: b }
  }
  free(h) { h.geo.dispose() }
  tex(img, clamp) {
    const t = new T.Texture(img); t.flipY = false; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8
    if (!clamp) t.wrapS = t.wrapT = T.RepeatWrapping
    t.needsUpdate = true; return t
  }
  // Everything that should be on screen. An item is one of
  //   {p, mat?}            a piece of the car, in its own finish unless another is given
  //   {h, mat, M?, on?}    a shape made by the page, in fitter axes
  //   {obj}                a part from Studio, already in place
  show(items) {
    this.items = items
    for (const p of this.pieces) { p.mesh.visible = false; p.mesh.material = p.stock; p.mesh.geometry = p.geo }
    for (const g of [this.on.body, this.on.ground, this.on.hood, this.on.trunk, this.loose]) if (g) clear(g)
    for (const it of items) {
      if (it.p) {
        const { mesh, stock, geo } = it.p, d = it.mat
        mesh.visible = !it.hide
        if (d) {
          mesh.material = d.like ? this.like(stock, d) : finish(d, !!geo.attributes.color)
          if (d.cf) mesh.geometry = woven(it.p)
        }
        it.node = mesh
      } else if (it.obj) { dress(it.obj); this.loose.add(it.node = it.obj) }
      else {
        const m = it.node = new T.Mesh(it.h.geo, finish(it.mat, !!it.h.geo.attributes.color)); m.matrixAutoUpdate = false; m.visible = !it.hide
        if (it.M) m.matrix.fromArray(it.M); this.on[it.on || 'body'].add(m)
      }
      this.casts(it.node)
    }
    this.pulsing = null; this.stale = true
  }
  // solid things throw shadows and take them; glass and lamp glow do neither
  casts(root) {
    root.traverse((o) => {
      if (!o.isMesh) return
      const clear = [o.material].flat().every((m) => m.transparent)
      o.castShadow = !clear; o.receiveShadow = !clear; if (clear) o.layers.disable(CAST); else o.layers.enable(CAST)
    })
  }
  // Changes the light. Settings: id, url, exposure in stops, rotation in degrees, intensity of the key light, shadows on or off.
  // Until a new photograph has loaded the old light stays up, and only the latest request counts.
  async light(s = {}) {
    const set = { id: 'studio', exposure: 0, rotation: 0, intensity: 1, shadows: true, ...s }, turn = this.asked = (this.asked || 0) + 1
    if (globalThis.M3Road?.stage(set, this.road)) this.drive.maps.get(set, this.road)
    if (this.rig.id !== set.id || !this.set || this.rig.inside !== this.rig.keyed(set.id, set.intensity)) {
      const hdr = await this.rig.read(this.lamp(set.id, set.url)); if (turn !== this.asked) return false
      this.rig.compose(set.id, hdr, set.intensity); this.stale = true
    }
    if (!this.set || this.set.rotation !== set.rotation) this.stale = true
    this.set = set; this.rig.shadows = set.shadows; this.rig.place(this.scene, set); this.ground.light(this.rig, set); if (this.shaded) this.shade.blend(this.rig, set.shadows)
    this.cv.parentElement?.setAttribute('data-light', set.id); this.frame.reset()
    return true
  }
  // Studio is lit from the photograph in this folder. The others come from the shared lighting folder
  lamp(id, url) { return id === 'studio' ? this.base + 'daylight.hdr' : url || this.base + '../lighting/' + id + '.hdr' }
  // a piece's own material with a few values changed, for badges that keep their artwork
  like(stock, d) {
    this.likes ??= new Map(); const k = stock.uuid + JSON.stringify(d)
    if (!this.likes.has(k)) {
      const m = twin(stock), { like, tint, glow, ...rest } = d
      if (tint) m.color.setHex(tint); if (glow) m.emissive.setHex(glow); Object.assign(m, rest); this.likes.set(k, m)
    }
    return this.likes.get(k)
  }
  pulse(k) {
    if (!k) { if (this.pulsing) for (const [m, mat, c] of this.pulsing) { m.material = mat; [c].flat().forEach((x) => x.dispose()) } this.pulsing = null; return }
    if (!this.pulsing) {
      this.pulsing = []
      for (const it of this.items) if (it.hot && it.node) it.node.traverse((m) => {
        if (!m.isMesh) return
        const f = (x) => { const c = twin(x); c.userData = { base: c.emissive?.clone() || new T.Color(0) }; if (c.emissive) { c.emissiveMap = null; c.emissiveIntensity = 1 } return c }
        const c = Array.isArray(m.material) ? m.material.map(f) : f(m.material); this.pulsing.push([m, m.material, c]); m.material = c
      })
    }
    for (const [, , c] of this.pulsing) for (const x of [c].flat()) x.emissive?.setRGB(.9 * k, .035 * k, .02 * k)
  }
  // hide the roof, engine and cabin details that are not swappable, for when a visitor's own model stands in
  bareShell(on) {
    if (!this.extras) { const own = new Set(this.pieces.map((p) => p.mesh)); this.extras = []; this.car.traverse((o) => { if ((o.isMesh || o.isSprite) && !own.has(o)) this.extras.push(o) }) }
    this.factory = on
    for (const o of this.extras) o.visible = on
  }
  setGlow(hex) { for (const g of this.glow || []) g.material.color.setHex(hex) }
  lights(on) { for (const g of this.glow || []) g.visible = on }
  eye() { const c = this.cam, p = Math.cos(c.pitch) * c.dist; return [c.tgt[0] + p * Math.cos(c.yaw), Math.max(.085, c.tgt[1] + Math.sin(c.pitch) * c.dist), c.tgt[2] + p * Math.sin(c.yaw)] }
  // a wide shot only needs room for the car as it is turned: its length from the side, its width from the front
  widen(a) { if(this.cam.in)return Math.max(1,1.13/a); const c = this.cam, k = T.MathUtils.smoothstep(c.dist, 4.8, 6.5); return Math.max(1, (1.62 - .62 * k * (1 - Math.abs(Math.sin(c.yaw))) - .42 * this.hoodAt * (1 - k)) / a) }
  fovOf(a) { return Math.min(this.cam.in?1.88:1.1, 2 * Math.atan(Math.tan(this.cam.fov / 2) * this.widen(a))) }
  aim() {
    const c = this.camera, a = this.cv.clientWidth / this.cv.clientHeight
    c.aspect = a; c.fov = this.fovOf(a) * 180 / Math.PI
    // slide the picture up so the car sits in the part of the stage the controls leave free
    c.setViewOffset(this.cv.clientWidth, this.cv.clientHeight, 0, this.cam.in ? 0 : this.lift || 0, this.cv.clientWidth, this.cv.clientHeight)
    // keep the framing when a narrow screen runs out of angle
    const want = 2 * Math.atan(Math.tan(this.cam.fov / 2) * this.widen(a)), k = Math.tan(want / 2) / Math.tan(this.fovOf(a) / 2)
    this.target.copy(at(this.cam.tgt)); c.position.copy(at(this.eye())).sub(this.target).multiplyScalar(this.cam.in ? 1 : k).add(this.target)
    if (this.cam.in) { c.position.y -= this.drop; this.target.y -= this.drop }
    c.position.y = Math.max(.085, c.position.y)
    c.lookAt(this.target); c.updateMatrixWorld()
    this.VP = new T.Matrix4().multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse).multiply(F).elements
    // focus a little way into the car from its nearest corner
    const f = c.getWorldDirection(new T.Vector3()), q = new T.Vector3(); let near = 99
    for (const x of [-.93, .93]) for (const z of [-2.45, 2.3]) near = Math.min(near, q.set(x, .6, z).sub(c.position).dot(f))
    const mid = q.copy(this.target).sub(c.position).dot(f); this.focus = Math.max(.4, Math.min(mid, near + Math.max(0, mid - near) * .42)); this.eyeAt = c.position.clone(); this.sharp = this.target.clone()
  }
  // the camera for picture i of an average: a fraction of a pixel aside, and another point on the lens
  shift(i) {
    const c = this.camera, w = this.cv.clientWidth, h = this.cv.clientHeight, k = 1 / this.r.getPixelRatio(), f = new T.Vector3()
    c.position.copy(this.eyeAt); c.lookAt(this.sharp); c.updateMatrixWorld()
    c.setViewOffset(w, h, (halton(i, 2) - .5) * k, (this.cam.in ? 0 : this.lift || 0) + (halton(i, 3) - .5) * k, w, h)
    const at = c.getWorldDirection(f).multiplyScalar(this.focus).add(c.position), a = 2 * Math.PI * halton(i, 11), r = Math.sqrt(halton(i, 13)) * .00085 * this.focus
    c.position.addScaledVector(X.setFromMatrixColumn(c.matrixWorld, 0), Math.cos(a) * r).addScaledVector(X.setFromMatrixColumn(c.matrixWorld, 1), Math.sin(a) * r)
    c.lookAt(at); c.updateMatrixWorld()
  }
  fit(q) {
    const { cv, r } = this, w = cv.clientWidth, h = cv.clientHeight, d = devicePixelRatio || 1, ratio = Math.min(d < 1.1 ? 1.3 : d, 2, Math.sqrt(3400000 / (w * h))) * q, size = w + 'x' + h + '@' + ratio
    if (this.size !== size) { this.size = size; r.setPixelRatio(ratio); r.setSize(w, h, false); this.frame.reset() }
  }
  draw(pulse = 0) {
    if (!this.cv.clientWidth || !this.cv.clientHeight) return
    this.fit(this.q)
    if (this.hinges) {
      const [fl, fr, rl, rr, lid] = this.panels
      this.hinges[0].rotation.y = -1.08 * fl
      this.hinges[1].rotation.y = 1.08 * fr
      this.hinges[2].rotation.y = -1.08 * rl
      this.hinges[3].rotation.y = 1.08 * rr
      this.hinges[4].rotation.x = -1.16 * lid
      this.doorAt = Math.max(fl, fr, rl, rr)
    }
    if (this.instruments) {
      this.instruments.keys.visible = !!this.factory && (!!this.cam.in || this.doorAt > .05)
      if (this.cam.in) this.instruments.update(this.road?.speed)
    }
    this.sprung.position.y = -this.drop; if (this.hood) this.hood.rotation.x = HOOD_OPEN * this.hoodAt
    U.uCargo.value.set(T.MathUtils.smoothstep(this.panels[4], .02, .83), this.drop)
    U.uOpen.value = this.hoodAt; this.pulse(pulse); this.aim()
    const beams = globalThis.M3Road?.lamps(this.road,this.set)
    if (beams !== this.beamsOn) {
      this.beamsOn = beams
      for (const [m,original] of this.beamMaterials || []) {
        const power = m.name === 'Projector' ? 26 : m.name === 'Running' ? 1.36 : m.name === 'Tail' ? 1.8 : 1.16
        m.emissiveIntensity = original * (beams ? power : 1)
      }
    }
    for (const g of this.glow || []) { const e = this.camera.position.clone().sub(g.position).normalize(); g.material.opacity = T.MathUtils.smoothstep(e.x * Math.sign(g.position.x) * .5 - e.z * .865, .28, .87) * (beams ? .57 : .2) }
    if (!this.set) return
    const tint=({golden:[1,.76,.55],city:[.59,.76,1.08],garage:[.83,.89,.91]})[this.set.id]||[.935,.974,1.04]
    const bounce=({city:1.07,studio:1.04,golden:.86,alpine:.42,daylight:.46,garage:.87})[this.set.id]??1
    U.uCabin.value.set(...tint).multiplyScalar(bounce*(.6*(this.set.fill??1)+.4*this.set.intensity))
    U.uTaskLight.value = ({city:2.45,garage:1.6,golden:1.15,studio:.85}[this.set.id] ?? .5) * this.set.intensity
    this.drive.apply(this)
    // a changed car or light moves the shadow map now, and the shadow on the ground over the next frames
    const pose = this.drop + '|' + this.hoodAt + '|' + this.panels.join('|'); if (pose !== this.pose) { this.pose = pose; this.stale = true }
    if (this.stale || this.jittered) { this.rig.sample(0); this.jittered = 0 }
    this.bake(this.shaded ? 8 : 1e4); this.frame.reset(); this.shot(0)
  }
  bake(n) {
    const { shade, rig } = this
    if (this.stale && !shade.busy) { this.stale = false; this.scene.updateMatrixWorld(); const w = this.doorAt > 0 ? 2.16 : 1.08; shade.begin(rig, new T.Box3(new T.Vector3(-w, 0, -2.6), new T.Vector3(w, this.hoodAt > .01 || this.panels[4] ? 2 : 1.62, 2.6))) }
    if (!shade.busy) return false
    if (shade.step(this.scene, n)) { this.shaded = true; this.ground.shade(shade); this.frame.reset() }
    return true
  }
  shot(i) {
    const { r, scene, camera, ground } = this, c = this.cv
    ground.reflect(r, scene, camera, this.target, c.width, c.height); ground.update(camera, [halton(i + 1, 2), halton(i + 1, 3)], i ? 1 : 0, c.height)
    const meter = this.cam.in ? ({daylight:1.53,alpine:1.41,city:1.43,garage:1.29,golden:1.41,studio:1.19}[this.set.id] || 1) :
      1 - (this.rig.mode.meter || 0) * T.MathUtils.smoothstep(METER.value, .16, .75)
    this.frame.take(scene, camera, this.rig.exposure * meter)
  }
  // Call while nothing moves, once per frame, until it returns false: finishes the shadows, then averages more pictures into the one on screen
  refine(all) {
    if (!this.set || !this.size) return false
    if (this.bake(this.small ? 8 : 20)) { if (!this.frame.n) { this.shift0(); this.shot(0) } return true }
    // a slow device turns the car at a lower resolution, and gets the full one back here
    if (this.q < 1) this.fit(1)
    const i = this.frame.n; if (i === 1) this.since = performance.now()
    // a fast graphics card takes them all in half a second. A slow one gets three seconds, which is plenty to smooth the edges
    if (i >= this.frame.full || (!all && i > 7 && performance.now() - this.since > 3000)) { this.frame.n = Math.max(i, this.frame.full); return false }
    if (!i) this.shift0(); else { this.shift(i); this.rig.sample(i); this.jittered = i }
    this.shot(i); return true
  }
  shift0() { const c = this.camera; c.position.copy(this.eyeAt); c.setViewOffset(this.cv.clientWidth, this.cv.clientHeight, 0, this.cam.in ? 0 : this.lift || 0, this.cv.clientWidth, this.cv.clientHeight); c.lookAt(this.sharp); c.updateMatrixWorld(); if (this.jittered) { this.rig.sample(0); this.jittered = 0 } }
  settle() { while (this.refine(true)); this.r.getContext().finish() }
  pick(px, py, list) {
    const ray = this.ray ??= new T.Raycaster(); this.scene.updateMatrixWorld()
    ray.setFromCamera(new T.Vector2(2 * px / this.cv.clientWidth - 1, 1 - 2 * py / this.cv.clientHeight), this.camera)
    const hit = ray.intersectObjects(list.filter((i) => i.node && !i.hide).map((i) => i.node), false)[0]
    return hit && list.find((i) => i.node === hit.object) || null
  }
  // Reads a visitor's own .glb. Meshes come back with their place in that file; the page lines them up with the car.
  async read(buf) {
    if (buf.byteLength < 12 || new DataView(buf).getUint32(0, true) !== 0x46546C67) throw Error('That file is not a .glb. On Sketchfab, choose the GLB format when downloading.')
    let g
    try { g = await gltfLoader().parseAsync(buf, '') } catch (e) { throw Error(/draco/i.test(e.message) ? 'This model uses Draco compression, which this page cannot read. Export it as an uncompressed .glb.' : 'That file could not be read as a 3D model.') }
    g.scene.updateMatrixWorld(true); const out = []
    g.scene.traverse((o) => { if (o.isMesh && !o.isSkinnedMesh) out.push({ h: { geo: o.geometry }, M: new Float32Array(o.matrixWorld.elements), mat: o.material }) })
    if (!out.length) throw Error('No geometry found in that file.')
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], v = new T.Vector3()
    for (const o of out) { const a = o.h.geo.attributes.position, m = new T.Matrix4().fromArray(o.M); for (let i = 0; i < a.count; i += 3) { v.fromBufferAttribute(a, i).applyMatrix4(m); v.toArray().forEach((x, k) => { lo[k] = Math.min(lo[k], x); hi[k] = Math.max(hi[k], x) }) } }
    return { items: out, lo, hi }
  }
}
