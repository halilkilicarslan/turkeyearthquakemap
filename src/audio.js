/* Bütün sesler burada üretilir, dosya indirilmez. c: ses bağlamı, hedef: çıkış */
export function createSound(c, hedef) {
  const kaz = (v) => {
      const g = c.createGain();
      g.gain.value = v;
      return g;
    },
    suz = (t, f, q = 0.7) => {
      const s = c.createBiquadFilter();
      s.type = t;
      if (t === 'peaking') s.gain.value = 6;
      s.frequency.value = f;
      s.Q.value = q;
      return s;
    };
  const bagla = (...n) => {
    n.reduce((a, b) => (a.connect(b), b));
    return n[n.length - 1];
  };
  const sik = c.createDynamicsCompressor();
  sik.threshold.value = -16;
  sik.knee.value = 12;
  sik.ratio.value = 6;
  sik.attack.value = 0.004;
  sik.release.value = 0.3;
  sik.connect(hedef);
  const sr = c.sampleRate,
    gur = (sn, kahve) => {
      const n = Math.floor(sr * sn),
        g = Math.floor(sr * 0.4),
        h = new Float32Array(n + g);
      let y = 0;
      for (let i = 0; i < n + g; i++) {
        const w = Math.random() * 2 - 1;
        h[i] = kahve ? (y = (y + 0.02 * w) / 1.02) * 3.5 : w * 0.5;
      }
      const b = c.createBuffer(1, n, sr),
        d = b.getChannelData(0);
      for (let i = 0; i < n; i++) {
        const k = i < g ? i / g : 1;
        d[i] = h[i] * Math.sqrt(k) + (i < g ? h[n + i] * Math.sqrt(1 - k) : 0);
      }
      const s = c.createBufferSource();
      s.buffer = b;
      s.loop = true;
      s.start();
      return s;
    };
  const kahve = gur(7, true),
    beyaz = gur(5, false),
    dal = (f, t = 'sine') => {
      const o = c.createOscillator();
      o.type = t;
      o.frequency.value = f;
      o.start();
      return o;
    };
  /* derinden gelen sürekli uğultu */
  const zem = kaz(0),
    zs = suz('lowpass', 620);
  for (const [f, g, t] of [
    [55, 0.16, 'sine'],
    [82.4, 0.2, 'sine'],
    [110.3, 0.2, 'triangle'],
    [164.6, 0.14, 'triangle'],
    [220.9, 0.05, 'triangle'],
  ]) {
    const a = kaz(g),
      l = dal(0.05 + f / 2300),
      m = kaz(g * 0.35);
    bagla(l, m);
    m.connect(a.gain);
    bagla(dal(f, t), a, zs);
  }
  bagla(kahve, suz('bandpass', 360, 0.6), kaz(0.7), zs);
  bagla(zs, zem, sik);
  /* sarsıntı: alttan gürültü, üstte takırtı */
  const bk = c.createWaveShaper(),
    eg = new Float32Array(1025);
  for (let i = 0; i < 1025; i++) eg[i] = Math.tanh((i / 512 - 1) * 5);
  bk.curve = eg;
  const gum = kaz(0);
  bagla(
    kahve,
    suz('lowpass', 150),
    suz('highpass', 38),
    kaz(3.4),
    bk,
    suz('peaking', 190, 0.8),
    suz('lowpass', 700),
    gum,
    sik,
  );
  const tak = kaz(0),
    tm = kaz(0.5);
  for (const [f, g] of [
    [6.3, 0.3],
    [9.7, 0.2],
  ])
    bagla(dal(f), kaz(g)).connect(tm.gain);
  bagla(beyaz, suz('bandpass', 330, 0.7), tm, tak, sik);
  /* fay yırtılırken çatırtı */
  const kir = kaz(0),
    km = kaz(0.35);
  bagla(kahve, suz('lowpass', 22), kaz(6)).connect(km.gain);
  bagla(beyaz, suz('bandpass', 520, 1.1), km, kir, sik);
  const git = (p, v, t, s) => p.setTargetAtTime(v, t, s);
  return {
    durum({ sars = 0, yir = 0, sus = 0, ac = 1 }, t = c.currentTime) {
      git(zem.gain, 0.2 * ac * (1 - 0.88 * sus) * (1 - 0.35 * sars), t, sus ? 0.9 : 0.7);
      git(gum.gain, 0.62 * sars * (1 - sus), t, 0.09);
      git(tak.gain, 0.95 * sars * sars * (1 - sus), t, 0.07);
      git(kir.gain, 0.75 * yir * (1 - sus), t, 0.1);
    },
    vur(g = 1, t = c.currentTime) {
      const o = c.createOscillator(),
        a = kaz(0);
      o.frequency.setValueAtTime(190, t);
      o.frequency.exponentialRampToValueAtTime(48, t + 0.5);
      a.gain.setValueAtTime(0.0001, t);
      a.gain.exponentialRampToValueAtTime(0.85 * g, t + 0.012);
      a.gain.exponentialRampToValueAtTime(0.0008, t + 1.7);
      bagla(o, a, sik);
      o.start(t);
      o.stop(t + 1.8);
      const b = kaz(0);
      b.gain.setValueAtTime(1.1 * g, t);
      b.gain.exponentialRampToValueAtTime(0.0008, t + 0.35);
      const f = suz('lowpass', 600);
      beyaz.connect(f);
      bagla(f, b, sik);
      o.onended = () => {
        a.disconnect();
        b.disconnect();
        try {
          beyaz.disconnect(f);
        } catch (e) {}
      };
    },
  };
}
