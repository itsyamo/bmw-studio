// Which shells of the source model are used, what they are made of, and which part of the car they belong to.
// `panel`, `finish`, `omitted` and the base colours come unchanged from tools/prepare.mjs in G80 Studio, so the body,
// cabin and engine bay are the same as Studio's. `classify` below puts the factory front end back and names the pieces
// that the fitter can take off or refinish.

export const colors = {
  Plate: [0xd9dadb, 0.42, 0],
  Paint: [0xf4f4f2, 0.395, 0.09],
  Bumper: [0xf4f4f2, 0.394, 0.09],
  Antenna: [0x101112, 0.24, 0.18],
  MirrorCap: [0x171719, 0.23, 0.21],
  Splitter: [0x202124, 0.24, 0.26],
  Skirt: [0x222326, 0.24, 0.28],
  Spoiler: [0x202227, 0.24, 0.3],
  DashTop: [0x242427, 0.56, 0.01],
  CabinTrim: [0x171819, 0.26, 0.22],
  Seat: [0xbd1521, 0.49, 0.01],
  RedTrim: [0xb81723, 0.5, 0.01],
  EngineCover: [0x232327, 0.5, 0.18],
  Window: [0x0b131a, 0.11, 0.33, 0.71],
  Headlight: [0x334058, 0.06, 0.15, 0.24],
  Duct: [0x0b0c0e, 0.65, 0.22],
  RedGlass: [0xcb0012, 0.16, 0.26, 0.62],
  Mirror: [0xb7c1cc, 0.06, 0.95],
  Tail: [0xb90611, 0.19, 0.55],
  Chrome: [0xc4c6cc, 0.18, 0.9],
  Wheels: [0x32343a, 0.31, 0.7],
  Brakes: [0xc70b0d, 0.29, 0.4],
  Gloss: [0x101115, 0.21, 0.42],
  Satin: [0x24262b, 0.53, 0.25],
  Plastic: [0x2a2b2e, 0.46, 0.1],
  Lens: [0xc1c8d0, 0.14, 0.91],
  Metal: [0x656970, 0.29, 0.72],
  Rotor: [0x888989, 0.46, 0.86],
  Running: [0xedf5ff, 0.22, 0.5],
  Projector: [0x6d7a90, 0.22, 0.7],
}

