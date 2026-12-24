# M3 Studio

Explore, fit parts, examine the S54 and photograph three generations of M3 in one local app.

## Open the studio

On Windows, double-click **[Start M3 Studio.cmd](Start%20M3%20Studio.cmd)** from the extracted project. It runs the included Node server on the loopback interface and opens the local site. Leave the terminal open while using the app. Press Ctrl+C there to stop it. The launcher needs Node.js 22 or newer. No package install, account or online service is required to use the prepared assets.

On other systems, run `node tools/serve.mjs` in this folder and open [M3 Studio](http://127.0.0.1:8046/). Use a modern browser with WebGL 2, hardware acceleration and `DecompressionStream`. Current desktop Chrome or Edge works well for clip export. Keep the folder structure intact. Directly opening the HTML on disk will block model loading. The launcher serves a limited set of app assets. A general file server in the project root could also expose development files and private source references.

| Choose a car | Engine | Catalog | Suggested first stop |
|---|---|---:|---|
| [E46 M3 coupé](http://127.0.0.1:8046/#e46/explore) | S54B32 • six-speed manual | 96 | Raise the hood, then open the [engine stand](http://127.0.0.1:8046/#e46/engine). |
| [F80 M3 sedan](http://127.0.0.1:8046/#f80/explore) | S55 • six-speed manual | 185 | Select **Inside → Steering**, **Shifter** and **Pedals**. Try **Engine bay** from Outside. |
| [G80 M3 sedan](http://127.0.0.1:8046/#g80/explore) | S58 • six-speed manual | 204 | Select **Inside → Shifter**, then check the intake and grille. |

Each chassis starts in its factory configuration. Saved builds are offered for explicit restoration. An intentionally opened build link applies that recipe. Use the chassis selector to switch between cars in the same session.

## Use the car

- **Explore** supports drag to orbit, pinch or scroll to zoom, camera buttons and interior views. On the G80, **Doors** controls individual doors and the trunk. Selecting a moving shot closes open panels and restores them afterward.
- **Parts** lets you search and install parts, choose variants and compare the result with Stock. Open the build summary to manage saves or copy a build link. A link carries the selected catalog items, paint, finish and supported options. A recipient needs the same site and catalog. A loopback link works on a machine running its own copy. Local GLB files and browser saves stay out of the link.
- After fitting parts or a finish, select the split icon beside **Stock / Your build**. The two sides use the same camera and lighting. Drag the divider, use **Center** to reset it or **Save PNG** to keep a comparison. **Done** returns to the previous car, angle and comparison setting. On a small screen use **More** beside **Shifter** for the other cabin views.
- On the **F80**, use **Parts → Interior** to try Silverstone, Black, Sakhir Orange or Sonoma Beige Merino leather. Switch between Extended and Full coverage and choose carbon fiber, aluminum or gloss black trim. Stock comparison brings back the factory colors. **Explore → Engine bay** opens the S55 hood. The 2018 Competition Package car has the clutch pedal and six-speed manual transmission.
- On the **G80**, choose **Engine → RK Tunes** and **Front → AutoTecknic Dry Carbon Competizione Sport Grille**. They can be fitted independently or together. Hood views show the different plumbing. Removing the intake reinstates the stock air boxes. [Open that two-part build](http://127.0.0.1:8046/#g80/parts?p=0&b=rk-tunes-s58-front-mount-intake.0.0~autotecknic-g8x-m3-m4-dry-carbon-competition-sport-front-grille.0.0) on the default port.
- The **paint** controls include factory swatches, custom colors and gloss, metallic, satin and matte finishes. The **lighting** menu switches between Studio, Daylight, Golden hour, Alpine, Garage and City lights. Adjust exposure, direction, key, fill, warmth and shadows. Look at the same frame with different settings to judge materials.
- On the **E46**, open the hood for the [installed view](e46/bay/README.md). Choose **Engine** for the [S54 stand](e46/s54-engine/README.md). The stand has linked parts, sections, passages, timing, teardown, assembly views and a gallery. From the other cars, **S54 stand** takes you to that engine, then back to your car when you leave.

## Continue from a review shot

Select **Gallery** on the car picker or open [the review gallery](review/). Select a still or pause a film and choose **Open in 3D**. Vehicle frames open in Shoot with their paint, parts, lighting and camera settings. Engine films open on the stand at the corresponding cycle angle or disassembly time. The stand fits the assembly to your window, so the framing can differ from the film.

The separate offline gallery opens from **Review.html** and needs no server to view its media. Start M3 Studio on its default port to use **Open in 3D** from that copy.

## Shoot a still or clip

1. Open **Shoot** on a car or from the S54 stand. On the E46 the extra camera button switches between the car and engine.
2. Choose **Photo** for a single frame, **Cinematic** for a camera move or **Roller** for a driving shot. **Road reel** starts with six angles. **Edit cuts** lets you change each camera, adjust its framing, move, add or remove shots and reset the sequence. Each reel holds two to eight shots. **After rain**, **Night tunnel**, **Alpine run** and **Last light** set up a scene in one tap.
3. Drag to reframe. Shift-drag, right-drag or two-finger drag pans. Scroll or pinch to zoom. Double-click resets the framing. **A → B path** lets you frame the first and last positions separately. Space toggles playback and H hides or reveals the interface.
4. Under **Adjust**, set lens, height, grade and resolution. Roller also has speed, shutter angle, wet pavement and lights. Sound is off initially. The speaker adds generated engine and road effects to moving Roller playback and exports. These are illustrative effects. The cars have no recorded dyno audio.
5. On the engine stand, open **Shoot → Cinematic**. **Six cylinders** runs a complete cycle in section. **Bore scan** and **Deck scan** move the cut through the assembly. Exit Shoot to resume the previous engine view.
6. **Save still** downloads a PNG. **Export clip** renders at 24 fps to MP4, or WebM if required by the browser. Adjusting the export size sets the longer edge to 1280, 1920 or 2560 pixels. The frame shape determines the other dimension. A slow GPU takes longer to finish. Cancel returns to the shot. Clip export requires WebCodecs and a supported encoder.

Use the link icon in the car camera toolbar to copy your shot. The link carries the catalog build, lighting, lens, grade, frame shape, timeline position, camera moves and any custom cuts. A linked shot opens paused. The recipient needs the same version of M3 Studio and can change the shot in place. A stock comparison shares the visible stock configuration. Local models and engine-stand sessions do not have shot links. Reloading the normal page starts at the factory checkpoint.

## Limits of the reconstruction

Catalog parts follow product photography and the surfaces of the supplied vehicles. The scenes demonstrate appearance and position. The road environments use photographic panoramas and modeled road surfaces. Nearby background objects can stretch, and the mirrors on rollers show the road without reflections of the car itself. Real fitment, clearances and installation instructions need independent verification. Catalog prices and variants are local snapshots from [IND Distribution](https://ind-distribution.com/) and [RK Tunes](https://www.rktunes.com/). No checkout is connected.

The original S54 assembly has 1,891 separately identified parts. The seven main-journal positions, cam centers and deck-to-pan-rail distance still depend on estimates. BMW's twelve paired clips retain 24 followers in this version. The brief specified 24 individual clips. Review the [acceptance report](e46/s54-engine/ACCEPTANCE.md), [references](e46/s54-engine/REFERENCES.md), [dimension log](e46/s54-engine/S54_dimension_log.csv) and [diagram coverage](e46/s54-engine/S54_callouts.csv) before using the geometry. The assembly and service motions are for study only.

## Project files

The runtime bundle contains the working app, media, editable engine scene and data tables. The project checkout also contains the build tools. Both use the same paths.

| Location | Contents |
|---|---|
| `index.html` and `garage/` | Navigation, vehicle and stand camera adapters, drawing controls, paint, roads, motion, audio, exporting and saved-build links |
| [Lighting](lighting/README.md) | Shared controls, HDRs, attribution and road texture references |
| `e46/` and `f80/` | Individual catalogs and geometry. Both use the WebGL renderer and normal reconstruction in `f80/` and fonts in `g80/`. |
| [F80 interior](f80/interior/README.md) and [S55 bay](f80/bay/README.md) | Six-speed cockpit, dashboard, instruments, upholstery, opening hood and visual reconstruction of the installed engine |
| [G80](g80/README.md) | The adapted G80 Studio car, controls, engine bay and build notes |
| [S54](e46/s54-engine/README.md) | Engine explorer, Blender scene, two GLBs, review materials and model-building notes |
| `tools/serve.mjs` and `tools/assets.mjs` | Local launcher and rules governing which assets can be read |

For development, use Node.js 22 or later and installed Chrome or Edge. In the checkout, run `npm ci` in `e46/s54-engine` and `g80`. From the project root, run `node --test tools/*.test.mjs`, then `npm --prefix e46/s54-engine test` and `npm --prefix g80 test`. To rebuild the E46 and F80 normal files after a car mesh change, run `node f80/shape-build.mjs`. The detailed model notes include regeneration instructions.

In the checkout, `node f80/bay/build/check.mjs` checks the hood animation and fit. `python tools/package_site.py` builds and checks an archive from the same file list used by the launcher. To run the integration suite against an extracted copy, set `M3_REVIEW_ROOT` to its **M3 Studio** folder and run `node --test tools/studio.test.mjs` in the original checkout.

## GitHub Pages for developer review

A static copy of the site can be published from a **gh-pages** branch at **/ (root)**. In the repository's **Settings → Pages**, choose **Deploy from a branch** and that source. BMW's diagrams and training document are not part of this repository.

After a source update, run the following in a clean checkout on the updated main branch. Review the proposed file list before the last command. The script creates a Pages commit using the runtime file list. It omits the Windows launcher, Node server, source recipes and reference documents. It includes the interactive models, editable Blender scene and their downloadable study material.

```powershell
git fetch origin
node --test tools/assets.test.mjs tools/pages.test.mjs
$site = python tools/pages.py
git ls-tree -r --name-only $site
git push origin "${site}:refs/heads/gh-pages"
```

The site uses relative paths so the car picker, shared builds, gallery and engine shots work below the project URL. The Pages branch has separate history from the development branch. Updates push normally without rewriting history.

## Credits and sharing

**Keep the existing noncommercial and share-alike terms in mind before distributing any build or rendered media.** This local review copy retains the original credits. The E46 and F80 use noncommercial assets, including a share-alike source on both cars.

**F80**
- Car: [2015 BMW M3 (F80)](https://sketchfab.com/3d-models/2015-bmw-m3-f80-547ab5f3b534473fbef71404bae708c5) by [Ddiaz Design](https://sketchfab.com/ddiaz-design), [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). Changes include 2018 lights, Competition trim, blank plate, smoothed surfaces.
- Wheels: [BMW 666M Wheels](https://sketchfab.com/3d-models/bmw-666m-wheels-f8cc659abf2147f8b39b16fdf1782b26) by [Kripdkaap](https://sketchfab.com/Kripdkaap), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Changes include resized to the factory widths, new barrel, deeper spokes, machined face, own tire.
- Cabin: [BMW M3 (F80)](https://sketchfab.com/3d-models/bmw-m3-f80-7be23191bef447f68133afbf63f1e669) by [Mona x Supercars](https://sketchfab.com/Car2022), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Changes include isolating the cabin, new steering wheel, seats, manual shifter, clutch pedal and displays, Silverstone leather, new lighting.

**E46**
- Car and cross-spoke wheel: [BMW M3 E46](https://sketchfab.com/3d-models/bmw-m3-e46-a067132c75f5456daa4f60c4001337d7) by [Lexyc16](https://sketchfab.com/Lexyc16), [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/). Changes include scaled to factory size, smoother panels, opened rear arches, fog lights and blank plate added, new paint.
- Style 67 wheel and fallback cabin: [BMW M3 Coupe (E46)](https://sketchfab.com/3d-models/bmw-m3-coupe-e46-f5f00aecf89845709d02be03a8007752) by [Mona x Supercars](https://sketchfab.com/Car2022), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Changes include resized to the factory widths, new barrel, cap and tire.

The E46 has new coupe interior geometry, gauges and trim, a hinged hood and a visual installation of the S54. The F80 has a hinged hood, a reconstructed S55 bay, a six-speed cabin with animated gauges, individual controls and revised trim, lighting and part surfaces. Both use recomputed shading normals.

**G80**

The body and original interior are adapted from [2021 BMW M3 Competition (G80)](https://sketchfab.com/3d-models/2021-bmw-m3-competition-g80-a9027a26b7ee4da4b564d939b6c27559) by [DisneyCars](https://sketchfab.com/supercarmodels), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The displayed car is configured as the manual M3. The 826M wheels are adapted from [2021 BMW M3 (G80)](https://sketchfab.com/3d-models/2021-bmw-m3-g80-f153f11578314facb9f03ff96b3eed7a) by [twr422](https://sketchfab.com/twr422), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). See the [full change notes and credits](g80/README.md).

**Shared material**

- The E46 and F80 use tire tread from the F80 model by Ddiaz Design, [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). The G80 has its own tires.
- Photographic environments and asphalt come from [Poly Haven](lighting/README.md). Original audio effects were generated with the Sound plugin and edited into short, local loops.
- Software includes [three.js](e46/s54-engine/assets/Three-LICENSE.txt), [meshoptimizer](g80/meshoptimizer-LICENSE.md), the [G80 three.js build](g80/three-LICENSE.txt) and [Mediabunny](https://mediabunny.dev/) 1.66.8 under [MPL 2.0](garage/vendor/Mediabunny-LICENSE.txt). The codec build uses the published npm package without source changes. Fonts are [Barlow](g80/fonts/OFL.txt) and [Inter](e46/s54-engine/assets/Inter-LICENSE.txt).

BMW and the M marks identify the vehicles. This independent project has no affiliation with BMW, IND Distribution or the parts manufacturers.
