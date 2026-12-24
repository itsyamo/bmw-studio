# G80 M3 • six-speed manual

The factory checkpoint is the standard manual M3 sedan. The G80 Studio body was adapted for this trim. The original donor title appears in the credits. The automatic controls and Competition markings were removed, including the script on the console behind the parking brake. The optional badge products keep their catalog names.

Open [M3 Studio](../README.md) and choose **G80 → Explore → Inside → Shifter**. Switch back with **Outside**. The shared studio loads the prepared assets, so an npm install is only needed for source edits or tests. To launch from the repository root, use `node tools/serve.mjs --open`. The direct `/g80/` route contains the standalone fitter. Keep the full directory tree together to use the shared lighting, roads, build links and camera tools.

## What to expect

- **It always opens as stock.** The last build is saved in the browser and offered above "Stock car" with a **Load it** button. Up to five earlier builds are kept, and builds saved by the previous version of this page are picked up too.
- **The grille from G80 Studio** is AutoTecknic's Dry Carbon Competizione Sport Grille, under Front. The match was made by comparing Studio's grille with the store photos. The gloss black, Redline and M3 CS grilles share its shape.
- **The RK Tunes front mount intake** has its own Engine tab. It fits with any grille, and starts with dark red filters and white tubes.
- **Six lights** provide Studio, Daylight, Golden hour, Alpine, Garage and City lights. Exposure, direction, main intensity, environment fill, warmth and shadows are independent of saved builds.
- **Doors** opens any of the four doors and the trunk. The sill stays on the body. The rear plate and compatible fitted lid components follow the hinge. Entering Roller closes the panels until you return.
- **Inside** offers nine interior cameras. The driver display follows the simulated speed during a roller. Gear and engine speed are illustrative. The shift lever and wheel are static.
- **The picture sharpens when you stop moving.** While the car turns you see a quick version. Then the page averages more pictures into it for up to three seconds, which smooths edges, shadows and reflections, and stops drawing.
- **The stock engine bay has its air boxes.** Fitting the RK Tunes intake takes them out, and removing it puts them back.
- **Prices** come from the stores, on the dates shown on the page. A part without one says "Price not listed" and is left out of the total, which says so. To add such a part, give it `null` as its price in `parts.js`.
- **Share links** hold the parts, finishes, ride height and paint. Parts that are no longer in the list are skipped and counted.

## Files

| File | What it is |
| --- | --- |
| `index.html`, `app.js` | Page, camera, parts list, saved builds |
| `parts.js` | Catalog, finishes, and which shapes each part uses |
| `build.js`, `fit.js`, `model.js` | Shapes for the catalog parts, the car's measured surfaces, loading |
| `engine.js` | Built from `src/`. Do not edit it by hand |
| `src/studio/` | Adapted G80 Studio grille, corner ducts, intake, coolers, lip, cabin and engine bay details |
| `src/light.js` | The six lighting setups and their settings |
| `src/ground.js`, `src/shade.js` | What the car stands on and in front of, and the shadow it throws there |
| `src/real.js`, `src/finish.js` | How paint, plastic, carbon, metal and glass respond to light, and which part gets which |
| `src/frame.js` | Exposure, glow, contact shadows and the sharpening while nothing moves |
| `src/airbox.js` | Factory air boxes and ducts |
| `src/manual.js` | Manual console, leather gaiter, insert, trim, switch banks and machined iDrive dial |
| `src/cockpit.js` | Instrument display, media keys, climate switches and backlit legends |
| `src/engine.js`, `src/car.js` | The renderer that ties these together, and the car itself |
| `src/grilles.js`, `src/ducts.js` | The other grille and vent styles |
| `daylight.hdr` | Dim fill light for Studio. Its softboxes are drawn in `light.js` |
| `car.glb`, `tables.json` | The car, split into the pieces parts replace, and its measured surfaces |
| `wheel.json`, `t_wheel.jpg`, `t_badge.jpg` | Factory 826M wheel faces and the BMW roundel |

## Change it

