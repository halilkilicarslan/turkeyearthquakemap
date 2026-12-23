// Breadcrumb, play and speed buttons, card details.
import { $, formatNumber, reducedMotion } from '../utils.js';
import { state } from '../state.js';
import { showOverview } from '../modes/overview.js';

export function setBreadcrumb(...p) {
  const y = $('yol');
  y.replaceChildren();
  if (!p.length) {
    const b = document.createElement('b');
    b.textContent = "1939'dan bugüne";
    y.append(b);
    return;
  }
  [['Türkiye', () => showOverview(false)], ...p].forEach(([a, f], i, l) => {
    if (i) y.append('/');
    if (f && i < l.length - 1) {
      const b = document.createElement('button'),
        s = document.createElement('span');
      b.className = 'lk';
      s.textContent = a;
      b.append(s);
      b.onclick = f;
      y.append(b);
    } else {
      const b = document.createElement('b');
      b.textContent = a;
      y.append(b);
    }
  });
}

export const crossfade = (f) => {
  if (reducedMotion) return f();
  $('kara').classList.add('ac');
  setTimeout(() => {
    f();
    requestAnimationFrame(() => $('kara').classList.remove('ac'));
  }, 430);
};

export const updateSpeedButton = () => {
  const h = $('hiz');
  h.hidden = !(state.mode === 'earthquake' || state.mode === 'trigger' || state.mode === 'closeup');
  h.firstChild.textContent =
    state.mode === 'closeup'
      ? state.closeupSpeed === 1
        ? '1×'
        : state.closeupSpeed === 0.5
          ? '½×'
          : '¼×'
      : state.speed === 0
        ? '1×'
        : formatNumber(Math.round((state.quake?.hiz || 20) * state.speed)) + '×';
  h.title = 'Oynatma hızı';
  h.setAttribute('aria-label', 'Oynatma hızı ' + h.firstChild.textContent);
};

export const setPlayButton = (t) => {
  const o = $('oyn');
  o.firstChild.textContent = t;
  o.title = t;
  o.hidden = !t;
  o.querySelector('path').setAttribute(
    'd',
    /^Du/.test(t) ? 'M8 5.5v13M16 5.5v13' : /^Yen/.test(t) ? 'M5 12a7 7 0 1 0 2.4-5.3M5 4.5v4h4' : 'M8 5.2v13.6L19 12z',
  );
  o.classList.toggle('cz', /^(Du|Yen)/.test(t));
};

export const detailsButton = (ic, on = '') =>
  `<div class="dug">${on}<button class="lk" data-ayr aria-expanded="${state.detailsOpen}"><span>${state.detailsOpen ? 'Kısalt' : 'Ayrıntı'}</span></button></div>`;

export const detailsPanel = (ic) => `<div class="ayr"${state.detailsOpen ? '' : ' hidden'}>${ic}</div>`;
