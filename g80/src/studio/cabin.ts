// The carbon roof and dash stitching from src/custom.ts in G80 Studio.
import * as T from 'three'
import { add, V, carbon, cylinder, batch, paint } from './finishes'
type V3 = T.Vector3
export function roof(car: T.Object3D) {
  const sections = [
    1.343, 1.384, 1.405, 1.419, 1.429, 1.437, 1.443, 1.447, 1.449, 1.449, 1.447, 1.444, 1.439, 1.431,
    1.42, 1.405, 1.387, 1.364, 1.337,
  ]
  const curve = new T.CatmullRomCurve3(sections.map((h, i) => new V(0, h, -0.28 + i * 0.09)))
  const geo = new T.PlaneGeometry(1, 1, 112, 144),
    p = geo.attributes.position,
    uv = geo.attributes.uv
  const panel = (u: number, t: number) => {
    const x = 0.549 * u,
      z = T.MathUtils.lerp(-0.285 + 0.065 * u * u, 1.254 - 0.082 * u * u, t)
    const h = curve.getPoint(Math.max(0, (z + 0.28) / 1.62)).y
    const crown = (0.11 + 0.014 * Math.pow(2 * t - 1, 2)) * x * x + 0.068 * x ** 4
    return new V(x, h - crown + 0.0035, z)
  }
  for (let i = 0; i < p.count; i++) {
    const { x, y, z } = panel(p.getX(i) * 2, 0.5 - p.getY(i))
    p.setXYZ(i, x, y, z)
    uv.setXY(i, x, z)
  }
  geo.computeVertexNormals()
  const fiber = carbon(10)
  fiber.clearcoatRoughness = 0.195
  fiber.clearcoat = 0.55
  fiber.color.set(0x48494b)
  const sheet = add(car, geo, fiber)
  sheet.name = 'One-piece CFRP roof'
  const channels = new T.Group()
  const gasket = paint(0x111215, 0.51)
  for (const side of [-1, 1]) {
    const points = Array.from({ length: 81 }, (_, i) => panel(side, i / 80))
    for (const point of points) point.y -= 0.002
    add(channels, new T.TubeGeometry(new T.CatmullRomCurve3(points), 96, 0.0095, 12, false), gasket)
  }
  for (const end of [0, 1]) {
    const points = Array.from({ length: 61 }, (_, i) => panel(i / 30 - 1, end))
    for (const point of points) point.y -= 0.006
    add(channels, new T.TubeGeometry(new T.CatmullRomCurve3(points), 72, 0.008, 12, false), gasket)
  }
  batch(channels)
  car.add(channels)
}
export function cabin(car: T.Object3D) {
  const g = new T.Group()
  car.add(g)
  const stitch = paint(0xcb6151, 0.69)
  const seam = paint(0x151518, 0.61)
  function row(points: number[][], up: V3, target = g) {
    const curve = new T.CatmullRomCurve3(points.map((p) => new V(...p)))
    const steps = Math.ceil(curve.getLength() / 0.006)
    add(target, new T.TubeGeometry(curve, steps, 0.0011, 6, false), seam)
    for (let i = 0; i < steps; i++) {
      const dir = curve.getTangentAt((i + 0.5) / steps)
      for (const s of [-1, 1]) {
        const p = curve.getPointAt((i + 0.5) / steps).addScaledVector(up, 0.0033 * s)
        cylinder(target, 0.00057, 0.0039, stitch, p, dir, 5)
      }
    }
  }
  row(
    [
      [0.185, 0.903, -0.502],
      [0.241, 0.902, -0.51],
      [0.36, 0.902, -0.523],
      [0.47, 0.902, -0.539],
      [0.56, 0.902, -0.555],
    ],
    new V(0, 1, -0.32)
  )
  row(
    [
      [-0.59, 0.919, -0.553],
      [-0.56, 0.957, -0.569],
      [-0.517, 0.982, -0.557],
      [-0.46, 0.996, -0.548],
      [-0.374, 1, -0.55],
      [-0.287, 0.993, -0.551],
      [-0.239, 0.96, -0.573],
    ],
    new V(0, 1, 0)
  )
  batch(g)
}
