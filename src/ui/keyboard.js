// Keyboard shortcuts.
import { $, clamp } from '../utils.js';
import { state } from '../state.js';
import { EARTHQUAKES } from '../content/earthquakes.js';
import { showOverview } from '../modes/overview.js';
import { crossfade } from './panel.js';
import { showEarthquake } from '../modes/earthquake.js';
import { setCleanView } from './controls.js';
import { CHAPTERS } from '../content/film.js';
import { filmTime, pauseFilm, seekFilm } from '../film/film.js';

addEventListener('keydown', (e) => {
  if ($('yontem').open || (/INPUT/.test(e.target.tagName) && e.target.id !== 'f-sur')) return;
  if (!$('son').hidden) {
    if (e.key === 'Escape') $('son-ev').click();
    return;
  }
  if (state.mode === 'film') {
    if (e.key === 'Escape') {
      showOverview(false);
      $('izle').focus();
    } else if (e.key === ' ' && e.target.tagName !== 'BUTTON') {
      pauseFilm();
      e.preventDefault();
    } else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      const i = CHAPTERS.findIndex((q, j) => filmTime < (CHAPTERS[j + 1] ?? 1e9) - 0.01);
      seekFilm(
        e.key === 'ArrowRight'
          ? CHAPTERS[Math.min(i + 1, CHAPTERS.length - 1)]
          : filmTime - CHAPTERS[i] > 2
            ? CHAPTERS[i]
            : CHAPTERS[Math.max(0, i - 1)],
      );
      e.preventDefault();
    }
    return;
  }
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
    const s = EARTHQUAKES.map((d, i) => (d.es ? -1 : i)).filter((i) => i >= 0),
      c =
        state.mode === 'earthquake'
          ? s.indexOf(EARTHQUAKES[state.selected].es ? state.selected - 1 : state.selected)
          : -1;
    showEarthquake(s[clamp(c + (e.key === 'ArrowRight' ? 1 : -1), 0, s.length - 1)]);
    e.preventDefault();
  }
  if (e.key === 'Escape') {
    if (document.body.classList.contains('sade')) setCleanView(false);
    else if (state.mode === 'closeup') crossfade(() => showOverview(false));
    else if (state.mode !== 'overview') showOverview(false);
  }
  if (e.key === ' ' && e.target.tagName !== 'BUTTON') {
    $('oyn').click();
    e.preventDefault();
  }
  if (e.key === 'h' || e.key === 'H') setCleanView(!document.body.classList.contains('sade'));
});
