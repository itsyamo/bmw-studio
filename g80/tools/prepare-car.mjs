// Builds car.glb (the factory G80, split into the pieces the fitter swaps) and tables.json (its measured surfaces).
//   G80_SOURCE=path/to/source.glb npm run prepare-car
import fs from 'node:fs'
import path from 'node:path'
import { Document, NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { meshopt, textureCompress, dedup } from '@gltf-transform/functions'
import { MeshoptEncoder } from 'meshoptimizer'
import sharp from 'sharp'
import { gltf, parts, pieces, view, place, ROOT, SCALE } from './source.mjs'
import { classify, colors } from './rules.mjs'
import { tree, occlusion } from './ao.mjs'
import { measure } from './measure.mjs'

const GLASS = [11, 21, 24, 27, 29, 65, 70, 84, 98]
const sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l) }

// ---- choose shells
const used = []
for (const a of pieces) {
  const b = [a.x * SCALE, a.X * SCALE, a.z * SCALE, a.Z * SCALE, (49.95 - a.Y) * SCALE, (49.95 - a.y) * SCALE]
  const c = classify(a, b)
  if (c) used.push({ ...a, ...c, b })
}
const tri = (s, f) => { const p = parts[s.id].pos; for (let j = 0; j < s.idx.length; j += 3) f([0, 1, 2].map((k) => place(p, s.idx[j + k])), j) }
const only = (s, keep) => { const idx = []; tri(s, (t, j) => { if (keep(t, j)) idx.push(s.idx[j], s.idx[j + 1], s.idx[j + 2]) }); return idx }

// The body shell is one piece. Cut the steel roof out (the carbon roof is built in the page) and take the front fenders off along their creases.
{
  const s = used.find((q) => q.key === '54.0')
  s.idx = only(s, (t) => !t.some(([x, y, z]) => Math.abs(x) < 0.531 && y > 1.276 && z > -0.313 && z < 1.302))
  const T = [], edges = new Map(), K = (p) => p.map((v) => Math.round(v * 5e4)).join()
  tri(s, (t, j) => {
    const i = T.length, n = unit(cross(sub(t[1], t[0]), sub(t[2], t[0]))), c = [0, 1, 2].map((k) => (t[0][k] + t[1][k] + t[2][k]) / 3)
    T.push({ n, c, j })
    for (let k = 0; k < 3; k++) { const e = [K(t[k]), K(t[(k + 1) % 3])].sort().join('|'); if (!edges.has(e)) edges.set(e, []); edges.get(e).push(i) }
  })
  const near = T.map(() => [])
  for (const l of edges.values()) for (const a of l) for (const b of l) if (a !== b) near[a].push(b)
  const fender = new Set()
  for (const side of [-1, 1]) {
    const seed = [side * 0.86, 0.73, -1.49]
    let best = 0
    T.forEach((q, i) => { if (Math.hypot(...sub(q.c, seed)) < Math.hypot(...sub(T[best].c, seed))) best = i })
    const queue = [best]; fender.add(best)
    while (queue.length) {
      const i = queue.pop()
      for (const k of near[i]) {
        const { c, n } = T[k]
        if (fender.has(k) || c[0] * side < 0.4 || c[2] > -0.79 + Math.max(0, c[1] - 0.86) * 2.2 || c[1] < 0.262 || c[1] > 0.985) continue
        if (dot(n, T[i].n) < 0.86 && c[2] > -1.02) continue
        fender.add(k); queue.push(k)
      }
    }
  }
  const js = new Set([...fender].map((i) => T[i].j)), all = s.idx
  s.idx = []; const f = { ...s, slot: 'fender', idx: [] }
  for (let j = 0; j < all.length; j += 3) (js.has(j) ? f : s).idx.push(all[j], all[j + 1], all[j + 2])
  used.push(f)
  console.log('fender triangles', f.idx.length / 3, 'of', all.length / 3)
}
// The diffuser and the blades under the rear corners are also one shell.
{
  const s = used.find((q) => q.key === '106.0'), out = (t) => Math.abs(t[0][0] + t[1][0] + t[2][0]) / 3 > 0.652
  used.push({ ...s, slot: 'rblade', idx: only(s, out) }); s.idx = only(s, (t) => !out(t))
}

