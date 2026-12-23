// Province and district card.
import { $, clamp, escapeHtml, formatNumber } from '../utils.js';
import { LAT_SCALE, LON_SCALE } from '../geo.js';
import { state } from '../state.js';
import { districts, districtsReady, provinces } from '../data.js';
import { patchAt } from '../scene/height.js';
import { loadPatch } from '../scene/patches.js';
import { outlinePlace } from '../scene/borders.js';
import { flyTo } from '../camera.js';
import { setBreadcrumb, setPlayButton } from '../ui/panel.js';
import { resetView } from './reset.js';

export function showPlace(o, ucur = true) {
  const ilce = !!o.i;
  resetView();
  state.mode = 'place';
  state.place = o;
  const il = ilce ? provinces.find((q) => q.a === o.i) : o;
  setBreadcrumb(...(ilce ? [[il.a, () => showPlace(il)], [o.a]] : [[o.a]]));
  outlinePlace(o, il.a);
  const mx = Math.max(1, ...o.b),
    cb = (a, v) =>
      `<div><span>${a}<b>${formatNumber(v, 2)} g</b></span><u><i style="width:${clamp(v / 0.8) * 100}%"></i></u></div>`;
  $('kart').innerHTML =
    `<h2>${escapeHtml(o.a)}</h2><div class="pu"><strong>${formatNumber(o.g, 2)} g</strong><span>beklenen yer ivmesi,<br>${ilce ? '973 ilçe' : '81 il'} içinde ${o.s}. sırada</span></div>` +
    (ilce
      ? `<div class="lis" style="margin-top:14px"><div><span>En yakın fay</span><b>${o.f < 1 ? 'içinden geçiyor' : o.f + ' km'}</b></div></div>`
      : '<div id="ilc"></div>') +
    `<h3>Yer ivmesi</h3><div class="bina" style="margin-top:4px">${cb('Ortalama', o.g)}${cb('En yüksek yeri', o.x)}</div>` +
    `<h3>1990'dan beri 4 ve üzeri ${formatNumber(o.n)} deprem</h3><div class="sut">${o.b.map((n, i) => `<div><b>${n}</b><i style="height:${Math.max(1, (n / mx) * 30)}px"></i><em>${1990 + i * 5}</em></div>`).join('')}</div>` +
    (o.e
      ? `<p class="s" style="font-size:13px">En büyüğü M ${formatNumber(o.e[0], 1)}, ${o.e[1].split('-').reverse().join('.')}. Sayım 30 km çevreyi de kapsar.</p>`
      : '');
  $('kart').hidden = false;
  $('kart').scrollTop = 0;
  setPlayButton('');
  if (!ilce)
    districtsReady.then(() => {
      const y = $('ilc');
      if (state.place !== o || !y) return;
      const l = districts
        .filter((c) => c.i === o.a)
        .sort((a, b) => b.g - a.g)
        .slice(0, 5);
      y.innerHTML = `<h3>Tehlikesi en yüksek ilçeler</h3><div class="lis">${l.map((c) => `<button data-ilce="${districts.indexOf(c)}"><span>${escapeHtml(c.a)}</span><b>${formatNumber(c.g, 2)}</b></button>`).join('')}</div>`;
    });
  if (ucur) {
    let a = 1e9,
      b = -1e9,
      c = 1e9,
      d = -1e9;
    for (const r of o.p)
      for (let i = 0; i < r.length; i += 2) {
        a = Math.min(a, r[i]);
        b = Math.max(b, r[i]);
        c = Math.min(c, r[i + 1]);
        d = Math.max(d, r[i + 1]);
      }
    const uz = clamp(
      Math.max((b - a) * LON_SCALE, (d - c) * LAT_SCALE * 1.5) * 2.1,
      patchAt((a + b) / 2, (c + d) / 2) ? 0.6 : 1.7,
      8,
    );
    flyTo((a + b) / 2 - (state.width > 1000 ? uz * 0.11 : 0), (c + d) / 2 - 0.05, uz, 0.8, 0.12, 2.2);
    const ym = patchAt(...o.c);
    if (ym && uz < 3.4) loadPatch(ym).catch(() => {});
  }
}
