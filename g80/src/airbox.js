// The factory intake the car model came without: a black filter box in each front corner of the bay, the short duct from the right
// one, the long one that crosses in front of the engine from the left one, and the snorkels that feed them from behind the grille.
// Original geometry. Sizes and places were worked out from this car's own bay and from looking at photographs of real S58 bays.
// Studio space in metres: +x the car's right, +y up, -z forward. Boxes are drawn for the right side and mirrored.
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { real } from './real.js'

const V = T.Vector3, v = (a) => new V(...a), sst = T.MathUtils.smoothstep, lerp = T.MathUtils.lerp
const moulded = real(new T.MeshPhysicalMaterial({ name: 'Airbox', color: 0x17181a, roughness: .50, specularIntensity: .9, vertexColors: true }), { grain: .07 })
const hose = real(new T.MeshPhysicalMaterial({ name: 'Airbox duct', color: 0x121314, roughness: .36, vertexColors: true }), { grain: .025 })
const band = real(new T.MeshPhysicalMaterial({ name: 'Airbox clamp', color: 0xb9bbbe, roughness: .24, metalness: 1, vertexColors: true }), {})
const dark = real(new T.MeshPhysicalMaterial({ name: 'Airbox screw', color: 0x2c2e31, roughness: .38, metalness: .8, vertexColors: true }), {})

