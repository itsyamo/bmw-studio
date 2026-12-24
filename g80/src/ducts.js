// The other lower intake vents in the catalog, in Studio's corner opening and drawn with its molding tool.
// Vanes are [x, y] in millimetres from the middle of the car and up from the ground, width, depth and how far back they start.
import * as T from 'three'
import { molding, sideSkin, DUCT, studioCarbon, backing } from './studio/front'
import { batch, add } from './studio/finishes'

const KIND = {
  mp: { frame: 18, vanes: [[[[520, 204], [566, 386]], 24, 150, -15]] },
  ad: { frame: 13, vanes: [[[[470, 203], [420, 376]], 8, 120, -10], [[[545, 212], [500, 382]], 8, 120, -13], [[[610, 238], [572, 384]], 8, 110, -16]] },
  co: { frame: 15, comb: true, vanes: [[[[300, 262], [470, 262, 26], [560, 384]], 13, 34, 2]] },
  wire: { frame: 6, wire: true, vanes: [] }
}
const inside = (x, y) => { let c = false; for (let i = 0, j = DUCT.length - 1; i < DUCT.length; j = i++) { const [a, b] = DUCT[i], [p, q] = DUCT[j]; if (b > y !== q > y && x < (p - a) * (y - b) / (q - b) + a) c = !c } return c }
const steel = new T.MeshStandardMaterial({ color: 0x34363a, roughness: .38, metalness: .7, side: T.DoubleSide })
// woven wire, clipped to the opening
function wires(g) {
  const p = [], at = (x, y, o) => [x / 1000, y / 1000, -(sideSkin(x, y) - 12 + o) / 1000]
  for (const k of [1, -1]) for (let i = -40; i < 80; i++) {
    let a = null, b = null
    for (let y = 204; y <= 386; y += 2) { const x = 250 + i * 9 + k * (y - 295) * .62; if (inside(x, y)) { a ??= [x, y]; b = [x, y] } }
    if (!a || b[1] - a[1] < 6) continue
    for (let s = 0; s < 8; s++) {
      const u = [0, 1].map((e) => [a[0] + (b[0] - a[0]) * (s + e) / 8, a[1] + (b[1] - a[1]) * (s + e) / 8]), q = [at(u[0][0] - .7, u[0][1], k), at(u[0][0] + .7, u[0][1], k), at(u[1][0] + .7, u[1][1], k), at(u[1][0] - .7, u[1][1], k)]
      for (const n of [0, 1, 2, 0, 2, 3]) p.push(...q[n])
    }
  }
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(p, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(p.length / 3 * 2), 2)); geo.computeVertexNormals(); add(g, geo, steel)
}
export function vents(kind, material = studioCarbon) {
  const part = new T.Group(), k = KIND[kind]; part.name = 'Corner vents ' + kind
  for (const side of [-1, 1]) {
    const g = new T.Group()
    molding(g, DUCT, k.frame, k.comb || k.wire ? 24 : 181, k.comb ? -1 : -14, true, sideSkin, material)
    for (const [pts, w, d, o] of k.vanes) molding(g, pts, w, d, k.comb ? o - 4 : o, false, sideSkin, material)
    if (k.wire) wires(g)
    if (!k.comb) backing(g)
    batch(g); g.scale.x = side; part.add(g)
  }
  return part
}
