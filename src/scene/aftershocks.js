// Aftershocks: first 30 days, within 70 km of the rupture.
import * as THREE from 'three';
import { clamp } from '../utils.js';
import { latToZ, lonToX, nearestPoint } from '../geo.js';
import { EARTHQUAKES } from '../content/earthquakes.js';
import { groundY } from './height.js';
import { floatAttribute, scene, uniforms } from './scene.js';
import { DOT_FRAGMENT, catalogDays, catalogMagnitudes, catalogRows, catalogSize } from './catalog.js';

for (const d of EARTHQUAKES) {
  if (!d.ta) continue;
  const g0 = Date.parse(d.ta + 'T00:00Z') / 864e5,
    yol = (d.es ? [...EARTHQUAKES[EARTHQUAKES.indexOf(d) - 1].g, ...d.g] : d.g).flatMap((g) =>
      g.p.filter((_, i) => i % 6 === 0),
    ),
    P = [],
    A = [];
  for (let i = 0; i < catalogSize; i++) {
    const g = catalogDays[i] - g0;
    if (g < 0 || g >= 30 || catalogMagnitudes[i] >= Math.min(7.1, d.mw - 0.15)) continue;
    const c = [+catalogRows[i][0], +catalogRows[i][1]];
    if (nearestPoint(yol, c)[1] > 70) continue;
    P.push(lonToX(c[0]), groundY(...c) + 0.03, latToZ(c[1]));
    A.push(g + Math.random(), catalogMagnitudes[i]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', floatAttribute(P, 3));
  g.setAttribute('aA', floatAttribute(A, 2));
  d.arS = A.length / 2;
  d.arG = A.filter((_, i) => !(i % 2)).sort((a, b) => a - b);
  d.art = new THREE.Points(
    g,
    new THREE.ShaderMaterial({
      uniforms: {
        ...uniforms,
        uGun: { value: 0 },
        uSik: { value: clamp(((yol.length * 14) / Math.max(1, A.length / 2)) ** 0.5, 0.3, 1) },
      },
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `attribute vec2 aA;uniform float uGun,uB,uSik,uBy;varying vec3 vC;varying float vA;void main(){float y=uGun-aA.x,f=y<0.?0.:exp(-y*.9);vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=y<0.?vec4(9.,9.,9.,1.):projectionMatrix*p;gl_PointSize=clamp(pow(aA.y-2.,1.5)*.012*(1.+1.6*f)*uSik*uBy*uB/-p.z,2.,46.);vC=mix(vec3(1.,.45,.16),vec3(1.,.9,.7),f);vA=(.42+.6*f)*mix(.12,1.,uSik);}`,
      fragmentShader: DOT_FRAGMENT,
    }),
  );
  d.art.renderOrder = 6;
  d.art.frustumCulled = false;
  d.art.visible = false;
  scene.add(d.art);
}
