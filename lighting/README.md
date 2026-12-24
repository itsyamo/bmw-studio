# M3 Studio lighting

The light menu applies to each car and the S54 stand. The active selection follows the viewer between Explore, Parts, the stand and Shoot. Each scene in Roller suggests an environment that you can change. A car reset preserves the light.

| Light | Radiance image | Artist |
|---|---|---|
| Studio | [Studio Small 02](https://polyhaven.com/a/studio_small_02), 1K | Greg Zaal |
| Studio on G80 | [Stadium Exterior](https://polyhaven.com/a/stadium_exterior) and modeled softboxes from G80 Studio | Grzegorz Wronkowski |
| Daylight | [Rooftop Day](https://polyhaven.com/a/rooftop_day), 2K | Greg Zaal |
| Golden hour | [Industrial Sunset](https://polyhaven.com/a/industrial_sunset), 2K | Sergej Majboroda |
| Alpine | [Alps Field](https://polyhaven.com/a/alps_field), 2K | Andreas Mischok |
| Garage | [Empty Warehouse 01](https://polyhaven.com/a/empty_warehouse_01), 2K | Sergej Majboroda |
| City lights | [Shanghai Bund](https://polyhaven.com/a/shanghai_bund), 2K | Greg Zaal |

All photographs and surfaces above and below are from Poly Haven under [CC0](https://polyhaven.com/license). The road renderer uses locally encoded maps from Alps Field, Shanghai Bund, Industrial Sunset and [Shanghai Riverside](https://polyhaven.com/a/shanghai_riverside) by Alex Radosnov. The ground texture uses [Asphalt 02](https://polyhaven.com/a/asphalt_02) by Rob Tuytel. The road, striping, barriers, lamps, tunnel and surface water are procedural. See [road.js](../garage/road.js) and the [map preparation script](../e46/s54-engine/tools/road-maps.mjs).

## Settings

- Exposure offsets the photographed scene in stops. Direction turns the image and main light together. Key light controls direct intensity. Fill light controls softer environment light. Key warmth tints the main light. Shadows toggles directional shadows. Small recesses can retain baked contact shading.
- Each renderer meters the environment for its materials and subject. Results differ slightly by engine, framing and color. The car backdrops use projected panoramas. Nearby objects may stretch at low or extreme camera angles. The S54 stand uses the same light source with a simpler background.
- `controls.js` locates CSS and HDRs relative to its own address. Use `M3Lighting.mount({target,onChange})`. The returned handle exposes `value`, `set`, `ready`, `failure`, `open`, `close`, `reset` and `destroy`. The latest selection wins when images finish out of order. A failed change restores the last working environment and reports the problem. Successful selections persist under `m3.lighting.v1` when local storage is available.
