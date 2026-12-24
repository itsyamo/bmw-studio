// Reads the original "2021 BMW M3 Competition (G80)" model and splits every mesh into its connected shells.
// Adapted from tools/components.mjs in G80 Studio, so shell keys such as '116.154' mean the same thing in both projects.
import fs from 'node:fs'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
export const SOURCE = process.env.G80_SOURCE || path.join(ROOT, 'work', 'source.glb')
const SHA = '71eb2e0b04581a1380f27d01fc395191bec4cc7e91589c06499842bdd236818b'
if (!fs.existsSync(SOURCE)) throw Error('Source model not found at ' + SOURCE + '. See README.md, "Rebuild the car".')
const binary = fs.readFileSync(SOURCE)
if (createHash('sha256').update(binary).digest('hex') !== SHA) throw Error('The source model is not the exact file this tool was written for.')
const end = 20 + binary.readUInt32LE(12)
export const gltf = JSON.parse(binary.toString('utf8', 20, end))
export function view(i) {
  const v = gltf.bufferViews[i], start = end + 8 + (v.byteOffset || 0)
  return binary.subarray(start, start + v.byteLength)
}
function read(i) {
  const a = gltf.accessors[i], v = view(a.bufferView)
  const A = { 5126: Float32Array, 5123: Uint16Array, 5125: Uint32Array }[a.componentType]
  return new A(v.buffer, v.byteOffset + (a.byteOffset || 0), a.count * { VEC3: 3, VEC2: 2, VEC4: 4, SCALAR: 1 }[a.type])
}
export const pieces = []
export const parts = gltf.meshes.map(({ primitives: [p] }, id) => {
  const pos = read(p.attributes.POSITION), normal = read(p.attributes.NORMAL), index = read(p.indices)
  const uv = p.attributes.TEXCOORD_0 !== undefined ? read(p.attributes.TEXCOORD_0) : null
  const verts = new Map(), parents = new Int32Array(pos.length / 3)
  // shells stay connected across hard normals and texture seams
  for (let i = 0; i < parents.length; i++) {
    const k = pos.subarray(i * 3, i * 3 + 3).join(',')
    parents[i] = verts.get(k) ?? i
    verts.set(k, parents[i])
  }
  const find = (i) => { while (parents[i] !== i) i = parents[i] = parents[parents[i]]; return i }
  for (let j = 0; j < index.length; j += 3) {
    const root = find(index[j])
    parents[find(index[j + 1])] = root
    parents[find(index[j + 2])] = root
  }
  const shells = new Map()
  for (let j = 0; j < index.length; j++) {
    const i = index[j], root = find(i)
    if (!shells.has(root)) shells.set(root, { key: id + '.' + shells.size, id, m: p.material, idx: [], x: Infinity, y: Infinity, z: Infinity, X: -Infinity, Y: -Infinity, Z: -Infinity })
    const a = shells.get(root), x = pos[3 * i] + 66.1, y = pos[3 * i + 1], z = pos[3 * i + 2]
    a.idx.push(i)
    a.x = Math.min(a.x, x); a.X = Math.max(a.X, x)
    a.y = Math.min(a.y, y); a.Y = Math.max(a.Y, y)
    a.z = Math.min(a.z, z); a.Z = Math.max(a.Z, z)
  }
  pieces.push(...shells.values())
  return { pos, normal, uv, index, material: p.material }
})
// Studio space in metres: +x the car's right, +y up, -z forward
export const SCALE = 0.263
export const place = (p, i) => [(p[3 * i] + 66.096) * SCALE, p[3 * i + 2] * SCALE, (49.95 - p[3 * i + 1]) * SCALE]
