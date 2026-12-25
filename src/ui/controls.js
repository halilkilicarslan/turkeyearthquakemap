// Buttons and menu.
import { isEnglish, t } from '../language.js';
import * as THREE from 'three';
import { $, escapeHtml } from '../utils.js';
import { state } from '../state.js';
import { EARTHQUAKES, isMajor } from '../content/earthquakes.js';
import { districts } from '../data.js';
import { camera, controls, uniforms } from '../scene/scene.js';
import { CATALOG_END, CATALOG_START, catalogMaterial } from '../scene/catalog.js';
import { OVERVIEW_END, showOverview } from '../modes/overview.js';
import { zoomBy } from '../camera.js';
import { detailsLabel, setHazard, setPlayButton, updateSpeedButton } from './panel.js';
import { replayEarthquake, selectEarthquake, showEarthquake, toggleTerrainClose } from '../modes/earthquake.js';
import { isStorySpeaking, setSound, soundOn } from '../film/sound.js';
import { showTerrainStop, terrainStop } from '../modes/terrain.js';
import { setCatalogYear, showDepth } from '../modes/depth.js';
import { showPlace } from '../modes/place.js';
import { chooseMovementPlace, showDisplacement, toggleMovement } from '../modes/displacement.js';
import { chooseMagnitude, choosePeriod, refreshRecent, selectRecentById, showRecent } from '../modes/recent.js';
import { chooseSatelliteDate, showSatellite } from '../modes/satellite.js';
import { shareView } from '../address.js';
import { toggleRecord } from '../recorded-stations.js';
import { updateTimeline } from './timeline.js';

$('quake-list').innerHTML = EARTHQUAKES.map((quake, i) => {
  if (quake.isFollowUp) return '';
  const name = escapeHtml(quake.hasFollowUp ? 'Maraş' : quake.shortName || quake.name);
  return `<button id="quake-${i}"${isMajor(quake) ? '' : ' class="small-quake"'} aria-current="false" aria-label="${quake.year} ${name}"><span>${quake.year}</span><small aria-hidden="true">${name}</small></button>`;
}).join('');

// A mouse wheel only scrolls up and down.
for (const strip of [$('quake-list'), $('stop-list'), $('satellite-list')])
  strip.addEventListener(
    'wheel',
    (event) => {
      if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
      strip.scrollLeft += event.deltaY;
      event.preventDefault();
    },
    { passive: false },
  );

$('quake-list').onclick = (event) => {
  const button = event.target.closest('button');
  if (button) selectEarthquake(+button.id.slice('quake-'.length));
};

$('play-button').onclick = () => {
  if (state.mode === 'overview') {
    if (state.playing && state.overviewTime < OVERVIEW_END)
      ((state.overviewTime = OVERVIEW_END), (state.playing = false), setPlayButton('sequence'));
    else selectEarthquake(EARTHQUAKES.findIndex(isMajor), true);
  } else if (state.mode === 'earthquake') {
    if (state.lossProgress >= 1 && !isStorySpeaking())
      showEarthquake(EARTHQUAKES[state.selected].isFollowUp ? state.selected - 1 : state.selected);
    else state.paused = !state.paused;
  } else if (state.mode === 'depth') {
    state.playing = !state.playing;
    if (state.playing && uniforms.uYear.value >= CATALOG_END - 0.1) setCatalogYear(CATALOG_START);
    setPlayButton(state.playing ? 'stop' : 'play');
  } else if (state.mode === 'displacement') {
    toggleMovement();
  }
};

$('speed-button').onclick = () => {
  state.speed = state.speed === 1 ? 2.5 : state.speed === 2.5 ? 0 : 1;
  updateSpeedButton();
};

$('year-slider').oninput = (event) => {
  state.playing = false;
  uniforms.uYear.value = +event.target.value;
  setPlayButton('play');
};

$('measured-only').onchange = (event) => (catalogMaterial.uniforms.uO.value = event.target.checked ? 1 : 0);

$('depth-slider').oninput = (event) => {
  state.depthTarget = state.depthView = event.target.value / 100;
};

$('depth-slider').onchange = () => {
  if (
    state.depthTarget > 0.5 &&
    !state.flight &&
    camera.position.y - controls.target.y > camera.position.distanceTo(controls.target) * 0.55
  ) {
    const radius = camera.position.distanceTo(controls.target);
    state.flight = {
      progress: 0,
      duration: 1.4,
      fromPosition: camera.position.clone(),
      fromTarget: controls.target.clone(),
      toTarget: controls.target.clone(),
      toPosition: new THREE.Vector3(0, Math.cos(1.2), Math.sin(1.2)).multiplyScalar(radius).add(controls.target),
    };
  }
};

let messageTimer = 0;

/** An icon alone does not say what it changed: its name and new state appear next to it for a moment. */
const showSettingMessage = (button) => {
  const message = $('setting-message'),
    on = button.getAttribute('aria-checked') === 'true';
  message.textContent = `${button.title}: ${on ? t('açık', 'on') : t('kapalı', 'off')}`;
  message.style.top = `${button.offsetTop + 4}px`;
  message.hidden = false;
  clearTimeout(messageTimer);
  messageTimer = setTimeout(() => (message.hidden = true), 1800);
};

$('settings').addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (button) showSettingMessage(button);
});

$('toggle-hazard').onclick = () => {
  setHazard(!state.hazardOn);
  state.hazardChosen = state.hazardOn;
};

