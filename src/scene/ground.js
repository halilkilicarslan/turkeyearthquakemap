// Builds the mesh of one piece of detailed ground: a country-wide tile or a close-up patch.
import * as THREE from 'three';
import { BOUNDS, HEIGHT_SCALE, latToZ, lonToX } from '../geo.js';
import { gridHeight } from './height.js';
import { createTexture, floatAttribute } from './scene.js';
import { mapMaterial } from './map.js';

export const covers = ({ bounds: [west, east, south, north] }, lon, lat) =>
  lon >= west && lon <= east && lat >= south && lat <= north;

export function readHeights(image) {
  const canvas = new OffscreenCanvas(image.width, image.height),
    context = canvas.getContext('2d', { willReadFrequently: true });
  context.drawImage(image, 0, 0);
  const pixels = context.getImageData(0, 0, image.width, image.height).data,
    heights = new Float32Array(image.width * image.height);
  for (let i = 0; i < heights.length; i++)
    heights[i] = (pixels[i * 4] * 65536 + pixels[i * 4 + 1] * 256 + pixels[i * 4 + 2]) / 8 - 5000;
  return heights;
}

/** The corners along the edge in order, twice: on the ground and at the foot of the skirt. */
function edgeCorners(columns, rows) {
  const width = columns + 1,
    corners = [];
  for (let i = 0; i < columns; i++) corners.push(i);
  for (let j = 0; j < rows; j++) corners.push(j * width + columns);
  for (let i = columns; i > 0; i--) corners.push(rows * width + i);
  for (let j = rows; j > 0; j--) corners.push(j * width);
  return corners;
}

const indexCache = new Map();

function gridIndex(columns, rows) {
  const key = `${columns}x${rows}`;
  if (!indexCache.has(key)) {
    const width = columns + 1,
      corners = edgeCorners(columns, rows),
      first = width * (rows + 1),
      index = new Uint32Array((columns * rows + corners.length) * 6);
    let next = 0;
    const quad = (a, b, c, d) => {
      index.set([a, b, c, b, d, c], next);
      next += 6;
    };
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < columns; i++) {
        const corner = j * width + i;
        quad(corner, corner + 1, corner + width, corner + width + 1);
      }
    corners.forEach((corner, i) => {
      const following = (i + 1) % corners.length;
      quad(corner, corners[following], first + i, first + following);
    });
    indexCache.set(key, new THREE.BufferAttribute(index, 1));
  }
  return indexCache.get(key);
}

/**
 * The skirt hangs down from the edge and hides the gap to a neighbour of another resolution. It is dropped in the
 * vertex shader, so that the fragments keep the colour and the height of the edge.
 */
export function createGroundGeometry(piece, columns, rows, lift) {
  const [west, east, south, north] = piece.bounds,
    corners = edgeCorners(columns, rows),
    gridCount = (columns + 1) * (rows + 1),
    count = gridCount + corners.length,
    position = new Float32Array(count * 3),
    uv = new Float32Array(count * 2),
    skirt = new Float32Array(count);
  for (let j = 0, i = 0; j <= rows; j++)
    for (let k = 0; k <= columns; k++, i++) {
      const lon = west + ((east - west) * k) / columns,
        lat = north - ((north - south) * j) / rows;
      position[i * 3] = lonToX(lon);
      position[i * 3 + 1] = gridHeight(piece, lon, lat) * HEIGHT_SCALE + lift;
      position[i * 3 + 2] = latToZ(lat);
      uv[i * 2] = (lon - BOUNDS.west) / 20;
      uv[i * 2 + 1] = (BOUNDS.north - lat) / 7.3;
    }
  corners.forEach((corner, i) => {
    position.copyWithin((gridCount + i) * 3, corner * 3, corner * 3 + 3);
    uv.copyWithin((gridCount + i) * 2, corner * 2, corner * 2 + 2);
    skirt[gridCount + i] = 1;
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', floatAttribute(position, 3));
  geometry.setAttribute('uv', floatAttribute(uv, 2));
  geometry.setAttribute('aSkirt', floatAttribute(skirt, 1));
  geometry.setIndex(gridIndex(columns, rows));
  geometry.computeBoundingSphere();
  geometry.boundingSphere.radius += 0.2; // room for the waves
  return geometry;
}

export function createGroundMaterial(piece, colorImage, kind) {
  const [west, east, south, north] = piece.bounds,
    material = mapMaterial.clone();
  material.defines = { DETAIL: 1, [kind]: 1 };
  material.uniforms = {
    ...mapMaterial.uniforms,
    uD: { value: createTexture(colorImage) },
    uBase: mapMaterial.uniforms.uD,
    uReveal: { value: 1 },
    uPatch: {
      value: new THREE.Vector4(
        (west - BOUNDS.west) / 20,
        (BOUNDS.north - north) / 7.3,
        20 / (east - west),
        7.3 / (north - south),
      ),
    },
  };
  return material;
}

export function disposeGround(piece) {
  piece.mesh.removeFromParent();
  piece.mesh.geometry.setIndex(null); // shared with the other pieces
  piece.mesh.geometry.dispose();
  const texture = piece.material.uniforms.uD.value;
  texture.image.close?.();
  texture.dispose();
  piece.material.dispose();
  piece.heights = piece.material = piece.mesh = null;
}

export const halfSize = async (image) => {
  const smaller = await createImageBitmap(image, {
    resizeWidth: image.width >> 1,
    resizeHeight: image.height >> 1,
    resizeQuality: 'high',
  });
  image.close();
  return smaller;
};
