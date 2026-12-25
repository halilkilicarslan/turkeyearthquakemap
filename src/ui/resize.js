// Window size and the areas labels must avoid.
import { $ } from '../utils.js';
import { state } from '../state.js';
import { camera } from '../scene/scene.js';
import { updateDrawingSize } from '../scene/drawing-size.js';

const PANELS = [
  'film-caption',
  'film-controls',
  'watch-film',
  'anniversary',
  'header',
  'menu-button',
  'tools',
  'depth-control',
  'zoom',
  'settings',
  'bottom-left',
  'bottom-right',
];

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
  state.width = document.body.clientWidth;
  state.height = document.body.clientHeight;
  camera.aspect = state.width / state.height;
  camera.updateProjectionMatrix();
  updateDrawingSize();
  measurePanels();
});

resizeObserver.observe(document.body);
