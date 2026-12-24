// Opens the page in Chrome and checks it the way a visitor uses it. One browser, one page at a time.
//   npm test                 everything
//   npm test -- --shots      also writes the draft renders to work/renders
import fs from 'node:fs'
import { assetFor } from '../../tools/assets.mjs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), shots = process.argv.includes('--shots')
// Exercise the same public files as the launcher under a nested base URL.
const origin = 'https://m3.local', URL_ = origin + '/cars/g80/'
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'] })

let failed = 0, passed = 0
const ok = (what, good, more = '') => { good ? passed++ : failed++; console.log(`${good ? 'ok  ' : 'FAIL'} ${what}${more !== '' ? ` (${typeof more === 'string' ? more : JSON.stringify(more)})` : ''}`) }
const eq = (what, got, want) => ok(what, JSON.stringify(got) === JSON.stringify(want), JSON.stringify(got) === JSON.stringify(want) ? '' : { got, want })

const problems = []
async function open(ctx, hash = '', expected = false) { // expected: this page is meant to miss a file
  const page = await ctx.newPage(); page.setDefaultTimeout(8000); const trouble = expected ? [] : problems
  page.on('pageerror', (e) => trouble.push('error: ' + e.message)); page.on('console', (m) => m.type() === 'error' && trouble.push('console: ' + m.text()))
  page.on('request', (r) => !r.url().startsWith(origin) && !/^(data|blob):/.test(r.url()) && trouble.push('outside request: ' + r.url()))
  page.on('response', (r) => r.status() >= 400 && trouble.push(r.status() + ' ' + r.url()))
  await page.goto(URL_ + hash); await page.evaluate(() => fit.ready); return page
}
const context = async (o = {}) => {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce', ...o })
  await ctx.route('**/*', async route => {
    const u = new URL(route.request().url())
    if (u.origin !== origin || !u.pathname.startsWith('/cars/')) return route.abort()
    const { status, headers, file } = await assetFor(u.pathname.slice(5))
    return route.fulfill({ status, headers, ...(file ? { path: file } : { body: '' }) })
  })
  return ctx
}
// what is on the car: catalog parts, Studio groups, and factory pieces that are showing
const car = (p) => p.evaluate(() => { const shown = [...new Set(fit.E.items.filter((i) => i.p && i.p.mesh.visible).map((i) => i.p.slot))]
  return { parts: Object.keys(fit.S().on).sort(), groups: fit.E.items.filter((i) => i.obj).map((i) => i.obj.name).sort(), bars: shown.includes('gbars'), frame: shown.includes('gframe'), honeycomb: shown.includes('hex'), blade: shown.includes('fblade') } })
const STOCK = { parts: [], groups: [], bars: true, frame: true, honeycomb: true, blade: true }
const GRILLE = 'autotecknic-g8x-m3-m4-dry-carbon-competition-sport-front-grille', INTAKE = 'rk-tunes-s58-front-mount-intake'
const pick = async (p, tab, h) => { await p.click(`[data-t=${tab}]`); await p.click(`.row[data-h="${h}"] .hd`) }
const text = (p, s) => p.locator(s).innerText()
const boxes = (p) => p.evaluate(() => fit.PIECES.filter((q) => q.slot === 'airbox').map((q) => q.mesh.visible))
// the finished picture, small: average light, a colour per cell to compare pictures by, and how many cells are clearly green
const photo = (p, view = 'front34') => p.evaluate(async (view) => {
  fit.stop(); fit.look(view); await fit.E.settle(); fit.E.draw(0)
  const g = document.createElement('canvas'); g.width = 64; g.height = 40; const x = g.getContext('2d'); x.drawImage(fit.E.cv, 0, 0, 64, 40); const d = x.getImageData(0, 0, 64, 40).data, px = []; let sum = 0, green = 0, flat = 0
  for (let i = 0; i < d.length; i += 4) { px.push(d[i], d[i + 1], d[i + 2]); sum += d[i] + d[i + 1] + d[i + 2]; if (d[i + 1] > d[i] * 1.3 && d[i + 1] > d[i + 2] * 1.05 && d[i + 1] > 24) green++; if (Math.min(d[i], d[i + 1], d[i + 2]) > 252) flat++ }
  return { mean: sum / px.length, green, flat, px }
}, view)
const apart = (a, b) => a.px.reduce((t, v, i) => t + Math.abs(v - b.px[i]), 0) / a.px.length
const lamp = (p, o) => p.evaluate(async (o) => { await fit.lamp().set(o); return [document.getElementById('stage').dataset.light, fit.E.rig.id] }, o)

