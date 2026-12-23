// High-resolution terrain patches.
import * as THREE from 'three';
import { isPhone } from '../utils.js';
import { BOUNDS, xToLon, zToLat } from '../geo.js';
import { loadFile } from '../data.js';
import { PATCHES, groundY } from './height.js';
import { scene, uniforms } from './scene.js';
import { covers, createGroundGeometry, createGroundMaterial, disposeGround, halfSize, readHeights } from './ground.js';

export const settleOnGround = (geometry, offset, patches) => {
  const position = geometry.attributes.position;
  let changed = 0;
  for (let i = 0; i < position.count; i++) {
    const lon = xToLon(position.getX(i)),
      lat = zToLat(position.getZ(i));
    if (patches.some((patch) => covers(patch, lon, lat)) && (!geometry.userData.isCurtain || i % 2 === 0)) {
      position.setY(i, groundY(lon, lat) + offset);
      changed = 1;
    }
  }
  if (changed) position.needsUpdate = true;
};

export const patchListeners = [];

export const settledGeometries = [];

export const patchGroups = {};

export const groupOrder = [];

function buildPatch(patch, heightImage, colorImage) {
  const step = isPhone ? 2 : 1;
  patch.heights = readHeights(heightImage);
  patch.material = createGroundMaterial(patch, colorImage, 'PATCH');
  patch.mesh = new THREE.Mesh(
    createGroundGeometry(patch, patch.size[0] / step, patch.size[1] / step, 0.0003),
    patch.material,
  );
  patch.mesh.renderOrder = 1;
  scene.add(patch.mesh);
}

// The coarse map continues a little below the edge of a patch, otherwise the seam shows black gaps.
// Where two patches meet the strip is narrower, there it only has to close the gap between them.
const overlap = (isOuterEdge, wide) => (isOuterEdge ? wide : 0.0012);

/** Puts lines and labels on the new ground. */
export function groundChanged(changed) {
  for (const [geometry, offset] of settledGeometries) settleOnGround(geometry, offset, changed);
  for (const listener of patchListeners) listener(changed);
}

function refreshPatches(changed) {
  let count = 0;
  for (const vector of [...uniforms.uHoles.value, ...uniforms.uTileHoles.value]) vector.set(9, 9, 9, 9);
  const setHole = (vector, [west, east, south, north], [left, right, bottom, top]) =>
    vector.set(
      (west + left - BOUNDS.west) / 20,
      (BOUNDS.north - north + top) / 7.3,
      (east - right - BOUNDS.west) / 20,
      (BOUNDS.north - south - bottom) / 7.3,
    );
  for (const patch of PATCHES)
    if (patch.heights) {
      const [west, east, south, north] = patch.outerEdges;
      setHole(uniforms.uHoles.value[count], patch.bounds, [
        overlap(west, 0.008),
        overlap(east, 0.008),
        overlap(south, 0.006),
        overlap(north, 0.006),
      ]);
      setHole(uniforms.uTileHoles.value[count++], patch.bounds, Array(4).fill(0.0012));
    }
  groundChanged(changed);
}

/* Neighbouring patches of a region load together. One region stays in memory on phones, three on desktops. */
export function loadPatch(patch) {
  const group = patch.group,
    members = PATCHES.filter((other) => other.group === group),
    index = groupOrder.indexOf(group);
  if (index >= 0) {
    groupOrder.splice(index, 1);
    groupOrder.push(group);
  }
  if (patchGroups[group]) return patchGroups[group];
  return (patchGroups[group] = (async () => {
    const loaded = await Promise.all(
      members.map(async (member) => {
        let [heightImage, colorImage] = await Promise.all([
          loadFile(`terrain/${member.id}_height.png`, 'image/png', 0),
          loadFile(`terrain/${member.id}_color.webp`, 'image/webp', 0),
        ]);
        if (isPhone) colorImage = await halfSize(colorImage);
        return [member, heightImage, colorImage];
      }),
    );
    while (groupOrder.length >= (isPhone ? 1 : 3)) {
      const oldest = groupOrder.shift(),
        removed = PATCHES.filter((other) => other.group === oldest);
      removed.forEach(disposeGround);
      patchGroups[oldest] = null;
      refreshPatches(removed);
    }
    for (const entry of loaded) buildPatch(...entry);
    groupOrder.push(group);
    refreshPatches(members);
    return patch;
  })().catch((error) => {
    patchGroups[group] = null;
    throw error;
  }));
}
