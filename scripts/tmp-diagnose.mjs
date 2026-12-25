import { launch, serve } from './lib/render.mjs';
import { openMap, settle, steps } from '../tests/browser/helpers.js';
const s = await serve({ test: 'dist-test/test' });
const b = await launch();
console.log(b.version());
const stub = (names) => (p) => p.addInitScript((n) => { for (const x of n) WebGL2RenderingContext.prototype[x] = () => {}; }, names);
const V = {
  now: null,
  blit: stub(['blitFramebuffer', 'invalidateFramebuffer', 'generateMipmap']),
  noaudio: (p) => p.addInitScript(() => { const R = AudioContext.prototype; R.resume = async () => {}; self.AudioContext = undefined; }),
  hidden: (p) => p.addInitScript(() => addEventListener('DOMContentLoaded', () => document.head.insertAdjacentHTML('beforeend', '<style>canvas{display:none!important}</style>'))),
  small: (p) => p.setViewportSize({ width: 640, height: 360 }),
};
for (const [name, prepare] of Object.entries(V)) {
  const c = await b.newContext({ baseURL: s.origin, viewport: { width: 1280, height: 720 }, locale: 'tr-TR' });
  const p = await c.newPage();
  try {
    await prepare?.(p);
    let t = Date.now();
    await openMap(p);
    const open = Date.now() - t;
    const cdp = await c.newCDPSession(p);
    await cdp.send('Profiler.enable');
    await cdp.send('Profiler.start');
    t = Date.now();
    for (let i = 0; i < 12; i++) {
      await p.evaluate((n) => __test.showEarthquake(n), i * 4);
      await settle(p);
      await steps(p, 60, 0.2);
    }
    console.log(name, 'open', open, 'loop', Date.now() - t);
    const { profile } = await cdp.send('Profiler.stop');
    const m = new Map(profile.nodes.map((n) => [n.id, n.callFrame])), self = {};
    profile.samples.forEach((id, i) => { const f = m.get(id), k = `${f.functionName}:${f.lineNumber}:${f.columnNumber}`; self[k] = (self[k] || 0) + profile.timeDeltas[i] / 1000; });
    console.log(Object.entries(self).sort((x, y) => y[1] - x[1]).slice(0, 8).map(([k, v]) => `   ${Math.round(v)}ms ${k}`).join('\n'));
  } catch (error) { console.log(name, String(error).slice(0, 300)); }
  await c.close();
}
await b.close();
s.close();
