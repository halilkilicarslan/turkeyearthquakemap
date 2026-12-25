// The shaking at one point of the map: when it starts, how strong it is and how the ground moves.
import { P_WAVE_SPEED, S_WAVE_SPEED } from './geo.js';

const SMALLEST = 5.3,
  LARGEST = 7.9; // magnitudes of the catalogue

/** 0 for the smallest earthquakes of the map, 1 for the largest. */
export const quakeSize = (magnitude) => Math.min(1, Math.max(0, (magnitude - SMALLEST) / (LARGEST - SMALLEST)));

const STILL = { tremor: 0, shaking: 0, peak: 0 };

/**
 * tremor: the light P wave, which arrives first. shaking: the strong S wave. peak: what the shaking can reach here.
 * x and z are scene units, time and sources belong to state.quake.
 */
export function groundMotion({ time, end, strength, size, sources }, x, z) {
  if (time <= 0 || time >= end) return STILL;
  let pArrival = Infinity,
    sArrival = Infinity,
    closest = Infinity;
  for (const [sourceX, sourceZ, breaksAt] of sources) {
    const distance = Math.hypot(x - sourceX, z - sourceZ) * 100;
    pArrival = Math.min(pArrival, breaksAt + distance / P_WAVE_SPEED);
    sArrival = Math.min(sArrival, breaksAt + distance / S_WAVE_SPEED);
    closest = Math.min(closest, distance);
  }
  const peak = strength / (1 + closest / 90),
    sinceP = time - pArrival,
    sinceS = time - sArrival;
  return {
    peak,
    // Gives way to the strong wave.
    tremor: sinceP > 0 ? 0.2 * peak * Math.min(1, sinceP) * Math.exp(-Math.max(0, sinceS) / 2) : 0,
    // A large earthquake shakes for longer.
    shaking: sinceS > 0 ? peak * Math.min(1, sinceS / 3) * Math.exp(-sinceS / (14 + 14 * size)) : 0,
  };
}

const randomAt = (index, seed) => {
  const value = Math.sin(index * 127.1 + seed * 311.7) * 43758.5453;
  return (value - Math.floor(value)) * 2 - 1;
};

/** Smooth random movement between -1 and 1 that does not repeat, with about one turn for each unit of time. */
export function noise(time, seed) {
  const index = Math.floor(time),
    share = time - index,
    from = randomAt(index, seed);
  return from + (randomAt(index + 1, seed) - from) * share * share * (3 - 2 * share);
}

/**
 * Movement of the ground along three axes at a second of the clock. It comes in surges like a real record. Large
 * earthquakes sway more slowly, the tremor before the strong wave is quick.
 */
export function groundSway(seconds, { tremor, shaking }, size) {
  const surge = 1 + 0.55 * noise(seconds * 2.3, 9),
    pace = 13 - 4 * size,
    axis = (seed) =>
      shaking * surge * (1.5 * noise(seconds * pace, seed) + 0.7 * noise(seconds * pace * 2.1, seed + 20)) +
      tremor * 1.2 * noise(seconds * 22, seed + 40);
  return [axis(1), 0.62 * axis(2), 0.52 * axis(3)];
}
