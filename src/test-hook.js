// Test access to the running app. Only loaded by the dev server and by `vite build --mode test`.
import { provinces, districts, districtsReady } from './data.js';
import { EARTHQUAKES } from './content/earthquakes.js';
import { TERRAIN_STOPS } from './content/terrain-stops.js';
import { PATCHES, TILES, groundY } from './scene/height.js';
import { intensityAt, intensityReady } from './scene/intensity.js';
import { patchGroups, groupOrder, loadPatch } from './scene/patches.js';
import { tilesLoaded } from './scene/tiles.js';
import { epicentres } from './scene/epicentres.js';
import { stationMarker } from './scene/station-marker.js';
import { latToZ, lonToX } from './geo.js';
import { camera, controls } from './scene/scene.js';
import { flyTo } from './camera.js';
import { heardSecond, showRecord } from './recorded-stations.js';
import { placeStation } from './station.js';
import { state } from './state.js';
import { showOverview } from './modes/overview.js';
import { showEarthquake, toggleTerrainClose } from './modes/earthquake.js';
import { showTerrainStop } from './modes/terrain.js';
import { showDepth, setCatalogYear } from './modes/depth.js';
import { showPlace } from './modes/place.js';
import { chooseMovementAt, showDisplacement } from './modes/displacement.js';
import { choosePeriod, chooseSource, recentQuakes, refreshRecent, showRecent } from './modes/recent.js';
import { chooseSatelliteDate, showSatellite } from './modes/satellite.js';
import { setCleanView } from './ui/controls.js';
import { setSound, narrationInfo } from './film/sound.js';
import { storyVoiceInfo } from './story-voice.js';
import { filmQuakes, filmTime, startFilm, seekFilm, pauseFilm } from './film/film.js';
import { affectedNow } from './scene/affected.js';
import { step } from './loop.js';

self.__test = {
  state,
  camera,
  controls,
  epicentres,
  stationMarker,
  lonToX,
  latToZ,
  provinces,
  districtsReady,
  EARTHQUAKES,
  TERRAIN_STOPS,
  PATCHES,
  TILES,
  tilesLoaded,
  intensityAt,
  get intensityReady() {
    return intensityReady;
  },
  patchGroups,
  groupOrder,
  filmQuakes,
  affectedNow,
  get districts() {
    return districts;
  },
  get filmTime() {
    return filmTime;
  },
  groundY,
  loadPatch,
  flyTo,
  placeStation,
  showRecord,
  heardSecond,
  showOverview,
  showEarthquake,
  toggleTerrainClose,
  showTerrainStop,
  showDepth,
  setCatalogYear,
  showPlace,
  showRecent,
  showDisplacement,
  chooseMovementAt,
  choosePeriod,
  chooseSource,
  refreshRecent,
  get recentQuakes() {
    return recentQuakes;
  },
  showSatellite,
  chooseSatelliteDate,
  setCleanView,
  setSound,
  narrationInfo,
  storyVoiceInfo,
  startFilm,
  seekFilm,
  pauseFilm,
  step,
  /** Jumps to the end of the running camera flight and of the opening fade. */
  finishTransitions() {
    if (state.flight) state.flight.progress = 1;
    state.fadeIn = 1;
  },
  finishHazardFade() {
    state.hazardLevel =
      state.hazardOn && state.mode === 'overview' ? 1 : state.hazardOn && state.mode === 'place' ? 0.55 : 0;
  },
};
