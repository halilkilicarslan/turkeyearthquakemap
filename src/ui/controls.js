// Buttons and menu.
import { t } from '../language.js';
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
import { isStorySpeaking, setSound, soundOn, turnSoundOn } from '../film/sound.js';
import { showTerrainStop, terrainStop } from '../modes/terrain.js';
import { setCatalogYear, showDepth } from '../modes/depth.js';
import { lastTrigger, showTrigger, triggerAt } from '../modes/trigger.js';
import { showPlace } from '../modes/place.js';
import { shareView } from '../address.js';

$('yillar').innerHTML = EARTHQUAKES.map((quake, i) => {
  if (quake.isFollowUp) return '';
  const name = escapeHtml(quake.hasFollowUp ? 'Maraş' : quake.shortName || quake.name);
  return `<button id="d${i}"${isMajor(quake) ? '' : ' class="kucuk"'} aria-current="false" aria-label="${quake.year} ${name}"><span>${quake.year}</span><small aria-hidden="true">${name}</small></button>`;
}).join('');

// A mouse wheel only scrolls up and down.
for (const strip of [$('yillar'), $('duraklar')])
  strip.addEventListener(
    'wheel',
    (event) => {
      if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
      strip.scrollLeft += event.deltaY;
      event.preventDefault();
    },
    { passive: false },
  );

$('yillar').onclick = (event) => {
  const button = event.target.closest('button');
  if (button) selectEarthquake(+button.id.slice(1));
};

$('oyn').onclick = () => {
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
  } else if (state.mode === 'trigger' && lastTrigger) {
    if (state.quake.time >= state.quake.end) triggerAt(...lastTrigger);
    else state.paused = !state.paused;
  }
};

$('hiz').onclick = () => {
  state.speed = state.speed === 1 ? 2.5 : state.speed === 2.5 ? 0 : 1;
  updateSpeedButton();
};

$('yil').oninput = (event) => {
  state.playing = false;
  uniforms.uYear.value = +event.target.value;
  setPlayButton('play');
};

$('olculu').onchange = (event) => (catalogMaterial.uniforms.uO.value = event.target.checked ? 1 : 0);

$('derinlik').oninput = (event) => {
  state.depthTarget = state.depthView = event.target.value / 100;
};

$('derinlik').onchange = () => {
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

$('b-renk').onclick = () => setHazard(!state.hazardOn);

const toggleSound = () => {
  setSound(!soundOn);
  state.soundDeclined = !soundOn;
  // The narrator starts at the beginning.
  if (soundOn && state.mode === 'earthquake') replayEarthquake();
};

$('f-ses').onclick = $('b-ses').onclick = toggleSound;

const setShake = (on) => {
  state.shakeOn = on;
  $('b-sars').setAttribute('aria-checked', on);
};

$('b-sars').setAttribute('aria-checked', state.shakeOn);

$('b-sars').onclick = () => setShake(!state.shakeOn);

const toggleMenu = (open) => {
  const menu = $('menu'),
    button = $('b-menu');
  menu.classList.toggle('ac', open);
  menu.inert = !open;
  button.setAttribute('aria-expanded', open);
  button.title = open ? t('Kapat', 'Close') : t('Menü', 'Menu');
  button.setAttribute('aria-label', button.title);
  if (open) {
    $('b-ev').setAttribute('aria-pressed', state.mode === 'overview');
  }
};

$('b-menu').onclick = () => toggleMenu(!$('menu').classList.contains('ac'));

$('b-ev').onclick = () => showOverview(false);

$('menu').addEventListener('click', (event) => {
  const button = event.target.closest('button[data-k]');
  if (button) {
    toggleMenu(false);
    $('b-menu').focus({ preventScroll: true });
  }
});

addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && $('menu').classList.contains('ac')) {
    toggleMenu(false);
    $('b-menu').focus();
  }
});

$('sahne').addEventListener('pointerdown', () => toggleMenu(false));

$('b-derin').onclick = () => showDepth();

$('b-tetik').onclick = () => showTrigger();

$('b-arazi').onclick = () => showTerrainStop(terrainStop);

$('duraklar').onclick = (event) => {
  const button = event.target.closest('button');
  if (button) showTerrainStop(+button.dataset.stop);
};

$('kart').addEventListener('click', (event) => {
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
    const line = $('kart').querySelector('[data-message]');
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
    $('kart').querySelector('.ayr').hidden = !state.detailsOpen;
    button.setAttribute('aria-expanded', state.detailsOpen);
    button.firstChild.textContent = detailsLabel();
    return;
  }
  if ('district' in data) {
    showPlace(districts[+data.district]);
    return;
  }
  if ('stop' in data) showTerrainStop(+data.stop);
});

export const setCleanView = (on) => {
  document.body.classList.toggle('sade', on);
  $('goster').hidden = !on;
};

$('gizle').onclick = () => setCleanView(true);

$('goster').onclick = () => setCleanView(false);

$('tam').onclick = () => {
  (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(
    () => {},
  );
};

document.addEventListener('fullscreenchange', () => {
  $('tam').textContent = document.fullscreenElement
    ? t('Tam ekrandan çık', 'Leave full screen')
    : t('Tam ekran', 'Full screen');
});

// The other language opens the same earthquake, province or district.
$('dil').onclick = () => ($('dil').hash = location.hash);

$('b-yontem').onclick = () => $('yontem').showModal();

$('kapat').onclick = () => $('yontem').close();

$('z1').onclick = () => zoomBy(0.68);

$('z2').onclick = () => zoomBy(1.47);
