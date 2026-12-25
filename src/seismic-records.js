// Reads what the stations recorded, see scripts/data/recordings. Works without a browser, the tests read it too.

/** One file holds the stations of one earthquake. The first one is shown when the earthquake opens. */
export function readRecords({ rate, stations }) {
  return stations.map(({ values, ...station }) => {
    const bytes = Uint8Array.from(atob(values), (character) => character.charCodeAt(0)),
      steps = new DataView(bytes.buffer),
      motion = new Float32Array(bytes.length / 2);
    for (let i = 0; i < motion.length; i++) motion[i] = steps.getInt16(i * 2, true) / 32000;
    // motion: -1 to 1, the largest value is the peak of this station
    return { ...station, rate, motion, end: station.start + motion.length / rate };
  });
}

/** Smallest and largest motion between two seconds of the earthquake, null where nothing was recorded. */
export function motionRange({ start, end, rate, motion }, from, to) {
  if (to <= start || from >= end) return null;
  const first = Math.max(0, Math.floor((from - start) * rate)),
    last = Math.min(motion.length, Math.max(first + 1, Math.ceil((to - start) * rate)));
  let lowest = Infinity,
    highest = -Infinity;
  for (let i = first; i < last; i++) {
    lowest = Math.min(lowest, motion[i]);
    highest = Math.max(highest, motion[i]);
  }
  return lowest <= highest ? [lowest, highest] : null;
}

/** The ground moves too slowly to be heard, the recording is played this many times faster. */
export const SPEED_UP = 40;

/** The recording as sound, for the seconds of the earthquake that the chart shows. */
export function recordSound({ start, rate, motion }, seconds, sampleRate) {
  const sound = new Float32Array(Math.ceil((seconds / SPEED_UP) * sampleRate)),
    fade = sampleRate * 0.03;
  for (let i = 0; i < sound.length; i++) {
    const position = ((i / sampleRate) * SPEED_UP - start) * rate,
      index = Math.floor(position);
    if (index < 0 || index + 1 >= motion.length) continue;
    const value = motion[index] + (motion[index + 1] - motion[index]) * (position - index);
    // The quiet parts are raised, otherwise only the strongest second is heard.
    sound[i] = Math.sign(value) * Math.abs(value) ** 0.7 * Math.min(1, i / fade, (sound.length - i) / fade);
  }
  return sound;
}
