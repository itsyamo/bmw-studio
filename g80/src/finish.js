// Turns the page's short finish descriptions, such as {c:[r,g,b],m:.8,r:.3,k:1}, into three.js materials that sit well next to Studio's.
//   c linear colour, m metalness, r roughness, k clear coat, t colour texture, e glow, a+glass see-through, cf carbon weave,
//   pt metallic paint with f its colour at a shallow angle, disc turned metal, id a finish that is changed in place (the paint)
import * as T from 'three'
import { carbon, decal } from './studio/finishes'
import { real, known } from './real.js'

const col = (c) => new T.Color().setRGB(c[0], c[1], c[2], T.LinearSRGBColorSpace)
const cache = new Map(), shared = new Map()
let turned
// how light the car's paint is, for the exposure
export const METER = { value: 0 }
// concentric tool marks for brake discs
const rings = () => turned ??= decal(1024, 1024, (g) => {
  g.fillStyle = '#c9c9c9'; g.fillRect(0, 0, 1024, 1024); g.translate(512, 512)
  for (let r = 150; r < 512; r += 1) { g.beginPath(); g.arc(0, 0, r, 0, 7); g.strokeStyle = `rgba(20,20,20,${0.05 + 0.22 * Math.sin(r * 1.56) ** 2})`; g.stroke() }
})
function build(d, vc) {
  if (d.cf) {
    const m = carbon(d.cs || 7), dry = d.r > .5; m.vertexColors = vc
    // gloss carbon lies under a deep clear coat; matte has only a satin film over the weave
    Object.assign(m, dry ? { clearcoat: .22, clearcoatRoughness: .46, roughness: .56, metalness: .28 } : { clearcoat: 1, clearcoatRoughness: .03, roughness: .37, metalness: .24 })
    return real(m, { peel: dry ? 0 : .003 })
  }
  const m = set(new T.MeshPhysicalMaterial({ side: T.DoubleSide, vertexColors: vc }), d), o = {}
  if (d.id) { m.userData = { flop: { value: new T.Color(1, 1, 1) }, flake: { value: 0 } }; o.flake = { flop: m.userData.flop, amount: m.userData.flake }; o.peel = .0055; set(m, d) }
  if (d.low) o.grounded = true
  if (d.disc) o.turned = .72
  if (d.brush) o.brushed = d.brush
  if (d.glass) o.glass = 1 - (d.a ?? .5)
  const metal = (d.m || 0) > .4
  // bare plastic and satin coatings have a fine texture; gloss ones have a trace of orange peel
  if (!o.flake && !metal && !d.t && !d.e && (d.r ?? .5) > .44 && !(d.k > .3)) o.grain = d.grain ?? .05
  if (!o.flake && d.k > .6) o.peel = .003
  return real(m, o)
}
function set(m, d) {
  m.color.copy(col(d.c || [1, 1, 1])).multiplyScalar(1 - (d.occ || 0) * .8)
  m.metalness = d.m || 0; m.roughness = d.r ?? .5
  m.clearcoat = d.k || 0; m.clearcoatRoughness = d.kr ?? (d.k > .6 ? .035 : .16)
  if (d.t) m.map = d.t
  if (d.bump) { m.bumpMap = d.bump; m.bumpScale = d.bs ?? .001 }
  if (d.disc) { m.map = m.bumpMap = rings(); m.bumpScale = .0002 }
  if (d.e) m.emissive.copy(col(d.e))
  if (d.et) m.emissiveMap = d.et
  // a lacquered plastic has one shiny surface, the lacquer. A second, broad shine under it turns black grey in the sun
  m.specularIntensity = d.sp ?? (d.k > .6 && !((d.m || 0) > .4) ? .15 : 1)
  if (d.id === 'paint') METER.value = m.color.r * .25 + m.color.g * .65 + m.color.b * .1
  if (d.id && m.userData.flop) { m.userData.flop.value.copy(col(d.f || [1, 1, 1])); m.userData.flake.value = d.pt || 0 }
  return m
}
// The surfaces of the factory car and of Studio's parts, which arrive as ready materials. What each one is made of is read from
// its name or, for Studio's, from how it was set up.
const NAMED = {
  'Gaiter': { grain: .064, consoleTrim: true }, 'Manual grip': { grain: .047, consoleTrim: true },
  'Six-speed insert': {consoleTrim: true}, 'Lever collar': { brushed: .94, consoleTrim: true },
  Seat: { grain: .043, seating: true }, T38: { grain: .038, seating: true },
  T32: { felt: true, grain: .073 }, Satin: { grain: .055 }, Plastic: { grain: .06 }, Duct: { grain: .06 }, EngineCover: { grain: .05 }, Gloss: { peel: .003 }, Antenna: { peel: .003 },
  Window: { glass: .34 }, Headlight: { glass: .93 }
}
export function dress(root) {
  root.traverse((o) => {
    if (!o.isMesh) return
    for (const m of [o.material].flat()) {
      if (!m.isMeshStandardMaterial || known(m)) continue
      // Studio's carbon, given the deep clear coat of a finished part
      const weave = m.bumpMap && m.clearcoat && m.map && m.metalness > .3; if (weave && m.roughness < .5) Object.assign(m, { clearcoat: 1, clearcoatRoughness: .035, roughness: .40, metalness: .26 })
      const plastic = m.metalness < .2 && m.roughness > .44 && !m.map && !m.sheen && !m.clearcoat
      real(m, NAMED[m.name] || (weave ? { peel: .003 } : plastic ? { grain: .05 } : {}))
    }
  })
}
const key = (d) => JSON.stringify(d, (k, v) => v?.isTexture ? v.uuid : v)
export function finish(d, vc) {
  if (d.isMaterial) return d
  if (d.id) {
    const k = d.id + vc
    if (!shared.has(k)) shared.set(k, build(d, vc))
    return set(shared.get(k), d)
  }
  const k = key(d) + vc
  if (!cache.has(k)) cache.set(k, build(d, vc))
  return cache.get(k)
}
