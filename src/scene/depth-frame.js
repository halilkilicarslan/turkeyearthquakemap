// Depth frame of the underground view.
import * as THREE from 'three';
import { DEPTH_SCALE, latToZ, lonToX } from '../geo.js';
import { floatAttribute, scene } from './scene.js';

export const DEPTH_MARKS = [50, 100, 150];

export const depthFrame = new THREE.LineSegments(
  new THREE.BufferGeometry(),
  new THREE.LineBasicMaterial({ color: 0xe9c9b8, transparent: true, opacity: 0, depthWrite: false }),
);

{
  const vertices = [],
    west = lonToX(26),
    east = lonToX(44.8),
    north = latToZ(42.1),
    south = latToZ(35.8);
  for (const depth of DEPTH_MARKS) {
    const y = -depth * DEPTH_SCALE;
    vertices.push(
      west,
      y,
      north,
      east,
      y,
      north,
      east,
      y,
      north,
      east,
      y,
      south,
      east,
      y,
      south,
      west,
      y,
      south,
      west,
      y,
      south,
      west,
      y,
      north,
    );
  }
  for (const [x, z] of [
    [west, north],
    [east, north],
    [east, south],
    [west, south],
  ])
    vertices.push(x, 0, z, x, -3, z);
  depthFrame.geometry.setAttribute('position', floatAttribute(vertices, 3));
  scene.add(depthFrame);
}
