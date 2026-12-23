// Buttons and menu.
import * as THREE from 'three';
import { $, escapeHtml } from '../utils.js';
import { state } from '../state.js';
import { CLOSEUPS, EARTHQUAKES, isMajor } from '../content/earthquakes.js';
import { districts } from '../data.js';
import { camera, controls, uniforms } from '../scene/scene.js';
import { catalogMaterial } from '../scene/catalog.js';
import { OVERVIEW_END, showOverview } from '../modes/overview.js';
import { zoomBy } from '../camera.js';
import { crossfade, setPlayButton, updateSpeedButton } from './panel.js';
import { replayEarthquake, showEarthquake, toggleTerrainClose } from '../modes/earthquake.js';
import { isStorySpeaking, setSound, soundOn } from '../film/sound.js';
import { showTerrainStop, terrainStop } from '../modes/terrain.js';
import { setCatalogYear, showDepth } from '../modes/depth.js';
import { lastTrigger, showTrigger, triggerAt } from '../modes/trigger.js';
import { showCloseup } from '../modes/closeup.js';
import { showPlace } from '../modes/place.js';

$('yillar').innerHTML = EARTHQUAKES.map((quake, i) => {
  if (quake.isFollowUp) return '';
  const name = escapeHtml(quake.hasFollowUp ? 'Maraş' : quake.shortName || quake.name);
  return `<button id="d${i}"${isMajor(quake) ? '' : ' class="kucuk"'} aria-current="false" aria-label="${quake.year} ${name}"><span>${quake.year}</span><small aria-hidden="true">${name}</small></button>`;
}).join('');

// A mouse wheel only scrolls up and down.
$('yillar').addEventListener(
  'wheel',
  (event) => {
    if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
    $('yillar').scrollLeft += event.deltaY;
    event.preventDefault();
  },
  { passive: false },
);

$('yillar').onclick = (event) => {
  const button = event.target.closest('button');
  if (button) showEarthquake(+button.id.slice(1));
};

$('oyn').onclick = () => {
  if (state.mode === 'overview') {
    if (state.playing && state.overviewTime < OVERVIEW_END)
      ((state.overviewTime = OVERVIEW_END), (state.playing = false), setPlayButton('Sırayla izle'));
    else showEarthquake(EARTHQUAKES.findIndex(isMajor), true);
  } else if (state.mode === 'closeup') {
    if (state.closeup.time >= state.closeup.duration) {
      state.closeup.time = 0;
      state.paused = false;
    } else state.paused = !state.paused;
  } else if (state.mode === 'earthquake') {
    if (state.lossProgress >= 1 && !isStorySpeaking())
      showEarthquake(EARTHQUAKES[state.selected].isFollowUp ? state.selected - 1 : state.selected);
    else state.paused = !state.paused;
  } else if (state.mode === 'depth') {
    state.playing = !state.playing;
    if (state.playing && uniforms.uYear.value >= 2026.6) setCatalogYear(1990);
    setPlayButton(state.playing ? 'Durdur' : 'Oynat');
  } else if (state.mode === 'trigger' && lastTrigger) {
    if (state.quake.time >= state.quake.end) triggerAt(...lastTrigger);
    else state.paused = !state.paused;
  }
};

$('hiz').onclick = () => {
  if (state.mode === 'closeup')
    state.closeupSpeed = state.closeupSpeed === 1 ? 0.5 : state.closeupSpeed === 0.5 ? 0.25 : 1;
  else state.speed = state.speed === 1 ? 2.5 : state.speed === 2.5 ? 0 : 1;
  updateSpeedButton();
};

$('yil').oninput = (event) => {
  state.playing = false;
  uniforms.uYear.value = +event.target.value;
  setPlayButton('Oynat');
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

$('b-renk').onclick = () => {
  state.hazardOn = !state.hazardOn;
  $('b-renk').setAttribute('aria-checked', state.hazardOn);
  $('olcek').classList.toggle('so', !state.hazardOn);
};

const toggleSound = () => {
  setSound(!soundOn);
  state.soundDeclined = !soundOn;
  // The narrator starts at the beginning.
  if (soundOn && state.mode === 'earthquake') replayEarthquake();
};

$('f-ses').onclick = $('b-ses').onclick = toggleSound;

const setShake = (on) => {
  state.shakeOn = on;
  state.closeup?.setShake(on);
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
  button.title = open ? 'Kapat' : 'Menü';
  button.setAttribute('aria-label', button.title);
  if (open) {
    $('b-ev').setAttribute('aria-pressed', state.mode === 'overview');
  }
};

$('b-menu').onclick = () => toggleMenu(!$('menu').classList.contains('ac'));

$('b-ev').onclick = () => {
  const leave = () => showOverview(false);
  state.mode === 'closeup' ? crossfade(leave) : leave();
};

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

$('b-yakin').onclick = () =>
  crossfade(() =>
    showCloseup(
      state.mode === 'earthquake' && CLOSEUPS[EARTHQUAKES[state.selected].id]
        ? EARTHQUAKES[state.selected].id
        : '1999a',
    ),
  );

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
  if ('details' in data) {
    state.detailsOpen = !state.detailsOpen;
    $('kart').querySelector('.ayr').hidden = !state.detailsOpen;
    button.setAttribute('aria-expanded', state.detailsOpen);
    button.firstChild.textContent = state.detailsOpen ? 'Kısalt' : 'Ayrıntı';
    return;
  }
  if ('district' in data) {
    showPlace(districts[+data.district]);
    return;
  }
  if ('stop' in data) {
    showTerrainStop(+data.stop);
    return;
  }
  if (data.quake) crossfade(() => showCloseup(data.quake));
  else if (data.soil) {
    state.closeupGround = data.soil;
    const time = state.closeup.time;
    state.closeup.setSoil(state.closeupGround);
    state.closeup.time = Math.min(time, state.closeup.params.pArrival);
    for (const choice of $('kart').querySelectorAll('[data-soil]'))
      choice.setAttribute('aria-pressed', choice.dataset.soil === state.closeupGround);
  } else if (data.view) state.closeup.setView(data.view);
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
  $('tam').textContent = document.fullscreenElement ? 'Tam ekrandan çık' : 'Tam ekran';
});

$('b-yontem').onclick = () => $('yontem').showModal();

$('kapat').onclick = () => $('yontem').close();

$('z1').onclick = () => zoomBy(0.68);

$('z2').onclick = () => zoomBy(1.47);
