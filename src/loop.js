// Frame loop.
import * as THREE from 'three';
import { $, clamp, easeInOut, reducedMotion, smoothstep } from './utils.js';
import { S_WAVE_SPEED, xToLon, zToLat } from './geo.js';
import { state } from './state.js';
import { EARTHQUAKES } from './content/earthquakes.js';
import { PATCHES, patchAt } from './scene/height.js';
import { camera, controls, renderer, scene, uniforms } from './scene/scene.js';
import { mapMaterial } from './scene/map.js';
import { loadPatch, patchGroups } from './scene/patches.js';
import { faultUniforms } from './scene/faults.js';
import { catalogMaterial, catalogPoints } from './scene/catalog.js';
import { depthFrame } from './scene/depth-frame.js';
import { stationMarker } from './scene/station-marker.js';
import { OVERVIEW_END, OVERVIEW_STEP, showOverview } from './modes/overview.js';
import { setPlayButton } from './ui/panel.js';
import { showEarthquake, updateLosses } from './modes/earthquake.js';
import { setCatalogYear } from './modes/depth.js';
import { allLabels, updateLabels } from './ui/labels.js';
import { updateTimeline } from './ui/timeline.js';
import { updateSound } from './film/sound.js';
import { filmFreeLook, filmTime, updateFilm } from './film/film.js';

let patchCooldown = 0;