export function omitted({ id, key, m, x, X, y, Y, z, Z, idx }) {
  if (key === '33.115' || key === '33.33') return true
  if (id === 6 || ['107.7', '107.8', '117.0', '49.1'].includes(key)) return true
  // Remove the aftermarket turbo and bright plumbing, including the hose clips.
  if (
    [69, 70, 34, 36, 37, 94, 95, 96, 97].includes(id) ||
    (id === 57 && y > 55.9 && Y < 56.7 && x > 1.1)
  )
    return true
  if (id === 59 && y > 55.65 && Y < 56.6 && x > -0.13 && X < 0.14) return true
  // Entire factory inserts, radar, tires, discs, hardware and wheel faces.
  if (id === 116 || [45, 86, 83, 96, 97, 5].includes(m) || ([59].includes(id) && Z < 2.1 && z < 0.6))
    return true
  if (
    [63, 57].includes(id) &&
    y > 57.25 &&
    Z < 2.1 &&
    Math.max(Math.abs(x), Math.abs(X)) < 2.7 &&
    key !== '57.0'
  )
    return true
  if (['50.3', '50.4', '50.5', '59.7', '61.60', '63.55'].includes(key)) return true
  // Remove the donor's small Competition scripts. Keep the main M3 emblems.
  if ((m === 15 || m === 77 || m === 88) && y > 53.64 && Y < 53.9 && z > 2.52 && Z < 2.66) return true
  if (y < 41.31 && Y < 41.32 && z > 3.56 && Z < 3.6 && x > 1.26) return true
  if (['105.33', '59.41'].includes(key)) return true
  if ((id === 64 && y > 57.7 && Z < 2.7) || (id === 94 && y > 57.9)) return true
  if (key === '67.5' || id === 100 || (id === 95 && y > 57.9)) return true
  if (y > 58.75 && x > -0.99 && X < -0.55 && z > 2.29 && Z < 2.45) return true
  if (id === 63 && z > 1.01 && Z < 1.37 && x * X > 0 && X - x > 0.4 && y > 58.38) return true
  // Replace the donor bumper add-ons, wheel faces, shifter and stereo.
  if (['58.36', '40.0', '55.54', '55.55', '55.56', '6.1', '6.2', '6.3', '6.4'].includes(key)) return true
  if (
    [2, 44].includes(m) ||
    ([117, 63].includes(id) && y > 57 && z > 0.93 && Z < 2 && Math.abs(x + X) > 6.2)
  )
    return true
  if (id === 63 && Math.abs(x + X) > 2.3 && Z < 1.44 && y > 58.4) return true
  if ([58, 59, 65, 66].includes(id) && y > 42.6 && Y < 45.2 && z > 2 && idx.length >= 1500) return true
  if (x > -0.26 && X < 0 && y > 50.75 && Y < 51.12 && z > 2.33 && Z < 2.8) return true
  return false
}
export function panel({ id, m, key, x, X, y, Y, z, Z }) {
  if (key === '55.1' || [29, 31].includes(m) || (id === 55 && y > 58)) return 'Hood'
  if (Y < 43.2 && z > 2.44 && x > -2.45 && X < 2.45 && y < 42.74 && key !== '54.27') return 'Trunk'
  const side = x + X > 0 ? 'R' : 'L',
    near = Math.min(Math.abs(x), Math.abs(X)),
    far = Math.max(Math.abs(x), Math.abs(X))
  if (x * X < 0 || y < 44.77 || Y > 53.26 || z < 0.91 || near < 2.1 || far < 2.52) return 'Body'
  if (
    [5, 6, 7, 45, 86, 97, 96, 83].includes(m) ||
    id === 54 ||
    id === 61 ||
    id === 66 ||
    id === 14 ||
    id === 23
  )
    return 'Body'
  if (near < 2.45 && Z < 2.1 && id !== 63) return 'Body'
  if (id === 63 && ['63.56', '63.57'].includes(key)) return 'Body'
  if ([16, 33].includes(m) || id === 52) {
    if (near < 2.7 && Y > 51.75 && Z < 3.6) return 'Body'
  }
  if (id === 117 && Z > 4.95) return 'Body'
  if (id === 53 || id === 60 || id === 59 || m === 70 || Y < 48.81) return 'R' + side
  if (id === 56 || m === 24 || y > 48.48) return 'F' + side
  return 'R' + side
}
export function finish(a) {
  const { m, id, key, x, X, y, Y, z, Z } = a
  if (key === '57.0') return 'Bumper'
  if (key === '54.3') return 'Antenna'
  if (['106.19', '107.3', '57.34', '57.35'].includes(key)) return 'MirrorCap'
  if (['107.7', '107.8', '117.0', '6.0', '6.5'].includes(key)) return 'Splitter'
  if (['106.2', '106.3'].includes(key) || id === 49) return 'Skirt'
  if (id === 118 || key === '117.51') return 'Spoiler'
  if (key === '61.39' || key === '109.6') return 'DashTop'
  if (['52.16', '52.1', '88.18', '88.19', '52.18', '88.23', '105.3'].includes(key)) return 'CabinTrim'
  if (m === 20 || m === 42) {
    if ([78, 80].includes(id) || key === '79.0') return 'RedTrim'
    return 'Seat'
  }
  if (key === '62.0') return 'EngineCover'
  if (m === 0) {
    if (['63.5', '63.4'].includes(key)) return 'Duct'
    if (
      ['54.0', '55.1', '52.46', '53.23', '57.0', '54.3', '54.18'].includes(key) ||
      id === 56 ||
      (id === 53 && y > 44.8) ||
      (id === 55 && z > 2.7)
    )
      return 'Paint'
    if (['52.41', '52.42', '52.43', '52.44', '59.12', '59.13', '57.6', '57.7'].includes(key))
      return 'Tail'
    if (id === 59 && Z < 2.1 && z < 0.6) return 'Rotor'
    if ((id === 58 && y > 58.8 && z > 2) || (id === 59 && y < 41.4 && z > 3.3)) return 'Chrome'
    if (id === 62 && z > 2.2 && y > 57) return 'Lens'
    return 'Satin'
  }
  if ([11, 31].includes(m)) return 'Paint'
  if ([24, 70, 98].includes(m)) return 'Window'
  if (m === 21) return y > 55 ? 'Headlight' : 'Mirror'
  if (m === 27) return 'Headlight'
  if (m === 84) return 'RedGlass'
  if ([9, 10].includes(m)) return m === 9 ? 'Running' : 'Projector'
  if (m === 12) return 'Gloss'
  if (id === 38) return 'Satin'
  if (m === 97) return 'Wheels'

  if (m === 6) return 'Brakes'
  if ([3, 41, 47, 54, 77, 91].includes(m)) return 'Gloss'
  if ([34, 76].includes(m)) return 'Metal'
  if (m === 15) return 'Chrome'
  if (m === 46 || m === 48 || m === 56) return 'Plastic'
  return 'T' + m
}

