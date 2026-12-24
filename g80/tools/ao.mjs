// Vertex ambient occlusion. The same sampling as tools/bake.py in G80 Studio, with a small bounding volume tree instead of Blender.
const RAYS = Array.from({ length: 40 }, (_, i) => { const r = Math.sqrt((i + 0.5) / 40), a = i * 2.399963; return [r * Math.cos(a), r * Math.sin(a), Math.sqrt(1 - r * r)] })

export function tree(tris) {
  const n = tris.length / 9, order = new Uint32Array(n), cen = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) { order[i] = i; for (let c = 0; c < 3; c++) cen[i * 3 + c] = (tris[i * 9 + c] + tris[i * 9 + 3 + c] + tris[i * 9 + 6 + c]) / 3 }
  const box = [], node = [] // node: [left or first triangle, count]
  const build = (a, b) => {
    const id = node.length, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], cl = [1e9, 1e9, 1e9], ch = [-1e9, -1e9, -1e9]
    node.push(null)
    for (let k = a; k < b; k++) for (let c = 0; c < 3; c++) {
      for (let v = 0; v < 3; v++) { const q = tris[order[k] * 9 + v * 3 + c]; if (q < lo[c]) lo[c] = q; if (q > hi[c]) hi[c] = q }
      const m = cen[order[k] * 3 + c]; if (m < cl[c]) cl[c] = m; if (m > ch[c]) ch[c] = m
    }
    box[id] = [...lo, ...hi]
    const d = ch.map((h, c) => h - cl[c]), ax = d.indexOf(Math.max(...d))
    if (b - a <= 6 || d[ax] < 1e-9) { node[id] = [a, b - a]; return id }
    const mid = (cl[ax] + ch[ax]) / 2
    let i = a, j = b - 1
    while (i <= j) { if (cen[order[i] * 3 + ax] < mid) i++; else { const t = order[i]; order[i] = order[j]; order[j--] = t } }
    if (i === a || i === b) { order.subarray(a, b).sort((p, q) => cen[p * 3 + ax] - cen[q * 3 + ax]); i = (a + b) >> 1 }
    build(a, i)
    node[id] = [build(i, b), 0] // the left child always follows its parent
    return id
  }
  build(0, n)
  const T = new Float32Array(n * 9), B = new Float32Array(node.length * 6), N = new Int32Array(node.length * 2)
  for (let i = 0; i < n; i++) T.set(tris.subarray(order[i] * 9, order[i] * 9 + 9), i * 9)
  box.forEach((b, i) => B.set(b, i * 6)); node.forEach((b, i) => N.set(b, i * 2))
  return { T, B, N }
}
export function cast({ T, B, N }, ox, oy, oz, dx, dy, dz, far) {
  const ix = 1 / dx, iy = 1 / dy, iz = 1 / dz, stack = cast.stack
  let top = 0, best = far
  stack[top++] = 0
  while (top) {
    const id = stack[--top], b = id * 6
    let a0 = (B[b] - ox) * ix, a1 = (B[b + 3] - ox) * ix, lo = Math.min(a0, a1), hi = Math.max(a0, a1)
    a0 = (B[b + 1] - oy) * iy; a1 = (B[b + 4] - oy) * iy; lo = Math.max(lo, Math.min(a0, a1)); hi = Math.min(hi, Math.max(a0, a1))
    a0 = (B[b + 2] - oz) * iz; a1 = (B[b + 5] - oz) * iz; lo = Math.max(lo, Math.min(a0, a1)); hi = Math.min(hi, Math.max(a0, a1))
    if (!(hi >= Math.max(lo, 0)) || lo > best) continue
    const c = N[id * 2 + 1]
    if (!c) { stack[top++] = N[id * 2]; stack[top++] = id + 1; continue }
    for (let t = N[id * 2] * 9, e = t + c * 9; t < e; t += 9) {
      const ax = T[t], ay = T[t + 1], az = T[t + 2], ex = T[t + 3] - ax, ey = T[t + 4] - ay, ez = T[t + 5] - az, fx = T[t + 6] - ax, fy = T[t + 7] - ay, fz = T[t + 8] - az
      const px = dy * fz - dz * fy, py = dz * fx - dx * fz, pz = dx * fy - dy * fx, det = ex * px + ey * py + ez * pz
      if (Math.abs(det) < 1e-14) continue
      const sx = ox - ax, sy = oy - ay, sz = oz - az, u = (sx * px + sy * py + sz * pz) / det
      if (u < 0 || u > 1) continue
      const qx = sy * ez - sz * ey, qy = sz * ex - sx * ez, qz = sx * ey - sy * ex, v = (dx * qx + dy * qy + dz * qz) / det
      if (v < 0 || u + v > 1) continue
      const d = (fx * qx + fy * qy + fz * qz) / det
      if (d > 0 && d < best) best = d
    }
  }
  return best
}
cast.stack = new Int32Array(256)
// p, n: metres and unit normal. Distances match Studio's bake, which ran in the source model's own units.
export function occlusion(bvh, p, n, unit) {
  const a = Math.abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]
  let t = [a[1] * n[2] - a[2] * n[1], a[2] * n[0] - a[0] * n[2], a[0] * n[1] - a[1] * n[0]]
  const l = Math.hypot(...t); t = t.map((v) => v / l)
  const b = [n[1] * t[2] - n[2] * t[1], n[2] * t[0] - n[0] * t[2], n[0] * t[1] - n[1] * t[0]], far = 0.95 * unit
  let occ = 0
  for (const [x, y, z] of RAYS) {
    const d = cast(bvh, p[0] + n[0] * 0.009 * unit, p[1] + n[1] * 0.009 * unit, p[2] + n[2] * 0.009 * unit, t[0] * x + b[0] * y + n[0] * z, t[1] * x + b[1] * y + n[1] * z, t[2] * x + b[2] * y + n[2] * z, far)
    if (d < far) occ += 1 / (1 + (d / unit) * 3)
  }
  return Math.max(0.14, (1 - occ / 40) ** 1.8)
}
