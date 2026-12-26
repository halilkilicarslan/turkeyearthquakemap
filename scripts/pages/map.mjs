// The picture of a page: a still of the 3D map, drawn by pictures.mjs, with the names of the towns as text on top.
import { readFileSync } from 'node:fs';

const pictures = JSON.parse(readFileSync('scripts/pages/pictures.json', 'utf8'));

// Without a picture the build still works, pictures.mjs needs one to draw it. A test asks for all of them.
const pictureOf = (link) => pictures[link] ?? { epicentre: [0.5, 0.5], towns: [] };

export const PICTURE = { width: 1400, height: 840 };

/** Of the picture for shared links, like public/cover.jpg. */
export const SHARE_PICTURE = { width: 1200, height: 630 };

// The names keep their size on every screen. They have to fit on the narrowest phone.
const PHONE = 320; // px
const HEIGHT = (PHONE * PICTURE.height) / PICTURE.width;
const LETTER = 6.6;
const LINE = 17;

export const epicentreIn = (link) => pictureOf(link).epicentre.map((share) => `${(share * 100).toFixed(1)}%`);

/**
 * Puts each name beside its town where it covers no other one, or leaves the town out.
 * The epicentre has its label too, unless the town that gave the earthquake its name is in the picture. The name itself
 * never stands there: the town can be far from the epicentre, Hakkâri 1930 has it in Iran.
 */
export function placeNames(link, quakeName, label) {
  const { epicentre, towns } = pictureOf(link),
    [ringX, ringY] = toPhone(epicentre),
    named = towns.some(([name]) => name === quakeName) ? towns : [[label, ...epicentre, true], ...towns];
  return namesOn(named, [[ringX - 7, ringY - 7, ringX + 7, ringY + 7]]);
}

const toPhone = ([left, top]) => [left * PHONE, top * HEIGHT];

/** Finds room for [name, left, top] in this order. taken: boxes that have to stay free, on the narrowest phone. */
export function namesOn(named, taken = []) {
  const isFree = (box) =>
    box[0] > 2 &&
    box[1] > 2 &&
    box[2] < PHONE - 2 &&
    box[3] < HEIGHT - 2 &&
    !taken.some((other) => box[0] < other[2] && box[2] > other[0] && box[1] < other[3] && box[3] > other[1]);
  return named.flatMap(([name, left, top, isEpicentre = false]) => {
    const [x, y] = toPhone([left, top]),
      width = name.length * LETTER,
      gap = isEpicentre ? 11 : 7;
    const spots = {
      right: [x + gap, y - LINE / 2],
      left: [x - gap - width, y - LINE / 2],
      above: [x - width / 2, y - gap - 2 - LINE],
      below: [x - width / 2, y + gap + 2],
    };
    for (const [side, [boxLeft, boxTop]] of Object.entries(spots)) {
      const box = [boxLeft, boxTop, boxLeft + width, boxTop + LINE];
      if (!isFree(box)) continue;
      taken.push(box, [x - 3, y - 3, x + 3, y + 3]);
      return { name, side, isEpicentre, left: left * 100, top: top * 100 };
    }
    return [];
  });
}
