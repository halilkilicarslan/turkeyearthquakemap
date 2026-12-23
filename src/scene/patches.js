// High-resolution terrain patches.
import * as THREE from 'three';
import { isPhone } from '../utils.js';
import { BOUNDS, HEIGHT_SCALE, latToZ, lonToX, xToLon, zToLat } from '../geo.js';
import { loadFile } from '../data.js';
import { PATCHES, groundY, patchHeight } from './height.js';
import { createTexture, scene, uniforms } from './scene.js';
import { mapMaterial } from './map.js';

export const settleOnGround = (geometry, offset, patches) => {
  const position = geometry.attributes.position;
  let changed = 0;
  for (let i = 0; i < position.count; i++) {
    const lon = xToLon(position.getX(i)),
      lat = zToLat(position.getZ(i));
    if (
      patches.some(
        (patch) => lon >= patch.bounds[0] && lon <= patch.bounds[1] && lat >= patch.bounds[2] && lat <= patch.bounds[3],
      ) &&
      (!geometry.userData.isCurtain || i % 2 === 0)
    ) {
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
  const [width, height] = patch.size,
    canvas = new OffscreenCanvas(width + 1, height + 1),
    context = canvas.getContext('2d', { willReadFrequently: true });
  context.drawImage(heightImage, 0, 0);
  const pixels = context.getImageData(0, 0, width + 1, height + 1).data,
    heights = new Float32Array((width + 1) * (height + 1));
  for (let i = 0; i < heights.length; i++)
    heights[i] = (pixels[i * 4] * 65536 + pixels[i * 4 + 1] * 256 + pixels[i * 4 + 2]) / 8 - 5000;
  patch.heights = heights;
  const step = isPhone ? 2 : 1,
    geometry = new THREE.PlaneGeometry(1, 1, width / step, height / step),
    position = geometry.attributes.position,
    uv = geometry.attributes.uv;
  for (let i = 0; i < position.count; i++) {
    const lon = patch.bounds[0] + uv.getX(i) * (patch.bounds[1] - patch.bounds[0]),
      lat = patch.bounds[2] + uv.getY(i) * (patch.bounds[3] - patch.bounds[2]);
    position.setXYZ(i, lonToX(lon), patchHeight(patch, lon, lat) * HEIGHT_SCALE + 0.0003, latToZ(lat));
    uv.setXY(i, (lon - BOUNDS.west) / 20, (BOUNDS.north - lat) / 7.3);
  }
  geometry.computeBoundingSphere();
  geometry.boundingSphere.radius += 0.2;
  const material = mapMaterial.clone();
  material.defines = { PATCH: 1 };
  material.uniforms = {
    ...mapMaterial.uniforms,
    uD: { value: createTexture(colorImage) },
    uBase: mapMaterial.uniforms.uD,
    uPatch: {
      value: new THREE.Vector4(
        (patch.bounds[0] - BOUNDS.west) / 20,
        (BOUNDS.north - patch.bounds[3]) / 7.3,
        20 / (patch.bounds[1] - patch.bounds[0]),
        7.3 / (patch.bounds[3] - patch.bounds[2]),
      ),
    },
  };
  patch.mesh = new THREE.Mesh(geometry, material);
  patch.mesh.renderOrder = 1;
  patch.material = material;
  scene.add(patch.mesh);
}

// The coarse map continues a little below the edge of a patch, otherwise the seam shows black gaps.
// Where two patches meet the strip is narrower, there it only has to close the gap between them.
const overlap = (isOuterEdge, wide) => (isOuterEdge ? wide : 0.0012);

function refreshPatches(changed) {
  let count = 0;
  for (const vector of uniforms.uHoles.value) vector.set(9, 9, 9, 9);
  for (const patch of PATCHES)
    if (patch.heights) {
      const [west, east, south, north] = patch.outerEdges;
      uniforms.uHoles.value[count++].set(
        (patch.bounds[0] + overlap(west, 0.008) - BOUNDS.west) / 20,
        (BOUNDS.north - patch.bounds[3] + overlap(north, 0.006)) / 7.3,
        (patch.bounds[1] - overlap(east, 0.008) - BOUNDS.west) / 20,
        (BOUNDS.north - patch.bounds[2] - overlap(south, 0.006)) / 7.3,
      );
    }
  for (const [geometry, offset] of settledGeometries) settleOnGround(geometry, offset, changed);
  for (const listener of patchListeners) listener(changed);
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
        if (isPhone) {
          const smaller = await createImageBitmap(colorImage, {
            resizeWidth: colorImage.width >> 1,
            resizeHeight: colorImage.height >> 1,
            resizeQuality: 'high',
          });
          colorImage.close();
          colorImage = smaller;
        }
        return [member, heightImage, colorImage];
      }),
    );
    while (groupOrder.length >= (isPhone ? 1 : 3)) {
      const oldest = groupOrder.shift(),
        removed = PATCHES.filter((other) => other.group === oldest);
      for (const member of removed) {
        scene.remove(member.mesh);
        member.mesh.geometry.dispose();
        const texture = member.material.uniforms.uD.value;
        texture.image.close?.();
        texture.dispose();
        member.material.dispose();
        member.heights = member.material = member.mesh = null;
      }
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
