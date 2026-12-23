// Window size and the areas labels must avoid.
import { $ } from '../utils.js';
import { state } from '../state.js';
import { camera, renderer, uniforms } from '../scene/scene.js';

const PANELS = ['fyaz', 'fkont', 'izle', 'ust', 'b-menu', 'arac', 'in', 'yak', 'sol', 'sag'];

const measurePanels = () => {
  state.blockedAreas = PANELS.map((id) => {
    const box = $(id).getBoundingClientRect();
    return [box.left, box.top, box.right, box.bottom];
  });
};

{
  const observer = new ResizeObserver(measurePanels);
  for (const id of PANELS) observer.observe($(id));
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
  state.closeup?.resize(state.width, state.height);
  uniforms.uB.value = (state.height * renderer.getPixelRatio()) / (2 * Math.tan((camera.fov * Math.PI) / 360));
  measurePanels();
});

resizeObserver.observe(document.body);
