// Casualty lights. One light stands for ten lives.
import * as THREE from 'three';
import { latToZ, lonToX } from '../geo.js';
import { EARTHQUAKES } from '../content/earthquakes.js';
import { groundY } from './height.js';
import { floatAttribute, scene, uniforms } from './scene.js';

for (const d of EARTHQUAKES) {
  if (!d.k_) continue;
  const P = [],
    R = [],
    O = [];
  d.kume = [];
  for (const [ad, b, e, n] of d.k_.i) {
    const u = n / 22000,
      r = 0.035 + 0.27 * u ** 0.5,
      h = 0.1 + 0.95 * u ** 0.62,
      s = Math.max(1, Math.round(n / 10)),
      y = groundY(b, e) + 0.03;
    d.kume.push({ ad, n, y, h, v: new THREE.Vector3(lonToX(b), y + h * 0.96, latToZ(e)) });
    for (let i = 0; i < s; i++) {
      const q = Math.random() ** 1.5,
        a = Math.random() * 6.283,
        c = r * Math.sqrt(Math.random()) * (0.42 + 0.58 * Math.sin(Math.PI * (0.18 + 0.82 * q)));
      P.push(lonToX(b) + Math.cos(a) * c, y, latToZ(e) + Math.sin(a) * c);
      O.push(Math.cos(a) * c, Math.sin(a) * c);
      R.push(i / s, q * h, Math.random());
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', floatAttribute(P, 3));
  g.setAttribute('aR', floatAttribute(R, 3));
  g.setAttribute('aO', floatAttribute(O, 2));
  d.isik = new THREE.Points(
    g,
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
  d.isik.frustumCulled = false;
  d.isik.renderOrder = 7;
  d.isik.visible = false;
  scene.add(d.isik);
}