$('toggle-intensity').onclick = () => {
  state.intensityOn = !state.intensityOn;
  $('toggle-intensity').setAttribute('aria-checked', state.intensityOn);
};

const toggleSound = () => {
  setSound(!soundOn);
  state.soundDeclined = !soundOn;
  // The narrator starts at the beginning.
  if (soundOn && state.mode === 'earthquake') replayEarthquake();
};

$('film-sound').onclick = $('toggle-sound').onclick = toggleSound;

const setShake = (on) => {
  state.shakeOn = on;
  $('toggle-shake').setAttribute('aria-checked', on);
};

$('toggle-shake').setAttribute('aria-checked', state.shakeOn);

$('toggle-shake').onclick = () => setShake(!state.shakeOn);

const toggleMenu = (open) => {
  const menu = $('menu'),
    button = $('menu-button');
  menu.classList.toggle('open', open);
  menu.inert = !open;
  button.setAttribute('aria-expanded', open);
  button.title = open ? t('Kapat', 'Close') : t('Menü', 'Menu');
  button.setAttribute('aria-label', button.title);
  if (open) {
    $('open-overview').setAttribute('aria-pressed', state.mode === 'overview');
  }
};

$('menu-button').onclick = () => toggleMenu(!$('menu').classList.contains('open'));

$('open-overview').onclick = () => showOverview(false);

$('menu').addEventListener('click', (event) => {
  const button = event.target.closest('button[data-closes-menu]');
  if (button) {
    toggleMenu(false);
    $('menu-button').focus({ preventScroll: true });
  }
});

addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && $('menu').classList.contains('open')) {
    toggleMenu(false);
    $('menu-button').focus();
  }
});

$('scene').addEventListener('pointerdown', () => toggleMenu(false));

$('open-depth').onclick = () => showDepth();

$('open-displacement').onclick = () => showDisplacement();

$('open-recent').onclick = () => showRecent();

for (const button of $('menu').querySelectorAll('[data-period]'))
  button.onclick = () => choosePeriod(button.dataset.period);

$('open-terrain').onclick = () => showTerrainStop(terrainStop);

$('stop-list').onclick = (event) => {
  const button = event.target.closest('button');
  if (button) showTerrainStop(+button.dataset.stop);
};

$('open-satellite').onclick = () => showSatellite();

$('satellite-list').onclick = (event) => {
  const button = event.target.closest('button');
  if (button) showSatellite(+button.dataset.satellite);
};

$('card').addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (!button) return;
  const data = button.dataset;
  if ('terrain' in data) {
    toggleTerrainClose(button);
    return;
  }
  if ('listen' in data) {
    toggleSound();
    return;
  }
  if ('share' in data) {
    // The message takes the place of a line of the card for a moment.
    const line = $('card').querySelector('[data-message]');
    line.original ??= line.innerHTML;
    shareView().then((message) => {
      if (!message) return;
      line.textContent = message;
      setTimeout(() => (line.innerHTML = line.original), 2200);
    });
    return;
  }
  if ('details' in data) {
    state.detailsOpen = !state.detailsOpen;
    $('card').querySelector('.card-details').hidden = !state.detailsOpen;
    button.setAttribute('aria-expanded', state.detailsOpen);
    button.firstChild.textContent = detailsLabel();
    return;
  }
  if ('period' in data) {
    choosePeriod(data.period);
    return;
  }
  if ('magnitude' in data) {
    chooseMagnitude(+data.magnitude);
    return;
  }
  if ('displacement' in data) {
    showDisplacement();
    return;
  }
  if ('movement' in data) {
    chooseMovementPlace(+data.movement);
    return;
  }
  if ('recent' in data) {
    selectRecentById(data.recent);
    return;
  }
  if ('retry' in data) {
    button.disabled = true;
    button.firstChild.textContent = t('Yükleniyor', 'Loading');
    refreshRecent();
    return;
  }
  if ('satellite' in data) {
    showSatellite();
    return;
  }
  if ('satelliteDate' in data) {
    chooseSatelliteDate(+data.satelliteDate);
    return;
  }
  if ('district' in data) {
    showPlace(districts[+data.district]);
    return;
  }
  if ('stop' in data) showTerrainStop(+data.stop);
});

export const setCleanView = (on) => {
  document.body.classList.toggle('clean-view', on);
  $('show-interface').hidden = !on;
};

$('hide-interface').onclick = () => setCleanView(true);

$('show-interface').onclick = () => setCleanView(false);

$('fullscreen').onclick = () => {
  (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(
    () => {},
  );
};

document.addEventListener('fullscreenchange', () => {
  $('fullscreen').textContent = document.fullscreenElement
    ? t('Tam ekrandan çık', 'Leave full screen')
    : t('Tam ekran', 'Full screen');
});

// On the live site each language has its own domain, named in the head of the page. The English page is served at the
// root of its domain, where "../" would lead back to itself. Previews and local copies have both languages side by side.
const linkInHead = (selector) => document.querySelector(`head link${selector}`).href;
if (isEnglish && location.host === new URL(linkInHead('[rel=canonical]')).host)
  $('language').href = linkInHead('[hreflang=tr]');

// The other language opens the same earthquake, province or district.
$('language').onclick = () => ($('language').hash = location.hash);

$('open-methods').onclick = () => $('methods').showModal();

$('methods-close').onclick = () => $('methods').close();

$('play-record').onclick = () => {
  toggleRecord();
  updateTimeline();
};

$('zoom-in').onclick = () => zoomBy(0.68);

$('zoom-out').onclick = () => zoomBy(1.47);
