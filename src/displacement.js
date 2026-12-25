// How far the ground moved in February 2023: reading the measured cells. Built by scripts/data/displacement/build.py.

/** The same area as in build.py. */
export const AREA = { west: 35.6, east: 39.9, south: 35.4, north: 39.5 };

export const CELLS_PER_DEGREE = 100;

/** The movement is shown this many times larger than it was. */
export const EXAGGERATION = 2000;

/** Metres. Below this a movement is too close to the error of the measurement to be shown. */
export const SMALLEST = 0.5;

/** Metres between two neighbouring cells. More than this means that the fault runs between them. */
const FAULT_STEP = 1.5;

const STEP = 0.05;

/** pixels: RGBA of the file. Four numbers per cell: east, north and up in metres, 1 if it was measured. */
export function decodeCells(pixels) {
  const cells = new Float32Array(pixels.length);
  for (let i = 0; i < pixels.length; i += 4) {
    cells[i] = (pixels[i] - 127) * STEP;
    cells[i + 1] = (pixels[i + 1] - 127) * STEP;
    cells[i + 2] = ((pixels[i + 2] >> 1) - 64) * STEP;
    cells[i + 3] = pixels[i + 2] & 1;
  }
  return cells;
}

const WIDTH = Math.round((AREA.east - AREA.west) * CELLS_PER_DEGREE);

const HEIGHT = Math.round((AREA.north - AREA.south) * CELLS_PER_DEGREE);

/** The measurement at a point, or null where there is none. onFault: the two sides of the fault meet here. */
export function movementAt(cells, lon, lat) {
  const column = Math.floor((lon - AREA.west) * CELLS_PER_DEGREE),
    row = Math.floor((AREA.north - lat) * CELLS_PER_DEGREE),
    cellAt = (x, y) => {
      if (x < 0 || y < 0 || x >= WIDTH || y >= HEIGHT) return null;
      const [east, north, up, measured] = cells.subarray((y * WIDTH + x) * 4, (y * WIDTH + x) * 4 + 4);
      return measured ? { east, north, up, distance: Math.hypot(east, north) } : null;
    },
    cell = cellAt(column, row);
  if (!cell) return null;
  const onFault = [-1, 0, 1].some((y) =>
    [-1, 0, 1].some((x) => {
      const other = cellAt(column + x, row + y);
      return other && Math.hypot(other.east - cell.east, other.north - cell.north) > FAULT_STEP;
    }),
  );
  return { ...cell, onFault };
}

/** What the map shows of a movement: nothing for a small one, all of it from SMALLEST on. Same as in map.js. */
export function shownShare(distance) {
  const share = Math.min(1, Math.max(0, (distance - SMALLEST / 2) / (SMALLEST / 2)));
  return share * share * (3 - 2 * share);
}

/** 0 east, 1 northeast, and so on against the clock. */
export const directionIndex = ({ east, north }) => (Math.round(Math.atan2(north, east) / (Math.PI / 4)) + 8) % 8;
