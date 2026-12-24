# S54B32 engine stand

Open **M3 Studio → E46 → Engine** from the [shared launcher](../../README.md). The stand also works at `/e46/s54-engine/` on the same origin. Select **Gallery** to see five Blender photographs, exterior views, sections, exploded assemblies, two films, seven build stages and the downloadable files. Pick **Inspect in 3D** on a supported still or a paused film to continue at the corresponding view or time.

**Read [checks and limitations](ACCEPTANCE.md) before interpreting any dimension.** The engine is a full-scale mesh reconstruction of a US six-speed S54B32. The [reference ledger](REFERENCES.md) describes the evidence for each system. Major mating positions are still provisional. The model is intended for visualization and study.

## Getting around

| To inspect | Controls |
|---|---|
| A physical part | Select it in 3D or search by name, ID or diagram position under Parts. Use Focus, Isolate, Remove and Show all. The eye beside a group changes visibility. |
| Close detail | HD switches between the 1.49M and 3.11M triangle assemblies in place. Download GLB follows the active edition. The first HD request reads about 62 MB. |
| A cross-section | Choose **Section**, then the bore line, one of six cylinders or seven main journals, either cam, both cam axes, the block deck, the crank axis or the pan rail. Drag to position the cut freely. Reverse it for the opposite half. |
| Section surfaces | **Material** shows the cut finish for each material family. **Hatched** adds drafting lines. **Amber** gives every cut face the same highlight. Oilways, tubes and galleries stay open. |
| Coolant and gas paths | Passages → Cooling, Intake, Cylinder head or Exhaust. Select one connected space and adjust the housing opacity. The voids use separate geometry. |
| The crank and valves | Press play or drag the angle slider. Select a firing-order number to jump to that cylinder. Timing exposes the measured animation tracks, a draggable lift graph, VANOS spread controls and three layouts. |
| Assembly separation | Exploded → a callout or a group. Spread is a diagram control. For ordered release paths, choose Teardown or Bench. |
| A complete teardown | Teardown has 14 chapters. Select a release in the list or press play. Orbit to take over from the automatic camera. Follow resumes the moving view. |
| A single assembly | Bench lists 29 assemblies. Step forward or back, watch the operation, or inspect any part in detail. Close the bench to return to the previous position. |

The stand reads all 20 section positions from the active model. The **≈** on the position readout marks an estimate. The origin is where cylinder 1 crosses the crankshaft. X increases toward the flywheel, Y toward the exhaust and Z up the bores. **Shoot → Cinematic** includes **Six cylinders**, **Bore scan** and **Deck scan** on the assembled engine. Returning from Shoot restores the live section.

Drag to orbit, right-drag to pan, and scroll or pinch to zoom. When the canvas has focus, the arrows turn, plus and minus zoom and Space toggles play. Escape dismisses a modal or focus layer. Lighting uses the [same local environments and controls](../../lighting/README.md) as the vehicles.

Direct links support `?detail=full`, `?mode=timing`, `?mode=passages`, `?mode=section`, `?mode=exploded&group=HED`, `?part=ROT_piston_c1` and `?stage=1` through `?stage=7`. A checkpoint represents the components available at that stage.

