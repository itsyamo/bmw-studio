# Build brief: BMW S54B32 engine, fully separable 3D model

## 1. Your task

Build a dimensionally accurate 3D model of the BMW S54B32 inline-six from the E46 M3. It must come apart piece by piece, as the real engine does on a stand. Every component in section 6 is its own closed solid, with its own name, pivot and material, seated in its true assembled position.

This is a mechanical assembly, not a visual prop. If looks and mechanical correctness conflict, choose mechanical correctness.

**Variant:** US-market E46 M3, S54B32, 3246 cc, 333 hp, 6-speed manual. Do not mix in parts from:
- the CSL (S54B32HP): carbon airbox, different camshafts and exhaust manifolds
- the Z3 M / Z4 M: different air filter housing and intake plenum
- the M50, M52, M54 or S50: they look similar, but their parts are not interchangeable references

**Included:** the complete dressed engine, from the front pulleys to the clutch, and from the oil pan to the airbox and the exhaust manifolds with integral catalysts.
**Excluded:** gearbox, radiator, vehicle body, exhaust behind the manifolds.

## 2. Accuracy rules

Every value in this brief carries a source tag:

| Tag | Meaning | What you do |
|---|---|---|
| **[B]** | Published in BMW's S54B32 training manual | Use exactly. Never adjust it to make a part fit. |
| **[C]** | Calculated from [B] values | Use exactly. |
| **[K]** | Listed in the BMW parts catalog data supplied (`parts-key.csv`) | Use as the nominal size. |
| **[V]** | Believed correct but not confirmed | Verify against a reference before modeling. |

1. **Never invent a dimension silently.** If a size is not given here, derive it from a scan, a scaled drawing or a measured part. If you must estimate, log it.
2. **Keep a dimension log** (`S54_dimension_log.csv`) with columns: `part_id, feature, value_mm, source, confidence (exact / measured / estimated)`.
3. **When sources conflict**, use this order: [B] and [C] values here, then [K] values, then BMW repair instructions and measurements of real parts, then 3D scans, then drawings, then photographs.
4. **Scans are for shape, not for fits.** The S54 scans in section 3 that state a tolerance give ±1 mm. That is fine for a casting's outer form and useless for a bearing clearance. Set all bores, journals and mating faces from the numbers in section 5.
5. **Ask rather than guess** when a missing dimension affects how two parts mate.

## 3. References

### Dimensions and layout
- **BMW S54B32 training manual** (28 pages; cutaways, oil and coolant circuits, VANOS, timing drive): https://www.billswebspace.com/MS54B32TrainingModule.pdf
- **BMW parts catalog** (for example RealOEM: E46, M3, S54). Use it to confirm quantities and US-market parts. The diagrams you need are already supplied; see "Schematics" below.
- **BMW repair instructions (TIS)** for fits, torque sequences and disassembly order.

### Schematics: BMW parts diagrams for the S54
**Not included in this repository.** The modeler received a folder named `S54-schematics` separately: 46 BMW exploded diagrams for the E46 M3 S54, a parts key and BMW's training manual. The table lists BMW's diagram numbers so you can look them up in a BMW parts catalog. File names start with the section 6 group number and code.

