# E46 M3 • installed S54

Select **Engine bay** on the E46. The grille and hood rise together. The underhood view uses visible surfaces from the [same real-time S54](../s54-engine/README.md) as the engine stand. Use the stand for individual hardware, timing, sections and the full teardown. Open the front-end parts list to try a different hood or grille on the car.

## Where the model sits

The stand places its origin at cylinder 1 on the crankshaft. The display installation is a rigid transform. The car uses X forward, Y up and Z to the right. In millimetres, the engine origin in that frame is (1450, 377, 77). Stand X points rearward. Its Y axis runs toward the exhaust and slopes down by 4°. The transformation is in `build.py`.

Both the mounting position and angle are **visual estimates** for this particular shell. No factory mounting survey was available. The [placement table](placement.csv) lists the display datums separately from the engine [dimension log](../s54-engine/S54_dimension_log.csv). The hood pivot, slide, gas struts and body-side dressing are also estimates. Test alternate mounting data by changing `ORIGIN` and `TILT` together with the body-side geometry. This installation cannot establish physical fit.

## Construction and checks

- `build.py` reads the closed car and the stand's posed glTF nodes. It omits the enclosed rotating group, clutch, flywheel, timing chains and low components in the lightweight display. The production visibility pass samples 41 angles, keeps a ring of adjacent faces, and bakes ambient occlusion. The result is an open display surface with 344,725 triangles. The complete solids remain on the stand.
- `body.py` builds the apron, towers, cowl, reinforcements, insulation, supports, reservoirs, hoses and trim in the car frame. `bay.js` loads both compressed buffers, binds the attached parts and positions the struts.
- The build casts upward from mesh samples above 640 mm. It measures the first intersection on the hood skin and again on its liner and fittings. The smallest sampled gaps above the engine are 23.021 mm and 10.266 mm respectively. Above the surrounds they are 22.876 mm and 8.149 mm. Counts and misses are recorded in [placement.csv](placement.csv). An open edge or a ray through a gap has no hit. This tests the closed factory hood on this model only. It cannot certify swept clearance, aftermarket fit or a vehicle in use.

## Build

Use the [stand dependencies](../s54-engine/requirements.txt) plus `embreex==4.4.0.post1`. With the real-time GLB and `../car.json` present, run from this directory.

```sh
python build.py
```

`--draft` reduces visibility and occlusion samples. `--body` only writes `frame.bin` and `--mount` only writes `motor.bin`. Both always check the bonnet. An occlusion bake can vary slightly between builds.

## Visual references

The stock engine comes from the [S54 source ledger](../s54-engine/REFERENCES.md). Photos of a [US coupe at Grassroots Motorsports](https://grassrootsmotorsports.com/articles/bmw-e46-m3-track-test/), the [Classix E46 M3](https://www.classix.se/cars-for-sale/250-bmw-m3-competition-e) and the [factory bay before the Turner intake installation](https://bd8ba3c866c8cbc330ab-7b26c6f3e01bf511d4da3315c66902d6.r6.cf1.rackcdn.com/PDF_3313_BMW_E46_M3_Turner_Motorsport_CSL-Style_Intake_System_InstallationV2.pdf#page=5) guided the body-side shapes. The new parts are locally modeled. No reference photograph is embedded.
