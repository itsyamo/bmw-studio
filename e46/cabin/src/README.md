# E46 M3 cabin

US left-hand-drive coupe, six-speed manual, black Nappa, titanium trim. Every shape is modeled here in code from public reference photos. No downloaded 3D files. The roundel on the wheel is the site's own `e46/t_logo.jpg`.

The page needs four files: `cabin.js`, `cabin.bin`, `keys.webp` and `face.webp`. Nothing in `src` is loaded by the page.

## Rebuild

    node art.mjs                 legends and gauge faces -> keys.webp, face.webp
    node build.mjs --draft       coarse shapes, about 2 minutes
    node build.mjs --rays=96     full quality, about 5 minutes
    node build.mjs --only=seat   redo one module, reuse the rest

Shapes are cached in the temp folder, draft and full apart. After a change to `kit.mjs`, name every module in `--only` or empty the cache. The scripts borrow meshoptimizer from `g80/node_modules`, and sharp and Playwright from `e46/s54-engine/node_modules`.

## How it works

- `dash`, `cluster`, `stack`, `wheel`, `console`, `seat`, `rear`, `doors`, `liner` and `floor` hold the parts. Each lists its pieces as `tasks`.
- `kit.mjs` and `bits.mjs` are the modeling tools. `skin.mjs` is the inside of the bodywork: parts must stay within it or they show through the outside.
- `bake.mjs` traces daylight through the car's own window openings, leaves out faces no camera can reach, and packs `cabin.bin`.
- `EYES` in `bake.mjs` lists where the inside cameras sit. If a view in `cabin.js` moves, update it there and rebuild, or faces may be missing.
