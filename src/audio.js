/* Every sound effect is synthesised here, nothing is downloaded. */
export function createSound(context, output) {
  const createGain = (value) => {
      const gain = context.createGain();
      gain.gain.value = value;
      return gain;
    },
    createFilter = (type, frequency, q = 0.7) => {
      const filter = context.createBiquadFilter();
      filter.type = type;
      if (type === 'peaking') filter.gain.value = 6;
      filter.frequency.value = frequency;
      filter.Q.value = q;
      return filter;
    };
  const chain = (...nodes) => {
    nodes.reduce((a, b) => (a.connect(b), b));
    return nodes[nodes.length - 1];
  };
  const compressor = context.createDynamicsCompressor();
  compressor.threshold.value = -16;
  compressor.knee.value = 12;
  compressor.ratio.value = 6;
  compressor.attack.value = 0.004;
  compressor.release.value = 0.3;
  compressor.connect(output);
  const sampleRate = context.sampleRate,
    createNoise = (seconds, brown) => {
      const length = Math.floor(sampleRate * seconds),
        fade = Math.floor(sampleRate * 0.4),
        noise = new Float32Array(length + fade);
      let last = 0;
      for (let i = 0; i < length + fade; i++) {
        const white = Math.random() * 2 - 1;
        noise[i] = brown ? (last = (last + 0.02 * white) / 1.02) * 3.5 : white * 0.5;
      }
      const buffer = context.createBuffer(1, length, sampleRate),
        data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        const mix = i < fade ? i / fade : 1;
        data[i] = noise[i] * Math.sqrt(mix) + (i < fade ? noise[length + i] * Math.sqrt(1 - mix) : 0);
      }
      const source = context.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      source.start();
      return source;
    };
  const brownNoise = createNoise(7, true),
    whiteNoise = createNoise(5, false),
    createOscillator = (frequency, type = 'sine') => {
      const oscillator = context.createOscillator();
      oscillator.type = type;
      oscillator.frequency.value = frequency;
      oscillator.start();
      return oscillator;
    };
  /* Constant low hum */
  const humGain = createGain(0),
    humFilter = createFilter('lowpass', 620);
  for (const [frequency, level, type] of [
    [55, 0.16, 'sine'],
    [82.4, 0.2, 'sine'],
    [110.3, 0.2, 'triangle'],
    [164.6, 0.14, 'triangle'],
    [220.9, 0.05, 'triangle'],
  ]) {
    const gain = createGain(level),
      wobble = createOscillator(0.05 + frequency / 2300),
      wobbleGain = createGain(level * 0.35);
    chain(wobble, wobbleGain);
    wobbleGain.connect(gain.gain);
    chain(createOscillator(frequency, type), gain, humFilter);
  }
  chain(brownNoise, createFilter('bandpass', 360, 0.6), createGain(0.7), humFilter);
  chain(humFilter, humGain, compressor);
  /* Uneven level between about 0 and 1. A regular tremolo sounds like a machine. */
  const createFlutter = (frequency, depth) => {
    const flutter = createGain(0.5);
    chain(brownNoise, createFilter('lowpass', frequency), createGain(depth)).connect(flutter.gain);
    return flutter;
  };
  /* Shaking: rumble below, rattle on top. Both give way to the narrator. */
  const shakeBus = createGain(1);
  shakeBus.connect(compressor);
  const shaper = context.createWaveShaper(),
    curve = new Float32Array(1025);
  for (let i = 0; i < 1025; i++) curve[i] = Math.tanh((i / 512 - 1) * 5);
  shaper.curve = curve;
  const rumbleGain = createGain(0),
    rumbleDepth = createFilter('lowpass', 150),
    rumbleBody = createFilter('peaking', 190, 0.8);
  chain(
    brownNoise,
    rumbleDepth,
    createFilter('highpass', 34),
    createGain(3.4),
    shaper,
    rumbleBody,
    createFilter('lowpass', 700),
    rumbleGain,
    shakeBus,
  );
  const rattleGain = createGain(0);
  chain(whiteNoise, createFilter('bandpass', 330, 0.7), createFlutter(11, 3), rattleGain, shakeBus);
  /* The loudspeaker of a phone plays little below 500 Hz. These tones carry the shaking there. */
  const middleBus = createGain(1),
    middleGain = createGain(0);
  // Steep above 800 Hz, where the words of the narrator are told apart.
  chain(middleBus, createFilter('lowpass', 800), createFilter('lowpass', 800), compressor);
  chain(whiteNoise, createFilter('bandpass', 560, 1.3), createFlutter(9, 3.4), middleGain, middleBus);
  /* The light, quick tremor before the strong wave */
  const tremorGain = createGain(0);
  chain(whiteNoise, createFilter('bandpass', 520, 1), createFlutter(24, 2.6), tremorGain, middleBus);
  /* Crackle while the fault ruptures */
  const crackGain = createGain(0),
    crackTremolo = createGain(0.35);
  chain(brownNoise, createFilter('lowpass', 22), createGain(6)).connect(crackTremolo.gain);
  chain(whiteNoise, createFilter('bandpass', 520, 1.1), crackTremolo, crackGain, compressor);
  let lastShaking = 0;
  const moveTo = (param, value, time, smoothing) => param.setTargetAtTime(value, time, smoothing);
  return {
    /** size: 0 for a small earthquake, 1 for the largest. The others are levels between 0 and 1. */
    update(
      { tremor = 0, shaking = 0, size = 0.5, rupturing = 0, quiet = 0, speaking = 0, volume = 1 },
      time = context.currentTime,
    ) {
      const loud = 1 - quiet,
        // The ground of a large earthquake comes to rest slowly.
        fading = shaking < lastShaking ? (quiet ? 0.3 : 0.1 + 0.6 * size) : 0.09;
      lastShaking = shaking;
      moveTo(
        humGain.gain,
        0.2 * volume * (1 - 0.55 * speaking) * (1 - 0.88 * quiet) * (1 - 0.35 * shaking),
        time,
        quiet ? 0.9 : 0.7,
      );
      moveTo(shakeBus.gain, 1 - 0.5 * speaking, time, 0.12);
      moveTo(middleBus.gain, 1 - 0.65 * speaking, time, 0.12);
      moveTo(rumbleDepth.frequency, 175 - 85 * size, time, 0.2);
      moveTo(rumbleBody.frequency, 215 - 105 * size, time, 0.2);
      moveTo(rumbleGain.gain, (0.62 - 0.17 * size) * (shaking + 0.7 * tremor) * loud, time, fading);
      moveTo(rattleGain.gain, 0.95 * shaking * shaking * loud, time, fading * 0.8);
      moveTo(middleGain.gain, 4.2 * shaking * loud, time, fading * 0.8);
      moveTo(tremorGain.gain, 9 * tremor * loud, time, 0.12);
      moveTo(crackGain.gain, 0.75 * rupturing * (1 - 0.6 * speaking) * loud, time, 0.1);
    },
    /** The first strong wave: a short knock for a small earthquake, a deep and long one for a large one. */
    hit(level = 1, size = 0.5, time = context.currentTime) {
      const strength = 0.2 + 0.5 * level,
        length = 0.8 + 1.8 * size,
        oscillator = context.createOscillator(),
        gain = createGain(0);
      oscillator.frequency.setValueAtTime(220 - 70 * size, time);
      oscillator.frequency.exponentialRampToValueAtTime(62 - 26 * size, time + 0.3 + 0.4 * size);
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.exponentialRampToValueAtTime(0.85 * strength, time + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0008, time + length);
      chain(oscillator, gain, shakeBus);
      oscillator.start(time);
      oscillator.stop(time + length + 0.1);
      const knockGain = createGain(0);
      knockGain.gain.setValueAtTime(1.1 * strength, time);
      knockGain.gain.exponentialRampToValueAtTime(0.0008, time + 0.35);
      const filter = createFilter('lowpass', 600);
      whiteNoise.connect(filter);
      chain(filter, knockGain, shakeBus);
      oscillator.onended = () => {
        gain.disconnect();
        knockGain.disconnect();
        try {
          whiteNoise.disconnect(filter);
        } catch {
          // The noise was already disconnected.
        }
      };
    },
  };
}
