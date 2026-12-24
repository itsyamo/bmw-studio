// The factory car: Studio's body, cabin and engine bay with the parts Studio changed put back to stock.
// Studio space throughout: metres, +x the car's right, +y up, -z forward.
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { leather, carbon, paint, projectUV } from './studio/finishes'
import { roof, cabin } from './studio/cabin'
import { detail } from './studio/detail'
import { cooling } from './studio/front'
import { airbox } from './airbox.js'

export const PANELS = ['Body', 'Hood', 'Trunk', 'FL', 'FR', 'RL', 'RR']
export const HOOD_OPEN = 1.04
export const gltfLoader = () => new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)

function glows(car) {
  const c = document.createElement('canvas'); c.width = c.height = 128
  const g = c.getContext('2d'), l = g.createRadialGradient(64, 64, 0, 64, 64, 64)
  l.addColorStop(0, 'rgba(234,247,255,.6)'); l.addColorStop(.26, 'rgba(168,207,255,.24)'); l.addColorStop(1, 'rgba(104,167,255,0)')
  g.fillStyle = l; g.fillRect(0, 0, 128, 128)
  const map = new T.CanvasTexture(c), out = []
  for (const s of [-1, 1]) for (const [x, z] of [[.585, -2.205], [.75, -2.116]]) {
    const glow = new T.Sprite(new T.SpriteMaterial({ map, transparent: true, blending: T.AdditiveBlending, depthWrite: false }))
    glow.position.set(s * x, .639, z); glow.scale.set(.32, .165, 1); glow.raycast = () => {}
    out.push(glow); car.add(glow)
  }
  return out
}
const TRIM = new Set(['fblade', 'skirt'])
const COATED = {
  Gloss: { c: 0x08090a, metalness: 0, roughness: .34, specularIntensity: .15, clearcoat: 1, clearcoatRoughness: .035 }, Antenna: { metalness: 0, roughness: .34, specularIntensity: .15, clearcoat: 1, clearcoatRoughness: .035 },
  Window: { c: 0x030506, metalness: 0, roughness: .025, ior: 1.52 }, Headlight: { c: 0x020303, metalness: 0, roughness: .02, ior: 1.5 }
}
// how Studio lays out its weave and grain on each part
const KIND = { mirror: 'side', skirt: 'side', spoiler: 'top', fblade: 'top', hood: 'top', trunk: 'top', vent: 'side', fender: 'side', diff: 'front', rblade: 'top', fin: 'side' }

