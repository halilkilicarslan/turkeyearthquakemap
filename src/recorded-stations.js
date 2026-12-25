// Real recordings of an earthquake: loads them, puts their stations on the map, plays them.
import * as THREE from 'three';
import { dataUrl } from './assets.js';
import { latToZ, lonToX } from './geo.js';
import { state } from './state.js';
import { recordSound, readRecords, SPEED_UP } from './seismic-records.js';
import { groundY } from './scene/height.js';
import { showRecordingStations } from './scene/recording-stations.js';
import { placeStation } from './station.js';

/** Earthquakes with a file in public/data/recordings. For all others the seismogram stays an illustration. */
export const RECORDED_QUAKES = ['2020a', '2023a', '2023b'];

const files = {};

const load = (id) =>
  (files[id] ??= fetch(dataUrl(`recordings/${id}.json`))
    .then((response) => {
      if (!response.ok) throw new Error(`${response.status}`);
      return response.json();
    })
    .then((file) =>
      readRecords(file).map((record) => ({
        ...record,
        position: new THREE.Vector3(lonToX(record.lon), groundY(record.lon, record.lat) + 0.03, latToZ(record.lat)),
      })),
    )
    .catch((error) => {
      // The illustration stays and says that it is one. The next visit of the card tries again.
      console.warn(`Recordings ${id}: ${error}`);
      delete files[id];
      return [];
    }));

export const showRecord = (record) => placeStation(record.lon, record.lat, record.name, record);

/** Replaces the illustration as soon as the recordings are there, unless the visitor has chosen a point by then. */
export async function showRecords(id) {
  if (!RECORDED_QUAKES.includes(id)) return;
  const { quake, station } = state,
    records = await load(id);
  if (state.quake !== quake || !records.length) return;
  state.records = records;
  showRecordingStations(records.map((record) => record.position));
  if (state.station === station) showRecord(records[0]);
}

let context = null,
  playing = null;

/** Second of the earthquake that is heard right now, null in silence */
export const heardSecond = () =>
  playing && playing.record === state.station?.record
    ? Math.max(0, context.currentTime - playing.startedAt) * SPEED_UP
    : null;

export function stopRecord() {
  playing?.source.stop();
  playing = null;
}

/** Plays the recording of the station in view, a second call stops it. */
export function toggleRecord() {
  const record = state.station?.record,
    wasPlaying = heardSecond() !== null;
  stopRecord();
  const Context = self.AudioContext || self.webkitAudioContext;
  if (!record || wasPlaying || !Context) return;
  context ??= new Context();
  context.resume();
  // As for the narrator: without this a silent iPhone plays nothing.
  if (navigator.audioSession) navigator.audioSession.type = 'playback';
  const samples = recordSound(record, state.quake.end, context.sampleRate),
    buffer = context.createBuffer(1, samples.length, context.sampleRate),
    source = context.createBufferSource(),
    gain = context.createGain();
  buffer.getChannelData(0).set(samples);
  source.buffer = buffer;
  gain.gain.value = 0.8;
  source.connect(gain).connect(context.destination);
  source.start();
  const current = (playing = { record, source, startedAt: context.currentTime });
  source.onended = () => {
    if (playing === current) playing = null;
  };
}
