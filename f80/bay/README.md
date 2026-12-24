# F80 M3 • factory S55 engine bay

The stock engine bay under a hood that opens. It is a visual model, shaped by eye from public photographs to fit this viewer's F80 body. Nothing here is a measurement, and it cannot show whether a real part fits.

## Files

| File | Purpose |
| --- | --- |
| `bay.js` | Runtime. Defines `window.F80Bay`, the finishes, the printed labels and the carbon braid |
| `bay.bin` | All geometry with baked shading, gzipped (3.1 MB, 483,770 triangles, 45 meshes) |
| `build/` | Everything that makes and checks `bay.bin`. Not needed by the site |
| `review/` | Renders of the finished model. Not needed by the site |

Only `bay.js` and `bay.bin` ship. There are no image files and no outside libraries. Reading and uploading the bay takes about 0.15 s on an integrated Intel GPU, after the download.

## Using the bay

Select **F80 → Explore → Engine bay**. Drag to orbit and scroll or pinch to inspect the engine. With the hood open the camera can approach to 0.75 m. Select an exterior or cabin view to close it. Shoot remembers the hood position when you return.

The viewer loads `bay.js` before the application and the launcher allows both runtime files. The principal calls in `f80/app.js` are shown below.

```js
F80Bay.split(PIECES)                        // before the pieces are uploaded: sets the model's own flat tray apart
hoodRig = await F80Bay.setup(E, P2)         // P2 is the live body paint, so the bay follows the color
hoodRig.bind(items, RIDE + dropMM/1000, !!imp)  // at the end of refresh(), every time the item list changes
E.hoodAt = 0 … 1                            // shut … open, drawn from the next frame
VIEW.bay = F80Bay.view                      // [yaw, pitch, distance, target]
```

- **Parts on the hood** need `lid: true` on their item, or the slot `hood`. The stock hood, both carbon hoods and the hood badge then swing together. A carbon hood gets a carbon frame underneath.
- **Ride height** comes in through `bind`. Pass the same offset the body uses.
- **An imported model** turns the bay off (third argument of `bind`). `fit.hasBay` reports this. `garage/vehicle.js` already reads it and `E.hoodAt`.
- **While the hood is up**, `bay.js` hides the model's flat tray and hood pan and swaps in a cabin mesh without the trough wall that would stand in front of the windshield. All of it is put back when the hood shuts.
- **If loading fails**, `setup` throws. The viewer logs a warning and keeps the car available with the hood closed.

## Build and check

Node (tested on version 26). The build has no packages to install. The check uses the Playwright setup in `e46/s54-engine/tools`.

```sh
node f80/bay/build/build.mjs                    # writes bay.bin, about half a minute
node f80/bay/build/build.mjs --draft --out=x.bin   # fewer shading rays
node f80/bay/build/check.mjs                    # headless, no server, about a minute
```

| Source | Contents |
| --- | --- |
| `motor.mjs` | Engine cover, charge cooler, pipes, oil filter housing, tanks, hoses |
| `bay.mjs` | Body, towers, brace, air boxes, front panel, latches, cowl, seals, lamp backs, labels |
| `hood.mjs` | Hood frame, hinges, gas struts and the linkage that sets the hood's path |
| `kit.mjs` | Modeling tools |
| `bake.mjs` | Shading, hidden-surface removal, packing |

`check.mjs` compares the shut car with and without the bay (stock, both carbon hoods, lowered, another paint) and expects the same picture. It then opens the hood in each state, takes over the camera halfway, goes into the cabin and back, compares with the factory car, loads a visitor's model, and fails on any logged error. Once the viewer includes the bay, the shut car is compared with the bay meshes hidden instead.

## Limits

- Sizes and positions are visual estimates. Areas photographs do not show, such as low in the bay and behind the air boxes, are simplified or left dark.
- No hood insulation pad is modeled. The reference photos show the bare painted frame, and I could not confirm a pad for this car.
- The hinge is a working four-link approximation. Its link lengths were chosen to clear this body, not taken from BMW.
- Under the raised GTS-style hoods the frame keeps the stock hood's height, so it does not follow their dome.
- The small labels and barcode patterns are decorative. Use the service information for the real vehicle when working on a car.
- The first frame after opening takes longer (about 0.3 s on integrated graphics) because the viewer redoes its own shading. While open, a full-quality frame costs roughly twice as much as with the hood shut. The viewer's automatic quality setting covers this during movement.

## Visual references

Used for looking only. No photograph, scan or manufacturer file is included or traced.

- [2018 M3 Competition, Bring a Trailer](https://bringatrailer.com/listing/2018-bmw-m3-competition-package-executive-package/)
- Wikimedia Commons: [2015 M3 engine](https://commons.wikimedia.org/wiki/File:Engine_-_2015_BMW_M3_(15820478707).jpg), [second view](https://commons.wikimedia.org/wiki/File:Engine_-2_-_2015_BMW_M3_(15820229729).jpg), [M4 engine room with the hood underside](https://commons.wikimedia.org/wiki/File:The_engine_room_of_BMW_M4_(F82).JPG), [M4 CS](https://commons.wikimedia.org/wiki/File:2018_BMW_M4_CS_Engine.jpg), [M4](https://commons.wikimedia.org/wiki/File:BMW_M4_engine_(20394482883).jpg)
- [Mishimoto, S55 charge cooler](https://www.mishimoto.com/engineering/2020/02/bmw-m2c-m3-m4-performance-a2w-intercooler-2015-2020)
- Installation guides showing the stock parts: [Dinan](https://cdn.shopify.com/s/files/1/0829/0477/6985/files/DIN_D760-0045Instructions.pdf), [Eventuri](https://www.mtk-tuning.com/media/documentspdf/Eventuri/EVE-F8XMV2-CF-INT%20BMW-F80-M3-F83-M4.pdf), [Injen](https://injen.com/pdf/186789)
