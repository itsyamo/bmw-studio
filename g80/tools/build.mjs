// Bundles src/ into engine.js, the one script the page needs besides its own. three.js is included, so the page loads nothing from other sites.
import path from 'node:path'
import fs from 'node:fs'
import { fileURLToPath } from 'node:url'
import { build } from 'rolldown'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const three = JSON.parse(fs.readFileSync(path.join(root, 'node_modules/three/package.json'))).version
await build({
  input: path.join(root, 'src/main.js'), cwd: root, platform: 'browser', logLevel: 'warn',
  output: {
    file: path.join(root, 'engine.js'), format: 'iife', minify: true,
    banner: `/* Built from src/ by tools/build.mjs. Renderer, front-end parts and engine bay adapted from G80 Studio.\n   Includes three.js ${three} (MIT, Copyright 2010-2026 three.js authors) and meshopt_decoder (MIT, Copyright Arseny Kapoulkine). Details in README.md. */`
  }
})
// The bundled GLSL templates contain padded blank lines and spaces before
// tabs. Normalize only that whitespace so fresh builds pass git diff --check.
const output = path.join(root, 'engine.js')
const source = fs.readFileSync(output, 'utf8')
fs.writeFileSync(output, source.replace(/[ \t]+$/gm, '').replace(/^ +(?=\t)/gm, ''))
console.log('engine.js', (fs.statSync(path.join(root, 'engine.js')).size / 1024).toFixed(0), 'KB')