// ---- ambient occlusion, baked for the factory car
const solid = []
for (const s of used) if (!GLASS.includes(s.m) && s.slot !== 'flicks') tri(s, (t) => solid.push(...t.flat()))
console.time('occlusion')
const bvh = tree(Float32Array.from(solid)), aoCache = new Map()
function ao(s, i) {
  const k = s.id * 4194304 + i
  let v = aoCache.get(k)
  if (v === undefined) {
    const n = parts[s.id].normal
    v = Math.floor(255 * occlusion(bvh, place(parts[s.id].pos, i), unit([n[3 * i], n[3 * i + 2], -n[3 * i + 1]]), SCALE)) / 255
    aoCache.set(k, v)
  }
  return v
}

// ---- write the model
const doc = new Document(), buffer = doc.createBuffer(), scene = doc.createScene()
doc.getRoot().getAsset().extras = { ...gltf.asset.extras, changes: 'Factory front end kept, aftermarket pieces removed, split into swappable pieces, coordinates and materials replaced, baked occlusion, compressed. Based on the preparation in G80 Studio.' }
const hinges = { Body: [0, 49.95, 0], Hood: [0, 53.39, 3.54], Trunk: [0, 42.87, 4.05], FL: [-3.24, 53.05, 2], FR: [3.24, 53.05, 2], RL: [-3.23, 48.89, 2], RR: [3.23, 48.89, 2] }
const mats = {}
function material(name) {
  if (mats[name]) return mats[name]
  const mat = mats[name] = doc.createMaterial(name).setDoubleSided(true)
  if (colors[name]) {
    const [hex, rough, metal, alpha = 1] = colors[name], [r, g, b] = [16, 8, 0].map((i) => (((hex >> i) & 255) / 255) ** 2.2)
    mat.setBaseColorFactor([r, g, b, alpha]).setRoughnessFactor(rough).setMetallicFactor(metal)
    if (alpha < 1) mat.setAlphaMode('BLEND').setDoubleSided(false)
  } else {
    const m = Number(name.slice(1)), src = gltf.materials[m], p = src.pbrMetallicRoughness
    mat.setBaseColorFactor(p.baseColorFactor || [1, 1, 1, 1]).setMetallicFactor(m === 45 ? 0.65 : 0.08).setRoughnessFactor(m === 86 ? 0.77 : 0.55)
    const texture = (t) => { const image = gltf.images[gltf.textures[t.index].source]; return doc.createTexture().setImage(new Uint8Array(view(image.bufferView))).setMimeType(image.mimeType) }
    if (p.baseColorTexture) { mat.setBaseColorTexture(texture(p.baseColorTexture)); if (src.alphaMode === 'BLEND') mat.setAlphaMode('MASK').setAlphaCutoff(0.28) }
    if (src.normalTexture) mat.setNormalTexture(texture(src.normalTexture))
  }
  return mat
}
const acc = (type, arr) => doc.createAccessor().setType(type).setArray(arr).setBuffer(buffer)
const groups = {}
for (const s of used) ((groups[s.panel] ??= {})[s.slot + '|' + s.style] ??= []).push(s)
// a clutch pedal for the manual footwell, from the brake pedal, as in Studio
for (const key of ['16.54', '16.56', '61.79', '61.144', '61.145', '61.156', '61.186', '61.194']) {
  const a = used.find((p) => p.key === key)
  groups.Body[a.slot + '|' + a.style].push({ ...a, clutch: true })
}
let tris = 0
for (const [name, group] of Object.entries(groups)) {
  const [ox, oy, oz] = hinges[name], hinge = [ox * SCALE, oz * SCALE, (49.95 - oy) * SCALE]
  const node = doc.createNode(name).setTranslation(hinge)
  scene.addChild(node)
  for (const [id, shells] of Object.entries(group)) {
    const [slot, style] = id.split('|'), pos = [], normal = [], uv = [], shade = [], idx = [], cache = new Map()
    for (const s of shells) {
      const p = parts[s.id]
      for (const i of s.idx) {
        const k = s.id + '/' + i + (s.clutch ? 'c' : '')
        if (!cache.has(k)) {
          cache.set(k, cache.size)
          const q = place(p.pos, i)
          if (s.clutch) q[0] = q[0] * 0.8 - 0.8 * SCALE
          pos.push(...sub(q, hinge)); normal.push(p.normal[3 * i], p.normal[3 * i + 2], -p.normal[3 * i + 1])
          if (p.uv) uv.push(p.uv[2 * i], p.uv[2 * i + 1])
          let v = GLASS.includes(s.m) && s.m !== 11 ? 1 : ao(s, i)
          // the same local corrections Studio makes to its bake
          if (s.key === '57.0' && Math.abs(p.pos[3 * i] + 66.1) > 2.33) v = Math.max(0.89, v)
          if (style === 'Seat' || style === 'RedTrim') v = Math.min(1, v ** 0.62 * 1.08)
          if (style === 'Paint' && s.key === '54.0' && p.pos[3 * i + 2] > 5.15) v = Math.max(0.92, v)
          shade.push(v, v, v)
        }
        idx.push(cache.get(k))
      }
    }
    tris += idx.length / 3
    const prim = doc.createPrimitive().setMaterial(material(style)).setAttribute('POSITION', acc('VEC3', new Float32Array(pos))).setAttribute('NORMAL', acc('VEC3', new Float32Array(normal)))
      .setAttribute('COLOR_0', acc('VEC3', new Float32Array(shade))).setIndices(acc('SCALAR', cache.size < 65536 ? new Uint16Array(idx) : new Uint32Array(idx)))
    if (style.startsWith('T') && uv.length === cache.size * 2) prim.setAttribute('TEXCOORD_0', acc('VEC2', new Float32Array(uv)))
    node.addChild(doc.createNode(slot + ' ' + style).setMesh(doc.createMesh(slot + ' ' + style).addPrimitive(prim)).setExtras({ slot }))
  }
}
console.timeEnd('occlusion')
await MeshoptEncoder.ready
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder })
await doc.transform(dedup(), textureCompress({ encoder: sharp, targetFormat: 'webp', quality: 90 }), meshopt({ encoder: MeshoptEncoder, level: 'medium', quantizePosition: 16, quantizeNormal: 12 }))
await io.write(path.join(ROOT, 'car.glb'), doc)
console.log('car.glb', tris, 'triangles', (fs.statSync(path.join(ROOT, 'car.glb')).size / 1e6).toFixed(2), 'MB')

// ---- measured surfaces, in fitter axes: +x forward from the middle of the wheelbase, +z the car's right
const OUTSIDE = ['body', 'fender', 'hood', 'trunk', 'skirt', 'fblade', 'diff', 'rblade', 'vent', 'gframe', 'hex'], skin = []
for (const s of used) {
  if (!OUTSIDE.includes(s.slot) || !['Paint', 'Bumper', 'Gloss', 'Window', 'Headlight', 'RedGlass', 'Tail'].includes(s.style)) continue
  if (['mirror'].includes(s.slot) || (Math.max(Math.abs(s.b[0]), Math.abs(s.b[1])) > 0.95 && s.b[2] > 0.85)) continue
  tri(s, (t) => t.forEach(([x, y, z]) => skin.push(-(z + 0.0895), y, x)))
}
const outline = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools', 'outline.json')))
const { tables } = measure(Float32Array.from(skin), outline)
fs.writeFileSync(path.join(ROOT, 'tables.json'), JSON.stringify(tables))
console.log('tables.json', skin.length / 9, 'triangles measured')
