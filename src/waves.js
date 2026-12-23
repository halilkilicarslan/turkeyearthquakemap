// Starts the rupture and wave animation of an earthquake.
import { RUPTURE_SPEED, S_WAVE_SPEED, latToZ, lonToX } from './geo.js';
import { state } from './state.js';
import { CITIES } from './content/cities.js';
import { uniforms } from './scene/scene.js';
import { waveSources } from './scene/ruptures.js';
import { placeStation } from './station.js';

export function startQuake(gs, m, hiz) {
  const k = waveSources(gs);
  uniforms.uN.value = k.length;
  k.forEach((q, i) => uniforms.uS.value[i].set(...q));
  state.quake = { t: -1e-3, gs, k, g: 0.8 + (m - 5) * 0.52, son: Math.max(...gs.map((g) => g.son)) };
  state.quake.top = state.quake.son + 62;
  state.quake.hiz = hiz || state.quake.top / 8;
  state.quake.var = CITIES.map(([, b, e]) =>
    Math.min(...k.map((q) => q[2] + (Math.hypot(lonToX(b) - q[0], latToZ(e) - q[1]) * 100) / S_WAVE_SPEED)),
  );
  const t = gs.flatMap((g) => g.S.map((s) => g.of + Math.abs(s) / RUPTURE_SPEED)).sort((a, b) => a - b),
    uz = gs.reduce((a, g) => a + Math.max(...g.S) - Math.min(...g.S), 0);
  state.quake.bir = t;
  state.quake.uz = uz;
  state.quake.km = (s) => {
    let a = 0,
      b = t.length;
    while (a < b) {
      const m = (a + b) >> 1;
      t[m] <= s ? (a = m + 1) : (b = m);
    }
    return (a / t.length) * uz;
  };
  for (const g of gs) {
    g.uni.uE.value = -1;
    g.uni.uSec.value = 1;
  }
  state.paused = false;
  if (state.station) placeStation(state.station.b, state.station.e, state.station.ad);
}
