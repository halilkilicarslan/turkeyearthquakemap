// Frame loop.
import * as THREE from 'three';
import { $, clamp, easeInOut, reducedMotion, smoothstep } from './utils.js';
import { S_WAVE_SPEED, xToLon, zToLat } from './geo.js';
import { state } from './state.js';
import { EARTHQUAKES, isMajor } from './content/earthquakes.js';
import { PATCHES, patchAt, tileAt } from './scene/height.js';
import { camera, controls, renderer, scene, uniforms } from './scene/scene.js';
import { mapMaterial } from './scene/map.js';
import { loadPatch, patchGroups } from './scene/patches.js';
import { updateTiles } from './scene/tiles.js';
import { faultUniforms, updateFaults } from './scene/faults.js';
import { epicentreUniforms, epicentres } from './scene/epicentres.js';
import { FILM_MARKS } from './content/film.js';
import { catalogMaterial, catalogPoints } from './scene/catalog.js';
import { depthFrame } from './scene/depth-frame.js';
import { stationMarker } from './scene/station-marker.js';
import { OVERVIEW_END, OVERVIEW_STEP, overviewStarts, showOverview } from './modes/overview.js';
import { setPlayButton } from './ui/panel.js';
import { FOLLOW_UP_DELAY, showEarthquake, updateLosses, updateStory } from './modes/earthquake.js';
import { setCatalogYear } from './modes/depth.js';
import { allLabels, updateLabels } from './ui/labels.js';
import { updateTimeline } from './ui/timeline.js';
import { isStoryAboutToSpeak, isStorySpeaking, soundOn, updateSound } from './film/sound.js';
import { filmEpicentres, filmFreeLook, filmTime, updateFilm } from './film/film.js';

let patchCooldown = 0;