try {
  console.log('\nStock car')
  let ctx = await context(), p = await open(ctx)
  eq('opens as the factory car, with nothing fitted', await car(p), STOCK)
  eq('summary says stock', await text(p, '#bn'), 'Stock car')
  ok('no saved-build notice on a first visit', await p.locator('#last').isHidden())
  const lit = await p.evaluate(() => { const c = fit.E.cv, g = document.createElement('canvas'); g.width = 64; g.height = 40; const x = g.getContext('2d'); fit.look('front34'); x.drawImage(c, 0, 0, 64, 40); const d = x.getImageData(0, 0, 64, 40).data; let green = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 1] > d[i] * 1.5 && d[i + 1] > 40) green++; return green })
  ok('the car is drawn in Isle of Man Green', lit > 120, `${lit} of 2560 samples`)

  console.log('\nGrille and intake')
  await pick(p, 'Engine', INTAKE)
  eq('intake alone keeps the factory grille', await car(p), { ...STOCK, parts: [INTAKE], groups: ['Front mount intake'] })
  await pick(p, 'Front', GRILLE)
  eq('carbon grille joins it and replaces the factory grille', await car(p), { ...STOCK, parts: [GRILLE, INTAKE].sort(), groups: ['Carbon grille', 'Front mount intake'], bars: false, frame: false })
  eq('total', await text(p, '#bt'), '$1,995')
  const tint = () => p.evaluate(() => { const o = fit.E.items.find((i) => i.obj?.name === 'Front mount intake').obj, s = new Set(); o.traverse((m) => m.isMesh && s.add(m.material.color.getHexString())); return [...s] })
  const def = await tint(); ok('dark red filters and white tubes by default', def.includes('820e24') && def.includes('e0ded3'))
  await pick(p, 'Engine', INTAKE); await p.click(`.row[data-h="${INTAKE}"] [data-f="1"]`)
  eq('each tube color has its own price', await p.locator(`.row[data-h="${INTAKE}"] .pr`).innerText(), '$1,000')
  const blk = await tint(); ok('black tubes leave the filters red', blk.includes('820e24') && !blk.includes('e0ded3'))
  await p.click(`.row[data-h="${INTAKE}"] [data-f="0"]`)
  await p.click('[data-t=Front]'); await p.click(`.row[data-h="${GRILLE}"] .hd`); await p.click(`.row[data-h="${GRILLE}"] [data-x]`)
  eq('grille comes off, intake stays, factory grille is back', await car(p), { ...STOCK, parts: [INTAKE], groups: ['Front mount intake'] })
  await pick(p, 'Front', GRILLE)
  await p.click('#c0'); eq('Stock button shows the factory car', (({ parts, ...c }) => c)(await car(p)), (({ parts, ...c }) => c)(STOCK)); await p.click('#c1')
  await p.click('#paint [data-p="2"]')

  console.log('\nFactory air boxes')
  await p.evaluate(() => { fit.S().on = {}; fit.S().paint = 0; fit.sync() })
  eq('the stock engine bay has them', await boxes(p), [true, true, true, true])
  const under = await p.evaluate(() => { // straight up from every point of the boxes there must be hood above, and nothing may stick out of the car sideways
    const E = fit.E; E.hoodAt = 0; E.draw(0); E.scene.updateMatrixWorld(true); let n = 0, out = 0; E.pick(1, 1, []); const hood = []; E.scene.getObjectByName('Hood').traverse((o) => o.isMesh && hood.push(o)); const V = E.scene.position.constructor, up = new V(0, 1, 0), ray = new E.ray.constructor()
    for (const q of fit.PIECES) if (q.slot === 'airbox') { const a = q.mesh.geometry.attributes.position; for (let i = 0; i < a.count; i += 41) { const v = new V().fromBufferAttribute(a, i).applyMatrix4(q.mesh.matrixWorld); n++; ray.set(v, up); ray.far = 1; const h = ray.intersectObjects(hood, false); if (!h.length || Math.abs(v.x) > .8) out++ } }
    return { n, out } })
  ok('and they fit under the closed hood', under.n > 200 && under.out === 0, under)
  await pick(p, 'Engine', INTAKE); eq('the RK Tunes intake replaces them', await boxes(p), [false, false, false, false])
  await p.click('#c0'); eq('Stock shows them again', await boxes(p), [true, true, true, true]); await p.click('#c1'); eq('Your build hides them again', await boxes(p), [false, false, false, false])
  await p.click(`.row[data-h="${INTAKE}"] [data-x]`); eq('taking the intake off puts them back', await boxes(p), [true, true, true, true])
  await p.evaluate(([a, b]) => { fit.put(fit.BY[a], 1); fit.put(fit.BY[b], 1); fit.S().paint = 2; fit.sync() }, [GRILLE, INTAKE])

  console.log('\nSaved build')
  await p.reload(); await p.evaluate(() => fit.ready)
  eq('reopens as stock', await car(p), STOCK); eq('in the default paint', await p.evaluate(() => fit.S().paint), 0)
  ok('and offers the last build', /Your last build is saved/.test(await text(p, '#last')))
  await p.reload(); await p.evaluate(() => fit.ready); ok('still offered on the next visit', await p.locator('#last').isVisible())
  await p.click('#last [data-past]')
  eq('one tap brings it back', [(await car(p)).parts, await p.evaluate(() => fit.S().paint)], [[GRILLE, INTAKE].sort(), 2])
  await p.click('#bh'); await p.click('#clr'); eq('Back to stock keeps a copy', [(await car(p)).parts.length, await p.evaluate(() => Object.keys(fit.BOX.past[0].on).length)], [0, 2])
  await ctx.close()

  ctx = await context(); await ctx.addInitScript((h) => localStorage.getItem('g80-fit-v2') || localStorage.setItem('g80-fit-v1', JSON.stringify({ v: 2, paint: 3, hex: '#9d1016', oem: 1, on: { [h]: { f: 0, z: 0 }, 'gone-from-the-store': { f: 0 } } })), GRILLE)
  p = await open(ctx); eq('a build saved by the old page does not load itself', await car(p), STOCK)
  await p.click('#last [data-past]'); eq('but can be loaded', [(await car(p)).parts, await p.evaluate(() => [fit.S().paint, fit.S().oem])], [[GRILLE], [3, 1]]); await ctx.close()

  console.log('\nLight')
  ctx = await context(); p = await open(ctx)
  eq('the page starts in Studio light', await p.evaluate(() => [document.getElementById('stage').dataset.light, fit.lamp().value.id]), ['studio', 'studio'])
  const at = await p.locator('#light .m3-light-btn').boundingBox(), st = await p.locator('#stage').boundingBox(); ok('its button sits inside the picture', at && at.height >= 38 && at.x >= st.x && at.x + at.width <= st.x + st.width, at && `${Math.round(at.width)} by ${Math.round(at.height)}`)
  const pics = {}; for (const id of ['studio', 'daylight', 'golden', 'garage', 'alpine', 'city']) {
    await p.click('.m3-light-btn'); await p.click(`[data-ml=${id}]`); await p.evaluate(() => fit.lamp().ready); await p.keyboard.press('Escape')
    eq(`${id} loads from its button`, await p.evaluate(() => [document.getElementById('stage').dataset.light, fit.E.rig.id]), [id, id])
    pics[id] = await photo(p); ok('  and the car is readable: green, not washed out, not black', pics[id].green > 160 && pics[id].flat < 60 && pics[id].mean > 28 && pics[id].mean < 190, `${pics[id].green} green, mean ${pics[id].mean.toFixed(0)}`)
  }
  const ids = Object.keys(pics); ok('the six lights look different', ids.every((a, i) => ids.slice(i + 1).every((b) => apart(pics[a], pics[b]) > 12)), ids.flatMap((a, i) => ids.slice(i + 1).map((b) => Math.round(apart(pics[a], pics[b])))).join(' '))
  for (const id of ids) {
    const at0 = { id, exposure: 0, rotation: 0, intensity: 1, shadows: true }, shot = async (o) => { await lamp(p, { ...at0, ...o }); return photo(p) }
    const base = await shot({}), more = await shot({ exposure: 1 }), less = await shot({ exposure: -1 }), turn = await shot({ rotation: 120 }), dim = await shot({ intensity: 0 }), strong = await shot({ intensity: 2 }), bare = await shot({ shadows: false }), back = await shot({})
    ok(`${id}: exposure, direction, key light and shadows each change the picture`, more.mean > base.mean * 1.12 && less.mean < base.mean * .85 && apart(turn, base) > 2.5 && dim.mean < base.mean - .8 && strong.mean > base.mean + .4 && bare.mean > base.mean + .1, [more, less, dim, strong, bare].map((q) => (q.mean / base.mean).toFixed(2)).join(' ') + ', turned ' + apart(turn, base).toFixed(1))
    ok('  and going back gives the first picture again', apart(back, base) < 1, apart(back, base).toFixed(2))
  }
  eq('changing quickly ends on the last one chosen', await p.evaluate(async () => { const L = fit.lamp(); L.set({ id: 'daylight' }); L.set({ id: 'golden' }); L.set({ id: 'garage' }); await L.set({ id: 'golden' }); await new Promise((r) => setTimeout(r, 1500)); return [document.getElementById('stage').dataset.light, fit.E.rig.id, L.value.id] }), ['golden', 'golden', 'golden'])
  await pick(p, 'Engine', INTAKE); await p.reload(); await p.evaluate(() => fit.ready)
  eq('the light is remembered, and the car still opens as stock', [await p.evaluate(() => [document.getElementById('stage').dataset.light, fit.E.rig.id]), await car(p)], [['golden', 'golden'], STOCK])
  const idle = await p.evaluate(async () => { const wait = (t) => new Promise((r) => setTimeout(r, t)), n = () => fit.E.r.info.render.frame; document.querySelector('#views [data-v=side]').click(); for (let i = 0; i < 60; i++) { const a = n(); await wait(400); if (n() === a) break } const a = n(); await wait(800); const b = n(); document.querySelector('#views [data-v=front34]').click(); await wait(300); return { still: b - a, moved: n() - b } })
  ok('drawing stops when nothing moves, and starts again when it does', idle.still === 0 && idle.moved > 0, idle); await ctx.close()
  ctx = await context(); await ctx.route('**/lighting/golden.hdr', (r) => r.abort()); p = await open(ctx, '', true); await p.click('.m3-light-btn'); await p.click('[data-ml=golden]'); await p.evaluate(() => fit.lamp().ready)
  eq('a light that cannot load is explained and the old one stays', [/Couldn.t load Golden hour/.test(await text(p, '.ml-message')), await p.evaluate(() => [document.getElementById('stage').dataset.light, fit.lamp().value.id])], [true, ['studio', 'studio']]); await ctx.close()
  ctx = await context(); await ctx.route('**/lighting/**', (r) => r.abort()); p = await open(ctx, '', true); await pick(p, 'Front', GRILLE); const alone = await photo(p)
  ok('without the shared lighting folder the page still works in Studio light', (await car(p)).groups[0] === 'Carbon grille' && alone.green > 160); await ctx.close()

  console.log('\nShare links')
  ctx = await context(); p = await open(ctx); await pick(p, 'Engine', INTAKE); await p.click(`.row[data-h="${INTAKE}"] [data-f="4"]`)
  await p.evaluate(() => { fit.put(fit.BY['bbs-g80-g82-g83-m3-m4-lm-r-wheel-set'] || fit.PARTS.find((q) => q.sec === 'wheels' && q.z), 1); fit.put(fit.PARTS.find((q) => q.v === 'susp'), 1); fit.S().paint = -1; fit.S().hex = '#123456'; fit.sync() })
  const link = await p.evaluate(() => fit.linkOf(fit.S())), was = await p.evaluate(() => [fit.S().paint, fit.S().hex, Object.entries(fit.S().on).sort()]); await ctx.close()
  ctx = await context(); p = await open(ctx, link.slice(link.indexOf('#')))
  eq('a link carries parts, finishes, height and paint', await p.evaluate(() => [fit.S().paint, fit.S().hex, Object.entries(fit.S().on).sort()]), was); await ctx.close()
  ctx = await context(); p = await open(ctx, `#p=1&b=${GRILLE}.0.0~not-a-real-part.0.0`)
  ok('a part that no longer exists is left out and mentioned', (await car(p)).parts.length === 1 && /1 part in it is not in this list/.test(await text(p, '#last'))); await ctx.close()

  console.log('\nParts without a price')
  ctx = await context(); p = await open(ctx)
  await p.evaluate(() => { const q = { ...fit.PARTS.find((x) => x.sec === 'fin'), h: 'test-no-price', n: 'Unpriced cover', p: null, s: ['test'] }; fit.PARTS.push(q); fit.BY[q.h] = q; fit.put(q, 1) })
  await p.click('#bh'); await p.click('[data-t=Sides]')
  eq('row says so', await p.locator('.row[data-h=test-no-price] .pr').innerText(), 'Price not listed')
  eq('no made-up total on its own', [await text(p, '#bt'), await text(p, '#bl .more')], ['', '1 part with no listed price'])
  await p.evaluate((h) => fit.put(fit.BY[h], 1), GRILLE)
  eq('with a priced part', [await text(p, '#bt'), await text(p, '#bl .more')], ['$895', 'plus 1 part with no listed price'])
  ok('never shows $0, null or NaN', !/\$0\b|NaN|null|undefined/.test(await text(p, '#panel'))); await ctx.close()

  console.log('\nCatalog')
  ctx = await context(); p = await open(ctx)
  const before = JSON.parse(fs.readFileSync(path.join(root, 'tests/catalog.json'))), now = await p.evaluate(() => fit.PARTS.map((q) => [q.h, q.sec, q.p, (q.f || []).length, (q.z || []).length])), map = new Map(now.map((r) => [r[0], JSON.stringify(r)]))
  eq(`all ${before.length} original parts are here with the same section, price, finishes and sizes`, before.filter((r) => map.get(r[0]) !== JSON.stringify(r)), [])
  eq('the only addition is the intake', now.map((r) => r[0]).filter((h) => !before.some((r) => r[0] === h)), [INTAKE])
  const sweep = await p.evaluate(async () => {
    const mark = (g) => { if (!g.userData.mark) { const a = g.attributes.position.array; let t = 0; for (let k = 0; k < a.length; k++) t += a[k] * (k % 7 + 1); g.userData.mark = a.length + ':' + t.toFixed(3) } return g.userData.mark }
    const sig = () => fit.E.items.filter((i) => !i.p || i.p.mesh.visible).map((i) => [i.slot || '', i.p ? 'p' + i.p.mesh.id : i.obj ? i.obj.name : mark(i.h.geo), i.p ? (i.mat && i.mat.id !== 'paint' ? JSON.stringify(i.mat) : '') : JSON.stringify(i.mat), i.M ? [...i.M].map((v) => v.toFixed(4)).join() : ''].join('|')).join('\n') + '|' + fit.E.drop + '|' + fit.E.glowColor
    const S = fit.S(); S.on = {}; fit.refresh(); const stock = sig(), same = [], bad = []; let n = 0
    for (const q of fit.PARTS) for (let f = 0; f < Math.max(1, (q.f || []).length); f++) for (let z = 0; z < Math.max(1, (q.z || []).length); z++) {
      S.on = { [q.h]: { f, z, ...(q.v === 'susp' ? { mm: q.o.r[1] } : {}) } }; n++
      try { fit.refresh(); if (sig() === stock) same.push(q.h)
        for (const i of fit.E.items) if (i.h) { const a = i.h.geo.attributes.position.array; for (let k = 0; k < a.length; k += 97) if (!Number.isFinite(a[k])) { bad.push(q.h + ' has broken geometry'); break } } } catch (e) { bad.push(q.h + ': ' + e.message) }
      if (n % 40 === 0) { fit.E.draw(0); await new Promise((r) => setTimeout(r)) } }
    S.on = {}; fit.refresh(); return { n, bad, same: [...new Set(same)], back: sig() === stock }
  })
  eq(`${sweep.n} part, finish and size combinations build`, sweep.bad, []); // BMW's own 56 mm caps are what the factory wheels already wear, and the page says so
  eq('each one changes the car, except the factory-look caps', sweep.same, ['bmw-wheel-center-cap-set-56mm']); ok('and the car returns to stock', sweep.back)
  const many = await p.evaluate(() => { const S = fit.S(); S.on = {}; const used = new Set(); for (const q of fit.PARTS) if (!q.s.some((s) => used.has(s))) { q.s.forEach((s) => used.add(s)); S.on[q.h] = { f: 0, z: 0, ...(q.v === 'susp' ? { mm: 25 } : {}) } } fit.sync(); fit.E.draw(0); return Object.keys(S.on).length })
  ok('one part from every section at once', many > 20, `${many} parts`); await p.evaluate(() => { fit.S().on = {}; fit.sync() })
  await p.fill('#q', 'rk tunes'); eq('search finds the intake', await p.locator('.row').count(), 1); await p.fill('#q', 'carbon grille'); ok('search finds grilles', await p.locator('.row').count() > 3); await p.fill('#q', '')

  console.log('\nYour own model')
  const bin = Buffer.alloc(24 * 12 + 36 * 2); { const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; let v = 0, i = 0; for (let ax = 0; ax < 3; ax++) for (const s of [-1, 1]) { const o = v; for (const [a, b] of c) { const q = [0, 0, 0]; q[ax] = s; q[(ax + 1) % 3] = a * s; q[(ax + 2) % 3] = b; q[0] *= 2.4; q[1] *= .7; q[2] *= .95; q.forEach((n, k) => bin.writeFloatLE(n, v * 12 + k * 4)); v++ } for (const k of [0, 1, 2, 0, 2, 3]) bin.writeUInt16LE(o + k, 288 + 2 * i++) } }
  const json = JSON.stringify({ asset: { version: '2.0' }, scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0 }], meshes: [{ primitives: [{ attributes: { POSITION: 0 }, indices: 1, material: 0 }] }], materials: [{ pbrMetallicRoughness: { baseColorFactor: [.8, .1, .1, 1] } }], buffers: [{ byteLength: bin.length }], bufferViews: [{ buffer: 0, byteLength: 288 }, { buffer: 0, byteOffset: 288, byteLength: 72 }], accessors: [{ bufferView: 0, componentType: 5126, count: 24, type: 'VEC3', min: [-2.4, -.7, -.95], max: [2.4, .7, .95] }, { bufferView: 1, componentType: 5123, count: 36, type: 'SCALAR' }] }).padEnd(4 * Math.ceil(700 / 4))
  const js = Buffer.from(json.padEnd(Math.ceil(json.length / 4) * 4)), head = Buffer.alloc(20); head.write('glTF'); head.writeUInt32LE(2, 4); head.writeUInt32LE(28 + js.length + bin.length, 8); head.writeUInt32LE(js.length, 12); head.write('JSON', 16); const h2 = Buffer.alloc(8); h2.writeUInt32LE(bin.length, 0); h2.write('BIN\0', 4)
  await p.setInputFiles('#glb', { name: 'box.glb', mimeType: 'model/gltf-binary', buffer: Buffer.concat([head, js, h2, bin]) }); await p.waitForSelector('[data-m=flip]')
  eq('a .glb loads in place of the built-in body', await p.evaluate(() => [fit.E.items.filter((i) => i.slot === 'mine').length, fit.E.items.some((i) => i.slot === 'gbars')]), [1, false])
  await p.click('[data-m=h]'); const box = await p.locator('#cv').boundingBox(); await p.mouse.click(box.x + box.width / 2, box.y + box.height * .5)
  ok('a tapped piece can be hidden', await p.evaluate(() => fit.E.items.find((i) => i.slot === 'mine').hide === true)); await p.click('[data-m=undo]')
  await p.reload(); await p.evaluate(() => fit.ready); ok('the model is remembered', await p.locator('[data-m=off]').count() === 1)
  await p.click('[data-m=off]'); eq('and the built-in car comes back', await car(p), STOCK)
  await p.setInputFiles('#glb', { name: 'bad.glb', mimeType: 'model/gltf-binary', buffer: Buffer.from('not a model') }); await p.waitForFunction(() => document.getElementById('err').textContent && !/^Reading/.test(document.getElementById('err').textContent)); eq('a bad file is explained and the car stays', [(await text(p, '#err')).length > 10, (await car(p)).bars], [true, true])
  await ctx.close()

  console.log('\nPhone')
  ctx = await context({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }); p = await open(ctx)
  eq('nothing wider than the screen', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true); await pick(p, 'Front', GRILLE); eq('parts fit by touch layout too', (await car(p)).groups, ['Carbon grille'])
  const btn = await p.locator('.m3-light-btn').boundingBox(); await p.tap('.m3-light-btn'); const pan = await p.locator('.m3-light-panel').boundingBox()
  ok('the light button and its panel fit the screen', btn.width >= 38 && btn.height >= 38 && btn.x + btn.width <= 390 && pan.x >= 0 && pan.x + pan.width <= 390 && pan.y >= 0 && pan.y + pan.height <= 844, `${Math.round(btn.width)} by ${Math.round(btn.height)}, panel ${Math.round(pan.width)} by ${Math.round(pan.height)}`)
  await p.tap('[data-ml=daylight]'); await p.evaluate(() => fit.lamp().ready); const small = await photo(p); ok('and a light changes there too', await p.evaluate(() => fit.E.rig.id) === 'daylight' && small.green > 100, `${small.green} green`); await ctx.close()

  console.log('\nSame geometry as G80 Studio')
  const studio = path.resolve(process.env.G80_STUDIO || path.join(root, '../../g80-studio'), 'src/front.ts')
  if (!fs.existsSync(studio)) console.log('skip G80 Studio is not beside this repository; set G80_STUDIO to its folder')
  else {
    const { build } = await import('rolldown'), out = await build({ input: path.join(root, 'tests/same-as-studio.js'), cwd: root, platform: 'browser', logLevel: 'silent', write: false, resolve: { alias: { 'studio-front': studio, 'three/addons': path.join(root, 'node_modules/three/examples/jsm'), three: path.join(root, 'node_modules/three/build/three.module.js') } }, output: { format: 'iife' } })
    ctx = await context(); p = await ctx.newPage(); await p.goto(URL_ + 'tables.json'); await p.evaluate(out.output[0].code); const r = await p.evaluate(() => compareFront())
    ok('grille, corner ducts, intake, coolers and lip match vertex for vertex', r.differ === 0 && r.studio > 10000, `${r.mine} of ${r.studio}, ${r.differ} differ`); eq('in the same colors', r.colors[1], r.colors[0]); await ctx.close()
  }
  console.log(); eq('no page errors, missing files or requests to other sites', [...new Set(problems)].slice(0, 6), [])

  if (shots) {
    const dir = path.join(root, 'work/renders'); fs.mkdirSync(dir, { recursive: true })
    ctx = await context({ viewport: { width: 1920, height: 1080 } }); p = await open(ctx); await p.addStyleTag({ content: '.clean #dots,.clean #ttl,.clean #top,.clean .scrim,.clean #foot,.clean #panel{display:none!important}.clean main{grid-template:minmax(0,1fr)/minmax(0,1fr)!important}' })
    const DUCTS = 'autotecknic-g8x-m3-m4-dry-carbon-bumper-vent-set', job = async (name, parts, views, paint = 0, light = 'studio') => {
      await p.evaluate(async ([hs, paint, id]) => { document.body.classList.add('clean'); const S = fit.S(); S.on = {}; S.paint = paint; for (const h of hs) { if (!fit.BY[h]) throw Error('no part ' + h); fit.put(fit.BY[h], 1) } fit.sync(); fit.stop(); await fit.lamp().set({ id }) }, [parts, paint, light])
      for (const v of views) { await p.waitForTimeout(150); await p.evaluate((v) => { fit.look(v); fit.E.settle() }, v); await p.waitForTimeout(150); await p.locator('#stage').screenshot({ path: path.join(dir, `${name}-${v}.png`) }) } }
    for (const l of ['daylight', 'golden', 'garage']) { await job(l, [], ['front34', 'rear34', 'bay', 'wheel'], 0, l); await job(l + '-fitted', [GRILLE, INTAKE, DUCTS], ['front34', 'grille', 'bay'], 2, l) }
    await job('stock', [], ['front34', 'front', 'side', 'rear34', 'rear', 'grille', 'bay', 'wheel'])
    await job('grille', [GRILLE], ['front34', 'grille']); await job('intake', [INTAKE], ['grille', 'bay']); await job('grille-intake', [GRILLE, INTAKE], ['front34', 'front', 'grille', 'bay', 'duct'])
    await job('studio-front', [GRILLE, INTAKE, DUCTS], ['front34', 'grille'], 7)
    await ctx.close()
    for (const [n, w, h, d] of [['page', 1440, 900, 1], ['phone', 390, 844, 2]]) { ctx = await context({ viewport: { width: w, height: h }, deviceScaleFactor: d }); p = await open(ctx); await p.waitForTimeout(3600); await p.screenshot({ path: path.join(dir, n + '-stock.png') }); await pick(p, 'Engine', INTAKE); await p.waitForTimeout(3600); await p.screenshot({ path: path.join(dir, n + '-intake.png') }); await pick(p, 'Front', GRILLE); await p.waitForTimeout(3600); await p.screenshot({ path: path.join(dir, n + '-grille-intake.png') }); await p.reload(); await p.evaluate(() => fit.ready); await p.waitForTimeout(3600); await p.screenshot({ path: path.join(dir, n + '-reopened.png') }); await ctx.close() }
    console.log('renders in ' + dir)
  }
} catch (e) { failed++; console.log('FAIL stopped: ' + e.message.split('\n').slice(0, 4).join('\n')); if (problems.length) console.log(problems.slice(0, 5)) } finally { await browser.close() }
console.log(`\n${passed} passed, ${failed} failed`); process.exitCode = failed ? 1 : 0
