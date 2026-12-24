// Everything the page's own scripts use from here: the renderer, two maths helpers, and Studio's fitted parts.
import { Engine, SHIFT } from './engine.js'
import { M4, V } from './math.js'
import { finish } from './finish.js'
import { grille, ducts, intake, camera, trim, molding, skin, FRAME, WHITE, RED } from './studio/front'
import { splitter } from './studio/splitter'
import { grilles } from './grilles.js'
import { vents } from './ducts.js'

const mat = (d) => (d ? finish(d, false) : undefined)
const STUDIO = {
  shift: SHIFT,
  grille: (d, line) => grille(mat(d), mat(line)), ducts: (d) => ducts(mat(d)), splitter: (d) => splitter(mat(d)),
  intake: (tube, filter) => intake(tube, filter), styled: (k, d) => grilles(k, mat(d)), vents: (k, d) => vents(k, mat(d)), WHITE, RED
}
Object.assign(globalThis, { Engine, M4, V, STUDIO })
