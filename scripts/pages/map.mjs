// The map of a page: borders, active faults, the rupture and the epicentre as SVG, drawn from the data of the site.
import { readFileSync } from 'node:fs';

const readJson = (file) => JSON.parse(readFileSync(file, 'utf8'));
const provinces = readJson('public/data/provinces.json');
const faults = readJson('public/data/faults.json');
const ruptures = readJson('public/data/ruptures.json');

const WIDTH = 1000;
const HEIGHT = 600;
const SMALLEST_SPAN = 2.6; // degrees of longitude, for earthquakes with only an epicentre
const MARGIN = 1.22;

// Names are HTML on top of the drawing and keep their size. They have to fit on the narrowest phone.
const PHONE = 330; // px
const LETTER = 7;
const LINE = 17;

/** The part of the country that holds every point. */
function frameOf(points) {
  const lons = points.map(([lon]) => lon),
    lats = points.map(([, lat]) => lat),
    middle = (values) => (Math.min(...values) + Math.max(...values)) / 2,
    span = (values) => Math.max(...values) - Math.min(...values),
    lon = middle(lons),
    lat = middle(lats),
    squeeze = Math.cos((lat * Math.PI) / 180), // a degree of longitude is shorter than one of latitude
    width = Math.max(SMALLEST_SPAN, span(lons) * MARGIN, ((span(lats) * MARGIN) / squeeze) * (WIDTH / HEIGHT)),
    scale = WIDTH / width;
  return ([x, y]) => [WIDTH / 2 + (x - lon) * scale, HEIGHT / 2 - ((y - lat) * scale) / squeeze];
}

const near = ([x, y]) => x > -80 && x < WIDTH + 80 && y > -80 && y < HEIGHT + 80;

/** SVG path without the points that lie closer together than anyone can see. */
function pathOf(points, closed) {
  let last;
  const kept = points.filter((point, i) => {
    const keep = !last || i === points.length - 1 || Math.hypot(point[0] - last[0], point[1] - last[1]) > 1.6;
    if (keep) last = point;
    return keep;
  });
  return 'M' + kept.map(([x, y]) => `${Math.round(x)} ${Math.round(y)}`).join('L') + (closed ? 'Z' : '');
}

const pairs = (ring) => Array.from({ length: ring.length / 2 }, (_, i) => [ring[i * 2], ring[i * 2 + 1]]);

/** Puts each name beside its point where it covers no other one, or leaves it out. */
function placeNames(points, [ringX, ringY]) {
  const taken = [
      ...points.map(({ x, y }) => [x - 3, y - 3, x + 3, y + 3]),
      [ringX - 6, ringY - 6, ringX + 6, ringY + 6],
    ],
    height = (PHONE * HEIGHT) / WIDTH;
  return points.flatMap(({ name, x, y }) => {
    const width = name.length * LETTER;
    const spots = {
      right: [x + 7, y - LINE / 2],
      left: [x - 7 - width, y - LINE / 2],
      above: [x - width / 2, y - 7 - LINE],
      below: [x - width / 2, y + 7],
    };
    for (const [side, [left, top]] of Object.entries(spots)) {
      const box = [left, top, left + width, top + LINE];
      if (left < 2 || top < 2 || box[2] > PHONE - 2 || box[3] > height - 2) continue;
      if (taken.some((other) => box[0] < other[2] && box[2] > other[0] && box[1] < other[3] && box[3] > other[1]))
        continue;
      taken.push(box);
      return { name, side, left: (x / PHONE) * 100, top: (y / height) * 100 };
    }
    return [];
  });
}

/**
 * quake: one of TURKISH_EARTHQUAKES. Names of provinces are the same in both languages.
 * Returns the drawing and the names to put on top of it, left and top in percent.
 */
export function drawMap(quake) {
  const rupture = ruptures.find(({ id }) => id === quake.id)?.paths ?? [],
    places = quake.losses?.provinces ?? [],
    at = frameOf([quake.epicentre, ...rupture.flat(), ...places.map(([, lon, lat]) => [lon, lat])]);
  const lines = (paths, closed) =>
    paths
      .map((path) => path.map(at))
      .filter((path) => path.some(near))
      .map((path) => pathOf(path, closed))
      .join('');
  const [x, y] = at(quake.epicentre).map(Math.round);
  const dots = places.map(([name, lon, lat]) => ({ name, point: at([lon, lat]) }));
  const svg =
    `<path class="land" d="${lines(
      provinces.flatMap(({ outline }) => outline.map(pairs)),
      true,
    )}"/>` +
    `<path class="faults" d="${lines(faults.map(({ path }) => path))}"/>` +
    (rupture.length
      ? `<path class="glow" d="${lines(rupture)}"/><path class="rupture${quake.blind ? ' blind' : ''}" d="${lines(rupture)}"/>`
      : '') +
    dots
      .map(({ point: [cx, cy] }) => `<circle class="town" cx="${Math.round(cx)}" cy="${Math.round(cy)}" r="5"/>`)
      .join('') +
    `<circle class="epicentre" cx="${x}" cy="${y}" r="17"/>`;
  return {
    viewBox: `0 0 ${WIDTH} ${HEIGHT}`,
    svg,
    names: placeNames(
      dots.map(({ name, point }) => ({ name, x: (point[0] * PHONE) / WIDTH, y: (point[1] * PHONE) / WIDTH })),
      [(x * PHONE) / WIDTH, (y * PHONE) / WIDTH],
    ),
  };
}