| Assembly | Files | BMW diagram numbers |
|---|---|---|
| 01 Block | `01-BLK-engine-block`, `-mounting-parts`, `-short-engine` | 00074623, 00074624, 00074622 |
| 02 Rotating assembly | `02-ROT-crankshaft-bearings`, `-connecting-rod`, `-pistons` | 00126620, 00126619, 00074638 |
| 03 Timing drive | `03-TIM-timing-case`, `-timing-chain-1`, `-timing-chain-2` | 00074625, 00074640, 00074641 |
| 04 Lubrication | `04-OIL-pump-drive`, `-filter`, `-pan-dipstick` | 00010538, 00074644, 00083409 |
| 05 Cylinder head | `05-HED-cylinder-head`, `-attached-parts`, `-camshafts-valvetrain`, `-head-cover` | 00083411, 00081534, 00132109, 00082057 |
| 06 VANOS | `06-VAN-vanos-unit`, `-mounting-parts` | 00190226, 00148208 |
| 07 Intake | `07-INT-manifold-system`, `-throttle-bodies`, `-throttle-actuator`, `-idle-valve-air-line`, `-air-filter-housing`, `-vacuum-control-1`, `-vacuum-control-2` | 00152882, 00079879, 00134936, 00079793, 00080873, 00080418, 00143407 |
| 08 Fuel and ignition | `08-FUE-injection-rail`, `08-IGN-coil-spark-plug` | 00079743, 00095465 |
| 09 Exhaust | `09-EXH-manifold`, `-oxygen-sensors`, `-secondary-air-pump` | 00083454, 00074652, 00074654 |
| 10 Cooling | `10-COL-water-pump-thermostat`, `-water-hoses`, `-fan-coupling` | 00074646, 00158542, 00011411 |
| 11 Front accessories | `11-ACC-vibration-damper`, `-belt-alternator-pump`, `-belt-ac-compressor`, `-alternator`, `-power-steering-pump`, `-ac-compressor-bracket` | 00086873, 00156750, 00016969, 00097882, 00083250, 00138069 |
| 12 Rear, electrical, ventilation | `12-REA-flywheel`, `-clutch`, `-engine-mounts`, `12-ELE-starter`, `-sensors`, `12-CCV-oil-separator-1`, `-2` | 00074639, 00012642, 00076362, 00071104, 00079655, 00074632, 00074635 |

**How to use them**
- `parts-key.csv` explains the numbered callouts: part number, name, and size where BMW lists one (for example, head bolt M11X99). It does **not** give quantities. Several part numbers under one callout are alternatives or later replacements, so model only one.
- The drawings are **not to scale**. Use them for which parts exist, how they stack and which way they come off. Never measure from them.
- Where two diagrams show the same system (`-vacuum-control-1` / `-2`, `-oil-separator-1` / `-2`), they are different versions. Pick one, use it throughout, and tell us which.
- **Exhaust warning:** the manifold and oxygen sensor diagrams show manifolds without catalysts; that catalog lists the catalysts separately, downstream. The US engine specified here has the catalysts built into the manifolds. Use these diagrams for the port flanges, gaskets and cylinder grouping only, and get US-specific photos for the rest.
- The diagrams are BMW's copyrighted material, supplied as working reference. Do not redistribute them or include them in the deliverables.

**Beware of lookalikes.** Image searches for "S54 diagram" return many wrong engines. Reject a drawing if it shows:
- a distributor or a timing belt: a generic engine
- two valve covers on separate cylinder banks, or a V-shaped front cover: a V engine, often BMW's V12
- bucket tappets, or no finger followers: not an S54
- a single throttle body feeding a shared intake manifold: M50, M52 or M54
- a label such as M47, N46, M54, S50, S52, 320d or 5 Series E12

Accept a drawing only if its source names **S54** and it shows six individual throttle bodies, finger followers, a chain-driven twin-cam head or another confirmed S54 feature. If unsure, ask us.

### Shape: Sketchfab
All of these are by **Altrous**, modeled or scanned from real S54 parts.

