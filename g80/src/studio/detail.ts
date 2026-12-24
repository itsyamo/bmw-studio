// From src/detail.ts in G80 Studio: panel gaps, upholstery stitching and engine bay details. Changed here: the seals are smoothed,
// and the wiring beside the suspension towers runs further out, to leave room for the factory filter boxes.
import * as T from 'three'
import {
  add,
  batch,
  paint,
  V,
  steel,
  ring,
  cylinder,
  rubber,
  decal,
  darkSteel,
  blackGlass,
} from './finishes'
import seams from './seams.json'

// The seams were traced along the edges of the car's triangles and zigzag by a millimetre or two
function smooth(line: number[][]) {
  let a = line.map((p) => p.slice())
  for (let k = 0; k < 6; k++)
    a = a.map((p, i) => {
      if (!i || i === a.length - 1) return p
      const l = a[i - 1], r = a[i + 1]
      const u = p.map((v, c) => v - l[c]), w = r.map((v, c) => v - p[c])
      const cos = (u[0] * w[0] + u[1] * w[1] + u[2] * w[2]) / (Math.hypot(...u) * Math.hypot(...w) || 1)
      return cos < 0.7 ? p : p.map((v, c) => v * 0.5 + (l[c] + r[c]) * 0.25)
    })
  // the seam across the nose meets its mirror image in the middle
  for (const p of [a[0], a[a.length - 1]]) if (Math.abs(p[0]) < 12) p[0] = 0
  return a
}
function gasket(car: T.Object3D) {
  const gasket = paint(0x17191b, 0.78)
  for (const s of [1, -1]) {
    for (const [id, lines] of Object.entries(seams)) {
      const panel = car.getObjectByName(s < 0 ? id.replace('L', 'R') : id)!
      for (const data of lines) {
        const points = smooth(data).map(([x, y, z]) =>
          panel.worldToLocal(new V(s * x, y, z).multiplyScalar(0.001))
        )
        const path = new T.CatmullRomCurve3(points)
        const mesh = add(panel, new T.TubeGeometry(path, points.length, 0.00165, 6, false), gasket)
        mesh.name = 'Panel seal'
      }
    }
  }
}
function upholstery(car: T.Object3D) {
  const stitch = paint(0xd85c55, 0.56)
  const dark = paint(0x6e1a1d, 0.77)
  const ray = new T.Raycaster()
  function run(
    panel: T.Object3D,
    start: T.Vector3,
    vector: T.Vector3,
    dir: T.Vector3,
    across: T.Vector3,
    names: string[]
  ) {
    const target = new T.Group()
    const targets: T.Mesh[] = []
    panel.traverse((o) => {
      if (o instanceof T.Mesh && names.includes(o.material.name)) targets.push(o)
    })
    const count = Math.floor(vector.length() / 0.006)
    let last: T.Vector3 | undefined
    for (let i = 0; i <= count; i++) {
      ray.set(start.clone().addScaledVector(vector, i / count), dir)
      const hit = ray.intersectObjects(targets, false)[0]
      if (!hit) {
        last = undefined
        continue
      }
      const p = panel.worldToLocal(hit.point).addScaledVector(dir, -0.0007)
      if (last && p.distanceTo(last) < 0.012) {
        const tangent = p.clone().sub(last)
        const center = p.clone().lerp(last, 0.5)
        const d = tangent.length()
        cylinder(target, 0.0007, d, dark, center, tangent, 5)
        for (const sign of [-1, 1]) {
          const q = center.clone().addScaledVector(across, 0.003 * sign)
          cylinder(target, 0.00062, d * 0.67, stitch, q, tangent, 6)
        }
      }
      last = p
    }
    batch(target)
    panel.add(target)
  }
  for (const s of [-1, 1]) {
    for (const rear of [false, true]) {
      const panel = car.getObjectByName((rear ? 'R' : 'F') + (s < 0 ? 'L' : 'R'))!
      run(
        panel,
        new V(0, 0.906, rear ? 0.38 : -0.52),
        new V(0, 0, rear ? 0.65 : 0.72),
        new V(s, 0, 0),
        new V(0, 1, 0),
        ['Satin', 'T79', 'RedTrim']
      )
    }
    for (const x of [0.254, 0.503]) {
      run(
        car.getObjectByName('Body')!,
        new V(x * s, 0.695, -0.3),
        new V(0, 0, 0.423),
        new V(0, -1, 0),
        new V(1, 0, 0),
        ['Seat']
      )
    }
  }
}
function bay(car: T.Object3D) {
  const block = new T.Group()
  car.add(block)
  const matte = paint(0x1a1b1d, 0.65)
  const graphite = paint(0x36373a, 0.52)
  const up = new V(0, 1, 0)
  const lettering = decal(1024, 176, (c) => {
    c.fillStyle = '#d9d9d7'
    c.font = 'bold 129px Arial'
    c.textAlign = 'center'
    c.fillText('BMW M Power', 512, 136, 972)
  })
  const coverFace = new T.PlaneGeometry(0.199, 0.035, 48, 1)
  const coords = coverFace.attributes.position
  // Conform the badge to the crown of the molded engine cover.
  const curve = new T.CatmullRomCurve3(
    [
      [1.506, 0.892],
      [1.53, 0.889],
      [1.555, 0.885],
      [1.58, 0.881],
      [1.605, 0.8765],
      [1.63, 0.872],
      [1.655, 0.867],
      [1.68, 0.862],
      [1.705, 0.857],
    ].map(([z, y]) => new V(0, y, -z))
  )
  for (let i = 0; i < coords.count; i++) {
    const p = curve.getPoint(T.MathUtils.clamp(0.5 - coords.getX(i) / 0.199, 0, 1))
    coords.setXYZ(i, coords.getY(i), p.y + 0.0012, p.z)
  }
  coverFace.computeVertexNormals()
  add(
    car,
    coverFace,
    new T.MeshStandardMaterial({ map: lettering, alphaTest: 0.4, side: T.DoubleSide, roughness: 0.52 })
  )
  function line(points: number[][], r: number, material = matte) {
    const path = new T.CatmullRomCurve3(points.map((p) => new V(...p)))
    add(block, new T.TubeGeometry(path, 40, r, 10, false), material)
    return path
  }
  for (const s of [1, -1]) {
    // Heat-shielded harnesses and service lines around the suspension towers.
    const loom = line(
      [
        [s * 0.592, 0.837, -1.218],
        [s * 0.61, 0.821, -1.36],
        [s * 0.64, 0.79, -1.5],
        [s * 0.64, 0.762, -1.68],
        [s * 0.632, 0.75, -1.77],
        [s * 0.62, 0.74, -1.88],
      ],
      0.009
    )
    for (let i = 1; i < 74; i++) {
      const t = i / 74
      ring(block, 0.0087, 0.0015, rubber, loom.getPointAt(t), loom.getTangentAt(t), 10)
    }
    line(
      [
        [s * 0.618, 0.818, -1.26],
        [s * 0.638, 0.802, -1.401],
        [s * 0.656, 0.781, -1.57],
        [s * 0.652, 0.756, -1.7],
        [s * 0.645, 0.748, -1.79],
      ],
      0.004,
      graphite
    )
    const strut = new V(0.532 * s, 0.846, -1.409)
    cylinder(block, 0.049, 0.014, matte, strut, up)
    ring(block, 0.039, 0.003, graphite, strut.clone().addScaledVector(up, 0.008), up, 42)
    cylinder(block, 0.018, 0.017, rubber, strut.clone().addScaledVector(up, 0.005), up)
    for (let j = 0; j < 5; j++) {
      const a = j * Math.PI * 0.4
      const p = strut.clone().add(new V(0.062 * Math.cos(a), 0.007, 0.057 * Math.sin(a)))
      cylinder(block, 0.012, 0.005, darkSteel, p, up, 20)
      cylinder(block, 0.008, 0.007, steel, p.addScaledVector(up, 0.004), up, 6)
    }
    for (const [x, y, z] of [
      [0.47, 0.847, -1.412],
      [0.516, 0.842, -1.47],
      [0.092, 0.772, -1.86],
      [0.353, 0.742, -1.913],
      [0.458, 0.748, -1.884],
    ]) {
      const p = new V(x * s, y, z)
      cylinder(block, 0.012, 0.004, darkSteel, p, up, 20)
      cylinder(block, 0.008, 0.008, steel, p.addScaledVector(up, 0.005), up, 6)
    }
  }
  // Recessed plumbing behind the intake, under the original triangulated braces.
  line(
    [
      [-0.46, 0.693, -1.65],
      [-0.44, 0.738, -1.517],
      [-0.399, 0.762, -1.452],
      [-0.246, 0.765, -1.507],
    ],
    0.024
  )
  line(
    [
      [-0.496, 0.677, -1.737],
      [-0.487, 0.719, -1.602],
      [-0.47, 0.76, -1.463],
      [-0.44, 0.789, -1.33],
    ],
    0.012,
    graphite
  )
  line(
    [
      [-0.354, 0.742, -1.584],
      [-0.316, 0.738, -1.646],
      [-0.26, 0.741, -1.691],
      [-0.226, 0.762, -1.608],
    ],
    0.013,
    darkSteel
  )
  line(
    [
      [0.453, 0.685, -1.646],
      [0.516, 0.705, -1.605],
      [0.513, 0.747, -1.494],
      [0.477, 0.781, -1.432],
    ],
    0.017
  )
  const tank = new V(-0.374, 0.762, -1.389)
  cylinder(block, 0.062, 0.105, matte, tank, up)
  cylinder(block, 0.039, 0.032, rubber, tank.clone().addScaledVector(up, 0.057), up, 18)
  ring(block, 0.036, 0.002, blackGlass, tank.clone().addScaledVector(up, 0.074), up)
  batch(block)
}
export function detail(car: T.Object3D) {
  car.updateMatrixWorld(true)
  gasket(car)
  upholstery(car)
  bay(car)
}