export function step(delta) {
  $('izle').hidden = state.mode !== 'overview';
  $('olcek').hidden = state.mode !== 'overview' && state.mode !== 'place';
  $('perde').style.opacity = state.mode === 'closeup' ? 0.6 : 1;
  if (state.mode === 'closeup') {
    uniforms.uZ.value += delta;
    if (!state.paused && !state.scrubbing) state.closeup.time = state.closeup.time + delta * state.closeupSpeed;
    const finished = state.closeup.time >= state.closeup.duration,
      label = finished ? 'Yeniden izle' : state.paused ? 'Sürdür' : 'Duraklat';
    if ($('oyn').firstChild.textContent !== label) setPlayButton(label);
    state.closeup.render(delta);
    {
      const motion = state.closeup.motion,
        count = motion.length,
        index = Math.floor((state.closeup.time / state.closeup.duration) * count),
        halfWindow = Math.round((0.25 / state.closeup.duration) * count);
      let largest = 0;
      for (let j = Math.max(0, index - halfWindow); j < Math.min(count, index + halfWindow); j += 5)
        largest = Math.max(largest, Math.abs(motion[j]));
      const slip = state.closeup.slip();
      updateSound(
        finished ? 0 : largest * 0.9,
        !finished &&
          state.closeup.time >= state.closeup.params.ruptureArrival &&
          slip < state.closeup.params.slip - 0.02,
        false,
      );
    }
    for (const label of allLabels) if (label.element.style.display !== 'none') label.element.style.display = 'none';
    if ((state.sinceRedraw += delta) > 0.04 || !delta) {
      state.sinceRedraw = 0;
      updateTimeline();
    }
    return;
  }
  uniforms.uZ.value += delta;
  state.fadeIn = Math.min(1, state.fadeIn + delta / 1.6);
  uniforms.uFade.value = smoothstep(state.fadeIn);
  state.depthView += (state.depthTarget - state.depthView) * Math.min(1, delta * 2.6);
  if (Math.abs(state.depthTarget - state.depthView) < 0.002) state.depthView = state.depthTarget;
  uniforms.uU.value = state.depthView;
  if (document.activeElement !== $('derinlik') || Math.abs(state.depthTarget - state.depthView) > 0.01)
    $('derinlik').value = state.depthView * 100;
  const hazardTarget = !state.hazardOn
    ? 0
    : state.mode === 'place'
      ? 0.55
      : state.mode === 'overview'
        ? state.overviewTime >= OVERVIEW_END
          ? 1
          : 0.12
        : 0;
  state.hazardLevel += (hazardTarget - state.hazardLevel) * Math.min(1, delta * 1.8);
  uniforms.uHazard.value = state.hazardLevel;
  faultUniforms.uDimming.value +=
    ((state.mode === 'film' && filmTime < FILM_MARKS.faultsRise
      ? 0
      : state.mode === 'earthquake' ||
          state.mode === 'trigger' ||
          (state.mode === 'film' && filmTime > FILM_MARKS.dimmedFaults[0] && filmTime < FILM_MARKS.dimmedFaults[1])
        ? 0.3
        : 1) -
      faultUniforms.uDimming.value) *
    Math.min(1, delta * 3);
  if (state.mode === 'film') updateFilm(delta);
  const distance = camera.position.distanceTo(controls.target);
  {
    uniforms.uBy.value = clamp(distance / 2, 0.07, 1);
    const near = clamp(distance * 0.05, 0.006, 0.05);
    if (Math.abs(near / camera.near - 1) > 0.08) {
      camera.near = near;
      camera.updateProjectionMatrix();
    }
    const lon = xToLon(controls.target.x),
      lat = zToLat(controls.target.z),
      patch = patchAt(lon, lat);
    if (
      patch &&
      state.mode !== 'film' &&
      distance < (state.flight ? 0 : 3.4) &&
      !patchGroups[patch.group] &&
      state.depthView < 0.3 &&
      (patchCooldown -= delta) < 0
    ) {
      patchCooldown = 4;
      loadPatch(patch).catch(() => {});
    }
    let patchDistance = 9;
    for (const patch of PATCHES)
      if (patch.heights)
        patchDistance = Math.min(
          patchDistance,
          Math.max(0, patch.bounds[0] - lon, lon - patch.bounds[1], patch.bounds[2] - lat, lat - patch.bounds[3]),
        );
    // How close the visitor may come depends on the detail of the ground.
    const closest = tileAt(lon, lat)?.heights ? 0.5 : 1.1;
    controls.minDistance = state.flight ? 0.1 : 0.17 + (closest - 0.17) * clamp(patchDistance / 0.6);
    for (const patch of PATCHES) if (patch.material) patch.material.depthWrite = mapMaterial.depthWrite;
  }
  uniforms.uCloseness.value = clamp((7.5 - distance) / 5);
  updateFaults();
  uniforms.uW.value = distance * 0.0092;
  mapMaterial.depthWrite = state.depthView < 0.15;
  updateTiles(delta);
  depthFrame.material.opacity = clamp(state.depthView * 1.4 - 0.4) * 0.3;
  depthFrame.visible = state.depthView > 0.3;
  controls.maxPolarAngle = 1.22 + state.depthView * 0.5;
  catalogMaterial.uniforms.uK.value = state.mode === 'depth' ? 1 : 0.5;
  if (state.mode !== 'depth') uniforms.uYear.value = 9999;
  catalogPoints.visible = state.depthView > 0.01;
  if (state.mode === 'earthquake' && EARTHQUAKES[state.selected].aftershocks)
    EARTHQUAKES[state.selected].aftershocks.visible = state.depthView < 0.4;
  for (const quake of EARTHQUAKES)
    for (const rupture of quake.ruptures) rupture.curtain.visible = state.depthView > 0.05;
  epicentres.visible = state.depthView < 0.3 && state.mode !== 'trigger';
  epicentreUniforms.uSelected.value = state.mode === 'earthquake' ? state.selected : -1;
  epicentreUniforms.uShown.value =
    state.mode === 'overview' && state.overviewTime < OVERVIEW_END
      ? overviewStarts.findLastIndex((start) => start <= state.overviewTime)
      : state.mode === 'earthquake'
        ? state.selected
        : state.mode === 'film'
          ? filmEpicentres
          : EARTHQUAKES.length;
  epicentreUniforms.uOpacity.value = (state.mode === 'place' ? 0.45 : 1) * uniforms.uFade.value;
  if (state.flight) {
    state.flight.progress += delta / state.flight.duration;
    const progress = easeInOut(clamp(state.flight.progress));
    camera.position.lerpVectors(state.flight.fromPosition, state.flight.toPosition, progress);
    controls.target.lerpVectors(state.flight.fromTarget, state.flight.toTarget, progress);
    if (state.flight.progress >= 1) state.flight = null;
  } else if (!reducedMotion && !state.touched && (state.mode === 'overview' || state.mode === 'earthquake')) {
    const angle = Math.cos(uniforms.uZ.value * 0.22) * 0.00022 * delta * 60,
      offset = camera.position.clone().sub(controls.target).applyAxisAngle(THREE.Object3D.DEFAULT_UP, angle);
    camera.position.copy(controls.target).add(offset);
  }
  if (state.mode !== 'film' || filmFreeLook) controls.update();
  if (state.mode === 'overview') {
    if (state.overviewTime < OVERVIEW_END) {
      state.overviewTime = Math.min(OVERVIEW_END, state.overviewTime + delta);
      if (state.overviewTime >= OVERVIEW_END) {
        state.playing = false;
        setPlayButton('Sırayla izle');
      }
    }
    EARTHQUAKES.forEach((quake, i) => {
      const progress = (state.overviewTime - overviewStarts[i]) / OVERVIEW_STEP;
      for (const rupture of quake.ruptures)
        rupture.uniforms.uE.value =
          state.overviewTime >= OVERVIEW_END
            ? 1e6
            : progress < 0
              ? -1
              : progress < 1
                ? progress * rupture.end * 1.02
                : rupture.end + (progress - 1) * 30;
      if (quake.lights) {
        quake.lights.visible = progress > 0.5 || state.overviewTime >= OVERVIEW_END;
        const lightUniforms = quake.lights.material.uniforms;
        lightUniforms.uL.value = state.overviewTime >= OVERVIEW_END ? 1 : clamp((progress - 0.5) / 1.1);
        lightUniforms.uK.value = state.overviewTime >= OVERVIEW_END ? 0.62 : 0.9;
      }
    });
  }
  if (state.quake) {
    const isWaiting = state.mode === 'earthquake' && isStoryAboutToSpeak();
    if (state.mode !== 'film' && state.quake.time < state.quake.end && !state.paused && !state.scrubbing && !isWaiting)
      state.quake.time +=
        delta * (state.speed === 0 && state.quake.time > 0 ? 1 : state.quake.playbackSpeed * (state.speed || 1));
    {
      const finished =
          state.mode === 'earthquake'
            ? state.lossProgress >= 1 && !isStorySpeaking()
            : state.quake.time >= state.quake.end,
        label = finished ? 'Yeniden izle' : state.paused ? 'Sürdür' : 'Duraklat';
      if ($('oyn').firstChild.textContent !== label) setPlayButton(label);
      if (state.mode === 'earthquake') EARTHQUAKES[state.selected].dust.material.uniforms.uE.value = state.quake.time;
    }
    uniforms.uT.value = state.quake.time;
    uniforms.uG.value = state.quake.strength * clamp((state.quake.end - state.quake.time) / 16);
    if (state.mode !== 'film') for (const rupture of state.quake.ruptures) rupture.uniforms.uE.value = state.quake.time;
    if (state.mode === 'earthquake') {
      const quake = EARTHQUAKES[state.selected];
      updateStory();
      if (quake.hasFollowUp) {
        if (state.quake.time >= state.quake.ruptureEnd + FOLLOW_UP_DELAY && !isStorySpeaking()) {
          const playAll = state.playing;
          showEarthquake(state.selected + 1, playAll);
        }
      } else if (
        (state.quake.time >= state.quake.ruptureEnd + 40 || state.quake.time >= state.quake.end) &&
        !state.paused &&
        !state.scrubbing
      ) {
        state.lossProgress = Math.min(1, state.lossProgress + delta / (quake.losses.deaths > 9000 ? 5 : 3.2));
        if (quake.aftershocks) state.aftershockDay = Math.min(30, state.aftershockDay + delta * 5);
        quake.lights.material.uniforms.uL.value = state.lossProgress;
        if (quake.aftershocks) quake.aftershocks.material.uniforms.uDay.value = state.aftershockDay;
        updateLosses();
        if (
          state.playing &&
          state.lossProgress >= 1 &&
          !isStorySpeaking() &&
          (state.waited += delta) > (soundOn ? 2.5 : 6)
        ) {
          const next = EARTHQUAKES.findIndex((other, i) => i > state.selected && isMajor(other));
          if (next > 0) showEarthquake(next, true);
          else showOverview(false);
        }
      }
    }
  }
  if (state.mode === 'depth' && state.playing) {
    const year = Math.min(2026.7, uniforms.uYear.value + delta * 1.7);
    setCatalogYear(year);
    if (year >= 2026.7) {
      state.playing = false;
      setPlayButton('Oynat');
    }
  }
  if ((state.sinceRedraw += delta) > 0.05 || !delta) {
    state.sinceRedraw = 0;
    updateTimeline();
  }
  /* The camera shakes when the S wave reaches the point in view */
  let shaking = 0;
  if (state.quake && state.quake.time > 0 && state.quake.time < state.quake.end) {
    const target = controls.target;
    let sArrival = 1e9,
      sourceDistance = 1e9;
    for (const source of state.quake.sources) {
      const distance = Math.hypot(target.x - source[0], target.z - source[1]) * 100;
      sArrival = Math.min(sArrival, source[2] + distance / S_WAVE_SPEED);
      sourceDistance = Math.min(sourceDistance, distance);
    }
    const elapsed = state.quake.time - sArrival;
    shaking =
      elapsed > 0
        ? (Math.min(1, elapsed / 3) * Math.exp(-elapsed / 22) * state.quake.strength) / (1 + sourceDistance / 90)
        : 0;
    if (state.station) {
      const elapsed = state.quake.time - state.station.sArrival;
      stationMarker.material.uniforms.uV.value = elapsed > 0 ? 1.6 * Math.exp(-elapsed / 25) : 0;
    }
  }
  updateSound(
    shaking / 1.5,
    !!state.quake && state.quake.time > 0 && state.quake.time < state.quake.ruptureEnd,
    (state.mode === 'earthquake' || state.mode === 'film') && state.lossProgress > 0,
  );
  {
    const ruler = $('cet'),
      distance = camera.position.distanceTo(controls.target),
      level =
        state.depthView > 0.02
          ? 70 + state.depthView * 26
          : clamp(1 - Math.log(distance / 0.17) / Math.log(44 / 0.17)) * 66 + 3,
      position = level.toFixed(1) + '%';
    if (ruler.dataset.y !== position) {
      ruler.dataset.y = position;
      ruler.style.setProperty('--y', position);
    }
    const color = state.depthView > 0.3 ? 'var(--sec)' : 'var(--hot)';
    if (ruler.dataset.r !== color) {
      ruler.dataset.r = color;
      ruler.style.setProperty('--r', color);
    }
    const tremble =
      shaking > 0.02 && state.shakeOn && !state.paused
        ? `translateX(${(shaking * 5 * Math.sin(uniforms.uZ.value * 47)).toFixed(1)}px)`
        : '';
    if (ruler.style.transform !== tremble) ruler.style.transform = tremble;
  }
  if (state.station) stationMarker.scale.setScalar(camera.position.distanceTo(stationMarker.position) * 0.055);
  const savedPosition = camera.position.clone();
  if (shaking > 0.002 && state.shakeOn && !state.paused && !state.scrubbing) {
    const time = uniforms.uZ.value,
      amount = shaking * distance * 0.0032;
    camera.position.x += amount * (Math.sin(time * 41) + 0.6 * Math.sin(time * 67 + 1));
    camera.position.y += amount * 0.7 * Math.sin(time * 53 + 2);
    camera.position.z += amount * 0.6 * Math.sin(time * 37 + 4);
    camera.updateMatrixWorld();
  }
  updateLabels();
  if (state.composer) state.composer.render();
  else renderer.render(scene, camera);
  camera.position.copy(savedPosition);
}

let lastFrame = 0;

let frameCount = 0;

let frameTotal = 0;

let qualityStep = 0;

export const loop = (time) => {
  const elapsed = time - lastFrame;
  if (lastFrame && elapsed < 400 && !document.hidden) {
    frameTotal += elapsed;
    if (++frameCount === 70) {
      const average = frameTotal / 70;
      frameCount = frameTotal = 0;
      if (average > 26 && qualityStep < 3) {
        qualityStep++;
        if (qualityStep === 2 && state.composer) {
          state.composer = null;
        } else renderer.setPixelRatio(Math.max(1, renderer.getPixelRatio() * 0.72));
        renderer.setSize(state.width, state.height, false);
        if (state.composer) {
          state.composer.setPixelRatio(renderer.getPixelRatio());
          state.composer.setSize(state.width, state.height);
        }
        state.closeup?.resize(state.width, state.height);
        uniforms.uB.value = (state.height * renderer.getPixelRatio()) / (2 * Math.tan((camera.fov * Math.PI) / 360));
      }
    }
  }
  step(Math.min(state.mode === 'film' ? 0.12 : 0.05, (time - lastFrame) / 1000 || 0));
  lastFrame = time;
  if (!self.__manualSteps) requestAnimationFrame(loop);
};
