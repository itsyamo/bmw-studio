// The other kidney grilles in the catalog, drawn with Studio's molding tool on Studio's frame. Shapes follow the store photos.
// Points are millimetres from the middle of the car and up from the ground.
import * as T from 'three'
import { molding, trim, mount, skin, FRAME, studioCarbon } from './studio/front'
import { batch, add } from './studio/finishes'

// how far out the opening reaches at a height
const EDGE = [[229, 208], [242, 232], [310, 287], [388, 331], [465, 348], [515, 348], [570, 333], [641, 302], [661, 283]]
const outer = (y) => { let i = 1; while (i < EDGE.length - 1 && EDGE[i][0] < y) i++; const [a, b] = [EDGE[i - 1], EDGE[i]]; return a[1] + (b[1] - a[1]) * Math.min(1, Math.max(0, (y - a[0]) / (b[0] - a[0]))) }
// the wide centre shelf: y0 to y1 on its face, `scoop` lays the upper part back like a chin
function shelf(g, y0, y1, scoop, mat) {
  const r = 3, prof = [[y0, 112], [y0, r + 3], [y0 + 1, 4], [y0 + r, 3], [y1 - scoop * .55 - r, 3], [y1 - scoop * .45, 4 + scoop * .06], [y1 - scoop * .2, 6 + scoop * .3], [y1 - 1, 8 + scoop * .75], [y1, 11 + scoop * .85], [y1, 112]]
  const n = 40, p = [], uv = [], ix = [], m = prof.length
  for (let i = 0; i <= n; i++) prof.forEach(([y, d], j) => {
    const x = 22 + (outer(y) - 18) * i / n, z = skin(x, y) - 3 - d
    p.push(x / 1000, y / 1000, -z / 1000); uv.push(x / 1000, (y + d * .8) / 1000)
    if (i && j) { const a = i * m + j; ix.push(a - m - 1, a - m, a, a - m - 1, a, a - 1) }
  })
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(p, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); geo.setIndex(ix)
  geo.computeVertexNormals(); add(g, geo, mat)
}
const line = (y, w = 11, d = 74) => ({ pts: [[22, y], [outer(y) - 2, y]], w, d })
const KIND = {
  ms: { bars: [line(566)], shelf: [388, 486, 0] },
  gt4: { bars: [{ pts: [[22, 566], [272, 566, 12], [300, 640]], w: 11, d: 74 }, { pts: [[22, 555], [274, 555, 10], [340, 494]], w: 9, d: 76 }], shelf: [368, 488, 0] },
  pod: { bars: [line(572), line(322, 11)], shelf: [396, 486, 0] },
  vors: { bars: [line(585, 12, 90)], shelf: [348, 508, 62] },
  an: { bars: [line(604, 11), line(556, 11)], shelf: [352, 512, 78] },
  ad: { bars: [line(586, 9)], shelf: [402, 520, 70], mesh: [250, 398] }
}
// fine upright and cross wires behind an opening
function mesh(g, y0, y1, mat) {
  const p = [], quad = (x0, y0, x1, y1, w, h) => { const z = (x, y) => -(skin(x, y) - 30) / 1000, a = [[x0 - w, y0 - h], [x0 + w, y0 + h], [x1 + w, y1 + h], [x1 - w, y1 - h]].map(([x, y]) => [x / 1000, y / 1000, z(x, y)]); for (const k of [0, 1, 2, 0, 2, 3]) p.push(...a[k]) }
  for (let y = y0; y < y1; y += 13) quad(26, y, outer(y) - 4, y, 0, 1.3)
  for (let x = 30; x < 345; x += 11) { let a = null, b = null; for (let y = y0; y <= y1; y += 4) if (x < outer(y) - 4) { a ??= y; b = y } if (b > a) quad(x, a, x, b, 1.1, 0) }
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(p, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(p.length / 3 * 2), 2)); geo.computeVertexNormals(); add(g, geo, mat)
}
const wire = new T.MeshStandardMaterial({ color: 0x131416, roughness: .5, metalness: .4, side: T.DoubleSide })
export function grilles(kind, material = studioCarbon) {
  const part = new T.Group(), k = KIND[kind]; part.name = 'Grille ' + kind
  for (const side of [-1, 1]) {
    const g = new T.Group()
    molding(g, FRAME, 14, 116, -5, true, skin, material)
    for (const b of k.bars) molding(g, b.pts, b.w, b.d, -6, false, skin, material)
    shelf(g, ...k.shelf, material); mount(g, material)
    if (k.mesh) mesh(g, ...k.mesh, wire)
    batch(g); g.scale.x = side; part.add(g)
  }
  trim(part)
  return part
}