| Part | Link |
|---|---|
| Cylinder block | https://sketchfab.com/3d-models/2004-bmw-m3-s54-cylinder-block-71649918e484455f84f9b0cd5f55fa17 |
| Bottom end | https://sketchfab.com/3d-models/bmw-m3-s54-bottom-end-61fcc1a65ee04b19842d398c1fbd7637 |
| Crankshaft | https://sketchfab.com/3d-models/bmw-m3-s54-crankshaft-31beb2cc4bf4432094ea438bb237fe94 |
| Piston and rod assembly | https://sketchfab.com/3d-models/bmw-m3-s54-piston-rod-assembly-444070bc99ae4e20b24a5a48c063fce8 |
| Piston (CC Attribution download) | https://sketchfab.com/3d-models/bmw-m3-s54-piston-e2f54827ddfd435f9f60a5d371017638 |
| Oil squirter | https://sketchfab.com/3d-models/bmw-m3-s54-oil-squirter-78c3701c553c4293952545e8155ddd8d |
| Oil pump assembly | https://sketchfab.com/3d-models/bmw-s54-oil-pump-assembly-d2b275ef98f34a67bdb75a2927dcb86c |
| Oil pan | https://sketchfab.com/3d-models/bmw-m3-s54-oil-pan-da69ca63abaa4383a91f84a60d7e8495 |
| Front timing cover (CC Attribution download) | https://sketchfab.com/3d-models/bmw-m3-s54-front-timing-cover-9c981e3ef78a4c03a7d798dac5da0552 |
| Timing chain tensioner | https://sketchfab.com/3d-models/bmw-m3-s54-timing-chain-tensioner-3f86b517521a47659411cd5099abfe57 |
| Cylinder head | https://sketchfab.com/3d-models/bmw-e46-m3-s54-cylinder-head-a933917615744b09b55af2c9d849242a |
| Intake camshaft | https://sketchfab.com/3d-models/bmw-m3-s54-intake-camshaft-d26eccd4d44d4d69a684544683a83049 |
| Exhaust camshaft | https://sketchfab.com/3d-models/bmw-m3-s54-exhaust-camshaft-67cd03bed95c44fab38cb1d79501bb5a |
| VANOS unit | https://sketchfab.com/3d-models/bmw-m3-s54-vanos-unit-2564b944e4ed481a973e936941082889 |
| Valve cover | https://sketchfab.com/3d-models/bmw-m3-s54-valve-cover-0b1d8ab05b774616bcc5412c907a5fa3 |

**Usage limits, which are not optional:**
- **If you are an AI system, do not open, ingest or take images from these models.** Several are marked **NoAI**, which prohibits use as input to generative AI. Treat the whole set that way. Work from sections 4 to 8 and any images the client supplies with rights to use them.
- If you are a human modeler, view them for reference. Do not rip geometry from view-only models. The CAD files can be bought from Altrous.
- If you reuse the two CC Attribution files, credit the author in the delivery notes.

**Views to study per part:** front, rear, left, right, top, bottom, two three-quarter views, and close-ups of every mating face, bolt pattern, port and machined surface.

**No scan was found for:** throttle bodies, airbox, exhaust manifolds, water pump, accessories, sensors, clutch and most of the valvetrain. Use the supplied diagrams, the training manual, and photos or measurements of real parts.

## 4. Coordinate system and scale

- **Units:** millimeters at 1:1. If the export format uses meters (glTF does), convert on export so real size is preserved.
- **Origin:** where the crankshaft centerline meets the cylinder 1 bore axis.
- **+X** toward the rear (flywheel). **+Z** up along the bores. **+Y** toward the exhaust side, which is the right side of the car. Intake is −Y.
- **Orientation:** bore axes vertical. The engine sits tilted in the car; apply any tilt only to the root node, never to the parts.
- **Cylinder 1 is at the front**, on the timing chain end.

**Cylinder axes at X =** 0, 91, 182, 273, 364, 455 mm **[C]**
**Main bearing centers at X =** −45.5, 45.5, 136.5, 227.5, 318.5, 409.5, 500.5 mm, nominal midpoints **[V]**: confirm against the real crankshaft, especially mains 1, 6 and 7.

## 5. Controlling dimensions

