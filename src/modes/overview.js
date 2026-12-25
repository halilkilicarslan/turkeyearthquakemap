// Overview: all earthquakes in order.
import { clamp, reducedMotion } from '../utils.js';
import { state } from '../state.js';
import { EARTHQUAKES } from '../content/earthquakes.js';
import { CURRENT_YEAR } from '../scene/catalog.js';
import { flyHome } from '../camera.js';
import { setBreadcrumb, setPlayButton } from '../ui/panel.js';
import { resetView } from './reset.js';

export const OVERVIEW_STEP = 0.92;

const stepOf = (quake) => (quake.pointOnly ? 0.17 : OVERVIEW_STEP);

/** Second at which each earthquake begins. */
export const overviewStarts = [];

export const OVERVIEW_END =
  EARTHQUAKES.reduce((start, quake) => {
    overviewStarts.push(start);
    return start + stepOf(quake);
  }, 0) + 1.2;

/* The date stands still while an earthquake grows and moves on in the last quarter of its step. */
export function overviewYear(time) {
  if (time >= OVERVIEW_END) return CURRENT_YEAR;
  const index = Math.max(
      0,
      overviewStarts.findLastIndex((start) => start <= time),
    ),
    quake = EARTHQUAKES[index],
    next = EARTHQUAKES[index + 1]?.time ?? CURRENT_YEAR,
    share = clamp((time - overviewStarts[index]) / stepOf(quake) - 0.75, 0, 0.25) * 4;
  return quake.time + (next - quake.time) * share;
}

export function overviewTimeAt(year) {
  const index = EARTHQUAKES.findLastIndex((quake) => quake.time <= year);
  if (index < 0) return 0;
  const quake = EARTHQUAKES[index],
    next = EARTHQUAKES[index + 1]?.time ?? CURRENT_YEAR,
    share = clamp((year - quake.time) / Math.max(1e-3, next - quake.time));
  return clamp(overviewStarts[index] + stepOf(quake) * (0.75 + 0.25 * share), 0, OVERVIEW_END - 0.01);
}

export function showOverview(animate = true, duration) {
  resetView();
  state.mode = 'overview';
  state.overviewTime = animate && !reducedMotion ? -0.6 : OVERVIEW_END;
  state.playing = animate && !reducedMotion;
  setBreadcrumb();
  flyHome(duration);
  setPlayButton(state.playing ? 'stop' : 'sequence');
}
