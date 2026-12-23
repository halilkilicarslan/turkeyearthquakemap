// Map projection and distances.

/* scale: 1 unit = 100 km */
export const BOUNDS = { west: 25.2, east: 45.2, south: 35.3, north: 42.6 };

export const LON_SCALE = 0.86512;

export const LAT_SCALE = 1.1132;

export const HEIGHT_SCALE = 5e-5;

export const DEPTH_SCALE = 0.02;

export const RUPTURE_SPEED = 3;

export const S_WAVE_SPEED = 3.5;

export const MAX_SOURCES = 12;

export const lonToX = (lon) => (lon - 35.2) * LON_SCALE;

export const latToZ = (lat) => -(lat - 38.95) * LAT_SCALE;

export const xToLon = (x) => x / LON_SCALE + 35.2;

export const zToLat = (z) => 38.95 - z / LAT_SCALE;

export function distanceKm(a, b) {
  return Math.hypot((a[0] - b[0]) * LON_SCALE, (a[1] - b[1]) * LAT_SCALE) * 100;
}

export function densify(line) {
  const result = [line[0]];
  for (let i = 1; i < line.length; i++) {
    const steps = Math.max(1, Math.ceil(distanceKm(line[i - 1], line[i]) / 2));
    for (let j = 1; j <= steps; j++)
      result.push([
        line[i - 1][0] + ((line[i][0] - line[i - 1][0]) * j) / steps,
        line[i - 1][1] + ((line[i][1] - line[i - 1][1]) * j) / steps,
      ]);
  }
  return result;
}

export function nearestPoint(line, point) {
  let nearest = 0,
    shortest = 1e9;
  line.forEach((vertex, i) => {
    const distance = distanceKm(vertex, point);
    if (distance < shortest) {
      shortest = distance;
      nearest = i;
    }
  });
  return [nearest, shortest];
}

const pointInRing = (ring, x, y) => {
  let inside = false;
  for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) {
    if (
      ring[i + 1] > y !== ring[j + 1] > y &&
      x < ((ring[j] - ring[i]) * (y - ring[i + 1])) / (ring[j + 1] - ring[i + 1]) + ring[i]
    )
      inside = !inside;
  }
  return inside;
};

export const findPlace = (places, x, y) =>
  places.find((place) => place.outline.some((ring) => pointInRing(ring, x, y)));
