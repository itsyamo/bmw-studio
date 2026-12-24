// The car's shadow on the ground, worked out from the light that is really there. The car is flattened onto the ground along many
// directions, each picked and weighted by how much light the surroundings send from it, and the covered share is added up.
// The key light gets the same treatment across its own small cone, on a finer map, which gives a shadow that is sharp at the
// tires and softens with distance. The work is spread over frames, and the last finished shadow stays up until the next is ready.
import * as T from 'three'
import { U } from './real.js'

export const CAST = 2 // the layer that holds everything that throws a shadow
const BOX = [0, .1, 8.4, 10.4] // centre and size of the soft map, in metres

const flat = () => new T.ShaderMaterial({
  uniforms: { uDir: { value: new T.Vector3() }, uBox: { value: new T.Vector4() }, uAdd: { value: new T.Vector3() } },
  vertexShader: `uniform vec3 uDir;uniform vec4 uBox;
    void main(){vec4 p=vec4(position,1.);
    #ifdef USE_INSTANCING
    p=instanceMatrix*p;
    #endif
    p=modelMatrix*p;p.xz-=uDir.xz/uDir.y*max(p.y,0.);gl_Position=vec4((p.xz-uBox.xy)/uBox.zw*2.,0.,1.);}`,
  fragmentShader: 'uniform vec3 uAdd;void main(){gl_FragColor=vec4(uAdd,1.);}',
  side: T.DoubleSide, depthTest: false, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendEquation: T.AddEquation,
  // each direction may darken a spot once, however many panels are in the way
  stencilWrite: true, stencilFunc: T.NotEqualStencilFunc, stencilZPass: T.ReplaceStencilOp, stencilZFail: T.KeepStencilOp, stencilFail: T.KeepStencilOp
})
const full = (u, frag) => { const s = new T.Scene(), q = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ uniforms: u, vertexShader: 'varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: frag, depthTest: false, depthWrite: false })); q.frustumCulled = false; s.add(q); return s }

export class GroundShade {
  constructor(r, small) {
    this.r = r; this.mat = flat(); this.cam = new T.OrthographicCamera(-60, 60, 60, -60, -60, 60); this.cam.layers.set(CAST); this.flatCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
    const k = small ? 72 : 110, rt = (w, h, o) => new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, stencilBuffer: true, ...o })
    this.soft = [0, 1].map(() => rt(BOX[2] * k, BOX[3] * k)); this.hard = [0, 1].map(() => rt(small ? 1024 : 1792, small ? 1024 : 1792))
    this.hardBox = [new T.Vector4(0, 0, 1, 1), new T.Vector4(0, 0, 1, 1)]; this.on = 0
    this.n = small ? 72 : 144; this.nk = small ? 28 : 56
    this.mix = new T.WebGLRenderTarget(BOX[2] * 48, BOX[3] * 48, { type: T.HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter })
    this.u = { soft: { value: null }, hard: { value: null }, box: { value: new T.Vector4(...BOX) }, hardBox: { value: new T.Vector4() }, a: { value: new T.Vector3(1, 1, 1) }, b: { value: new T.Vector3() } }
    this.both = full(this.u, `varying vec2 st;uniform sampler2D soft,hard;uniform vec4 box,hardBox;uniform vec3 a,b;
      void main(){vec2 p=(st-.5)*box.zw+box.xy,q=(p-hardBox.xy)/hardBox.zw+.5;float h=texture2D(hard,q).r*step(0.,min(min(q.x,q.y),min(1.-q.x,1.-q.y)));
      gl_FragColor=vec4((a*(1.-texture2D(soft,st).rgb)+b*(1.-h))/(a+b),1.);}`)
    U.uShade.value = this.mix.texture; U.uShadeBox.value.set(BOX[0], BOX[1], 1 / BOX[2], 1 / BOX[3])
    this.todo = null; this.box = new T.Box3()
  }
  // start again: new parts, ride height or light
  begin(rig, bounds) {
    const d = rig.dir, b = new T.Box2(), c = new T.Vector2()
    for (const x of [bounds.min.x, bounds.max.x]) for (const y of [0, bounds.max.y]) for (const z of [bounds.min.z, bounds.max.z]) b.expandByPoint(c.set(x - d.x / d.y * y, z - d.z / d.y * y))
    b.expandByScalar(.12); const m = b.getCenter(new T.Vector2()), s = b.getSize(new T.Vector2()), next = 1 - this.on
    this.hardBox[next].set(m.x, m.y, Math.min(s.x, 26), Math.min(s.y, 26))
    this.todo = { rig, list: [...rig.samples(this.n).map((s) => ({ ...s, t: this.soft[next], b: this.u.box.value })), ...rig.cone(this.nk).map((s) => ({ ...s, t: this.hard[next], b: this.hardBox[next] }))], i: 0, next }
  }
  get busy() { return !!this.todo }
  step(scene, n = 16) {
    const job = this.todo; if (!job) return false
    const { r, mat } = this, keep = [scene.overrideMaterial, scene.background, r.autoClear, r.toneMapping, r.getClearAlpha()]
    scene.overrideMaterial = mat; r.autoClear = false; r.toneMapping = T.NoToneMapping; r.setClearAlpha(0)
    let t = null
    for (const end = Math.min(job.list.length, job.i + n); job.i < end; job.i++) {
      const s = job.list[job.i], first = job.i === 0 || job.list[job.i - 1].t !== s.t
      if (t !== s.t) r.setRenderTarget(t = s.t)
      if (first) r.clear(true, true, true)
      mat.stencilRef = job.i % 254 + 1; mat.uniforms.uDir.value.copy(s.d); mat.uniforms.uBox.value.copy(s.b); mat.uniforms.uAdd.value.set(...s.c); mat.uniformsNeedUpdate = true
      r.render(scene, this.cam)
    }
    ;[scene.overrideMaterial, scene.background, r.autoClear, r.toneMapping] = keep; r.setClearAlpha(keep[4])
    const done = job.i >= job.list.length
    if (done) { this.todo = null; this.on = job.next; this.blend(job.rig, true) }
    r.setRenderTarget(null); return done
  }
  // the two shadows added in proportion, for the car's own reflections of the ground
  blend(rig, on) {
    const u = this.u; u.soft.value = this.soft[this.on].texture; u.hard.value = this.hard[this.on].texture; u.hardBox.value.copy(this.hardBox[this.on])
    u.a.value.copy(rig.E); u.b.value.copy(rig.strength).multiplyScalar(on && rig.shadows !== false ? Math.max(0, rig.dir.y) : 0)
    const t = this.r.toneMapping; this.r.toneMapping = T.NoToneMapping; this.r.setRenderTarget(this.mix); this.r.render(this.both, this.flatCam); this.r.setRenderTarget(null); this.r.toneMapping = t
    U.uShadeOn.value = 1
  }
}
