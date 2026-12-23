// Camera flights.
import * as THREE from 'three';
import { reducedMotion } from './utils.js';
import { latToZ, lonToX } from './geo.js';
import { state } from './state.js';
import { camera, controls } from './scene/scene.js';

export function flyTo(b, e, d, egim, yon = 0, sure = 2.4, yy = 0) {
  const o = camera.aspect,
    dar = state.width < 700,
    r = d * Math.max(1, (d > 13 ? (o < 0.8 ? 1.28 : 1.72) : 1.4) / o),
    hd = new THREE.Vector3(lonToX(b), yy, latToZ(e));
  if (!dar && d < 13) hd.x -= r * 0.08;
  if (dar) hd.z -= r * 0.02;
  const hp = new THREE.Vector3(Math.sin(yon) * Math.sin(egim), Math.cos(egim), Math.cos(yon) * Math.sin(egim))
    .multiplyScalar(r)
    .add(hd);
  if (reducedMotion || !sure) {
    camera.position.copy(hp);
    controls.target.copy(hd);
    state.flight = null;
    return;
  }
  state.flight = { t: 0, s: sure, p0: camera.position.clone(), h0: controls.target.clone(), hp, hd };
}

export const flyHome = (s = 2.4) => flyTo(35.15, 38.45, 13.6, 0.6, 0, s);

export const zoomBy = (k) => {
  if (state.mode === 'closeup') {
    state.closeup.yaklas(k);
    return;
  }
  state.flight = {
    t: 0,
    s: 0.5,
    p0: camera.position.clone(),
    h0: controls.target.clone(),
    hd: controls.target.clone(),
    hp: camera.position
      .clone()
      .sub(controls.target)
      .multiplyScalar(k)
      .clampLength(Math.min(1.2, controls.minDistance * 1.08), 43)
      .add(controls.target),
  };
};
