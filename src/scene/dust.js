// Dust that rises while a rupture grows.
import * as THREE from 'three';
import { isPhone } from '../utils.js';
import { RUPTURE_SPEED, latToZ, lonToX } from '../geo.js';
import { EARTHQUAKES } from '../content/earthquakes.js';
import { groundY } from './height.js';
import { floatAttribute, scene, uniforms } from './scene.js';

for (const quake of EARTHQUAKES) {
  if (quake.pointOnly) {
    quake.dust = Object.assign(new THREE.Group(), { material: { uniforms: { uE: { value: -1 } } } });
    continue;
  }
  const positions = [],
    attributes = [];
  for (const rupture of quake.ruptures) {
    const count = Math.round(rupture.points.length * (isPhone ? 3 : 9) * (quake.blind ? 0.3 : 1));
    for (let i = 0; i < count; i++) {
      const index = Math.floor(Math.random() * rupture.points.length),
        point = rupture.points[index];
      positions.push(lonToX(point[0]), groundY(...point) + 0.02, latToZ(point[1]));
      attributes.push(
        rupture.delay + Math.abs(rupture.along[index]) / RUPTURE_SPEED,
        Math.random(),
        Math.random(),
        Math.random(),
      );
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', floatAttribute(positions, 3));
  geometry.setAttribute('aA', floatAttribute(attributes, 4));
  quake.dust = new THREE.Points(
    geometry,
    new THREE.ShaderMaterial({
      uniforms: { ...uniforms, uE: { value: -1 } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `attribute vec4 aA;uniform float uE,uB,uW;varying float vA,vI;void main(){float y=uE-aA.x,o=14.+aA.y*34.;vec3 p=position;float k=1.-exp(-max(y,0.)*.07),b=uW*1.6;p.y+=k*b*(1.+aA.z*5.);p.x+=(aA.w-.5)*k*b*7.;p.z+=(aA.z-.5)*k*b*7.;vec4 q=modelViewMatrix*vec4(p,1.);gl_Position=y<=0.||y>o?vec4(9.,9.,9.,1.):projectionMatrix*q;gl_PointSize=clamp(uW*(.35+aA.y*.8)*(1.+k*2.)*uB/-q.z,1.5,60.);vI=exp(-y*.13);vA=(1.-y/o)*(.07+.34*vI);}`,
      fragmentShader: `varying float vA,vI;void main(){float r=length(gl_PointCoord-.5)*2.;if(r>1.)discard;gl_FragColor=vec4(mix(vec3(.75,.42,.22),vec3(1.,.78,.42),vI),vA*pow(1.-r,1.8));}`,
    }),
  );
  quake.dust.frustumCulled = false;
  quake.dust.renderOrder = 6;
  quake.dust.visible = false;
  scene.add(quake.dust);
}
