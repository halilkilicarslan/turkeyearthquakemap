// Buttons and menu.
import * as THREE from 'three';
import { $, escapeHtml } from '../utils.js';
import { state } from '../state.js';
import { CLOSEUPS, EARTHQUAKES } from '../content/earthquakes.js';
import { districts } from '../data.js';
import { camera, controls, uniforms } from '../scene/scene.js';
import { catalogMaterial } from '../scene/catalog.js';
import { OVERVIEW_END, showOverview } from '../modes/overview.js';
import { zoomBy } from '../camera.js';
import { crossfade, setPlayButton, updateSpeedButton } from './panel.js';
import { showEarthquake, toggleTerrainClose } from '../modes/earthquake.js';
import { showTerrainStop, terrainStop } from '../modes/terrain.js';
import { setCatalogYear, showDepth } from '../modes/depth.js';
import { lastTrigger, showTrigger, triggerAt } from '../modes/trigger.js';
import { showCloseup } from '../modes/closeup.js';
import { showPlace } from '../modes/place.js';

$('yillar').innerHTML = EARTHQUAKES.map((d, i) =>
  d.es
    ? ''
    : `<button id="d${i}" aria-current="false" aria-label="${d.y} ${escapeHtml(d.sonra ? 'Maraş' : d.kisa || d.ad)}"><span>${d.y}</span><small aria-hidden="true">${escapeHtml(d.sonra ? 'Maraş' : d.kisa || d.ad)}</small></button>`,
).join('');

$('yillar').onclick = (e) => {
  const b = e.target.closest('button');
  if (b) showEarthquake(+b.id.slice(1));
};

$('oyn').onclick = () => {
  if (state.mode === 'overview') {
    if (state.playing && state.overviewTime < OVERVIEW_END)
      ((state.overviewTime = OVERVIEW_END), (state.playing = false), setPlayButton('Sırayla izle'));
    else showEarthquake(0, true);
  } else if (state.mode === 'closeup') {
    if (state.closeup.t >= state.closeup.SURE) {
      state.closeup.t = 0;
      state.paused = false;
    } else state.paused = !state.paused;
  } else if (state.mode === 'earthquake') {
    if (state.lossProgress >= 1) showEarthquake(EARTHQUAKES[state.selected].es ? state.selected - 1 : state.selected);
    else state.paused = !state.paused;
  } else if (state.mode === 'depth') {
    state.playing = !state.playing;
    if (state.playing && uniforms.uYil.value >= 2026.6) setCatalogYear(1990);
    setPlayButton(state.playing ? 'Durdur' : 'Oynat');
  } else if (state.mode === 'trigger' && lastTrigger) {
    if (state.quake.t >= state.quake.top) triggerAt(...lastTrigger);
    else state.paused = !state.paused;
  }
};

$('hiz').onclick = () => {
  if (state.mode === 'closeup')
    state.closeupSpeed = state.closeupSpeed === 1 ? 0.5 : state.closeupSpeed === 0.5 ? 0.25 : 1;
  else state.speed = state.speed === 1 ? 2.5 : state.speed === 2.5 ? 0 : 1;
  updateSpeedButton();
};

$('yil').oninput = (e) => {
  state.playing = false;
  uniforms.uYil.value = +e.target.value;
  setPlayButton('Oynat');
};

$('olculu').onchange = (e) => (catalogMaterial.uniforms.uO.value = e.target.checked ? 1 : 0);

$('derinlik').oninput = (e) => {
  state.depthTarget = state.depthView = e.target.value / 100;
};

$('derinlik').onchange = () => {
  if (
    state.depthTarget > 0.5 &&
    !state.flight &&
    camera.position.y - controls.target.y > camera.position.distanceTo(controls.target) * 0.55
  ) {
    const r = camera.position.distanceTo(controls.target);
    state.flight = {
      t: 0,
      s: 1.4,
      p0: camera.position.clone(),
      h0: controls.target.clone(),
      hd: controls.target.clone(),
      hp: new THREE.Vector3(0, Math.cos(1.2), Math.sin(1.2)).multiplyScalar(r).add(controls.target),
    };
  }
};

$('b-renk').onclick = () => {
  state.hazardOn = !state.hazardOn;
  $('b-renk').setAttribute('aria-checked', state.hazardOn);
  $('olcek').classList.toggle('so', !state.hazardOn);
};

const setShake = (a) => {
  state.shakeOn = a;
  state.closeup?.sars(a);
  $('b-sars').setAttribute('aria-checked', a);
};

$('b-sars').setAttribute('aria-checked', state.shakeOn);

$('b-sars').onclick = () => setShake(!state.shakeOn);

const toggleMenu = (a) => {
  const m = $('menu'),
    b = $('b-menu');
  m.classList.toggle('ac', a);
  m.inert = !a;
  b.setAttribute('aria-expanded', a);
  b.title = a ? 'Kapat' : 'Menü';
  b.setAttribute('aria-label', b.title);
  if (a) {
    $('b-ev').setAttribute('aria-pressed', state.mode === 'overview');
  }
};

$('b-menu').onclick = () => toggleMenu(!$('menu').classList.contains('ac'));

$('b-ev').onclick = () => {
  const f = () => showOverview(false);
  state.mode === 'closeup' ? crossfade(f) : f();
};

$('menu').addEventListener('click', (e) => {
  const b = e.target.closest('button[data-k]');
  if (b) {
    toggleMenu(false);
    $('b-menu').focus({ preventScroll: true });
  }
});

addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && $('menu').classList.contains('ac')) {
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
      state.mode === 'earthquake' && CLOSEUPS[EARTHQUAKES[state.selected].k] ? EARTHQUAKES[state.selected].k : '1999a',
    ),
  );

$('kart').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  const q = b.dataset;
  if ('arazi' in q) {
    toggleTerrainClose(b);
    return;
  }
  if ('ayr' in q) {
    state.detailsOpen = !state.detailsOpen;
    $('kart').querySelector('.ayr').hidden = !state.detailsOpen;
    b.setAttribute('aria-expanded', state.detailsOpen);
    b.firstChild.textContent = state.detailsOpen ? 'Kısalt' : 'Ayrıntı';
    return;
  }
  if ('ilce' in q) {
    showPlace(districts[+q.ilce]);
    return;
  }
  if ('bol' in q) {
    showTerrainStop(+q.bol);
    return;
  }
  if (q.dep) crossfade(() => showCloseup(q.dep));
  else if (q.zem) {
    state.closeupGround = q.zem;
    const t = state.closeup.t;
    state.closeup.zemin(state.closeupGround);
    state.closeup.t = Math.min(t, state.closeup.P.tP);
    for (const x of $('kart').querySelectorAll('[data-zem]'))
      x.setAttribute('aria-pressed', x.dataset.zem === state.closeupGround);
  } else if (q.gor) state.closeup.bak(q.gor);
});

export const setCleanView = (a) => {
  document.body.classList.toggle('sade', a);
  $('goster').hidden = !a;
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