// Factory pieces that Studio leaves out because it fits its own grille, splitter and carbon trim there.
const RESTORE = {
  '116.154': 'gframe',
  '63.8': 'gbars', '63.9': 'gbars', // parking sensors on the lower grille
  '107.9': 'gemb', '107.10': 'gemb', '107.12': 'gemb', '114.2': 'gemb',
  '117.0': 'fblade', '107.7': 'fblade', '107.8': 'fblade', '49.1': 'fblade',
  '63.4': 'duct', '63.5': 'duct',
  '63.0': 'frefl', '63.1': 'frefl',
  '106.4': 'ventem', '106.5': 'ventem', '106.6': 'ventem', '106.7': 'ventem', '114.0': 'ventem', '114.1': 'ventem',
  // the donor car's bumper flicks: only shown when that part is fitted
  '117.1': 'flicks', '117.2': 'flicks', '117.3': 'flicks', '117.4': 'flicks'
}
// Backing strips of the donor's Competition scripts. The stock car here is a plain M3.
const DROP = ['107.11', '63.23', '63.22', '63.60', '63.61', '117.27', '117.28']
const SLOT = {
  '55.1': 'hood', '52.46': 'trunk', '54.3': 'fin', '106.2': 'skirt', '106.3': 'skirt',
  '117.7': 'vent', '117.10': 'vent', '106.0': 'diff', '106.1': 'diff',
  '117.51': 'spoiler', '118.0': 'spoiler', '118.1': 'spoiler', '118.2': 'spoiler',
  '8.0': 'frefl', '8.1': 'frefl', '39.0': 'rrefl', '39.1': 'rrefl', '60.23': 'rrefl', '60.24': 'rrefl',
  '102.0': 'roundelF', '73.45': 'ringF', '102.2': 'roundelR', '74.53': 'ringR',
  '105.34': 'tbadge', '105.35': 'tbadge', '114.3': 'tbadge',
  '38.0': 'plate', '58.37': 'pframe'
}
// Finishes for the factory car, where Studio uses carbon or its own colour.
const FACTORY = { MirrorCap: 'Gloss', Splitter: 'Gloss', Skirt: 'Gloss', Spoiler: 'Paint' }

// b: shell bounds in Studio metres. Returns null for shells that are not used.
export function classify(a, b) {
  const { key, id, m } = a
  if (DROP.includes(key) || m === 29) return null
  let slot = RESTORE[key], style = finish(a), where = panel(a)
  if (!slot && id === 116) {
    const near = b[0] * b[1] < 0 ? 0 : Math.min(Math.abs(b[0]), Math.abs(b[1]))
    slot = near > 0.7 ? 'body' : near > 0.255 && b[3] < 0.39 ? 'hex' : 'gbars'
  }
  if (!slot && omitted(a)) return null
  slot ??= SLOT[key] || (id === 117 && b[4] > 2.1 && b[3] < 0.4 ? 'tips' : m === 9 ? 'drl' : 'body')
  if (key === '38.0') style = 'Plate'
  if (slot === 'body' && style === 'MirrorCap') slot = 'mirror'
  return { slot, style: FACTORY[style] || style, panel: where }
}
