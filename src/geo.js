// Map projection and distances.

/* scale: 1 unit = 100 km */
export const BOUNDS = { w: 25.2, e: 45.2, s: 35.3, n: 42.6 };

export const LON_SCALE = 0.86512;

export const LAT_SCALE = 1.1132;

export const HEIGHT_SCALE = 5e-5;

export const DEPTH_SCALE = 0.02;

export const RUPTURE_SPEED = 3;

export const S_WAVE_SPEED = 3.5;

export const MAX_SOURCES = 12;

export const lonToX = (b) => (b - 35.2) * LON_SCALE;

export const latToZ = (e) => -(e - 38.95) * LAT_SCALE;

export const xToLon = (x) => x / LON_SCALE + 35.2;

export const zToLat = (z) => 38.95 - z / LAT_SCALE;

export function distanceKm(a, b) {
  return Math.hypot((a[0] - b[0]) * LON_SCALE, (a[1] - b[1]) * LAT_SCALE) * 100;
}

export function densify(p) {
  const o = [p[0]];
  for (let i = 1; i < p.length; i++) {
    const n = Math.max(1, Math.ceil(distanceKm(p[i - 1], p[i]) / 2));
    for (let j = 1; j <= n; j++)
      o.push([p[i - 1][0] + ((p[i][0] - p[i - 1][0]) * j) / n, p[i - 1][1] + ((p[i][1] - p[i - 1][1]) * j) / n]);
  }
  return o;
}

export function nearestPoint(p, c) {
  let q = 0,
    m = 1e9;
  p.forEach((a, i) => {
    const d = distanceKm(a, c);
    if (d < m) {
      m = d;
      q = i;
    }
  });
  return [q, m];
}

const pointInRing = (r, x, y) => {
  let k = false;
  for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
    if (r[i + 1] > y !== r[j + 1] > y && x < ((r[j] - r[i]) * (y - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i]) k = !k;
  }
  return k;
};

export const findPlace = (L, x, y) => L.find((o) => o.p.some((r) => pointInRing(r, x, y)));
