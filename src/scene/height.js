// Ground height of the whole map.
import { clamp } from '../utils.js';
import { BOUNDS, HEIGHT_SCALE } from '../geo.js';
import { heightImage } from '../data.js';

const gridWidth = heightImage.width;

const gridRows = heightImage.height;

const gridCanvas = new OffscreenCanvas(gridWidth, gridRows);

const gridContext = gridCanvas.getContext('2d', { willReadFrequently: true });

gridContext.drawImage(heightImage, 0, 0);

const gridPixels = gridContext.getImageData(0, 0, gridWidth, gridRows).data;

const heights = new Float32Array(gridWidth * gridRows);

for (let i = 0; i < heights.length; i++) heights[i] = gridPixels[i * 4] * 256 + gridPixels[i * 4 + 1] - 5000;

export const baseHeight = (lon, lat) => {
  const u = clamp(((lon - BOUNDS.west) / 20) * (gridWidth - 1), 0, gridWidth - 1.01),
    v = clamp(((BOUNDS.north - lat) / 7.3) * (gridRows - 1), 0, gridRows - 1.01),
    column = u | 0,
    row = v | 0,
    fx = u - column,
    fy = v - row,
    index = row * gridWidth + column;
  return (
    (heights[index] * (1 - fx) + heights[index + 1] * fx) * (1 - fy) +
    (heights[index + gridWidth] * (1 - fx) + heights[index + gridWidth + 1] * fx) * fy
  );
};

/* 90 m terrain for the whole country in tiles, see tiles.js. Must match scripts/data/terrain/common.py. */
export const TILE_GRID = { west: 25.45, north: 42.25, width: 1.625, height: 1.3, columns: 12, rows: 5 };

const TILES_WITHOUT_LAND = ['0-4', '10-4'];

export const TILES = Array.from({ length: TILE_GRID.columns * TILE_GRID.rows }, (_, index) => {
  const column = index % TILE_GRID.columns,
    row = Math.floor(index / TILE_GRID.columns),
    west = TILE_GRID.west + column * TILE_GRID.width,
    north = TILE_GRID.north - row * TILE_GRID.height;
  return {
    id: `${column}-${row}`,
    column,
    row,
    bounds: [west, west + TILE_GRID.width, north - TILE_GRID.height, north],
    size: [325, 260],
  };
}).filter((tile) => !TILES_WITHOUT_LAND.includes(tile.id));

/* 30 m terrain patches: loaded on demand and fitted into the map */
export const PATCHES = [
  ['marmara', 'kb', 28, 29, 40.4, 41.6, '1011'],
  ['bosphorus', 'kb', 29, 30, 41, 41.6, '0101'],
  ['izmit', 'kb', 29, 31.7, 40.4, 41, '0110'],
  ['maras', 'maras', 36, 38, 37, 38, '1101'],
  ['hatay', 'maras', 35.7, 37, 36, 37, '1110'],
  ['erzincan', 'erzincan', 38.9, 40.6, 39.605, 40.1, '1111'],
  ['elazig', 'elazig', 38.1, 39.9, 38, 38.9, '1111'],
  ['van', 'van', 43, 44, 38.2, 39.3, '1111'],
  ['izmir', 'izmir', 26.2, 27.9, 37.5, 38.7, '1111'],
].map(([id, group, west, east, south, north, outerEdges]) => ({
  id,
  group,
  bounds: [west, east, south, north],
  outerEdges: [...outerEdges].map(Number),
  size: [Math.round((east - west) * 400), Math.round((north - south) * 400)],
}));

export const patchAt = (lon, lat) =>
  PATCHES.find(
    (patch) => lon >= patch.bounds[0] && lon <= patch.bounds[1] && lat >= patch.bounds[2] && lat <= patch.bounds[3],
  );

export const tileAt = (lon, lat) => {
  const column = Math.floor((lon - TILE_GRID.west) / TILE_GRID.width),
    row = Math.floor((TILE_GRID.north - lat) / TILE_GRID.height);
  return TILES.find((tile) => tile.column === column && tile.row === row);
};

/** Height in metres inside a patch or a tile. */
export const gridHeight = (patch, lon, lat) => {
  const [width, height] = patch.size,
    u = clamp(((lon - patch.bounds[0]) / (patch.bounds[1] - patch.bounds[0])) * width, 0, width - 0.01),
    v = clamp(((patch.bounds[3] - lat) / (patch.bounds[3] - patch.bounds[2])) * height, 0, height - 0.01),
    column = u | 0,
    row = v | 0,
    fx = u - column,
    fy = v - row,
    index = row * (width + 1) + column,
    patchHeights = patch.heights;
  return (
    (patchHeights[index] * (1 - fx) + patchHeights[index + 1] * fx) * (1 - fy) +
    (patchHeights[index + width + 1] * (1 - fx) + patchHeights[index + width + 2] * fx) * fy
  );
};

/** The most detailed ground that is loaded at this point. */
export const detailAt = (lon, lat) => [patchAt(lon, lat), tileAt(lon, lat)].find((piece) => piece?.heights);

export const groundY = (lon, lat) => {
  const piece = detailAt(lon, lat);
  return piece
    ? Math.max(gridHeight(piece, lon, lat), -100) * HEIGHT_SCALE
    : Math.max(baseHeight(lon, lat), -300) * HEIGHT_SCALE;
};
