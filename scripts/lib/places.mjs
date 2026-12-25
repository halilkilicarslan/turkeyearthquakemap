// Provinces and districts, shared by the data scripts.
import { readFileSync, writeFileSync } from 'node:fs';

export const PLACE_FILES = ['public/data/provinces.json', 'public/data/districts.json'];

export const readPlaces = (file) => JSON.parse(readFileSync(file, 'utf8'));

// One place per line, so that a diff shows which places changed.
export const writePlaces = (file, places) =>
  writeFileSync(file, `[\n${places.map((place) => JSON.stringify(place)).join(',\n')}\n]\n`);

// Is the point inside the ring [lon, lat, lon, lat, ...]?
export function inside(ring, x, y) {
  let result = false;
  for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2)
    if (
      ring[i + 1] > y !== ring[j + 1] > y &&
      x < ((ring[j] - ring[i]) * (y - ring[i + 1])) / (ring[j + 1] - ring[i + 1]) + ring[i]
    )
      result = !result;
  return result;
}