### Block, crankshaft, rods, pistons
| Feature | Value | Tag |
|---|---|---|
| Bore × stroke | 87 × 91 mm | [B] |
| Bore spacing | 91 mm, leaving 4 mm of iron between bores | [B] / [C] |
| Block | Cast iron, about 48 kg bare | [B] |
| Main bearings | 7, journal diameter 60 mm | [B] |
| Rod journals | 6, diameter 49 mm | [B] |
| Crank throw radius | 45.5 mm | [C] |
| Crankshaft | Forged steel, 12 counterweights | [B] |
| Thrust bearing | Multi-piece shell on main journal **6** | [B] |
| Main bearing clearance | 0.02 to 0.05 mm | [B] |
| Crank end play | 0.08 to 0.16 mm | [B] |
| Rod length, center to center | 139 mm | [B] |
| Rod small end / wrist pin diameter | 21 mm | [B] |
| Rod big end | 49 mm nominal; size the housing bore for the bearing shells | [B] |
| Rod type | Forged steel, fracture-split cap, no alignment sleeves | [B] |
| Piston diameter | 86.965 mm | [B] |
| Piston | Cast aluminum, graphite coated, full slipper skirt, valve recesses | [B] |
| Rings, top to bottom | 1.2 mm, 1.5 mm stepped face, 2.0 mm beveled oil ring with spring | [B] |
| Compression ratio | 11.5:1 | [B] |
| Total volume above piston at TDC | about 51.5 cc per cylinder | [C] |
| Rod bolts | M10 × 1.25 | [K] |
| Front / rear crankshaft seals | 48 × 65 × 10 / 90 × 110 × 12 mm | [K] |
| Vibration damper bolts | 4, M12 × 1.5 × 110 mm | [B] / [K] |
| Flywheel bolts | M12 × 1.5 × 50 mm | [K] |
| Wrist pin center above crank axis | 184.5 mm at TDC, 93.5 mm at BDC | [C] |

### Cylinder head and valvetrain
| Feature | Value | Tag |
|---|---|---|
| Head | Aluminum, **one-piece**, cross-flow; houses cams and valvetrain | [B] |
| Valves | 4 per cylinder, spark plug central | [B] |
| Intake / exhaust valve head diameter | 35 / 30.5 mm | [B] |
| Valve stem diameter | 6.0 mm nominal; intake 5.97, exhaust 5.95 mm. Exhaust stems sodium filled | [B] / [K] |
| Head gasket thickness | 0.65 mm as listed; confirm whether installed or per layer | [K] |
| Head bolts | M11 × 99 mm | [K] |
| Maximum valve lift | 12 mm, intake and exhaust | [B] |
| Actuation | **Finger followers** pivoting on hollow shafts. Not bucket tappets. | [B] |
| Clearance shims | 9 mm diameter, 1.72 to 2.52 mm thick (catalog set runs to 2.60) | [B] / [K] |
| Valve clearance, cold | Intake 0.18 to 0.23 mm, exhaust 0.28 to 0.33 mm | [B] |
| Camshafts | Hollow cast iron, 7 journals each, oil grooves in the lobes | [B] |
| Cam position wheels | Intake 6 lugs; exhaust 7 lugs with a gap | [B] |
| Intake / exhaust spread angle range | 70° to 130° / 83° to 128° | [B] |
| VANOS rest position | Intake 130° (retarded), exhaust 83° (advanced) | [B] |

### Values you must obtain before modeling
Not confirmed by any source used for this brief:
- block deck height, overall length and width; crank axis to pan rail
- piston compression height, crown shape, valve recess depth, wrist pin offset
- head height, valve angles, valve lengths, camshaft center positions, port shapes
- finger follower geometry and pivot shaft positions
- sprocket tooth counts and chain pitch (camshafts must turn at exactly half crank speed)
- throttle bore, runner length, plenum volume
- exhaust primary diameters and routing
- fastener sizes missing from `parts-key.csv`, remaining gasket thicknesses, pulley diameters

## 6. Component list

Quantities are per engine. A quantity tagged [V] must be checked against the parts catalog. Add any catalog part missing here, and report the addition. Repeated parts are instances of one master, but each instance has its own node and can move on its own.

