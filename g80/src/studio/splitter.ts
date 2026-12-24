// Adapted from src/splitter.ts in G80 Studio. The shape is unchanged; it is returned as a part instead of being added to the car.
import * as T from 'three'
import { add, carbon, paint, V, batch } from './finishes'

// Measured stations in mm along one half of the bow. The deck and the
// recessed corner infill share the same boundary, including the small step.
const sections = [
  // half-width, leading edge, bumper seam, upper edge height, underside
  [0, 2410, 2356, 169, 109],
  [110, 2407, 2353, 169, 109],
  [230, 2394, 2345, 169, 109],
  [360, 2377, 2325, 169, 110],
  [466, 2356, 2301, 169, 111],
  [514, 2344, 2285, 169, 112],
  [555, 2331, 2262, 169, 113],
  [586, 2320, 2246, 175, 114],
  [602, 2314, 2239, 184, 115],
  [607, 2310, 2236, 188, 116],
  [613, 2303, 2234, 192, 120],
  [619, 2303, 2231, 196, 121],
  [635, 2301, 2223, 202, 121],
  [680, 2292, 2186, 209, 122],
  [728, 2278, 2136, 215, 124],
  [779, 2260, 2062, 222, 126],
  [822, 2242, 2029, 226, 128],
  [851, 2223, 2018, 229, 130],
  [874, 2199, 1996, 231, 132],
  [892, 2161, 1954, 232, 134],
  [901, 2115, 1915, 233, 135],
  [908, 2051, 1905, 232, 136],
  [913, 1987, 1903, 231, 137],
  [915, 1906, 1900, 230, 138],
]
function surface(rows: T.Vector3[][], uvFn: (v: T.Vector3, j: number) => number[]) {
  const p = [],
    uv = [],
    indices = [],
    stride = rows[0].length
  for (let i = 0; i < rows.length; i++)
    for (let j = 0; j < stride; j++) {
      const v = rows[i][j]
      p.push(v.x * 0.001, v.y * 0.001, -v.z * 0.001)
      uv.push(...uvFn(v, j))
      if (i && j) {
        const k = i * stride + j
        indices.push(k - stride - 1, k - stride, k, k - stride - 1, k, k - 1)
      }
    }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}
let top: T.Material = carbon(7),
  edge: T.Material = carbon(8)
const
  joint = paint(0x090a0c, 0.66)
function blade(side: T.Group) {
  const rows = sections.map(([x, f, b, y, h]) => {
    const a = Math.min(1, Math.max(0, (x - 602) / 47))
    const offset = f - b
    const v = (d: number, l: number) => new V(x, l, f - d)
    return [
      v(f - 1895, h),
      v(8, h),
      v(2, h + 0.3),
      v(0, h + 2),
      v(0, h + 9),
      v(1, h + 11),
      v(4, h + 12),
      v(offset * 0.13, h + 12.3),
      v(offset * 0.18, h + 11.3),
      v(offset * 0.27, h + 11),
      v(offset * 0.38, h + 11 + a * 2),
      v(offset * 0.55, h + 12 + a * 5),
      v(offset * 0.63, h + 14 + a * 8),
      v(offset * 0.71, h + 19 + a * 12),
      v(offset * 0.81, y - 15),
      v(offset * 0.93, y - 5),
      v(offset, y),
      v(offset + 7, y + 1),
      v(offset + 13, y - 1),
      v(offset + 21, y - 6),
      v(f - 1895, y - 12),
    ]
  })
  // The top runs rearward as it rises. Unroll the weave around the return
  // so its strands retain their width across the steep face.
  const uv = (v: T.Vector3) => [v.x * 0.001, (v.z - 0.94 * v.y) * 0.001]
  add(side, surface(rows, uv), top)
  // Narrow parting lines between the center extension and the two corner pieces.
  for (const i of [5, 10]) {
    const pts = rows[i].slice(2, -1).map((v) => new V(v.x, v.y, -v.z).multiplyScalar(0.001))
    add(side, new T.TubeGeometry(new T.CatmullRomCurve3(pts), 40, 0.0011, 6, false), joint)
  }
  const finSections = [
    // Long, pointed forward taper into the turned-up cheek at the wheel.
    [2189, 878, 139, 148],
    [2156, 892, 136, 151],
    [2109, 903, 136, 159],
    [2059, 910, 136, 179],
    [2019, 915, 136, 218],
    [1983, 918, 136, 256],
    [1962, 919, 136, 269],
    [1947, 919, 136, 270],
    [1921, 919, 136, 263],
    [1904, 918, 136, 253],
  ]
  const fins = finSections.map(([z, x, b, h]) => [
    new V(x - 39, b, z),
    new V(x - 4, b, z),
    new V(x, b + 3, z),
    new V(x - 1, b + 8, z),
    new V(x - 2, h - 4, z),
    new V(x - 3, h - 1, z),
    new V(x - 6, h, z),
    new V(x - 11, h - 1, z),
    new V(x - 14, h - 3, z),
    new V(x - 16, Math.min(b + 21, h - 5), z),
    new V(x - 19, Math.min(b + 16, h - 6), z),
    new V(x - 36, Math.min(b + 14, h - 7), z),
  ])
  add(
    side,
    surface(fins, (v) => [v.z * 0.001, (v.y + v.x * 0.3) * 0.001]),
    edge
  )
  const last = fins[fins.length - 1]
  add(
    side,
    surface([last, last.map((p) => new V(876, p.y, 1904))], (v) => [v.x * 0.001, v.y * 0.001]),
    edge
  )
  // A short raised diagonal gives the corner its triangular pocket.
  const ridge = [
    [622, 2291, 134],
    [676, 2272, 143],
    [754, 2238, 155],
    [805, 2196, 163],
    [844, 2145, 176],
    [866, 2072, 192],
    [882, 2006, 216],
  ]
  const slopes = ridge.map(([x, z, y], i) => {
    const a = i / (ridge.length - 1)
    return [
      new V(x - 16, y - 15 - 18 * a, z - 20),
      new V(x - 3, y - 2, z - 4),
      new V(x, y, z),
      new V(x + 3, y, z + 2),
      new V(x + 6, y - 3, z + 5),
      new V(x + 11, y - 12 - 62 * a, z + 12),
    ]
  })
  add(side, surface(slopes, uv), edge)
  batch(side)
}
export function splitter(material?: T.Material) {
  if (material) top = edge = material
  else [top, edge] = [carbon(7), carbon(8)]
  const lip = new T.Group()
  lip.name = 'Carbon front lip'
  const half = new T.Group()
  blade(half)
  const other = half.clone()
  other.scale.x = -1
  lip.add(half, other)
  return lip
}
