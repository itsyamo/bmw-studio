// Writes wheel.json: the factory Style 826M wheel faces, taken unchanged from the previous version of this page's car.json
// (twr422's "2021 BMW M3 (G80)", CC BY 4.0). Only needed again if wheel.json is lost:
//   git show ee04ba1:g80/car.json > work/car.json && node tools/prepare-wheel.mjs work/car.json
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const src = JSON.parse(fs.readFileSync(process.argv[2] || path.join(root, 'work', 'car.json'))), bin = Buffer.from(src.bin, 'base64'), pad = (n) => n + 3 & ~3
const out = {}
for (const m of src.pieces.filter((p) => p.slot.startsWith('w826'))) {
  const size = pad(m.nv * 6) + pad(m.nv * 4) + pad(m.nv * 8) + m.ni * m.w
  out[m.slot] = { nv: m.nv, ni: m.ni, w: m.w, lo: m.lo, sc: m.sc, d: bin.subarray(m.off, m.off + size).toString('base64') }
}
fs.writeFileSync(path.join(root, 'wheel.json'), JSON.stringify(out))
console.log('wheel.json', Object.keys(out).join(', '), (fs.statSync(path.join(root, 'wheel.json')).size / 1024).toFixed(0), 'KB')
