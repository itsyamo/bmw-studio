// Unchanged from src/finishes.ts in G80 Studio.
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
export const V = T.Vector3
export function add(
  g: T.Object3D,
  geo: T.BufferGeometry,
  mat: T.Material | T.Material[],
  x = 0,
  y = 0,
  z = 0
) {
  const m = new T.Mesh(geo, mat)
  m.position.set(x, y, z)
  g.add(m)
  return m
}
export function paint(color: number, roughness: number, metalness = 0) {
  return new T.MeshStandardMaterial({ color, roughness, metalness })
}
export const rubber = paint(0x101013, 0.61)
export const voidBlack = paint(0x030407, 0.96)
export const darkSteel = paint(0x303235, 0.37, 0.73)
export const steel = paint(0xb3b4b7, 0.27, 0.91)
export const blackGlass = new T.MeshPhysicalMaterial({
  color: 0x090a0e,
  roughness: 0.2,
  metalness: 0.36,
  clearcoat: 0.9,
  clearcoatRoughness: 0.12,
})
export function decal(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d')!)
  const map = new T.CanvasTexture(c)
  map.anisotropy = 8
  map.colorSpace = T.SRGBColorSpace
  return map
}
export function noiseMap(n: number, f: (x: number, y: number) => number) {
  const data = new Uint8Array(n * n * 4)
  for (let y = 0, i = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const v = Math.max(0, Math.min(255, Math.round(f(x, y))))
      data[i++] = v
      data[i++] = v
      data[i++] = v
      data[i++] = 255
    }
  const t = new T.DataTexture(data, n, n)
  t.generateMipmaps = true
  t.anisotropy = 8
  t.magFilter = T.LinearFilter
  t.minFilter = T.LinearMipmapLinearFilter
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.needsUpdate = true
  return t
}
let seed = 123
const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
const tau = Math.PI * 2
// Each tow passes over two bundles and under two. A small highlight along
// each bundle breaks up the clear coat in close-ups.
const twill = noiseMap(512, (x, y) => {
  const i = Math.floor(x / 16),
    j = Math.floor(y / 16)
  const over = (i + j) % 4 < 2
  const u = over ? x : y,
    v = over ? y : x
  const arc = Math.sin((Math.PI * ((u % 16) + 0.5)) / 16) ** 0.45
  const glint = Math.cos((tau * u) / 3.2) * 8
  return 22 + arc * ((over ? 94 : 33) + glint + 12 * Math.cos((v * tau) / 32)) + random() * 9
})
export function carbon(scale = 1) {
  const map = twill.clone()
  map.repeat.setScalar(scale)
  const mat = new T.MeshPhysicalMaterial({
    color: 0x4b4b50,
    map,
    metalness: 0.46,
    roughness: 0.39,
    clearcoat: 0.63,
    clearcoatRoughness: 0.208,
    bumpMap: map,
    bumpScale: 0.000065,
    side: T.DoubleSide,
  })
  return mat
}
export const weave = carbon(6.5)
const cells = 48
const sites = Array.from({ length: cells * cells }, () => [random(), random()])
const hide = noiseMap(384, (x, y) => {
  const a = x / 8,
    b = y / 8
  let d1 = 4,
    d2 = 4
  for (let i = Math.floor(a) - 1; i <= Math.floor(a) + 1; i++)
    for (let j = Math.floor(b) - 1; j <= Math.floor(b) + 1; j++) {
      const s = sites[((j + cells) % cells) * cells + ((i + cells) % cells)]
      const d = (i + s[0] - a) ** 2 + (j + s[1] - b) ** 2
      if (d < d1) {
        d2 = d1
        d1 = d
      } else if (d < d2) d2 = d
    }
  return 119 + random() * 67 + 64 * Math.min(1, (d2 - d1) * 4)
})
const perforation = noiseMap(384, (x, y) => {
  const hole = Math.hypot(((x + (Math.floor(y / 16) % 2) * 8) % 16) - 8, (y % 16) - 8)
  return hole < 2.35 ? 15 : hole < 3 ? 110 : 202 + random() * 48
})
export function leather(color: number, perforated = false) {
  const normal = hide.clone()
  normal.repeat.setScalar(13)
  const mat = new T.MeshPhysicalMaterial({
    color,
    roughness: 0.59,
    bumpMap: normal,
    bumpScale: 0.00032,
    sheen: 0.24,
    sheenColor: new T.Color(color).multiplyScalar(0.42),
    sheenRoughness: 0.67,
    side: T.DoubleSide,
  })
  if (perforated) {
    mat.map = perforation
    mat.map.repeat.setScalar(10)
  }
  return mat
}
// Assign meter-scaled UVs in the part's closed rest pose. Drop the shallowest
// dimension for flat trim, with a small bias to wrap around chamfered edges.
export function projectUV(obj: T.Mesh, kind: string) {
  const pos = obj.geometry.getAttribute('position'),
    uv = []
  const p = new V()
  for (let i = 0; i < pos.count; i++) {
    p.fromBufferAttribute(pos, i).applyMatrix4(obj.matrixWorld)
    const { x, y, z } = p
    if (kind === 'side') uv.push(z + 0.08 * x, y + 0.22 * Math.abs(x))
    else if (kind === 'top') uv.push(x + 0.22 * y, z + 0.32 * y)
    else if (kind === 'seat') uv.push(x + 0.29 * y, y - z * 0.74)
    else uv.push(x + 0.15 * z, y + z * 0.63)
  }
  obj.geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
}
export function cylinder(
  g: T.Object3D,
  r: number,
  h: number,
  m: T.Material,
  p: T.Vector3,
  axis: T.Vector3,
  n = 48
) {
  const mesh = add(g, new T.CylinderGeometry(r, r, h, n), m)
  mesh.position.copy(p)
  mesh.quaternion.setFromUnitVectors(new V(0, 1, 0), axis.clone().normalize())
  return mesh
}
export function ring(
  g: T.Object3D,
  r: number,
  wire: number,
  m: T.Material,
  p: T.Vector3,
  axis: T.Vector3,
  n = 80
) {
  const mesh = add(g, new T.TorusGeometry(r, wire, 8, n), m)
  mesh.position.copy(p)
  mesh.quaternion.setFromUnitVectors(new V(0, 0, 1), axis.clone().normalize())
  return mesh
}
// Collapse static geometry per material without merging across moving panels.
export function batch(group: T.Group) {
  const buckets = new Map<T.Material, T.Mesh[]>()
  for (const m of group.children)
    if (m instanceof T.Mesh && !Array.isArray(m.material)) {
      if (!buckets.has(m.material)) buckets.set(m.material, [])
      buckets.get(m.material)!.push(m)
    }
  for (const [mat, meshes] of buckets) {
    if (meshes.length < 2) continue
    const geos = meshes.map((m) => {
      m.updateMatrix()
      const geo = (m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()).applyMatrix4(
        m.matrix
      )
      group.remove(m)
      return geo
    })
    const geo = mergeGeometries(geos)
    if (geo) add(group, geo, mat)
    else group.add(...meshes)
  }
}
