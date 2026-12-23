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
  const v = [],
    a = lonToX(26),
    b = lonToX(44.8),
    c = latToZ(42.1),
    d = latToZ(35.8);
  for (const k of DEPTH_MARKS) {
    const y = -k * DEPTH_SCALE;
    v.push(a, y, c, b, y, c, b, y, c, b, y, d, b, y, d, a, y, d, a, y, d, a, y, c);
  }
  for (const [x, z] of [
    [a, c],
    [b, c],
    [b, d],
    [a, d],
  ])
    v.push(x, 0, z, x, -3, z);
  depthFrame.geometry.setAttribute('position', floatAttribute(v, 3));
  scene.add(depthFrame);
}