// Keep the clips distinct from the painted body. Two of the T30 faces are
// the Competition script on the donor console, replaced by the manual unit.
// Small clips and labels under the hood that the model lumps in with the body paint, as [x0, y0, z0, x1, y1, z1]. They are black on the real car
const CLIPS = [[-.530, .920, -1.295, -.270, .940, -1.060], [.270, .920, -1.295, .530, .940, -1.060], [-.343, .644, -1.663, -.306, .648, -1.620], [-.338, .720, -1.361, -.319, .772, -1.322], [-.369, .693, -1.457, -.363, .743, -1.347], [-.467, .730, -1.519, -.451, .784, -1.514], [-.484, .744, -1.543, -.464, .774, -1.539], [-.503, .625, -1.531, -.401, .733, -1.525], [-.411, .683, -1.851, -.372, .707, -1.830]]
function sortClips(car, mats) {
  const all = []; car.traverse((o) => { if (o.isMesh && (o.material.name === 'Paint' || o.material.name === 'T30') && o.geometry.index) all.push(o) })
  for (const o of all) {
    const a = o.geometry.attributes.position, ix = o.geometry.index.array, P = new T.Vector3(), keep = [], out = [], label = o.material.name === 'T30'
    const inside = (i, b) => { P.fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld); return P.x > b[0] && P.x < b[3] && P.y > b[1] && P.y < b[4] && P.z > b[2] && P.z < b[5] }
    for (let i = 0; i < ix.length; i += 3) { const t = [ix[i], ix[i + 1], ix[i + 2]]; (label ? [[.59, .77, -1.576, .606, .79, -1.558], [.01,.617,-.109,.073,.631,-.081]] : CLIPS).some((b) => t.every((k) => inside(k, b))) ? out.push(...t) : keep.push(...t) }
    if (!out.length) continue
    const part = (list) => { const g = o.geometry.clone(); g.setIndex(list); return g }, was = o.geometry
    if (!label) { const m = new T.Mesh(part(out), mats.get('Plastic')); m.position.copy(o.position); m.quaternion.copy(o.quaternion); m.scale.copy(o.scale); o.parent.add(m) }
    o.geometry = part(keep); was.dispose()
  }
}
// The automatic's control wheel is forward of the 6MT location. Remove
// only its isolated faces before fitting the one-piece manual console.
function removeOldDial(car) {
  const p=new T.Vector3()
  car.traverse(o=>{
    if(!o.isMesh||!['Gloss','Satin','T35','T33','CabinTrim'].includes(o.material.name))return
    const g=o.geometry,ix=g.index?.array
    if(!ix)return
    const a=g.attributes.position
    const inside=k=>{
      p.fromBufferAttribute(a,k).applyMatrix4(o.matrixWorld)
      if(o.material.name==='T33'&&p.x>-.162&&p.x<.162&&p.z>-.51&&p.z<-.035&&p.y>.51&&p.y<.735)return true
      return p.y>.604&&p.y<.66&&p.x>-.095&&p.x<.101&&p.z>-.308&&p.z<-.066
    }
    const kept=[]
    for(let i=0;i<ix.length;i+=3){
      if(inside(ix[i])&&inside(ix[i+1])&&inside(ix[i+2]))continue
      kept.push(ix[i],ix[i+1],ix[i+2])
    }
    if(kept.length<ix.length)g.setIndex(kept)
  })
}
export async function loadCar(scene, base, say) {
  const gltf = await gltfLoader().loadAsync(base + 'car.glb', (e) => { if (e.total) say(e.loaded / e.total * .75) })
  const car = gltf.scene, mats = new Map(), pieces = []
  car.name = 'G80'
  car.traverse((o) => { if (o.isMesh) { const m = o.material; if (mats.has(m.name)) o.material = mats.get(m.name); else mats.set(m.name, m) } })
  // coated and glazed surfaces need the fuller material, which has a clear layer on top
  const swap = new Map()
  for (const [k, o] of Object.entries(COATED)) { const m = mats.get(k); if (!m) continue; const p = T.MeshStandardMaterial.prototype.copy.call(new T.MeshPhysicalMaterial(), m), { c, ...rest } = o; p.defines = { STANDARD: '', PHYSICAL: '' }; p.name = k; Object.assign(p, rest); if (c != null) p.color.setHex(c); swap.set(m, p); mats.set(k, p) }
  car.traverse((o) => { if (o.isMesh && swap.has(o.material)) o.material = swap.get(o.material) })
  for (const m of mats.values()) if (m.transparent) m.depthWrite = false
  mats.get('Running').emissive.set(0xc3deff); mats.get('Running').emissiveIntensity = 5
  mats.get('Projector').color.set(0x243448); mats.get('Projector').emissive.set(0x182d46)
  for (const k of ['Tail', 'RedGlass']) mats.get(k)?.emissive.set(0xf90006)
  mats.get('Chrome').roughness = .10; mats.get('Metal').roughness = .32; mats.get('Lens').roughness = .08
  car.updateMatrixWorld(true); sortClips(car, mats); removeOldDial(car); car.updateMatrixWorld(true)
  // The three low trim meshes in the original lid bucket actually form
  // the fixed load-sill protector, its wear pads and center striker.
  const lid=car.getObjectByName('Trunk'),body=car.getObjectByName('Body')
  for(const mesh of lid.children.slice()){
    if (mesh.userData.slot==='body' && ['T43','T33','T49'].includes(mesh.material.name)) body.attach(mesh)
  }
  car.updateMatrixWorld(true)
  // the cabin and engine cover finishes from Studio
  const cloth = new T.MeshPhysicalMaterial({ color: 0x222225, roughness: 1, specularIntensity: .08, side: T.DoubleSide, bumpMap: mats.get('T32')?.map ?? null, bumpScale: .0004 })
  const styles = { Seat: [leather(0x9e1824), 'seat'], T38: [leather(0x1c1e23), 'seat'], RedTrim: [leather(0xb21d1e), 'side'], DashTop: [leather(0x222326), 'front'], T32: [cloth, 'top'], CabinTrim: [carbon(6.5), 'front'], EngineCover: [paint(0x222327, .57, .14), 'front'] }
  let trim
  car.traverse((o) => {
    if (!o.isMesh) return
    const e = styles[o.material.name]
    if (e) { projectUV(o, e[1]); e[0].name = o.material.name; e[0].vertexColors = true; o.material = e[0] }
    let p = o; while (p && !p.userData.slot) p = p.parent
    const slot = p?.userData.slot || 'body'
    // the lower blade and sills are moulded black trim, not lacquered like the badges and window frames
    if (o.material.name === 'Gloss' && TRIM.has(slot)) o.material = trim ??= Object.assign(o.material.clone(), { name: 'Gloss', clearcoat: .6, clearcoatRoughness: .17, roughness: .5, specularIntensity: .4 })
    pieces.push({ mesh: o, slot, style: o.material.name, stock: o.material, geo: o.geometry, kind: KIND[slot] || 'front' })
  })
  roof(car); cabin(car); detail(car)
  const radiators = cooling(); car.add(radiators)
  // the factory filter boxes and ducts, which come off when an intake is fitted
  for (const mesh of airbox()) { car.add(mesh); pieces.push({ mesh, slot: 'airbox', style: mesh.material.name, stock: mesh.material, geo: mesh.geometry, kind: 'front' }) }
  scene.add(car)
  return { car, pieces, mats, glow: glows(car), hood: car.getObjectByName('Hood') }
}
// a copy of a piece's geometry with the weave laid out in metres
export function woven(p) {
  if (!p.wovenGeo) {
    const g = p.geo.clone(), mesh = new T.Mesh(g); mesh.matrixWorld.copy(p.rest || p.mesh.matrixWorld)
    projectUV(mesh, p.kind); p.wovenGeo = g
  }
  return p.wovenGeo
}
export { projectUV }