// how much daylight reaches a height in the bay
const depth = (y) => .16 + .84 * sst(y, .585, .765)
function shape(rows, { shut, ao, close } = {}) { // rows of equal length, stitched; `shut` caps the first and last row
  const p = [], c = [], ix = [], m = rows[0].length, step = close ? m : m - 1
  const put = (q, k) => { p.push(q.x, q.y, q.z); const a = ao ? ao(q, k) : depth(q.y); c.push(a, a, a); return p.length / 3 - 1 }
  rows.forEach((r, i) => r.forEach((q) => put(q, i)))
  for (let i = 1; i < rows.length; i++) for (let j = 0; j < step; j++) { const a = (i - 1) * m + j, b = (i - 1) * m + (j + 1) % m, d = i * m + j, e = i * m + (j + 1) % m; ix.push(a, d, b, b, d, e) }
  if (shut) for (const [i, flip] of [[0, 1], [rows.length - 1, 0]]) { const o = i * m, mid = put(rows[i].reduce((s, q) => s.add(q), new V()).divideScalar(m), i); for (let j = 0; j < m; j++) { const a = o + j, b = o + (j + 1) % m; flip ? ix.push(a, b, mid) : ix.push(b, a, mid) } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.setIndex(ix); g.computeVertexNormals(); return g
}
// creases stay crisp: vertices are split wherever two faces meet at more than `deg`
function crisp(g, deg = 28) {
  const f = g.toNonIndexed(), p = f.attributes.position, n = new Float32Array(p.count * 3), key = (i) => [p.getX(i), p.getY(i), p.getZ(i)].map((x) => Math.round(x * 2e4)).join(), at = new Map(), face = [], a = new V(), b = new V(), c = new V(), cos = Math.cos(deg * Math.PI / 180)
  for (let i = 0; i < p.count; i += 3) { a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1).sub(a); c.fromBufferAttribute(p, i + 2).sub(a); const m = b.cross(c).clone(); face.push(m); for (let k = 0; k < 3; k++) { const q = key(i + k); if (!at.has(q)) at.set(q, []); at.get(q).push(i / 3) } }
  const unit = face.map((m) => m.clone().normalize())
  for (let i = 0; i < p.count; i++) { const k = (i / 3) | 0, s = new V(); for (const q of at.get(key(i))) if (unit[q].dot(unit[k]) > cos) s.add(face[q]); s.normalize(); n.set([s.x, s.y, s.z], i * 3) }
  f.setAttribute('normal', new T.BufferAttribute(n, 3)); return f
}
// a hose or tube along a line. r(t, metres) is its radius
function sweep(pts, r, { n = 60, seg = 40, flat = 1, shut, ao } = {}) {
  const path = new T.CatmullRomCurve3(pts.map(v), false, 'centripetal'), L = path.getLength(), rows = []; let up = new V(0, 1, 0)
  for (let i = 0; i <= n; i++) {
    const t = i / n, o = path.getPointAt(t), d = path.getTangentAt(t), x = new V().crossVectors(d, up).normalize(), y = new V().crossVectors(x, d).normalize(), R = r(t, t * L); up = y
    rows.push(Array.from({ length: seg }, (_, j) => { const a = j / seg * 2 * Math.PI; return o.clone().addScaledVector(x, Math.cos(a) * R).addScaledVector(y, Math.sin(a) * R * flat) }))
  }
  return shape(rows, { close: true, shut, ao })
}
// one filter box. Outline corners: x, z, corner radius, seen from above
const PLAN = [[.602, -1.548, .020], [.500, -1.540, .018], [.352, -1.690, .022], [.350, -1.828, .018], [.462, -1.822, .020], [.614, -1.664, .026]]
function outline(d) { // the outline moved in by d(corner normal), with the same number of points every time
  const n = PLAN.length, out = [], line = PLAN.map((a, i) => { const b = PLAN[(i + 1) % n], q = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(...q), m = [-q[1] / l, q[0] / l], k = d(m); return { p: [a[0] + m[0] * k, a[1] + m[1] * k], q: [q[0] / l, q[1] / l], m } })
  for (let i = 0; i < n; i++) {
    const A = line[(i + n - 1) % n], B = line[i], det = A.q[0] * B.q[1] - A.q[1] * B.q[0], t = ((B.p[0] - A.p[0]) * B.q[1] - (B.p[1] - A.p[1]) * B.q[0]) / det, c = [A.p[0] + A.q[0] * t, A.p[1] + A.q[1] * t]
    const r = Math.max(.004, PLAN[i][2] - .5 * (d(A.m) + d(B.m)) * .5), half = Math.acos(T.MathUtils.clamp(A.q[0] * B.q[0] + A.q[1] * B.q[1], -1, 1)) / 2, k = r * Math.tan(half), p0 = [c[0] - A.q[0] * k, c[1] - A.q[1] * k], p1 = [c[0] + B.q[0] * k, c[1] + B.q[1] * k]
    for (let j = 0; j <= 6; j++) { const u = j / 6, a = (1 - u) ** 2, b = 2 * u * (1 - u), e = u * u; out.push([p0[0] * a + c[0] * b + p1[0] * e, p0[1] * a + c[1] * b + p1[1] * e]) }
  }
  return out
}
const rim = (x) => .682 + .062 * (x - .345) / .27                      // the split line, higher toward the wheel
const lid = (x, z) => .036 + .026 * sst(z, -1.80, -1.60) - .012 * sst(x, .44, .34) // how far the cover stands above it
function filterBox() {
  // the direction (1,0) points in; outline() moves edges along their inward normal
  const out = (m) => Math.max(0, -m[0]), row = (d, y) => outline(typeof d === 'number' ? () => d : d).map(([x, z]) => new V(x, y(x, z), z))
  const under = (q) => { if (q.x > .488) q.x = .488 + (q.x - .488) * .12; return q } // the tray narrows to clear the inner fender
  const R = (h) => (x) => rim(x) + h, H = (k) => (x, z) => rim(x) + .012 + (lid(x, z) - .012) * k
  const ao = (q, i) => (i < 5 ? .3 : 1) * depth(q.y + .02) * (.72 + .28 * sst(i, 4, 10))
  const tray = crisp(shape([row(.060, R(-.118)).map(under), row(.052, R(-.112)).map(under), row(.020, R(-.030)).map(under), row(.012, R(-.013)), row(-.003, R(-.012)), row(-.006, R(-.009)), row(-.006, R(-.002)), row(-.004, R(-.0006)), row(.004, R(-.0006))], { close: true, shut: true, ao }), 35)
  const wide = (a, b) => (m) => a + b * out(m)                              // a broad slope on the side toward the wheel, as on the real cover
  const cover = crisp(shape([row(.004, R(.0008)), row(-.004, R(.0008)), row(-.006, R(.002)), row(-.006, R(.0085)), row(-.004, R(.0108)), row(.006, R(.0115)), row(.0085, R(.0135)), row(wide(.0125, .006), H(.62)), row(wide(.0155, .012), H(.84)), row(wide(.021, .018), H(.955)), row(wide(.029, .021), H(1)), row(wide(.050, .018), H(1.05)), row(wide(.078, .008), H(1.09))], { close: true, shut: true, ao: (q) => depth(q.y + .02) }), 24)
  const parts = [tray, cover], screws = []
  // bosses with screws round the rim, and stiffening ribs under it
  const edge = outline(() => -.006), at = (i, k) => { const a = edge[i], b = edge[(i + 1) % edge.length]; return [lerp(a[0], b[0], k), lerp(a[1], b[1], k), b[1] - a[1], a[0] - b[0]] }
  for (const [i, k] of [[6, .22], [6, .8], [20, .5], [27, .2], [34, .16], [34, .5], [34, .84], [41, .3], [41, .85]]) {
    const [x, z, nx, nz] = at(i, k), l = Math.hypot(nx, nz), X = x + nx / l * .004, Z = z + nz / l * .004, y = rim(X)
    parts.push(solid(new T.CylinderGeometry(.0078, .0070, .024, 18), X, y - .001, Z)); screws.push(solid(new T.CylinderGeometry(.0044, .0048, .004, 14), X, y + .0125, Z), solid(new T.CylinderGeometry(.0024, .0024, .0012, 6), X, y + .0149, Z))
  }
  for (let i = 6; i < edge.length; i += 7) { const a = edge[i], b = edge[(i + 1) % edge.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.floor(l / .016); for (let j = 1; j < n; j++) { const [x, z, nx, nz] = at(i, j / n), m = Math.hypot(nx, nz), g = new T.BoxGeometry(.0022, .017, .012); g.rotateY(Math.atan2(nx, nz)); parts.push(solid(g, x - nx / m * .004, rim(x) - .019, z - nz / m * .004)) } }
  return { parts, screws }
}
function solid(g, x, y, z, ao) { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); g.translate(x, y, z); const p = g.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) c.fill(ao ?? depth(p.getY(i) + .02), i * 3, i * 3 + 3); g.setAttribute('color', new T.BufferAttribute(c, 3)); return g }
// a worm-drive clamp round a hose: band, raised edges, housing and screw
function clamp(at, dir, r, spin) {
  const d = v(dir).normalize(), q = new T.Quaternion().setFromUnitVectors(new V(0, 1, 0), d), prof = [[-.0066, .0004], [-.0066, .0017], [-.0054, .0019], [-.0048, .0012], [.0048, .0012], [.0054, .0019], [.0066, .0017], [.0066, .0004]].map(([y, h]) => new T.Vector2(r + h, y))
  const g = [new T.LatheGeometry(prof, 56)], house = new T.BoxGeometry(.011, .015, .017), screw = new T.CylinderGeometry(.0044, .0044, .025, 12), head = new T.CylinderGeometry(.0058, .0058, .005, 6)
  screw.rotateX(Math.PI / 2); head.rotateX(Math.PI / 2); head.translate(0, 0, .0145)
  for (const m of [house, screw, head]) { m.translate(r + .0062, 0, 0); m.rotateY(spin); g.push(m) }
  return g.map((m) => { m.applyQuaternion(q); return solid(m, ...at) })
}
const ribs = (from, to, r, h = .0036, pitch = .0074) => (t, s) => r + (s > from && s < to ? h * (.5 - .5 * Math.cos((s - from) / pitch * 2 * Math.PI)) ** .8 : 0)
const mirror = (g) => { g.scale(-1, 1, 1); const p = g.index; if (p) { for (let i = 0; i < p.count; i += 3) { const a = p.getX(i); p.setX(i, p.getX(i + 1)); p.setX(i + 1, a) } } else for (const k of Object.keys(g.attributes)) { const a = g.attributes[k], n = a.itemSize; for (let i = 0; i < a.count; i += 3) for (let c = 0; c < n; c++) { const x = a.array[i * n + c]; a.array[i * n + c] = a.array[(i + 1) * n + c]; a.array[(i + 1) * n + c] = x } } return g }

