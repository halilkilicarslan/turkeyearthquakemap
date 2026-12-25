// Fits the picture to the window and to the quality the device can draw.
import { state } from '../state.js';
import { camera, renderer, uniforms } from './scene.js';

export function updateDrawingSize() {
  renderer.setSize(state.width, state.height, false);
  if (state.composer) {
    state.composer.setPixelRatio(renderer.getPixelRatio());
    state.composer.setSize(state.width, state.height);
  }
  uniforms.uB.value = (state.height * renderer.getPixelRatio()) / (2 * Math.tan((camera.fov * Math.PI) / 360));
}
