// Adapted from src/front.ts in G80 Studio. Every measurement, curve and position is Studio's own.
// Studio builds the grille, corner ducts, intake and radiators in one go. Here each one is its own function,
// so the parts list can fit them separately, and takes its finish as an argument.
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import {
  add,
  V,
  blackGlass,
  paint,
  steel,
  rubber,
  voidBlack,
  carbon,
  ring,
  cylinder,
  decal,
  batch,
  noiseMap,
} from './finishes'

const twill = carbon(7.3)
twill.clearcoat = 0.36
twill.clearcoatRoughness = 0.25
// what the moldings below are made of; set by each exported builder
let finish: T.Material = twill
const barrel = paint(0x111317, 0.56, 0.38)
const clamp = paint(0xa5a5a7, 0.34, 0.86)
const lens = paint(0x192536, 0.16, 0.49)
const front = new V(0, 0, -1)
const sleeve = paint(0x151417, 0.61)
export const studioCarbon = twill
const finMap = noiseMap(256, (x, y) => (y % 8 < 2 ? 88 : x % 40 < 3 ? 61 : 18))
finMap.repeat.set(3, 5)
const fins = new T.MeshStandardMaterial({
  color: 0x383b42,
  roughness: 0.64,
  metalness: 0.38,
  map: finMap,
  bumpMap: finMap,
  bumpScale: 0.0008,
})
// Cross sections of the painted bumper, in millimeters. Each entry describes
// height, centerline setback, and additional curvature toward the fender.
const sweep = [
  [205, 2318, 0.00032],
  [245, 2322, 0.00035],
  [320, 2333, 0.00034],
  [420, 2348, 0.00033],
  [535, 2357, 0.00034],
  [603, 2357, 0.00037],
  [653, 2345, 0.00037],
  [678, 2326, 0.00031],
]
export function skin(x: number, y: number) {
  const i = Math.max(
    1,
    sweep.findIndex((s) => s[0] >= y)
  )
  const a = sweep[i - 1],
    b = sweep[i]
  const k = T.MathUtils.clamp((y - a[0]) / (b[0] - a[0]), 0, 1)
  return T.MathUtils.lerp(a[1], b[1], k) - T.MathUtils.lerp(a[2], b[2], k) * x * x
}
export function sideSkin(x: number, y: number) {
  return 2427 - 0.35 * x + 0.1 * (y - 300) - 0.0006 * Math.max(0, x - 490) ** 2
}
type Path = number[][]
// Sweep a rounded profile down a curved opening, including the inner return
// and the back wall. The weave follows the face through each corner.
export function molding(
  group: T.Group,
  anchors: Path,
  width: number,
  depth: number,
  offset = 0,
  closed = false,
  face = skin,
  material = finish
) {
  const vs = anchors.map(([x, y]) => new T.Vector2(x, y))
  const length = vs.length
  const curve = new T.CurvePath<T.Vector2>()
  let previous: T.Vector2 | undefined, first: T.Vector2 | undefined
  for (let i = 0; i < length; i++) {
    const p = vs[i],
      prev = vs[(i + length - 1) % length],
      next = vs[(i + 1) % length]
    const radius =
      !closed && (i === 0 || i === length - 1)
        ? 0
        : Math.min(anchors[i][2] ?? 6, prev.distanceTo(p) * 0.48, next.distanceTo(p) * 0.48)
    const start = p.clone().lerp(prev, radius / prev.distanceTo(p))
    const end = p.clone().lerp(next, radius / next.distanceTo(p))
    if (!first) first = start
    if (previous) curve.add(new T.LineCurve(previous, start))
    if (radius > 0) curve.add(new T.QuadraticBezierCurve(start, p, end))
    previous = end
  }
  if (closed) curve.add(new T.LineCurve(previous!, first!))
  const samples = curve.getPoints(9)
  const pts = [samples[0]]
  for (let j = 1; j < samples.length; j++) {
    const a = samples[j - 1],
      b = samples[j],
      count = Math.max(1, Math.ceil(a.distanceTo(b) / 8))
    if (a.distanceTo(b) < 0.001) continue
    for (let l = 1; l <= count; l++) pts.push(a.clone().lerp(b, l / count))
  }
  const w = width / 2,
    r = Math.min(2.2, w * 0.44)
  const profile = [
    [-w, depth],
    [-w, depth - 3],
    [-w, r * 2],
    [-w, r],
    [-w + 0.28 * r, 0.28 * r],
    [-w + r, 0],
    [0, -0.18],
    [w - r, 0],
    [w - 0.28 * r, 0.28 * r],
    [w, r],
    [w, r * 2],
    [w, depth - 3],
    [w, depth],
  ]
  const vertices = [],
    uv = [],
    indexes = [],
    stride = profile.length
  let dist = 0
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i]
    if (i) dist += pts[i - 1].distanceTo(p)
    const tangent = pts[Math.min(i + 1, pts.length - 1)]
      .clone()
      .sub(pts[Math.max(0, i - 1)])
      .normalize()
    for (let j = 0; j < stride; j++) {
      const [u, d] = profile[j],
        x = p.x - tangent.y * u,
        y = p.y + tangent.x * u
      const z = face(x, y) + offset - d
      vertices.push(x * 0.001, y * 0.001, -z * 0.001)
      uv.push(dist * 0.001, (u + Math.sign(u) * d) * 0.001)
      if (i && j) {
        const a = i * stride + j
        indexes.push(a - stride - 1, a - stride, a, a - stride - 1, a, a - 1)
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(indexes)
  geo.computeVertexNormals()
  add(group, geo, material)
}
// parking sensor in the outer end of the shelf
export function mount(group: T.Group, material = finish) {
  const normal = new V(0.19, -0.06, -1).normalize()
  const place = new V(0.298, 0.405, -(skin(298, 405) - 3) * 0.001)
  cylinder(group, 0.021, 0.008, blackGlass, place, normal)
  for (const [r, d, wire] of [
    [0.019, 0.004, 0.00155],
    [0.014, 0.006, 0.0012],
  ])
    ring(group, r, wire, material, place.clone().addScaledVector(normal, d), normal)
  cylinder(group, 0.0125, 0.009, barrel, place.clone().addScaledVector(normal, 0.003), normal)
}
export const FRAME = [
  [26, 534, 21],
  [25, 425, 12],
  [28, 289, 21],
  [32, 249, 13],
  [51, 228, 13],
  [208, 229, 22],
  [232, 242, 11],
  [287, 310, 12],
  [331, 388, 23],
  [348, 465, 30],
  [348, 515, 20],
  [333, 570, 16],
  [302, 641, 12],
  [283, 661, 12],
  [96, 665, 14],
  [66, 650, 20],
  [34, 604, 19],
]
function kidney(group: T.Group) {
  molding(
    group,
    FRAME,
    14,
    116,
    -5,
    true
  )
  // The top and bottom webs both fork outwards, only on the outboard side.
  molding(
    group,
    [
      [22, 563],
      [264, 563, 14],
      [293, 647],
    ],
    11,
    72,
    -5
  )
  molding(
    group,
    [
      [22, 550],
      [267, 550, 10],
      [338, 481],
    ],
    10,
    78,
    -5
  )
  molding(
    group,
    [
      [22, 556],
      [266, 556],
    ],
    10,
    68,
    -11
  )
  molding(
    group,
    [
      [25, 309],
      [158, 309, 13],
      [195, 391],
    ],
    10,
    77,
    -7
  )
  molding(
    group,
    [
      [25, 296],
      [157, 296, 12],
      [221, 234],
    ],
    10,
    73,
    -7
  )
  molding(
    group,
    [
      [25, 302],
      [158, 302],
    ],
    8,
    79,
    -12
  )
  // Width follows the side of the actual opening, with a deep top shelf.
  const spine = new RoundedBoxGeometry(0.318, 0.082, 0.105, 4, 0.0042)
  const p = spine.attributes.position,
    uv = spine.attributes.uv
  for (let i = 0; i < p.count; i++) {
    const h = p.getY(i) + 0.424
    const x = 0.024 + (p.getX(i) + 0.159) * (1 + (h - 0.465) * 0.43)
    const z = skin(x * 1000, h * 1000) / 1000 - 0.0525 + p.getZ(i) - 0.003
    p.setXYZ(i, x, h, -z)
    uv.setXY(i, x, h - z * 0.77)
  }
  // The geometry's depth axis is inverted, so reverse the face winding.
  for (const attr of [p, uv])
    for (let i = 0; i < attr.count; i += 3) {
      for (let j = 0; j < attr.itemSize; j++) {
        const a = attr.getComponent(i, j)
        attr.setComponent(i, j, attr.getComponent(i + 1, j))
        attr.setComponent(i + 1, j, a)
      }
    }
  spine.computeVertexNormals()
  add(group, spine, finish)
  mount(group)
}
export const DUCT = [
  [264, 202, 10],
  [520, 203, 40],
  [597, 228, 15],
  [661, 271, 20],
  [600, 386, 10],
  [365, 374, 10],
]
// Corner cooling ducts extend from the bumper opening to the coolers.
function duct(group: T.Group) {
  molding(
    group,
    DUCT,
    16,
    181,
    -14,
    true,
    sideSkin
  )
  molding(
    group,
    [
      [401, 203],
      [515, 386],
    ],
    10,
    145,
    -17,
    false,
    sideSkin
  )
  backing(group)
}
// the cooler face and the dark space behind it
export function backing(group: T.Group) {
  add(group, new T.BoxGeometry(0.4, 0.238, 0.025), fins, 0.474, 0.293, -2.054).rotation.y = 0.29
  add(group, new T.BoxGeometry(0.277, 0.247, 0.023), voidBlack, 0.64, 0.305, -2.014)
}
function filters(group: T.Group, side: number, tubeColor: number, filterColor: number) {
  const axis = new V(-1, 0.07, -0.295).normalize()
  const pos = new V(0.183, 0.609, -2.193)
  const cone = new T.Group()
  cone.name = 'Front intake filter'
  cone.position.copy(pos)
  cone.quaternion.setFromUnitVectors(new V(0, 1, 0), axis)
  group.add(cone)
  const count = 54,
    vertices = [],
    colors = [],
    idx = []
  const rings = [-0.066, -0.063, -0.051, -0.033, 0, 0.035, 0.052, 0.063, 0.066]
  for (let i = 0; i <= count * 2; i++) {
    const theta = (i * Math.PI) / count
    for (let j = 0; j < rings.length; j++) {
      const y = rings[j],
        r = 0.061 - y * 0.121 - (i % 2 ? 0.0042 : 0)
      vertices.push(r * Math.cos(theta), y, r * Math.sin(theta))
      const v = (i % 2 ? 0.085 : 1) * (0.97 - 0.6 * Math.pow(Math.abs(y) / 0.068, 6))
      colors.push(v, v, v)
      const m = rings.length,
        k = i * m + j
      if (i && j) idx.push(k - m - 1, k - m, k - 1, k - 1, k - m, k)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  add(
    cone,
    geo,
    new T.MeshStandardMaterial({
      color: filterColor,
      emissive: filterColor === RED ? 0x220208 : new T.Color(filterColor).multiplyScalar(0.09),
      roughness: 0.89,
      vertexColors: true,
      side: T.DoubleSide,
    })
  )
  const up = new V(0, 1, 0)
  cylinder(cone, 0.07, 0.014, sleeve, new V(0, -0.07, 0), up)
  cylinder(cone, 0.047, 0.046, sleeve, new V(0, -0.093, 0), up)
  cylinder(cone, 0.049, 0.01, clamp, new V(0, -0.104, 0), up)
  for (const r of [0.055, 0.039]) ring(cone, r, 0.003, rubber, new V(0, 0.071, 0), up)
  add(cone, new T.CylinderGeometry(0.056, 0.056, 0.015, 80, 1, true), rubber, 0, 0.069)
  cylinder(cone, 0.046, 0.004, paint(filterColor === RED ? 0x24040c : new T.Color(filterColor).multiplyScalar(0.11).getHex(), 0.87), new V(0, 0.053, 0), up)
  const cap = add(cone, new T.RingGeometry(0.037, 0.056, 80), rubber, 0, 0.0765)
  cap.rotation.x = -Math.PI / 2
  // The left-hand opening in the front view feeds a short elbow. The
  // other path runs beneath the V brace across the radiator before bending
  // back on the exhaust side. Both originate on the outer filter flanges.
  const path =
    side > 0
      ? [
          [0.343, 0.594, -2.156],
          [0.394, 0.564, -2.088],
          [0.414, 0.557, -1.987],
          [0.432, 0.632, -1.893],
          [0.434, 0.693, -1.815],
          [0.419, 0.726, -1.726],
          [0.389, 0.746, -1.654],
          [0.357, 0.715, -1.568],
          [0.352, 0.646, -1.516],
          [0.343, 0.58, -1.48],
        ]
      : [
          [0.341, 0.591, -2.155],
          [0.39, 0.566, -2.1],
          [0.407, 0.566, -1.984],
          [0.415, 0.622, -1.912],
          [0.395, 0.673, -1.834],
          [0.333, 0.694, -1.795],
          [0.209, 0.697, -1.795],
          [0.055, 0.695, -1.797],
          [-0.119, 0.695, -1.795],
          [-0.205, 0.697, -1.789],
          [-0.265, 0.686, -1.753],
          [-0.291, 0.634, -1.697],
          [-0.288, 0.569, -1.633],
        ]
  const pipe = new T.CatmullRomCurve3([
    pos.clone().addScaledVector(axis, -0.108),
    ...path.map((p) => new V(...p)),
  ])
  const white = new T.MeshStandardMaterial({ color: tubeColor, roughness: 0.55, metalness: 0.01 })
  const tube = add(group, new T.TubeGeometry(pipe, 164, 0.045, 44, false), white)
  tube.name = side > 0 ? 'Passenger intake elbow' : 'Driver intake crossover'
  for (const t of side > 0 ? [0.793, 0.966] : [0.46, 0.963]) {
    const v = pipe.getTangentAt(t),
      p = pipe.getPointAt(t)
    cylinder(group, 0.046, 0.036, rubber, p, v)
    for (const d of [-0.011, 0.011]) {
      cylinder(group, 0.047, 0.007, clamp, p.clone().addScaledVector(v, d), v)
    }
  }
}
function emblem() {
  const map = decal(640, 200, (ctx) => {
    ctx.fillStyle = '#0c0f13'
    ctx.fillRect(0, 0, 640, 200)
    ctx.transform(1, 0, -0.43, 1, 88, 0)
    for (const [i, c] of ['#58b9ff', '#264497', '#ee192e'].entries()) {
      ctx.fillStyle = c
      ctx.fillRect(8 + i * 51, 14, 49, 172)
    }
    ctx.fillStyle = '#eee'
    ctx.font = 'italic 900 228px Arial'
    ctx.fillText('M3', 165, 182, 370)
  })
  return new T.MeshStandardMaterial({ map, roughness: 0.21, metalness: 0.4 })
}
// both sides of a part that is drawn for the car's right
function pair(name: string, build: (group: T.Group, side: number) => void) {
  const part = new T.Group()
  part.name = name
  for (const side of [-1, 1]) {
    const group = new T.Group()
    build(group, side)
    group.scale.x = side
    part.add(group)
  }
  return part
}
// Studio's grille: both kidneys, the M3 badge and the camera. `line` adds the red pinstripe of the Redline and CS versions.
export function grille(material: T.Material = twill, line?: T.Material) {
  finish = material
  const part = pair('Carbon grille', (group) => {
    kidney(group)
    if (line) stripe(group, line)
    batch(group)
  })
  trim(part)
  return part
}
export function trim(part: T.Group) {
  const badge = add(part, new T.PlaneGeometry(0.067, 0.02), emblem(), -0.203, 0.557, -2.343)
  badge.rotation.y = Math.PI + 0.14
  camera(part)
}
export function camera(part: T.Object3D) {
  cylinder(part, 0.01, 0.006, rubber, new V(0, 0.551, -2.375), front)
  cylinder(part, 0.0066, 0.006, lens, new V(0, 0.551, -2.38), front)
}
export function ducts(material: T.Material = twill) {
  finish = material
  return pair('Corner ducts', (group) => {
    duct(group)
    batch(group)
  })
}
export const WHITE = 0xe0ded3
export const RED = 0x820e24
export function intake(tube = WHITE, filter = RED) {
  return pair('Front mount intake', (group, side) => filters(group, side, tube, filter))
}
export function cooling() {
  const part = new T.Group()
  part.name = 'Cooling assembly'
  add(part, new RoundedBoxGeometry(0.708, 0.486, 0.051, 2, 0.009), fins, 0, 0.438, -2.094)
  add(part, new RoundedBoxGeometry(0.034, 0.46, 0.05, 2, 0.004), barrel, 0, 0.441, -2.148)
  add(part, new RoundedBoxGeometry(0.688, 0.073, 0.08, 2, 0.007), rubber, 0, 0.419, -2.196)
  return part
}
// a fine line just inside the front edge of the frame, following the same curve
function stripe(group: T.Group, material: T.Material) {
  const last = finish
  finish = material
  const [cx, cy] = [190, 447]
  molding(
    group,
    FRAME.map(([x, y, r]) => [x + (cx - x) * 0.05, y + (cy - y) * 0.036, r]),
    3.2,
    6,
    -4.2,
    true
  )
  finish = last
}
