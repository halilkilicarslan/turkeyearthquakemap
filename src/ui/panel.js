// Breadcrumb, play and speed buttons, card details.
import { $, formatNumber, reducedMotion } from '../utils.js';
import { state } from '../state.js';
import { showOverview } from '../modes/overview.js';

export function setBreadcrumb(...parts) {
  const breadcrumb = $('yol');
  breadcrumb.replaceChildren();
  if (!parts.length) {
    const title = document.createElement('b');
    title.textContent = "1939'dan bugüne";
    breadcrumb.append(title);
    return;
  }
  [['Türkiye', () => showOverview(false)], ...parts].forEach(([label, action], i, all) => {
    if (i) breadcrumb.append('/');
    if (action && i < all.length - 1) {
      const button = document.createElement('button'),
        text = document.createElement('span');
      button.className = 'lk';
      text.textContent = label;
      button.append(text);
      button.onclick = action;
      breadcrumb.append(button);
    } else {
      const title = document.createElement('b');
      title.textContent = label;
      breadcrumb.append(title);
    }
  });
}

export const crossfade = (action) => {
  if (reducedMotion) return action();
  $('kara').classList.add('ac');
  setTimeout(() => {
    action();
    requestAnimationFrame(() => $('kara').classList.remove('ac'));
  }, 430);
};

export const updateSpeedButton = () => {
  const button = $('hiz');
  button.hidden = !(state.mode === 'earthquake' || state.mode === 'trigger' || state.mode === 'closeup');
  button.firstChild.textContent =
    state.mode === 'closeup'
      ? state.closeupSpeed === 1
        ? '1×'
        : state.closeupSpeed === 0.5
          ? '½×'
          : '¼×'
      : state.speed === 0
        ? '1×'
        : formatNumber(Math.round((state.quake?.playbackSpeed || 20) * state.speed)) + '×';
  button.title = 'Oynatma hızı';
  button.setAttribute('aria-label', 'Oynatma hızı ' + button.firstChild.textContent);
};

export const setPlayButton = (text) => {
  const button = $('oyn');
  button.firstChild.textContent = text;
  button.title = text;
  button.hidden = !text;
  button
    .querySelector('path')
    .setAttribute(
      'd',
      /^Du/.test(text)
        ? 'M8 5.5v13M16 5.5v13'
        : /^Yen/.test(text)
          ? 'M5 12a7 7 0 1 0 2.4-5.3M5 4.5v4h4'
          : 'M8 5.2v13.6L19 12z',
    );
  button.classList.toggle('cz', /^(Du|Yen)/.test(text));
};

export const detailsButton = (content = '') =>
  `<div class="dug">${content}<button class="lk" data-details aria-expanded="${state.detailsOpen}"><span>${state.detailsOpen ? 'Kısalt' : 'Ayrıntı'}</span></button></div>`;

export const detailsPanel = (ic) => `<div class="ayr"${state.detailsOpen ? '' : ' hidden'}>${ic}</div>`;