### 01 Block (`BLK`)
Bare block with water jacket, oil galleries and bores; 7 main bearing caps, individually numbered [V]; main cap bolts; 6 piston oil squirters with bolts; dowels; core plugs; rear main seal carrier and seal; block drain plug.

### 02 Rotating assembly (`ROT`)
Crankshaft with drilled oilways; crank impulse wheel **bolted to the counterweight at rod journal 6** [B]; upper and lower main shells (7 pairs, thrust shell at main 6); 6 rods; 6 rod caps; 12 rod bolts; 12 rod bearing shells; 6 pistons; 6 wrist pins with tapered inner ends; 12 pin circlips [V]; 6 top rings; 6 second rings; 6 oil control rings with 6 expander springs. Piston arrows point to the front.

### 03 Timing drive (`TIM`)
Crank sprocket; **double-roller** timing chain; aluminum guide rail; short tension rail; long tension rail with 3 oil holes; hydraulic tensioner; intake sprocket assembly; exhaust sprocket assembly with **two drive lugs** for the VANOS pump; diaphragm spring set for the sprocket assemblies; front timing cover; front crank seal; gaskets.
Chain path: crank sprocket, over the guide rail to the intake and exhaust sprockets, then back down past the tension rails.

### 04 Lubrication (`OIL`)
Two-stage oil pump housing (supply and scavenge chambers) with internal rotors and pressure control piston; pump sprocket; **separate single-row** pump drive chain; pump chain tensioner; front scavenge pickup; small transfer pipe to the rear sump; large main pickup pipe; oil pan with **shallow front sump and main rear sump**; pan gasket and bolts; drain plug; oil level sensor; dipstick and tube; oil filter housing, cap, element and thermostat; oil pressure switch; oil cooler line connections.

### 05 Cylinder head (`HED`)
Bare one-piece head; head gasket; head bolts and washers (14 [V]); 24 valve seats; 24 valve guides; 24 valve stem seals; 12 intake valves; 12 exhaust valves; 24 inner springs; 24 outer springs; 24 lower spring seats; 24 retainers; 48 keepers; 24 shims; 24 finger followers; 24 follower spring clips; intake follower shaft; exhaust follower shaft (different part, it also feeds oil to the cam bearings); 2 shaft locating bolts; rear access plugs; intake camshaft; exhaust camshaft; 12 cam bearing caps marked E2 to E7 and A2 to A7; two-piece front thrust bearing flange; 2 cam impulse wheels with bolts; 2 cam position sensors; head cover; perimeter seal; spark plug port seals; cover bolts with sealing washers; oil filler cap; separate outer trim cover.

### 06 VANOS (`VAN`)
VANOS housing; intake and exhaust control pistons; 2 splined adjustment shafts, each with **straight splines (camshaft sleeve) and helical splines (sprocket)**; 2 camshaft sleeves with bolts; radial-piston high-pressure pump, driven by the exhaust cam; solenoid pack with 4 solenoids; 100 bar pressure regulating valve; inlet pressure reducing valve with O-ring; accumulator on the exhaust side behind the A/C compressor; high-pressure line; gasket and bolts.

### 07 Intake (`INT`)
6 individual throttle housings with 6 butterfly plates; throttle shaft(s) and linkage; electronic throttle actuator; idle air actuator; external air distribution pipe with hoses; evaporative emission valve; one-piece plastic plenum with **internal funnel cones**; 6 rubber connecting sleeves; clamps; air mass meter; air filter housing and element; intake gaskets.

### 08 Fuel and ignition (`FUE`, `IGN`)
Non-return fuel rail; 6 injectors with O-rings and clips; 6 pencil-type ignition coils with integral boots and swivel-latch connectors; 6 dual-electrode spark plugs.

### 09 Exhaust (`EXH`)
2 stainless manifolds, cylinders 1 to 3 and 4 to 6 [K], with integral catalysts; secondary air pump, hose and valve; gaskets; studs and nuts; 4 oxygen sensors, one before and one after each catalyst; heat shields.

