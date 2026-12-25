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
  /* Shaking: rumble below, rattle on top */
  const shaper = context.createWaveShaper(),
    curve = new Float32Array(1025);
  for (let i = 0; i < 1025; i++) curve[i] = Math.tanh((i / 512 - 1) * 5);
  shaper.curve = curve;
  const rumbleGain = createGain(0);
  chain(
    brownNoise,
    createFilter('lowpass', 150),
    createFilter('highpass', 38),
    createGain(3.4),
    shaper,
    createFilter('peaking', 190, 0.8),
    createFilter('lowpass', 700),
    rumbleGain,
    compressor,
  );
  const rattleGain = createGain(0),
    rattleTremolo = createGain(0.5);
  for (const [frequency, level] of [
    [6.3, 0.3],
    [9.7, 0.2],
  ])
    chain(createOscillator(frequency), createGain(level)).connect(rattleTremolo.gain);
  chain(whiteNoise, createFilter('bandpass', 330, 0.7), rattleTremolo, rattleGain, compressor);
  /* Crackle while the fault ruptures */
  const crackGain = createGain(0),
    crackTremolo = createGain(0.35);
  chain(brownNoise, createFilter('lowpass', 22), createGain(6)).connect(crackTremolo.gain);
  chain(whiteNoise, createFilter('bandpass', 520, 1.1), crackTremolo, crackGain, compressor);
  const moveTo = (param, value, time, smoothing) => param.setTargetAtTime(value, time, smoothing);
  return {
    update({ shaking = 0, rupturing = 0, quiet = 0, volume = 1 }, time = context.currentTime) {
      moveTo(humGain.gain, 0.2 * volume * (1 - 0.88 * quiet) * (1 - 0.35 * shaking), time, quiet ? 0.9 : 0.7);
      moveTo(rumbleGain.gain, 0.62 * shaking * (1 - quiet), time, 0.09);
      moveTo(rattleGain.gain, 0.95 * shaking * shaking * (1 - quiet), time, 0.07);
      moveTo(crackGain.gain, 0.75 * rupturing * (1 - quiet), time, 0.1);
    },
    hit(strength = 1, time = context.currentTime) {
      const oscillator = context.createOscillator(),
        gain = createGain(0);
      oscillator.frequency.setValueAtTime(190, time);
      oscillator.frequency.exponentialRampToValueAtTime(48, time + 0.5);
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.exponentialRampToValueAtTime(0.85 * strength, time + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0008, time + 1.7);
      chain(oscillator, gain, compressor);
      oscillator.start(time);
      oscillator.stop(time + 1.8);
      const knockGain = createGain(0);
      knockGain.gain.setValueAtTime(1.1 * strength, time);
      knockGain.gain.exponentialRampToValueAtTime(0.0008, time + 0.35);
      const filter = createFilter('lowpass', 600);
      whiteNoise.connect(filter);
      chain(filter, knockGain, compressor);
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
