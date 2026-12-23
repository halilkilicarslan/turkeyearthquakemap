// Dust that rises while a rupture grows.
import * as THREE from 'three';
import { isPhone } from '../utils.js';
import { RUPTURE_SPEED, latToZ, lonToX } from '../geo.js';
import { EARTHQUAKES } from '../content/earthquakes.js';
import { groundY } from './height.js';
import { floatAttribute, scene, uniforms } from './scene.js';

for (const d of EARTHQUAKES) {
  const P = [],
    A = [];
  for (const g of d.g) {
    const n = Math.round(g.p.length * (isPhone ? 3 : 9) * (d.kor ? 0.3 : 1));
    for (let i = 0; i < n; i++) {
      const j = Math.floor(Math.random() * g.p.length),
        a = g.p[j];
      P.push(lonToX(a[0]), groundY(...a) + 0.02, latToZ(a[1]));
      A.push(g.of + Math.abs(g.S[j]) / RUPTURE_SPEED, Math.random(), Math.random(), Math.random());
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', floatAttribute(P, 3));
  g.setAttribute('aA', floatAttribute(A, 4));
  d.toz = new THREE.Points(
    g,
    new THREE.ShaderMaterial({
      uniforms: { ...uniforms, uE: { value: -1 } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `attribute vec4 aA;uniform float uE,uB,uW;varying float vA,vI;void main(){float y=uE-aA.x,o=14.+aA.y*34.;vec3 p=position;float k=1.-exp(-max(y,0.)*.07),b=uW*1.6;p.y+=k*b*(1.+aA.z*5.);p.x+=(aA.w-.5)*k*b*7.;p.z+=(aA.z-.5)*k*b*7.;vec4 q=modelViewMatrix*vec4(p,1.);gl_Position=y<=0.||y>o?vec4(9.,9.,9.,1.):projectionMatrix*q;gl_PointSize=clamp(uW*(.35+aA.y*.8)*(1.+k*2.)*uB/-q.z,1.5,60.);vI=exp(-y*.13);vA=(1.-y/o)*(.07+.34*vI);}`,
      fragmentShader: `varying float vA,vI;void main(){float r=length(gl_PointCoord-.5)*2.;if(r>1.)discard;gl_FragColor=vec4(mix(vec3(.75,.42,.22),vec3(1.,.78,.42),vI),vA*pow(1.-r,1.8));}`,
    }),
  );
  d.toz.frustumCulled = false;
  d.toz.renderOrder = 6;
  d.toz.visible = false;
  scene.add(d.toz);
}