### 10 Cooling (`COL`)
Water pump with impeller and pulley; thermostat housing and thermostat; coolant return pipe along the **intake side**, collecting **3 head outlets**; temperature sensor; gaskets; hose stubs; fan coupling and fan [K].

### 11 Front accessories (`ACC`)
Torsional vibration damper held by **4 long bolts** through a 4-hole washer plate into the crankshaft; separate bolt-on belt pulley; front cover cap. **There is no single center bolt** [K]; alternator; power steering pump; A/C compressor; drive belts; tensioners; idler pulleys; brackets.

### 12 Rear, electrical and ventilation (`REA`, `ELE`, `CCV`)
Dual-mass flywheel with ring gear and bolts; clutch disc; pressure plate and bolts; pilot bearing; starter; crank position sensor (rear of block, intake side, below the manifold); knock sensors (block has provisions for 3); engine mount arms; lifting eyes; labyrinth oil separator with inlet, outlet and drain lines and check valve; main harness as a simplified, removable loom.

## 7. How it comes apart

**Naming:** `GROUP_part_position`, with cylinders numbered from the front. Examples: `ROT_piston_c1`, `HED_valve_intake_c3_front`, `HED_camcap_E4`, `ROT_mainshell_upper_m6`.

**Hierarchy:** `S54_ROOT` > group > subassembly > part. Moving a subassembly moves its children. Any part can also be moved alone.

**Pivots:** rotating parts on their rotation axis; valves on the stem axis at the seat; rods at the big-end center; fasteners on the thread axis under the head; other parts at the center of their main mating face.

**Metadata on every part node:**

```json
{
  "part_id": "ROT_piston_c1",
  "display_name": "Piston, cylinder 1",
  "group": "ROT",
  "quantity_in_engine": 6,
  "material": "cast aluminum, graphite coated skirt",
  "removal_step": 0,
  "removal_direction": [0, 0, 1],
  "removal_distance_mm": 0,
  "blocked_by": ["ROT_rodcap_c1"],
  "fastened_by": [],
  "dimension_confidence": "exact"
}
```

The zeros are placeholders. Fill in real values for every part. `blocked_by` lists every part that must come off first, and directions use the section 4 axes.

**Disassembly order.** Removing parts by `removal_step` must follow this sequence without solids passing through each other:

1. Harness, belts, fan, accessories
2. Airbox, throttle housings, fuel rail, injectors
3. Exhaust manifolds
4. Coils, spark plugs, head cover
5. VANOS unit, then adjustment shafts and cam sprockets
6. Cam bearing caps, camshafts
7. Head bolts and timing guide rail bolt. **The head bolts are reachable only after the camshafts are out** [B].
8. Cylinder head, gasket; then followers, shims, springs and valves on the bench
9. Clutch, flywheel, vibration damper, water pump
10. Oil pan, pickups, oil pump and its chain
11. Front timing cover, timing chain, rails
12. Rod caps; pistons with rods push out **through the top of the bores**
13. Rear seal carrier, main caps, crankshaft, main shells
14. Oil squirters, plugs, bare block

If BMW's repair instructions differ, follow them and report the change.

**Flexible and pressed parts:** valve springs, chains, belts and hoses may deform or hide to allow removal. Seats, guides and bearing shells pull out along their press or seating axis.

## 8. Motion

The model must be able to run at any crank angle θ, where θ = 0 is cylinder 1 at TDC. The engine turns clockwise seen from the front. Firing order: **1-5-3-6-2-4** [V].

| Cylinders | Phase φ |
|---|---|
| 1 and 6 | 0° |
| 2 and 5 | 120° |
| 3 and 4 | 240° |

With α = θ − φ:
- Crank pin: `y = −45.5·sin(α)`, `z = 45.5·cos(α)`
- Wrist pin height: `z = 45.5·cos(α) + √(139² − (45.5·sin(α))²)` (assumes zero pin offset until you confirm it)
- Camshafts turn at θ / 2.
- VANOS travel, total: intake 60°, exhaust 45° in crank degrees [B]. The camshaft itself turns half that.
- Each valve moves along its own stem axis, driven by lobe and follower contact, up to 12 mm.

