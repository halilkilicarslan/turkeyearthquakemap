// Window size and the areas labels must avoid.
import { $ } from '../utils.js';
import { state } from '../state.js';
import { camera, renderer, uniforms } from '../scene/scene.js';

const PANELS = ['fyaz', 'fkont', 'izle', 'ust', 'b-menu', 'arac', 'in', 'yak', 'sol', 'sag'];

const measurePanels = () => {
  state.blockedAreas = PANELS.map((i) => {
    const r = $(i).getBoundingClientRect();
    return [r.left, r.top, r.right, r.bottom];
  });
};

{
  const o = new ResizeObserver(measurePanels);
  for (const i of PANELS) o.observe($(i));
}

const resizeObserver = new ResizeObserver(() => {
  state.width = innerWidth;
  state.height = document.body.clientHeight;
  renderer.setSize(state.width, state.height, false);
  camera.aspect = state.width / state.height;
  camera.updateProjectionMatrix();
  if (state.composer) {
    state.composer.setPixelRatio(renderer.getPixelRatio());
    state.composer.setSize(state.width, state.height);
  }
  state.closeup?.boyut(state.width, state.height);
  uniforms.uB.value = (state.height * renderer.getPixelRatio()) / (2 * Math.tan((camera.fov * Math.PI) / 360));
  measurePanels();
});

resizeObserver.observe(document.body);
