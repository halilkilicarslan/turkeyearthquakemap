// Country-wide 90 m terrain. The tiles around the point in view load while the visitor comes closer.
import * as THREE from 'three';
import { isPhone, reducedMotion } from '../utils.js';
import { latToZ, lonToX } from '../geo.js';
import { state } from '../state.js';
import { loadFile } from '../data.js';
import { TILES, TILE_GRID } from './height.js';
import { camera, controls, renderer, scene } from './scene.js';
import { mapMaterial, tileCoverage } from './map.js';
import { createGroundGeometry, createGroundMaterial, disposeGround, halfSize, readHeights } from './ground.js';
import { groundChanged } from './patches.js';

const LOAD_DISTANCE = isPhone ? 4 : 6.2; // the coarse map is sharp enough from farther away
const WANTED = isPhone ? 4 : 9;
const KEPT = isPhone ? 6 : 14;
const PARALLEL = isPhone ? 2 : 3;
const REVEAL_SECONDS = 0.7;
const SAVE_DATA = navigator.connection?.saveData;

const loadedTiles = () => TILES.filter((tile) => tile.mesh);

/* The coarse map leaves out the area of loaded tiles. Next to a missing tile it continues a little. */
function updateCoverage() {
  const { columns, rows } = TILE_GRID,
    data = tileCoverage.image.data,
    isLoaded = (column, row) => TILES.some((tile) => tile.mesh?.visible && tile.column === column && tile.row === row);
  data.fill(0);
  for (const { mesh, column, row } of TILES)
    if (mesh?.visible)
      data.set(
        [
          isLoaded(column - 1, row),
          isLoaded(column + 1, row),
          isLoaded(column, row - 1),
          isLoaded(column, row + 1),
        ].map((hasNeighbour) => (hasNeighbour ? 1 : 2)),
        (row * columns + column) * 4,
      );
  if (data.length !== columns * rows * 4) throw new Error('coverage size');
  tileCoverage.needsUpdate = true;
}

const ready = [];

let loading = 0;

async function download(tile) {
  loading++;
  try {
    const [heightImage, colorImage] = await Promise.all([
      loadFile(`tiles/${tile.id}_height.png`, 'image/png', 0),
      loadFile(`tiles/${tile.id}_color.webp`, 'image/webp', 0).then((image) => (isPhone ? halfSize(image) : image)),
    ]);
    ready.push({ tile, heightImage, colorImage });
  } catch {
    tile.loading = null;
    tile.retryAt = performance.now() + 15_000;
  }
  loading--;
}

const load = (tile) => (tile.loading ??= download(tile));

function attach({ tile, heightImage, material }) {
  tile.heights = readHeights(heightImage);
  heightImage.close();
  const step = isPhone ? 2 : 1,
    [columns, rows] = tile.size.map((count) => Math.round(count / step));
  tile.material = material;
  tile.material.uniforms.uReveal.value = reducedMotion ? 1 : 0;
  tile.mesh = new THREE.Mesh(createGroundGeometry(tile, columns, rows, 0), material);
  tile.mesh.renderOrder = 1;
  tile.loading = null;
  scene.add(tile.mesh);
  updateCoverage();
  groundChanged([tile]);
}

/** Loads one tile right away, ahead of the queue. Rejects when it cannot be downloaded. */
export async function loadTile(tile) {
  tile.usedAt = performance.now();
  if (tile.mesh) return;
  await load(tile);
  const index = ready.findIndex((entry) => entry.tile === tile);
  if (index >= 0) {
    const [entry] = ready.splice(index, 1);
    entry.material ??= createGroundMaterial(tile, entry.colorImage, 'TILE');
    attach(entry);
  }
  if (!tile.mesh) throw new Error(`tile ${tile.id}`);
}

const distanceTo = ({ bounds: [west, east, south, north] }, point) =>
  Math.hypot(
    Math.max(lonToX(west) - point.x, 0, point.x - lonToX(east)),
    Math.max(latToZ(north) - point.z, 0, point.z - latToZ(south)),
  );

const frustum = new THREE.Frustum();

const matrix = new THREE.Matrix4();

const box = new THREE.Box3();

const isInView = ({ bounds: [west, east, south, north] }) => {
  box.min.set(lonToX(west), -0.05, latToZ(north));
  box.max.set(lonToX(east), 0.26, latToZ(south));
  return frustum.intersectsBox(box);
};

/** The tiles the current view needs, the most important one first. During a flight these are the ones at its end. */
function wantedTiles() {
  const { flight } = state,
    target = flight ? flight.toTarget : controls.target,
    distance = (flight ? flight.toPosition : camera.position).distanceTo(target);
  if (SAVE_DATA || state.depthView > 0.3 || state.depthTarget > 0.3 || distance > LOAD_DISTANCE) return [];
  if (!flight) {
    camera.updateMatrixWorld();
    frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
  }
  return TILES.map((tile) => ({ tile, away: distanceTo(tile, target) }))
    .filter(({ tile, away }) => away < 0.3 + distance * 1.1 && (flight || !away || isInView(tile)))
    .sort((a, b) => a.away - b.away)
    .slice(0, WANTED)
    .map(({ tile }) => tile);
}

let untilCheck = 0;

let untilBuild = 0;

export function updateTiles(delta) {
  // Underground the map becomes transparent, the coarse one is enough there.
  const visible = state.depthView < 0.4;
  let isChanged = false;
  for (const tile of loadedTiles()) {
    const { uReveal } = tile.material.uniforms;
    if (uReveal.value < 1) uReveal.value = Math.min(1, uReveal.value + delta / REVEAL_SECONDS);
    tile.material.depthWrite = mapMaterial.depthWrite;
    if (tile.mesh.visible !== visible) {
      tile.mesh.visible = visible;
      isChanged = true;
    }
  }
  if (isChanged) updateCoverage();

  // One step per frame and a pause in between: sending a picture to the graphics card takes a moment.
  if ((untilBuild -= delta) <= 0 && ready.length) {
    untilBuild = 0.09;
    const next = ready[0];
    if (!next.material) {
      next.material = createGroundMaterial(next.tile, next.colorImage, 'TILE');
      renderer.initTexture(next.material.uniforms.uD.value);
    } else attach(ready.shift());
  }

  if ((untilCheck -= delta) > 0) return;
  untilCheck = 0.2;
  const wanted = wantedTiles();
  for (const tile of wanted) {
    tile.usedAt = performance.now();
    if (!tile.mesh && !tile.loading && loading < PARALLEL && !(tile.retryAt > performance.now())) load(tile);
  }
  const surplus = loadedTiles()
    .filter((tile) => !wanted.includes(tile))
    .sort((a, b) => a.usedAt - b.usedAt)
    .slice(0, Math.max(0, loadedTiles().length - KEPT));
  if (surplus.length) {
    surplus.forEach(disposeGround);
    updateCoverage();
    groundChanged(surplus);
  }
}

/** For tests: resolves when everything the current view needs is on the map. */
export async function tilesLoaded() {
  for (let i = 0; i < 400; i++) {
    updateTiles(1);
    if (!ready.length && !loading && wantedTiles().every((tile) => tile.mesh)) {
      updateTiles(1);
      return;
    }
    await new Promise((resolve) => setTimeout(resolve, 25));
  }
  throw new Error('tiles did not load');
}
