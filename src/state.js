// Interaction state that more than one module changes.
import { reducedMotion } from './utils.js';

export const state = {
  composer: null,
  mode: 'overview',
  selected: 0,
  playing: !reducedMotion,
  quake: null,
  depthView: 0,
  depthTarget: 0,
  /** Colours of the shaking map of an earthquake. */
  intensityOn: true,
  hazardLevel: 0,
  hazardOn: true,
  hazardBefore: null,
  /** The visitor turned the colours on, they no longer wait for the end of the opening. */
  hazardChosen: false,
  flight: null,
  waited: 0,
  overviewTime: 0,
  lossProgress: 0,
  aftershockDay: 0,
  storyStep: 0,
  place: null,
  sinceRedraw: 0,
  touched: false,
  fadeIn: reducedMotion ? 1 : 0,
  paused: false,
  speed: 1,
  station: null,
  /** The real recordings of the earthquake in view */
  records: [],
  shakeOn: !reducedMotion,
  scrubbing: false,
  detailsOpen: false,
  terrainClose: false,
  width: innerWidth,
  height: 1,
  blockedAreas: [],
  soundDeclined: false,
  filmJustPaused: false,
};

/** On the tour of the terrain, not at a place that was searched or clicked. */
export const isTour = () => state.mode === 'place' && !state.place;
