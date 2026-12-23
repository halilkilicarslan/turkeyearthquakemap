// Camera flights.
import * as THREE from 'three';
import { reducedMotion } from './utils.js';
import { latToZ, lonToX } from './geo.js';
import { state } from './state.js';
import { camera, controls } from './scene/scene.js';

export function flyTo(lon, lat, distance, tilt, heading = 0, duration = 2.4, targetY = 0) {
  const aspect = camera.aspect,
    narrow = state.width < 700,
    radius = distance * Math.max(1, (distance > 13 ? (aspect < 0.8 ? 1.28 : 1.72) : 1.4) / aspect),
    target = new THREE.Vector3(lonToX(lon), targetY, latToZ(lat));
  if (!narrow && distance < 13) target.x -= radius * 0.08;
  if (narrow) target.z -= radius * 0.02;
  const position = new THREE.Vector3(
    Math.sin(heading) * Math.sin(tilt),
    Math.cos(tilt),
    Math.cos(heading) * Math.sin(tilt),
  )
    .multiplyScalar(radius)
    .add(target);
  if (reducedMotion || !duration) {
    camera.position.copy(position);
    controls.target.copy(target);
    state.flight = null;
    return;
  }
  state.flight = {
    progress: 0,
    duration,
    fromPosition: camera.position.clone(),
    fromTarget: controls.target.clone(),
    toPosition: position,
    toTarget: target,
  };
}

export const flyHome = (duration = 2.4) => flyTo(35.15, 38.45, 13.6, 0.6, 0, duration);

export const zoomBy = (factor) => {
  if (state.mode === 'closeup') {
    state.closeup.zoomBy(factor);
    return;
  }
  state.flight = {
    progress: 0,
    duration: 0.5,
    fromPosition: camera.position.clone(),
    fromTarget: controls.target.clone(),
    toTarget: controls.target.clone(),
    toPosition: camera.position
      .clone()
      .sub(controls.target)
      .multiplyScalar(factor)
      .clampLength(Math.min(1.2, controls.minDistance * 1.08), 43)
      .add(controls.target),
  };
};
