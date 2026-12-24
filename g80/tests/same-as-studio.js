// Runs in the browser. Builds the front end with G80 Studio's own module and with this folder's copy, and compares every vertex.
import * as T from 'three'
import { buildFront } from 'studio-front'
import { grille, ducts, intake, cooling } from '../src/studio/front'
import { splitter } from '../src/studio/splitter'

function points(roots) {
  const list = []
  for (const root of roots) {
    root.updateMatrixWorld(true)
    root.traverse((o) => {
      if (!o.isMesh) return
      const p = o.geometry.attributes.position, ix = o.geometry.index, v = new T.Vector3(), n = o.isInstancedMesh ? o.count : 1, m = new T.Matrix4()
      for (let k = 0; k < n; k++) {
        m.copy(o.matrixWorld); if (o.isInstancedMesh) { const q = new T.Matrix4(); o.getMatrixAt(k, q); m.multiply(q) }
        for (let i = 0; i < (ix ? ix.count : p.count); i++) { v.fromBufferAttribute(p, ix ? ix.getX(i) : i).applyMatrix4(m); list.push([v.x, v.y, v.z].map((a) => (Math.round(a * 1e5) / 1e5 + 0).toFixed(5)).join()) }
      }
    })
  }
  return list.sort()
}
const colors = (root) => { const s = new Set(); root.traverse((o) => { if (o.isMesh) for (const m of [o.material].flat()) s.add(m.color.getHexString()) }); return [...s].sort() }
export function compare() {
  const studio = new T.Group(); buildFront(studio)
  const mine = [grille(), ducts(), intake(), cooling(), splitter()]
  const a = points([studio]), b = points(mine); let differ = Math.abs(a.length - b.length)
  for (let i = 0; i < Math.min(a.length, b.length); i++) if (a[i] !== b[i]) differ++
  const all = new T.Group(); for (const g of mine) all.add(g)
  return { studio: a.length, mine: b.length, differ, colors: [colors(studio).join(), colors(all).join()] }
}
globalThis.compareFront = compare