The shared app can also open a gallery pose directly. For example, [the cylinder head](http://127.0.0.1:8046/#e46/engine?inspect=HED.webp) and [42 seconds into the teardown](http://127.0.0.1:8046/#e46/engine?inspect=S54-teardown.mp4&at=42) keep the car selector and shared controls in place. The stand opens paused. The file name picks a known gallery view, and `at` is the film position in seconds.

## Editable files

- [S54_engine.blend](S54_engine.blend) contains the full hierarchy, linked mesh data, named materials, custom properties, studio lights, packed environment and five cameras. Open it in Blender 5.3.1 or a compatible release. The scene is in metres, Z up. At 24 fps, frames 1–145 play the 720° cycle, followed by a hold. Frame 169 begins the teardown. Frame 2185 leaves the bare block. Select a mesh and make its data single-user before editing one instance independently. Animated channels can override manual transforms.
- [Full model](assets/S54_full.glb) and [real-time model](assets/S54_realtime.glb) carry the same IDs and origin. `S54_ROOT` rotates native Z-up geometry to glTF Y up. Descendants follow group → subassembly → part. Node extras use millimetres in the original engine axes. `S54_720_cycle` is 6 seconds and `S54_disassembly` is 84 seconds. Play one clip at a time. The [passage model](assets/S54_passages.glb) contains nine separate cavity meshes.
- [Parts](S54_parts.csv), [dimensions](S54_dimension_log.csv) and [callouts](S54_callouts.csv) are UTF-8. Component IDs are stable keys. Catalog references identify the diagram and position. The physical variant can differ from the supplied illustration, particularly the US exhaust.
- The Python recipes in [model](model/) are the design source. Start at [datums.json](model/datums.json), [build.py](model/build.py) and [interfaces.py](model/interfaces.py). Model solids are constructed with Manifold and exported as triangles. The native Blender file is editable mesh data. There is no STEP export.
- [Cycle film](review/S54-cycle.mp4) and [teardown film](review/S54-teardown.mp4) are silent 1080p30 H.264. The 24-second cycle film shows one cycle at a quarter of the GLB playback speed from four viewpoints. The teardown runs once from complete assembly to the block.

## Rebuild locally

The site uses checked-in runtime assets. No compiler or Blender installation is needed for normal viewing. For reproduction, run these commands in the engine directory. The build was tested with Python 3.12, .NET 8 SDK, Node 26, Chrome and Blender 5.3.1. Use a fresh Python environment with [requirements.txt](requirements.txt). The optional FFmpeg executable is for silent films. The browser tests intercept asset requests in memory.

A complete recipe build needs `S54-schematics/parts-key.csv`, a table of BMW parts catalog entries. That file, BMW's diagrams and its training document are BMW reference material and are **not included in this repository**, so stages that read the catalog will stop without it. The finished models, Blender scene and viewer are complete and need none of it. Do not commit BMW reference material here.

```powershell
python -m pip install -r requirements.txt
npm.cmd ci
dotnet build tools/reduce -c Release
dotnet build tools/travel -c Release
$env:S54_DETAIL = 'web'
foreach ($stage in 1..7) { python model/build.py $stage }
$env:S54_DETAIL = 'full'
python model/build.py 7
Remove-Item Env:S54_DETAIL
python tools/check_passages.py --export assets/S54_passages.glb assets/S54_realtime.glb assets/S54_full.glb
blender --factory-startup -b --python-exit-code 1 -P tools/blend_model.py
```

The last command rebuilds the Blender file from the full GLB. Save manual edits under a different name. The supplied edition includes the mechanical and playback checks below. The sweeps can take tens of minutes.

```powershell
python tools/interference.py web --sweep --withdraw
python tools/interference.py full --sweep --withdraw
python tools/glb_audit.py --delivery --thorough assets/S54_realtime.glb assets/S54_full.glb
python tools/check_exploded.py assets/S54_realtime.glb assets/S54_full.glb
foreach ($detail in 'realtime','full') {
  python tools/check_cycle.py "assets/S54_$detail.glb"
  blender -b --factory-startup --python-exit-code 1 -P tools/check_import.py -- "assets/S54_$detail.glb"
}
blender -b S54_engine.blend --python-exit-code 1 -P tools/check_import.py -- assets/S54_full.glb native
npm.cmd test
```

Set `CHROME` to the browser executable if autodetection fails. To refresh the deliverable media, use the same directory and the commands below. A browser must support WebGL 2. The large stills use Cycles and prefer an available GPU. Append `gpu=0` to the Blender command for CPU rendering.

```powershell
node tools/checkpoints.mjs
node tools/render.mjs all=1 width=2368 height=1600
node tools/render.mjs mode=exploded amount=1 labels=1 name=labelled width=2540 height=1736
node tools/bench-cards.mjs
blender -b S54_engine.blend --python-exit-code 1 -P tools/blend_shots.py -- width=2400 height=1680 samples=128 shots=Inlet,Exhaust,Nose,Top,Flywheel
$env:FFMPEG = python -c "import imageio_ffmpeg as f; print(f.get_ffmpeg_exe())"
node tools/film.mjs movie=cycle width=1920 crf=19
node tools/film.mjs movie=teardown width=1920 crf=19
node tools/gallery.mjs
```

To refresh the local Three.js module after dependency changes use `npm.cmd run vendor`. See [Three.js licensing](assets/Three-LICENSE.txt) and [Inter licensing](assets/Inter-LICENSE.txt). The studio environment is [Studio Small 02](https://polyhaven.com/a/studio_small_02) by Greg Zaal, CC0. Lighting and the nested gallery load from the same local origin. All S54 engine meshes were built in this project.
