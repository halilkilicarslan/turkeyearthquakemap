// Breadcrumb, play and speed buttons, card details.
import { t } from '../language.js';
import { $, formatNumber, reducedMotion } from '../utils.js';
import { state } from '../state.js';
import { showOverview } from '../modes/overview.js';

export function setBreadcrumb(...parts) {
  const breadcrumb = $('breadcrumb');
  breadcrumb.replaceChildren();
  if (!parts.length) {
    const title = document.createElement('b');
    title.textContent = t("1900'den bugüne", 'From 1900 to today');
    breadcrumb.append(title);
    return;
  }
  [['Türkiye', () => showOverview(false)], ...parts].forEach(([label, action], i, all) => {
    if (i) breadcrumb.append('/');
    if (action && i < all.length - 1) {
      const button = document.createElement('button'),
        text = document.createElement('span');
      button.className = 'link-button';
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
  $('crossfade').classList.add('open');
  setTimeout(() => {
    action();
    requestAnimationFrame(() => $('crossfade').classList.remove('open'));
  }, 430);
};

export const updateSpeedButton = () => {
  const button = $('speed-button');
  button.hidden = !(state.mode === 'earthquake' || state.mode === 'trigger');
  button.firstChild.textContent =
    state.speed === 0 ? '1×' : formatNumber(Math.round((state.quake?.playbackSpeed || 20) * state.speed)) + '×';
  button.title = t('Oynatma hızı', 'Playback speed');
  button.setAttribute('aria-label', button.title + ' ' + button.firstChild.textContent);
};

export function setHazard(on) {
  state.hazardOn = on;
  $('toggle-hazard').setAttribute('aria-checked', on);
  $('hazard-scale').classList.toggle('off', !on);
}

const PLAY = 'M8 5.2v13.6L19 12z',
  PAUSE = 'M8 5.5v13M16 5.5v13',
  AGAIN = 'M5 12a7 7 0 1 0 2.4-5.3M5 4.5v4h4';

/** What the round button does: label and icon */
const PLAY_BUTTON = {
  play: [t('Oynat', 'Play'), PLAY],
  sequence: [t('Sırayla izle', 'Watch in order'), PLAY],
  resume: [t('Sürdür', 'Continue'), PLAY],
  pause: [t('Duraklat', 'Pause'), PAUSE],
  stop: [t('Durdur', 'Stop'), PAUSE],
  again: [t('Yeniden izle', 'Watch again'), AGAIN],
};

/** action: key of PLAY_BUTTON, empty without a button */
export const setPlayButton = (action) => {
  const button = $('play-button'),
    [label, icon] = PLAY_BUTTON[action] ?? ['', PLAY];
  button.dataset.action = action;
  button.firstChild.textContent = label;
  button.title = label;
  button.hidden = !action;
  button.querySelector('path').setAttribute('d', icon);
  button.classList.toggle('outlined', icon !== PLAY);
};

export const detailsLabel = () => (state.detailsOpen ? t('Kısalt', 'Less') : t('Ayrıntı', 'Details'));

export const detailsButton = (content = '') =>
  `<div class="card-actions">${content}<button class="link-button" data-details aria-expanded="${state.detailsOpen}"><span>${detailsLabel()}</span></button></div>`;

export const detailsPanel = (content) =>
  `<div class="card-details"${state.detailsOpen ? '' : ' hidden'}>${content}</div>`;

export const shareButton = (label) =>
  `<button class="icon-button" data-share aria-label="${label}" title="${t('Bağlantıyı paylaş', 'Share link')}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V4M8 7.500 12 3.500l4 4M6.500 11H5v9.500h14V11h-1.500" /></svg></button>`;
