// Province borders and the outline of the selected place.
import * as THREE from 'three';
import { densify, latToZ, lonToX } from '../geo.js';
import { districts, provinces } from '../data.js';
import { groundY } from './height.js';
import { floatAttribute, scene, uniforms } from './scene.js';
import { settledGeometries } from './patches.js';
import { createRibbon } from './ruptures.js';

{
  const v = [];
  for (const o of provinces)
    for (const r of o.p)
      for (let i = 2; i < r.length; i += 2)
        v.push(
          lonToX(r[i - 2]),
          groundY(r[i - 2], r[i - 1]) + 0.014,
          latToZ(r[i - 1]),
          lonToX(r[i]),
          groundY(r[i], r[i + 1]) + 0.014,
          latToZ(r[i + 1]),
        );
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', floatAttribute(v, 3));
  settledGeometries.push([g, 0.001]);
  const l = new THREE.LineSegments(
    g,
    new THREE.ShaderMaterial({
      uniforms: uniforms,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      vertexShader: `void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `uniform float uU,uYak,uAc;void main(){gl_FragColor=vec4(1.,1.,1.,(.07+.30*smoothstep(0.,.35,uYak))*(1.-uU*.7)*uAc);}`,
    }),
  );
  l.renderOrder = 3;
  scene.add(l);
}

const outlineGroup = new THREE.Group();

scene.add(outlineGroup);

const outlineMaterial = new THREE.ShaderMaterial({
  uniforms: uniforms,
  transparent: true,
  depthTest: false,
  depthWrite: false,
  side: THREE.DoubleSide,
  vertexShader: `attribute vec2 aN;attribute float aY;uniform float uW;varying float vY;void main(){vY=aY;vec3 p=position;p.xz+=aN*aY*uW*.62;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
  fragmentShader: `varying float vY;void main(){float y=abs(vY);gl_FragColor=vec4(.62,.89,.96,(1.-smoothstep(.16,.32,y))*.95+exp(-y*y*6.)*.22);}`,
});

const innerLineMaterial = new THREE.LineBasicMaterial({
  color: 0xffffff,
  transparent: true,
  opacity: 0.22,
  depthTest: false,
});

export function outlinePlace(o, alt) {
  for (const c of [...outlineGroup.children]) {
    outlineGroup.remove(c);
    c.geometry.dispose();
  }
  if (!o) return;
  const ik = (r) => {
    const p = [];
    for (let i = 0; i < r.length; i += 2) p.push([r[i], r[i + 1]]);
    return p;
  };
  for (const r of o.p) {
    const m = new THREE.Mesh(createRibbon(densify(ik(r))), outlineMaterial);
    m.renderOrder = 6;
    m.frustumCulled = false;
    outlineGroup.add(m);
  }
  if (alt) {
    const v = [];
    for (const c of districts)
      if (c.i === alt)
        for (const r of c.p)
          for (let i = 2; i < r.length; i += 2)
            v.push(
              lonToX(r[i - 2]),
              groundY(r[i - 2], r[i - 1]) + 0.015,
              latToZ(r[i - 1]),
              lonToX(r[i]),
              groundY(r[i], r[i + 1]) + 0.015,
              latToZ(r[i + 1]),
            );
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', floatAttribute(v, 3));
    const l = new THREE.LineSegments(g, innerLineMaterial);
    l.renderOrder = 4;
    outlineGroup.add(l);
  }
}
