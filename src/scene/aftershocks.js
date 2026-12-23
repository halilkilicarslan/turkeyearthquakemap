// Aftershocks: first 30 days, within 70 km of the rupture.
import * as THREE from 'three';
import { clamp } from '../utils.js';
import { latToZ, lonToX, nearestPoint } from '../geo.js';
import { EARTHQUAKES } from '../content/earthquakes.js';
import { groundY } from './height.js';
import { floatAttribute, scene, uniforms } from './scene.js';
import { DOT_FRAGMENT, catalogDays, catalogMagnitudes, catalogRows, catalogSize } from './catalog.js';

for (const quake of EARTHQUAKES) {
  if (!quake.catalogDate) continue;
  const firstDay = Date.parse(quake.catalogDate + 'T00:00Z') / 864e5,
    ruptureLine = (
      quake.isFollowUp ? [...EARTHQUAKES[EARTHQUAKES.indexOf(quake) - 1].ruptures, ...quake.ruptures] : quake.ruptures
    ).flatMap((rupture) => rupture.points.filter((_, i) => i % 6 === 0)),
    positions = [],
    attributes = [];
  for (let i = 0; i < catalogSize; i++) {
    const day = catalogDays[i] - firstDay;
    if (day < 0 || day >= 30 || catalogMagnitudes[i] >= Math.min(7.1, quake.magnitude - 0.15)) continue;
    const point = [+catalogRows[i][0], +catalogRows[i][1]];
    if (nearestPoint(ruptureLine, point)[1] > 70) continue;
    positions.push(lonToX(point[0]), groundY(...point) + 0.03, latToZ(point[1]));
    attributes.push(day + Math.random(), catalogMagnitudes[i]);
  }
  if (!positions.length) continue;
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', floatAttribute(positions, 3));
  geometry.setAttribute('aA', floatAttribute(attributes, 2));
  quake.aftershockDays = attributes.filter((_, i) => !(i % 2)).sort((a, b) => a - b);
  quake.aftershocks = new THREE.Points(
    geometry,
    new THREE.ShaderMaterial({
      uniforms: {
        ...uniforms,
        uDay: { value: 0 },
        uDensity: { value: clamp(((ruptureLine.length * 14) / Math.max(1, attributes.length / 2)) ** 0.5, 0.3, 1) },
      },
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `attribute vec2 aA;uniform float uDay,uB,uDensity,uBy;varying vec3 vC;varying float vA;void main(){float y=uDay-aA.x,f=y<0.?0.:exp(-y*.9);vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=y<0.?vec4(9.,9.,9.,1.):projectionMatrix*p;gl_PointSize=clamp(pow(aA.y-2.,1.5)*.012*(1.+1.6*f)*uDensity*uBy*uB/-p.z,2.,46.);vC=mix(vec3(1.,.45,.16),vec3(1.,.9,.7),f);vA=(.42+.6*f)*mix(.12,1.,uDensity);}`,
      fragmentShader: DOT_FRAGMENT,
    }),
  );
  quake.aftershocks.renderOrder = 6;
  quake.aftershocks.frustumCulled = false;
  quake.aftershocks.visible = false;
  scene.add(quake.aftershocks);
}