export function airbox() {
  const M = { moulded: [], hose: [], band: [], dark: [] }
  for (const s of [1, -1]) {
    const f = s < 0 ? mirror : (g) => g, b = filterBox()
    M.moulded.push(...b.parts.map(f)); M.dark.push(...b.screws.map(f))
    // snorkel: a flat duct from the front of the tray, past the end of the radiator, to the back of the grille
    M.moulded.push(f(sweep([[.425, .632, -1.800], [.420, .612, -1.880], [.412, .600, -1.980], [.400, .596, -2.070], [.372, .598, -2.150]], (t) => .040 + .006 * sst(t, .8, 1), { flat: .74, n: 40, ao: () => .22 })))
  }
  // the outlet swells out of the cover, then steps down to the neck the hose is clamped on
  const blister = (t) => .0515 * Math.sqrt(Math.max(.01, 1 - (1 - Math.min(1, t / .52)) ** 2)) - .004 * sst(t, .74, .80) - .003 * sst(t, .90, .93)
  // right side: collar, clamp, bellows, and an elbow that dives under the brace to the rear turbo
  const A = [[.492, .728, -1.652], [.438, .7495, -1.694], [.404, .742, -1.722], [.370, .724, -1.742], [.343, .694, -1.744], [.331, .655, -1.716], [.331, .615, -1.655], [.338, .585, -1.570], [.344, .572, -1.480]]
  M.moulded.push(sweep([A[0], [.466, .744, -1.672], A[1]], blister, { n: 40, shut: true }))
  M.hose.push(sweep(A.slice(1), ribs(.016, .068, .0405), { n: 260, seg: 48 })); M.band.push(...clamp([.4335, .7492, -1.6976], [-.76, -.10, -.62], .0418, 1.25))
  // left side: the same start, then across the front of the engine and down to the front turbo
  const B = [[-.492, .722, -1.672], [-.424, .7405, -1.716], [-.386, .733, -1.744], [-.340, .721, -1.768], [-.286, .710, -1.783], [-.200, .702, -1.790], [0, .699, -1.791], [.150, .699, -1.791], [.214, .697, -1.786], [.256, .682, -1.768], [.278, .650, -1.730], [.285, .610, -1.680], [.288, .580, -1.620]]
  M.moulded.push(sweep([B[0], [-.458, .737, -1.694], B[1]], (t) => blister(t) + .001, { n: 40, shut: true }))
  const L = new T.CatmullRomCurve3(B.slice(1).map(v), false, 'centripetal').getLength(), one = ribs(.074, .126, .0415), two = ribs(L - .262, L - .215, .0415)
  M.hose.push(sweep(B.slice(1), (t, s) => Math.max(one(t, s), two(t, s)) - .001 * sst(s, .14, .2), { n: 560, seg: 48 })); M.band.push(...clamp([-.4195, .7400, -1.7192], [.80, -.10, -.59], .0428, -1.9 + Math.PI))
  // brackets that hold the crossing duct to the radiator support
  for (const s of [1, -1]) {
    const x = .162 * s, prof = [[-1.884, .7755], [-1.842, .7745], [-1.822, .764], [-1.806, .751], [-1.788, .745], [-1.768, .7385], [-1.757, .728]], w = (t) => lerp(.024, .0165, t), rows = prof.map(([z, y], i) => { const k = w(i / (prof.length - 1)); return [new V(x - k, y, z), new V(x - k, y + .0036, z), new V(x + k, y + .0036, z), new V(x + k, y, z)] })
    M.moulded.push(crisp(shape(rows, { close: true, shut: true }), 30))
    for (const o of [-.011, 0, .011]) { const up = prof.map(([z, y], i) => { const h = .0036 + .0062 * Math.sin(Math.PI * Math.min(1, i / (prof.length - 1) * 1.05)); return [new V(x + o - .0011, y, z), new V(x + o - .0011, y + h, z), new V(x + o + .0011, y + h, z), new V(x + o + .0011, y, z)] }); M.moulded.push(crisp(shape(up, { close: true, shut: true }), 30)) }
  }
  const made = [['moulded', moulded], ['hose', hose], ['band', band], ['dark', dark]].map(([k, mat]) => { const g = mergeGeometries(M[k].map((q) => { const n = q.index ? q.toNonIndexed() : q; n.deleteAttribute('uv'); return n })), m = new T.Mesh(g, mat); m.name = 'Factory airbox ' + k; return m })
  return made
}
