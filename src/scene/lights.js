// Casualty lights. One light stands for ten lives.
import * as THREE from 'three';
import { latToZ, lonToX } from '../geo.js';
import { EARTHQUAKES } from '../content/earthquakes.js';
import { groundY } from './height.js';
import { floatAttribute, scene, uniforms } from './scene.js';

for (const quake of EARTHQUAKES) {
  if (!quake.losses) continue;
  const positions = [],
    growth = [],
    offsets = [];
  quake.clusters = [];
  for (const [name, lon, lat, deaths] of quake.losses.provinces) {
    const share = deaths / 22000,
      radius = 0.035 + 0.27 * share ** 0.5,
      height = 0.1 + 0.95 * share ** 0.62,
      count = Math.max(1, Math.round(deaths / 10)),
      y = groundY(lon, lat) + 0.03;
    quake.clusters.push({
      name,
      deaths,
      y,
      height,
      position: new THREE.Vector3(lonToX(lon), y + height * 0.96, latToZ(lat)),
    });
    for (let i = 0; i < count; i++) {
      const level = Math.random() ** 1.5,
        angle = Math.random() * 6.283,
        spread = radius * Math.sqrt(Math.random()) * (0.42 + 0.58 * Math.sin(Math.PI * (0.18 + 0.82 * level)));
      positions.push(lonToX(lon) + Math.cos(angle) * spread, y, latToZ(lat) + Math.sin(angle) * spread);
      offsets.push(Math.cos(angle) * spread, Math.sin(angle) * spread);
      growth.push(i / count, level * height, Math.random());
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', floatAttribute(positions, 3));
  geometry.setAttribute('aR', floatAttribute(growth, 3));
  geometry.setAttribute('aO', floatAttribute(offsets, 2));
  quake.lights = new THREE.Points(
    geometry,
    new THREE.ShaderMaterial({
      uniforms: { ...uniforms, uL: { value: 0 }, uK: { value: 1 } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `attribute vec3 aR;attribute vec2 aO;uniform float uL,uZ,uB,uK,uBy;varying float vA;void main(){float g=clamp((uL-aR.x*.8)/.2,0.,1.);g=g*g*(3.-2.*g);vec3 p=position;p.xz-=aO*(1.-uBy)*.72;p.y+=(aR.y*g+sin(uZ*.5+aR.z*40.)*.012)*uBy-.028*(1.-uBy);p.x+=sin(uZ*.31+aR.z*70.)*.008;
    vec4 q=modelViewMatrix*vec4(p,1.);gl_Position=g<=0.?vec4(9.,9.,9.,1.):projectionMatrix*q;gl_PointSize=clamp(.021*uBy*uB/-q.z,1.5,15.);vA=g*uK*(.62+.38*sin(uZ*1.4+aR.z*50.));}`,
      fragmentShader: `varying float vA;void main(){float r=length(gl_PointCoord-.5)*2.;if(r>1.)discard;gl_FragColor=vec4(1.,.90,.70,(exp(-r*r*9.)+.22*(1.-r))*vA);}`,
    }),
  );
  quake.lights.frustumCulled = false;
  quake.lights.renderOrder = 7;
  quake.lights.visible = false;
  scene.add(quake.lights);
}
