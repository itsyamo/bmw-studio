# F80 M3 six-speed cockpit

The F80 starts as a left-hand-drive manual sedan with Silverstone Extended Merino and carbon trim. Under **Parts → Interior** you can change the upholstery, switch from Extended to Full coverage and fit aluminum, carbon or gloss black trim. Entering the cabin preserves the build. Stock switches back to the original interior and fitted factory parts, retaining your paint.

## Model

- The new wheel has a profiled leather rim, M tricolor stitching, a horn pad with inlaid roundel, cruise and media controls, mode keys and stalks. The steering column stays straight. This car has no paddles.
- The manual knob, R and 1–6 gate, metal collar, stitched and gathered shift boot, five-button switch pack, iDrive controller, parking brake and three pedals are separate geometry. The piece to the driver's left of the clutch is a fixed footrest.
- Four physical dial hands sit above an original textured instrument face. Speed and tachometer pointers, counterweights, digital display and suggested gear follow the roller settings. The estimated gear schedule is for the visual effect. The drive is silent until effects are enabled.
- The dash includes individual slats, thumbwheels, hazards, central locking, lighting, ignition, media and air controls. The iDrive 6-style screen is an original, static illustration with a fictional map. Labels and buttons are for inspection. They do not operate the car.
- Retained parts include the original dashboard shell and front and rear seat shapes. The front cushion inserts are relit using the surrounding upholstery. The piping and thread follow rays cast onto the original seat mesh. The M badges, release hardware, handles, switch packs and loudspeaker grilles add relief.
- During rollers the mirrors sample the same road and lighting as the main view. The virtual mirror angles are calibrated for a driver. They omit the cabin, moving vehicles and the body of the car.

## Assembly

`interior.js` reads `detail.bin`, `idrive.webp`, `legends.webp` and the existing BMW badge from `../../e46/t_logo.jpg`. The pack includes the index ranges to suppress in `../cabin.json`. A missing or incompatible pack leaves the source cabin available. New geometry uses positive X toward the front, positive Y up and positive Z toward the passenger. The input units are millimeters and the runtime units are meters.

Use Node and the `sharp` dependency in `../../e46/s54-engine`, plus Python with NumPy, SciPy and embreex. From this folder, run

```powershell
$stage = Join-Path $env:TEMP 'm3-f80-interior'
node src/create.mjs "$stage"
python src/pack.py "$stage" --rays=144
node ../bay/build/check.mjs
```

The packer traces local ambient occlusion against the retained interior. The renderer adds the selected environment, main light and windows at runtime. Updating `cabin.json` requires reviewing the connected-component masks in `src/pack.py` and repeating the fit checks.

## References

The model is a reconstruction for visual review. There are no measured switch or upholstery dimensions. No dealer photos, third-party screen captures or downloaded car textures are in the new detail pack.

- [2018 US six-speed M3 with Silverstone interior](https://carsandbids.com/auctions/36dPv7LA/2018-bmw-m3-competition-package) for the cabin, instrument layout, console opening, knob and seats.
- [Manual 2016 F80 console](https://carsandbids.com/auctions/rj7DDkjX/2016-bmw-m3-sedan) for the angled leather opening, switches and adjacent carbon console.
- [BMW F80/F82 technical training, section 6.3.2](https://s3.amazonaws.com/s3.bimmerfile.com/wp-content/uploads/2014/07/F80-F82-Complete-Vehicle-Tech-Info.pdf#page=109) for the US instrument scales.
- [BMW US 2018 M3 color and upholstery chart](https://www.auto-brochures.com/makes/BMW/3%20Series/BMW_US%20M3_2018.pdf#page=5) for the leather choices. Screen colors approximate those swatches and vary under each light.
- [2018 M3 steering-wheel details](https://www.carfax.com/Research-2018-BMW-M3_z34506) and [dashboard faceplate detail](https://www.redlineautoparts.com/bmw/2015-2020-f8x-m3-m4/) for control shapes.