export function step(s) {
  $('izle').hidden = state.mode !== 'overview';
  $('olcek').hidden = state.mode !== 'overview' && state.mode !== 'place';
  $('perde').style.opacity = state.mode === 'closeup' ? 0.6 : 1;
  if (state.mode === 'closeup') {
    uniforms.uZ.value += s;
    if (!state.paused && !state.scrubbing) state.closeup.t = state.closeup.t + s * state.closeupSpeed;
    const bt = state.closeup.t >= state.closeup.SURE,
      m = bt ? 'Yeniden izle' : state.paused ? 'Sürdür' : 'Duraklat';
    if ($('oyn').firstChild.textContent !== m) setPlayButton(m);
    state.closeup.ciz(s);
    {
      const v = state.closeup.iv,
        n = v.length,
        i = Math.floor((state.closeup.t / state.closeup.SURE) * n),
        g = Math.round((0.25 / state.closeup.SURE) * n);
      let m = 0;
      for (let j = Math.max(0, i - g); j < Math.min(n, i + g); j += 5) m = Math.max(m, Math.abs(v[j]));
      const k = state.closeup.kayma();
      updateSound(
        bt ? 0 : m * 0.9,
        !bt && state.closeup.t >= state.closeup.P.tF && k < state.closeup.P.D - 0.02,
        false,
      );
    }
    for (const l of allLabels) if (l.s.style.display !== 'none') l.s.style.display = 'none';
    if ((state.sinceRedraw += s) > 0.04 || !s) {
      state.sinceRedraw = 0;
      updateTimeline();
    }
    return;
  }
  uniforms.uZ.value += s;
  state.fadeIn = Math.min(1, state.fadeIn + s / 1.6);
  uniforms.uAc.value = smoothstep(state.fadeIn);
  state.depthView += (state.depthTarget - state.depthView) * Math.min(1, s * 2.6);
  if (Math.abs(state.depthTarget - state.depthView) < 0.002) state.depthView = state.depthTarget;
  uniforms.uU.value = state.depthView;
  if (document.activeElement !== $('derinlik') || Math.abs(state.depthTarget - state.depthView) > 0.01)
    $('derinlik').value = state.depthView * 100;
  const hh = !state.hazardOn
    ? 0
    : state.mode === 'place'
      ? 0.55
      : state.mode === 'overview'
        ? state.overviewTime >= OVERVIEW_END
          ? 1
          : 0.12
        : 0;
  state.hazardLevel += (hh - state.hazardLevel) * Math.min(1, s * 1.8);
  uniforms.uHaz.value = state.hazardLevel;
  faultUniforms.uKis.value +=
    ((state.mode === 'earthquake' ||
    state.mode === 'trigger' ||
    (state.mode === 'film' && filmTime > 20 && filmTime < 139)
      ? 0.3
      : 1) -
      faultUniforms.uKis.value) *
    Math.min(1, s * 3);
  if (state.mode === 'film') updateFilm(s);
  const uz = camera.position.distanceTo(controls.target);
  {
    uniforms.uBy.value = clamp(uz / 2, 0.07, 1);
    const nr = clamp(uz * 0.05, 0.006, 0.05);
    if (Math.abs(nr / camera.near - 1) > 0.08) {
      camera.near = nr;
      camera.updateProjectionMatrix();
    }
    const b = xToLon(controls.target.x),
      e = zToLat(controls.target.z),
      q = patchAt(b, e);
    if (
      q &&
      state.mode !== 'film' &&
      uz < (state.flight ? 0 : 3.4) &&
      !patchGroups[q.g] &&
      state.depthView < 0.3 &&
      (patchCooldown -= s) < 0
    ) {
      patchCooldown = 4;
      loadPatch(q).catch(() => {});
    }
    let uk = 9;
    for (const q of PATCHES) if (q.H) uk = Math.min(uk, Math.max(0, q.b[0] - b, b - q.b[1], q.b[2] - e, e - q.b[3]));
    controls.minDistance = state.flight ? 0.1 : 0.17 + 0.93 * clamp(uk / 0.6);
    for (const q of PATCHES) if (q.m) q.m.depthWrite = mapMaterial.depthWrite;
  }
  uniforms.uYak.value = clamp((7.5 - uz) / 5);
  uniforms.uW.value = uz * 0.0092;
  mapMaterial.depthWrite = state.depthView < 0.15;
  depthFrame.material.opacity = clamp(state.depthView * 1.4 - 0.4) * 0.3;
  depthFrame.visible = state.depthView > 0.3;
  controls.maxPolarAngle = 1.22 + state.depthView * 0.5;
  catalogMaterial.uniforms.uK.value = state.mode === 'depth' ? 1 : 0.5;
  if (state.mode !== 'depth') uniforms.uYil.value = 9999;
  catalogPoints.visible = state.depthView > 0.01;
  if (state.mode === 'earthquake' && EARTHQUAKES[state.selected].art)
    EARTHQUAKES[state.selected].art.visible = state.depthView < 0.4;
  for (const d of EARTHQUAKES) for (const g of d.g) g.perde.visible = state.depthView > 0.05;
  if (state.flight) {
    state.flight.t += s / state.flight.s;
    const k = easeInOut(clamp(state.flight.t));
    camera.position.lerpVectors(state.flight.p0, state.flight.hp, k);
    controls.target.lerpVectors(state.flight.h0, state.flight.hd, k);
    if (state.flight.t >= 1) state.flight = null;
  } else if (!reducedMotion && !state.touched && (state.mode === 'overview' || state.mode === 'earthquake')) {
    const a = Math.cos(uniforms.uZ.value * 0.22) * 0.00022 * s * 60,
      p = camera.position.clone().sub(controls.target).applyAxisAngle(THREE.Object3D.DEFAULT_UP, a);
    camera.position.copy(controls.target).add(p);
  }
  if (state.mode !== 'film' || filmFreeLook) controls.update();
  if (state.mode === 'overview') {
    if (state.overviewTime < OVERVIEW_END) {
      state.overviewTime = Math.min(OVERVIEW_END, state.overviewTime + s);
      if (state.overviewTime >= OVERVIEW_END) {
        state.playing = false;
        setPlayButton('Sırayla izle');
      }
    }
    EARTHQUAKES.forEach((d, i) => {
      const p = state.overviewTime / OVERVIEW_STEP - i;
      for (const g of d.g)
        g.uni.uE.value =
          state.overviewTime >= OVERVIEW_END ? 1e6 : p < 0 ? -1 : p < 1 ? p * g.son * 1.02 : g.son + (p - 1) * 30;
      if (d.isik) {
        d.isik.visible = p > 0.5 || state.overviewTime >= OVERVIEW_END;
        const m = d.isik.material.uniforms;
        m.uL.value = state.overviewTime >= OVERVIEW_END ? 1 : clamp((p - 0.5) / 1.1);
        m.uK.value = state.overviewTime >= OVERVIEW_END ? 0.62 : 0.9;
      }
    });
  }
  if (state.quake) {
    if (state.mode !== 'film' && state.quake.t < state.quake.top && !state.paused && !state.scrubbing)
      state.quake.t += s * (state.speed === 0 && state.quake.t > 0 ? 1 : state.quake.hiz * (state.speed || 1));
    {
      const bt = state.mode === 'earthquake' ? state.lossProgress >= 1 : state.quake.t >= state.quake.top,
        m = bt ? 'Yeniden izle' : state.paused ? 'Sürdür' : 'Duraklat';
      if ($('oyn').firstChild.textContent !== m) setPlayButton(m);
      if (state.mode === 'earthquake') EARTHQUAKES[state.selected].toz.material.uniforms.uE.value = state.quake.t;
    }
    uniforms.uT.value = state.quake.t;
    uniforms.uG.value = state.quake.g * clamp((state.quake.top - state.quake.t) / 16);
    if (state.mode !== 'film') for (const g of state.quake.gs) g.uni.uE.value = state.quake.t;
    if (state.mode === 'earthquake') {
      const d = EARTHQUAKES[state.selected];
      if (d.sonra) {
        if (state.quake.t >= state.quake.son + 34) {
          const o = state.playing;
          showEarthquake(state.selected + 1, o);
        }
      } else if (
        (state.quake.t >= state.quake.son + 40 || state.quake.t >= state.quake.top) &&
        !state.paused &&
        !state.scrubbing
      ) {
        state.lossProgress = Math.min(1, state.lossProgress + s / (d.k_.o > 9000 ? 5 : 3.2));
        if (d.art) state.aftershockDay = Math.min(30, state.aftershockDay + s * 5);
        d.isik.material.uniforms.uL.value = state.lossProgress;
        if (d.art) d.art.material.uniforms.uGun.value = state.aftershockDay;
        updateLosses();
        if (state.playing && state.lossProgress >= 1 && (state.waited += s) > 3.2) {
          if (state.selected < EARTHQUAKES.length - 1) showEarthquake(state.selected + 1, true);
          else showOverview(false);
        }
      }
    }
  }
  if (state.mode === 'depth' && state.playing) {
    const y = Math.min(2026.7, uniforms.uYil.value + s * 1.7);
    setCatalogYear(y);
    if (y >= 2026.7) {
      state.playing = false;
      setPlayButton('Oynat');
    }
  }
  if ((state.sinceRedraw += s) > 0.05 || !s) {
    state.sinceRedraw = 0;
    updateTimeline();
  }
  /* The camera shakes when the S wave reaches the point in view */
  let gv = 0;
  if (state.quake && state.quake.t > 0 && state.quake.t < state.quake.top) {
    const h = controls.target;
    let ts = 1e9,
      dd = 1e9;
    for (const q of state.quake.k) {
      const d = Math.hypot(h.x - q[0], h.z - q[1]) * 100;
      ts = Math.min(ts, q[2] + d / S_WAVE_SPEED);
      dd = Math.min(dd, d);
    }
    const y = state.quake.t - ts;
    gv = y > 0 ? (Math.min(1, y / 3) * Math.exp(-y / 22) * state.quake.g) / (1 + dd / 90) : 0;
    if (state.station) {
      const y = state.quake.t - state.station.ts;
      stationMarker.material.uniforms.uV.value = y > 0 ? 1.6 * Math.exp(-y / 25) : 0;
    }
  }
  updateSound(
    gv / 1.5,
    !!state.quake && state.quake.t > 0 && state.quake.t < state.quake.son,
    (state.mode === 'earthquake' || state.mode === 'film') && state.lossProgress > 0,
  );
  {
    const c = $('cet'),
      z = camera.position.distanceTo(controls.target),
      y =
        state.depthView > 0.02
          ? 70 + state.depthView * 26
          : clamp(1 - Math.log(z / 0.17) / Math.log(44 / 0.17)) * 66 + 3,
      k = y.toFixed(1) + '%';
    if (c.dataset.y !== k) {
      c.dataset.y = k;
      c.style.setProperty('--y', k);
    }
    const m = state.depthView > 0.3 ? 'var(--sec)' : 'var(--hot)';
    if (c.dataset.r !== m) {
      c.dataset.r = m;
      c.style.setProperty('--r', m);
    }
    const t =
      gv > 0.02 && state.shakeOn && !state.paused
        ? `translateX(${(gv * 5 * Math.sin(uniforms.uZ.value * 47)).toFixed(1)}px)`
        : '';
    if (c.style.transform !== t) c.style.transform = t;
  }
  if (state.station) stationMarker.scale.setScalar(camera.position.distanceTo(stationMarker.position) * 0.055);
  const kp = camera.position.clone();
  if (gv > 0.002 && state.shakeOn && !state.paused && !state.scrubbing) {
    const z = uniforms.uZ.value,
      k = gv * uz * 0.0032;
    camera.position.x += k * (Math.sin(z * 41) + 0.6 * Math.sin(z * 67 + 1));
    camera.position.y += k * 0.7 * Math.sin(z * 53 + 2);
    camera.position.z += k * 0.6 * Math.sin(z * 37 + 4);
    camera.updateMatrixWorld();
  }
  updateLabels();
  if (state.composer) state.composer.render();
  else renderer.render(scene, camera);
  camera.position.copy(kp);
}

let lastFrame = 0;

let frameCount = 0;

let frameTotal = 0;

let qualityStep = 0;

export const loop = (t) => {
  const dt_ = t - lastFrame;
  if (lastFrame && dt_ < 400 && !document.hidden) {
    frameTotal += dt_;
    if (++frameCount === 70) {
      const o = frameTotal / 70;
      frameCount = frameTotal = 0;
      if (o > 26 && qualityStep < 3) {
        qualityStep++;
        if (qualityStep === 2 && state.composer) {
          state.composer = null;
        } else renderer.setPixelRatio(Math.max(1, renderer.getPixelRatio() * 0.72));
        renderer.setSize(state.width, state.height, false);
        if (state.composer) {
          state.composer.setPixelRatio(renderer.getPixelRatio());
          state.composer.setSize(state.width, state.height);
        }
        state.closeup?.boyut(state.width, state.height);
        uniforms.uB.value = (state.height * renderer.getPixelRatio()) / (2 * Math.tan((camera.fov * Math.PI) / 360));
      }
    }
  }
  step(Math.min(state.mode === 'film' ? 0.12 : 0.05, (t - lastFrame) / 1000 || 0));
  lastFrame = t;
  if (!self.__manualSteps) requestAnimationFrame(loop);
};