Edits to `index.html`, `app.js`, `parts.js`, `build.js`, `fit.js` and `model.js` need no build. Use the following commands in this directory after editing `src/`.

```sh
npm ci
npm run build
npm test
```

`npm test` drives the page in installed Chrome. If G80 Studio is in a folder named `g80-studio` beside this repository, or `G80_STUDIO` points to it, the test also compares the front-end geometry with Studio's own code, vertex by vertex. `npm test -- --shots` writes renders to `work/renders`.

### Rebuild the car

This is only needed to change how the car is split. Put the [original GLB](https://media.githubusercontent.com/media/never-wet/never-wet.github.io/HEAD/car/models/2021_bmw_m3_competition_g80.glb) at `work/source.glb` and run `npm run prepare-car`. The tool checks the file's SHA-256, `71eb2e0b04581a1380f27d01fc395191bec4cc7e91589c06499842bdd236818b`. Git ignores `work`. `tools/prepare-wheel.mjs` says how to remake `wheel.json`.

## Six-speed reference

The [original BMW shift knob and boot, 25 11 8 097 174](https://www.bimmerworld.com/Driveline-Shifter/Shifters-Parts/Leather-Manual-Shift-Knob-Boot-BMW-G8X-25118097174.html), the [installed G80 console](https://machineswithsouls.com/g80-m3-one-year/), the [shift pattern and cuff](https://www.motor1.com/news/697999/most-powerful-manual-transmission-cars/) and [manual switch layout](https://www.slashgear.com/1279419/2023-bmw-m3-manual-review/) guided the model. The boot has a rectangular retaining flange, uneven tension around its folds, two sewn edges and a bound neck below the brushed collar. The separate grip has recessed seam lines and a domed insert with reverse to the left of first. The stamped diagram and switch legends are procedurally drawn. The center dial sits aft of the shifter.

The geometry is scaled visually to this console. The split seatbacks, cargo carpet, storage nets and sill were checked against [G80 trunk photography](https://www.webcg.net/articles/-/47293). The parcel shelf light and window bounce are local approximations. No reference photos are packed into these components.

## Limits

- Catalog parts are modeled from store photos and fitted to this body. Their exact clearances are unknown.
- The factory air boxes are original shapes estimated from photographs. The RK tubes and filter sizes are visual approximations, as in G80 Studio.
- The backdrops use single photographs with projected ground surfaces. Nearby objects may stretch at some angles. The Golden hour roadway is procedural.
- The manual transmission was specified. Body-colored lip spoiler, gloss black mirror caps, 826M wheels, red and black cabin and blue calipers are example factory options. A matching VIN, trim sheet and individual paint code were unavailable.

## Credits

- Car: [2021 BMW M3 Competition (G80)](https://sketchfab.com/3d-models/2021-bmw-m3-competition-g80-a9027a26b7ee4da4b564d939b6c27559) by [DisneyCars](https://sketchfab.com/supercarmodels), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The derived model has separate panels, standard M3 badges, a replacement manual console, a new roof, custom materials, baked shading, rescaled axes and compression. Preinstalled aftermarket parts were removed.
- Factory 826M wheels: [2021 BMW M3 (G80)](https://sketchfab.com/3d-models/2021-bmw-m3-g80-f153f11578314facb9f03ff96b3eed7a) by [twr422](https://sketchfab.com/twr422), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The adapted wheels use factory widths with new barrels, caps and bolts.
- [Local lighting credits](../lighting/README.md) cover the six HDRs and road textures, all CC0 from Poly Haven.
- The air boxes, manual controls, instrument faces and lighting treatments were made for this project.
- [three.js](https://threejs.org/) and [meshoptimizer](https://github.com/zeux/meshoptimizer)'s decoder, both MIT, are inside `engine.js`.
- [Barlow](https://github.com/jpt/barlow) by the Barlow Project Authors, SIL Open Font License 1.1, in `fonts/OFL.txt`.

BMW and M marks identify the vehicle. This page is not connected to BMW, IND Distribution or RK Tunes.
