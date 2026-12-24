// Measures the car's outer surfaces into the lookup tables that fit.js uses to place parts.
// Fitter axes: metres, +x forward, y up, +z the car's right side.
// tris: flat Float32Array of triangle corners. ref: the outline path the skin offsets are measured from.
const EMPTY = -1e9

// Look along one axis at a triangle soup and keep the nearest surface on a grid.
// a and b are the grid axes, c the depth axis, sign the side the viewer stands on.
function depthMap(tris, [a, b, c], sign, A, B, n, m, mirror) {
  const out = new Float64Array(n * m).fill(EMPTY)
  const sa = (n - 1) / (A[1] - A[0]), sb = (m - 1) / (B[1] - B[0])
  for (const flip of mirror ? [1, -1] : [1])
    for (let t = 0; t < tris.length; t += 9) {
      const g = (k, ax) => tris[t + k * 3 + ax] * (mirror && ax === 2 ? flip : 1)
      const u = [0, 1, 2].map((k) => (g(k, a) - A[0]) * sa), v = [0, 1, 2].map((k) => (g(k, b) - B[0]) * sb), d = [0, 1, 2].map((k) => g(k, c) * sign)
      const area = (u[1] - u[0]) * (v[2] - v[0]) - (u[2] - u[0]) * (v[1] - v[0])
      if (Math.abs(area) < 1e-12) continue
      for (let i = Math.max(0, Math.ceil(Math.min(...u))); i <= Math.min(n - 1, Math.max(...u)); i++)
        for (let j = Math.max(0, Math.ceil(Math.min(...v))); j <= Math.min(m - 1, Math.max(...v)); j++) {
          const w1 = ((i - u[0]) * (v[2] - v[0]) - (u[2] - u[0]) * (j - v[0])) / area
          const w2 = ((u[1] - u[0]) * (j - v[0]) - (i - u[0]) * (v[1] - v[0])) / area
          if (w1 < -1e-6 || w2 < -1e-6 || w1 + w2 > 1 + 1e-6) continue
          const z = d[0] + (d[1] - d[0]) * w1 + (d[2] - d[0]) * w2
          if (z > out[i * m + j]) out[i * m + j] = z
        }
    }
  return out.map((z) => (z === EMPTY ? z : z * sign))
}
// Offsets from the outline path, along its normal, at each height.
function skinMap(tris, ref, B, m, lo, hi) {
  const n = ref.rx.length, out = new Float64Array(n * m).fill(EMPTY)
  for (let i = 0; i < n; i++) {
    const nx = ref.nx[i], nz = ref.nz[i], ox = ref.rx[i], oz = ref.rz[i]
    for (const flip of [1, -1])
      for (let t = 0; t < tris.length; t += 9) {
        const v = [0, 3, 6].map((k) => (tris[t + k] - ox) * -nz + (tris[t + k + 2] * flip - oz) * nx)
        if ((v[0] > 0 && v[1] > 0 && v[2] > 0) || (v[0] < 0 && v[1] < 0 && v[2] < 0)) continue
        const pts = []
        for (let k = 0; k < 3; k++) {
          const l = (k + 1) % 3
          if (v[k] > 0 === v[l] > 0) continue
          const s = v[k] / (v[k] - v[l]), p = t + k * 3, q = t + l * 3, f = (a) => tris[p + a] + (tris[q + a] - tris[p + a]) * s
          pts.push([f(1), (f(0) - ox) * nx + (f(2) * flip - oz) * nz])
        }
        if (pts.length < 2) continue
        const [p, q] = pts[0][0] < pts[1][0] ? pts : [pts[1], pts[0]]
        const k = (m - 1) / (B[1] - B[0])
        for (let j = Math.max(0, Math.ceil((p[0] - B[0]) * k)); j <= Math.min(m - 1, (q[0] - B[0]) * k); j++) {
          const y = B[0] + j / k, w = q[0] - p[0] < 1e-9 ? 0 : (y - p[0]) / (q[0] - p[0]), d = p[1] + (q[1] - p[1]) * w
          if (d < hi && d > lo && d > out[i * m + j]) out[i * m + j] = d
        }
      }
  }
  return out
}
// Fill openings (wheel arches, grille, below the sill) from their edges, smoothly.
export function fill(f, n, m) {
  const known = f.map((v) => (v === EMPTY ? 0 : 1)), g = f.slice()
  const near = [...f.keys()].filter((i) => !known[i])
  // start from the closest known value along the grid
  const queue = [...f.keys()].filter((i) => known[i]), seen = Uint8Array.from(known)
  for (let h = 0; h < queue.length; h++) {
    const i = queue[h], r = Math.floor(i / m), c = i % m
    for (const [a, b] of [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]]) {
      const k = a * m + b
      if (a < 0 || b < 0 || a >= n || b >= m || seen[k]) continue
      seen[k] = 1; g[k] = g[i]; queue.push(k)
    }
  }
  for (let pass = 0; pass < 400; pass++)
    for (const i of near) {
      const r = Math.floor(i / m), c = i % m
      g[i] = (g[Math.max(0, r - 1) * m + c] + g[Math.min(n - 1, r + 1) * m + c] + g[r * m + Math.max(0, c - 1)] + g[r * m + Math.min(m - 1, c + 1)]) / 4
    }
  return { g, known }
}
const pack = (f, n, a, b, v) => {
  const q = new Uint16Array(f.length)
  for (let i = 0; i < f.length; i++) q[i] = Math.round((Math.min(v[1], Math.max(v[0], f[i])) - v[0]) / (v[1] - v[0]) * 65535)
  return { n, a, b, v, d: Buffer.from(q.buffer).toString('base64') }
}
export const SPEC = {
  skin: { n: [480, 81], b: [0.08, 1.08], v: [-0.35, 0.4] },
  front: { n: [77, 81], a: [0, 0.95], b: [0.08, 1.08], v: [0.8, 2.4], ax: [2, 1, 0], sign: 1, mir: true },
  back: { n: [77, 81], a: [0, 0.95], b: [0.08, 1.08], v: [-2.6, -1], ax: [2, 1, 0], sign: -1, mir: true },
  side: { n: [381, 109], a: [-2.5, 2.25], b: [0.08, 1.42], v: [0.35, 1], ax: [0, 1, 2], sign: 1, mir: false },
  top: { n: [381, 77], a: [-2.5, 2.25], b: [0, 0.95], v: [0.4, 1.45], ax: [0, 2, 1], sign: 1, mir: true }
}
export function measure(tris, ref) {
  const raw = {}, out = { tot: ref.tot, ns: ref.ns, rx: ref.rx, rz: ref.rz, nx: ref.nx, nz: ref.nz }
  for (const [k, s] of Object.entries(SPEC)) {
    const f = k === 'skin' ? skinMap(tris, ref, s.b, s.n[1], s.v[0], s.v[1]) : depthMap(tris, s.ax, s.sign, s.a, s.b, ...s.n, s.mir)
    for (let i = 0; i < f.length; i++) if (f[i] !== EMPTY && (f[i] < s.v[0] || f[i] > s.v[1])) f[i] = EMPTY
    const { g, known } = fill(f, ...s.n)
    raw[k] = { g, known }
    out[k] = pack(g, s.n, s.a || [0, ref.tot], s.b, s.v)
  }
  // lowest bodywork at each step round the outline
  const m = SPEC.skin.n[1]
  out.bot = Array.from({ length: ref.ns }, (_, i) => { let j = 0; while (j < m - 1 && !raw.skin.known[i * m + j]) j++; return +(0.08 + j / (m - 1)).toFixed(4) })
  return { tables: out, raw }
}