## 9. Geometry and materials

- Closed, manifold solids with outward normals. No fused parts, no paper-thin surfaces, no overlapping duplicates.
- Model real interiors: ports, combustion chambers, water jackets, main oil galleries, hollow camshafts, bearing oil holes. A section cut anywhere must look right.
- True fillets on castings, crisp edges on machined faces. Show casting texture through the material, not noisy geometry.
- Real bolt heads and shanks. Threads may be cosmetic, but give bolts correct diameter, length and hole depth.
- Model running clearances as real gaps. For bearing clearances, use the middle of the stated range.
- Physically based materials, separate for: cast iron, cast aluminum, machined aluminum, forged steel, ground journals, graphite skirt coating, stainless exhaust, black plastic, rubber, gasket. Clean, rebuilt condition: no dirt, rust or wear.
- No invented logos, part numbers or text. Reproduce a marking only if a reference shows it clearly.

## 10. Deliverables

1. Native source file with an editable hierarchy
2. **STEP assembly** (AP242) if built in CAD. If built in a mesh tool, say so; do not convert a mesh to STEP and call it CAD.
3. **GLB, full detail**, with names, hierarchy, pivots and metadata (in node `extras`) intact
4. **GLB, real-time version**, with the same nodes and names, target 1.5 million triangles or fewer
5. `S54_parts.csv`: ID, name, quantity, material, group, removal step
6. `S54_dimension_log.csv`, as described in section 2
7. Renders: front, rear, left, right, top, bottom, longitudinal section through the bores, cross-section through cylinder 1, full exploded view, and one exploded view per group
8. Two animations: full disassembly, and one 720° engine cycle
9. A list of every estimate, open question and deviation from this brief

## 11. Work in stages, and stop for approval after each

Do not attempt the whole engine in one pass.

1. **Skeleton:** axes, bore centers, journals, cam centers, and simple envelope shapes. Include the values you obtained from the section 5 list.
2. **Block and rotating assembly**, turning through 720°
3. **Head and valvetrain**
4. **Timing drive, VANOS and lubrication**
5. **Intake, fuel, ignition, exhaust and cooling**
6. **Accessories, rear end, sensors, harness, fasteners**
7. **Materials, metadata, animations, exports**

At each stage, deliver the current model, renders, the updated dimension log and your open questions.

## 12. Acceptance checks

Report pass or fail, with the measured value, for each:

- [ ] Bore 87 mm, spacing 91 mm, cylinder 1 to cylinder 6 axes 455 mm apart
- [ ] Piston travel is 91 mm in every cylinder
- [ ] Rod length 139 mm; journals 60 mm and 49 mm
- [ ] Volume above the piston at TDC is about 51.5 cc, giving 11.5:1
- [ ] No unintended intersections in the assembled engine, tested every 5° over 720° with VANOS at rest and at both limits
- [ ] Valves never touch pistons or each other in those tests
- [ ] Every part in section 6 exists as a separate, named, movable node, and quantities match the parts CSV
- [ ] Every part can be removed in `removal_step` order without passing through another solid, except the flexible parts noted in section 7
- [ ] Every callout in the supplied diagrams is either modeled or listed as deliberately left out, with a reason
- [ ] Every solid is watertight
- [ ] The GLB imports at real-world size with names, pivots and metadata intact
- [ ] Every dimension not tagged [B] or [C] appears in the dimension log with a source, including [K] values

## 13. Before you start

Reply with:
1. The software and method you will use, and whether the result will be true CAD solids or meshes
2. Which section 5 missing values you can source, and how
3. Anything in this brief you believe is wrong for the S54B32
4. Any part you cannot build accurately, so we can supply measurements or photos

Then begin with stage 1 only.
