/**
 * Native S54B32 construction model. Millimetres, right-handed, Z up.
 * The only inputs a fit may use are the controlling dimensions. Optical and
 * supplier envelopes stay separate even when a published size looks precise.
 */
import data from './datums.json' with {type:'json'};
export const { spec, envelope, drawing } = data;

export const throwR = spec.stroke / 2;
export const boreX = Array.from({ length: spec.cylinders }, (_, i) => i * spec.pitch);
export const span = boreX.at(-1) - boreX[0];
export const midX = span / 2;
export const tdc = spec.rodLength + throwR;
export const bdc = spec.rodLength - throwR;
export const sweptCC = Math.PI * spec.bore ** 2 * spec.stroke / 4000;
export const clearanceCC = sweptCC / (spec.compression - 1);
export const headBase = envelope.deck + envelope.gasket;
export const headTop = headBase + envelope.headHeight;
export const camZ = headBase + envelope.camAboveHeadFace;
export const sweepBase = bdc + envelope.compressionHeight - envelope.pistonHeight;

// A station is a construction coordinate, not an assembled part. The same
// formula drives the exported reference pose, the measuring tool and tests.
export function station(cylinder, degrees = 0) {
  if (!Number.isInteger(cylinder) || cylinder < 1 || cylinder > spec.cylinders ||
      !Number.isFinite(degrees)) throw new RangeError('Invalid S54 station or reference angle');
  const x = boreX[cylinder - 1];
  const fire = spec.firing.indexOf(cylinder) * 120;
  const phase = fire % 360;
  const a = (degrees - phase) * Math.PI / 180;
  const y = -throwR * Math.sin(a), z = throwR * Math.cos(a);
  const dz = Math.sqrt(spec.rodLength ** 2 - (spec.pinOffset - y) ** 2);
  return {
    x, phase, fire, main: [x, 0, 0], crank: [x, y, z],
    wrist: [x, spec.pinOffset, z + dz],
    crown: [x, spec.pinOffset, z + dz + envelope.compressionHeight],
    rodAngle: Math.atan2(y - spec.pinOffset, dz),
  };
}
