// Map projection and distances.

/* scale: 1 unit = 100 km */
export const BOUNDS = { west: 25.2, east: 45.2, south: 35.3, north: 42.6 };

export const LON_SCALE = 0.86512;

export const LAT_SCALE = 1.1132;

export const HEIGHT_SCALE = 5e-5;

export const DEPTH_SCALE = 0.02;

export const RUPTURE_SPEED = 3;

export const P_WAVE_SPEED = 6;

export const S_WAVE_SPEED = 3.5;

export const MAX_SOURCES = 12;

export const lonToX = (lon) => (lon - 35.2) * LON_SCALE;

export const latToZ = (lat) => -(lat - 38.95) * LAT_SCALE;

export const xToLon = (x) => x / LON_SCALE + 35.2;

export const zToLat = (z) => 38.95 - z / LAT_SCALE;

export function distanceKm(a, b) {
  return Math.hypot((a[0] - b[0]) * LON_SCALE, (a[1] - b[1]) * LAT_SCALE) * 100;
}

function divideLine(line, step) {
  const result = [line[0]];
  for (let i = 1; i < line.length; i++) {
    const steps = Math.max(1, Math.ceil(distanceKm(line[i - 1], line[i]) / step));
    for (let j = 1; j <= steps; j++)
      result.push([
        line[i - 1][0] + ((line[i][0] - line[i - 1][0]) * j) / steps,
        line[i - 1][1] + ((line[i][1] - line[i - 1][1]) * j) / steps,
      ]);
  }
  return result;
}

/** Straight pieces of at most two kilometres. */
export const densify = (line) => divideLine(line, 2);

/**
 * A smooth curve through all points of a line, one point per step in km. The fault map has a point every five
 * kilometres, straight pieces between them would show as corners.
 */
export function smoothLine(line, step) {
  if (line.length < 3) return divideLine(line, step);
  const last = line.length - 1,
    extend = (end, inner) => [2 * end[0] - inner[0], 2 * end[1] - inner[1]],
    points = [extend(line[0], line[1]), ...line, extend(line[last], line[last - 1])],
    result = [line[0]];
  for (let i = 1; i <= last; i++) {
    const p = points.slice(i - 1, i + 3),
      // Centripetal Catmull-Rom: no loops where a long piece follows a short one.
      knots = [0];
    for (let j = 1; j < 4; j++) knots.push(knots[j - 1] + Math.max(Math.sqrt(distanceKm(p[j - 1], p[j])), 1e-3));
    const steps = Math.max(1, Math.ceil(distanceKm(p[1], p[2]) / step));
    for (let k = 1; k <= steps; k++) {
      const t = knots[1] + ((knots[2] - knots[1]) * k) / steps,
        mix = (a, b, from, to) => {
          const share = (t - from) / (to - from);
          return [a[0] + (b[0] - a[0]) * share, a[1] + (b[1] - a[1]) * share];
        },
        first = mix(p[0], p[1], knots[0], knots[1]),
        second = mix(p[1], p[2], knots[1], knots[2]),
        third = mix(p[2], p[3], knots[2], knots[3]);
      result.push(
        k === steps
          ? p[2]
          : mix(mix(first, second, knots[0], knots[2]), mix(second, third, knots[1], knots[3]), knots[1], knots[2]),
      );
    }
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

/** Kilometres from a point to the nearest border of a place. */
export function distanceToOutline({ outline }, lon, lat) {
  let shortest = Infinity;
  for (const ring of outline)
    for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) {
      const ax = (ring[j] - lon) * LON_SCALE,
        ay = (ring[j + 1] - lat) * LAT_SCALE,
        dx = (ring[i] - ring[j]) * LON_SCALE,
        dy = (ring[i + 1] - ring[j + 1]) * LAT_SCALE,
        along = Math.min(1, Math.max(0, -(ax * dx + ay * dy) / (dx * dx + dy * dy || 1)));
      shortest = Math.min(shortest, Math.hypot(ax + along * dx, ay + along * dy));
    }
  return shortest * 100;
}
