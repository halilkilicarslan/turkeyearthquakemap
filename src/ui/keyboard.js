// Keyboard shortcuts.
import { $, clamp } from '../utils.js';
import { isTour, state } from '../state.js';
import { EARTHQUAKES } from '../content/earthquakes.js';
import { showOverview } from '../modes/overview.js';
import { showTerrainStop, terrainStop } from '../modes/terrain.js';
import { satellitePlace, showSatellite } from '../modes/satellite.js';
import { selectEarthquake } from '../modes/earthquake.js';
import { setCleanView } from './controls.js';
import { CHAPTERS } from '../content/film.js';
import { filmTime, pauseFilm, seekFilm } from '../film/film.js';

addEventListener('keydown', (event) => {
  if ($('methods').open || (/INPUT/.test(event.target.tagName) && event.target.id !== 'film-slider')) return;
  if (!$('end-card').hidden) {
    if (event.key === 'Escape') $('end-card-map').click();
    return;
  }
  if (state.mode === 'film') {
    if (event.key === 'Escape') {
      showOverview(false);
      $('watch-film').focus();
    } else if (event.key === ' ' && event.target.tagName !== 'BUTTON') {
      pauseFilm();
      event.preventDefault();
    } else if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      const chapter = CHAPTERS.findIndex((start, j) => filmTime < (CHAPTERS[j + 1] ?? 1e9) - 0.01);
      seekFilm(
        event.key === 'ArrowRight'
          ? CHAPTERS[Math.min(chapter + 1, CHAPTERS.length - 1)]
          : filmTime - CHAPTERS[chapter] > 2
            ? CHAPTERS[chapter]
            : CHAPTERS[Math.max(0, chapter - 1)],
      );
      event.preventDefault();
    }
    return;
  }
  if (isTour() && (event.key === 'ArrowRight' || event.key === 'ArrowLeft')) {
    showTerrainStop(terrainStop + (event.key === 'ArrowRight' ? 1 : -1));
    event.preventDefault();
  } else if (state.mode === 'satellite' && (event.key === 'ArrowRight' || event.key === 'ArrowLeft')) {
    showSatellite(satellitePlace + (event.key === 'ArrowRight' ? 1 : -1));
    event.preventDefault();
  } else if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
    const shown = EARTHQUAKES.map((quake, i) => (quake.isFollowUp ? -1 : i)).filter((i) => i >= 0),
      current =
        state.mode === 'earthquake'
          ? shown.indexOf(EARTHQUAKES[state.selected].isFollowUp ? state.selected - 1 : state.selected)
          : -1;
    selectEarthquake(shown[clamp(current + (event.key === 'ArrowRight' ? 1 : -1), 0, shown.length - 1)]);
    event.preventDefault();
  }
  if (event.key === 'Escape') {
    if (document.body.classList.contains('clean-view')) setCleanView(false);
    else if (state.mode !== 'overview') showOverview(false);
  }
  if (event.key === ' ' && event.target.tagName !== 'BUTTON') {
    $('play-button').click();
    event.preventDefault();
  }
  if (event.key === 'h' || event.key === 'H') setCleanView(!document.body.classList.contains('clean-view'));
});
