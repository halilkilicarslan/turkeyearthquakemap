// High-resolution terrain patches.
import * as THREE from 'three';
import { isPhone } from '../utils.js';
import { BOUNDS, HEIGHT_SCALE, latToZ, lonToX, xToLon, zToLat } from '../geo.js';
import { loadFile } from '../data.js';
import { PATCHES, groundY, patchHeight } from './height.js';
import { createTexture, scene, uniforms } from './scene.js';
import { mapMaterial } from './map.js';

export const settleOnGround = (g, ofs, kutu) => {
  const p = g.attributes.position;
  let v = 0;
  for (let i = 0; i < p.count; i++) {
    const b = xToLon(p.getX(i)),
      e = zToLat(p.getZ(i));
    if (
      kutu.some((q) => b >= q.b[0] && b <= q.b[1] && e >= q.b[2] && e <= q.b[3]) &&
      (!g.userData.perde || i % 2 === 0)
    ) {
      p.setY(i, groundY(b, e) + ofs);
      v = 1;
    }
  }
  if (v) p.needsUpdate = true;
};

export const patchListeners = [];

export const settledGeometries = [];

export const patchGroups = {};

export const groupOrder = [];

function buildPatch(q, hb, rb) {
  const [w, h] = q.n,
    c = new OffscreenCanvas(w + 1, h + 1),
    x = c.getContext('2d', { willReadFrequently: true });
  x.drawImage(hb, 0, 0);
  const d = x.getImageData(0, 0, w + 1, h + 1).data,
    H = new Float32Array((w + 1) * (h + 1));
  for (let i = 0; i < H.length; i++) H[i] = (d[i * 4] * 65536 + d[i * 4 + 1] * 256 + d[i * 4 + 2]) / 8 - 5000;
  q.H = H;
  const ad = isPhone ? 2 : 1,
    g = new THREE.PlaneGeometry(1, 1, w / ad, h / ad),
    p = g.attributes.position,
    t = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const b = q.b[0] + t.getX(i) * (q.b[1] - q.b[0]),
      e = q.b[2] + t.getY(i) * (q.b[3] - q.b[2]);
    p.setXYZ(i, lonToX(b), patchHeight(q, b, e) * HEIGHT_SCALE + 0.0003, latToZ(e));
    t.setXY(i, (b - BOUNDS.w) / 20, (BOUNDS.n - e) / 7.3);
  }
  g.computeBoundingSphere();
  g.boundingSphere.radius += 0.2;
  const m = mapMaterial.clone();
  m.defines = { YAMA: 1 };
  m.uniforms = {
    ...mapMaterial.uniforms,
    uD: { value: createTexture(rb) },
    uKut: {
      value: new THREE.Vector4(
        (q.b[0] - BOUNDS.w) / 20,
        (BOUNDS.n - q.b[3]) / 7.3,
        20 / (q.b[1] - q.b[0]),
        7.3 / (q.b[3] - q.b[2]),
      ),
    },
  };
  q.a = new THREE.Mesh(g, m);
  q.a.renderOrder = 1;
  q.m = m;
  scene.add(q.a);
}

function refreshPatches(l) {
  let n = 0;
  for (const v of uniforms.uDel.value) v.set(9, 9, 9, 9);
  for (const q of PATCHES)
    if (q.H) {
      const [a, b, c, d] = q.i;
      uniforms.uDel.value[n++].set(
        (q.b[0] + a * 0.008 - BOUNDS.w) / 20,
        (BOUNDS.n - q.b[3] + d * 0.006) / 7.3,
        (q.b[1] - b * 0.008 - BOUNDS.w) / 20,
        (BOUNDS.n - q.b[2] - c * 0.006) / 7.3,
      );
    }
  for (const [g, o] of settledGeometries) settleOnGround(g, o, l);
  for (const f of patchListeners) f(l);
}

/* Neighbouring patches of a region load together. One region stays in memory on phones, three on desktops. */
export function loadPatch(q) {
  const k = q.g,
    l = PATCHES.filter((o) => o.g === k),
    i = groupOrder.indexOf(k);
  if (i >= 0) {
    groupOrder.splice(i, 1);
    groupOrder.push(k);
  }
  if (patchGroups[k]) return patchGroups[k];
  return (patchGroups[k] = (async () => {
    const v = await Promise.all(
      l.map(async (o) => {
        let [h, r] = await Promise.all([
          loadFile(`terrain/${o.k}_height.png`, 'image/png', 0),
          loadFile(`terrain/${o.k}_color.webp`, 'image/webp', 0),
        ]);
        if (isPhone) {
          const y = await createImageBitmap(r, {
            resizeWidth: r.width >> 1,
            resizeHeight: r.height >> 1,
            resizeQuality: 'high',
          });
          r.close();
          r = y;
        }
        return [o, h, r];
      }),
    );
    while (groupOrder.length >= (isPhone ? 1 : 3)) {
      const e = groupOrder.shift(),
        el = PATCHES.filter((o) => o.g === e);
      for (const o of el) {
        scene.remove(o.a);
        o.a.geometry.dispose();
        const b = o.m.uniforms.uD.value;
        b.image.close?.();
        b.dispose();
        o.m.dispose();
        o.H = o.m = o.a = null;
      }
      patchGroups[e] = null;
      refreshPatches(el);
    }
    for (const o of v) buildPatch(...o);
    groupOrder.push(k);
    refreshPatches(l);
    return q;
  })().catch((e) => {
    patchGroups[k] = null;
    throw e;
  }));
}
