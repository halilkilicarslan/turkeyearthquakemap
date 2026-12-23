export const insideMap = (longitude, latitude) =>
  longitude > 25.2 && longitude < 45.2 && latitude > 35.3 && latitude < 42.6;

export const distanceKm = (a, b) => Math.hypot((a[0] - b[0]) * 86.512, (a[1] - b[1]) * 111.32);
