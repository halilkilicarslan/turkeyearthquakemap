// Province borders and the outline of the selected place.
import * as THREE from 'three';
import { densify, latToZ, lonToX } from '../geo.js';
import { districts, provinces } from '../data.js';
import { groundY } from './height.js';
import { floatAttribute, scene, uniforms } from './scene.js';
import { patchListeners, settleOnGround, settledGeometries } from './patches.js';
import { createRibbon } from './ruptures.js';

{
  const vertices = [];
  for (const province of provinces)
    for (const ring of province.outline)
      for (let i = 2; i < ring.length; i += 2)
        vertices.push(
          lonToX(ring[i - 2]),
          groundY(ring[i - 2], ring[i - 1]) + 0.014,
          latToZ(ring[i - 1]),
          lonToX(ring[i]),
          groundY(ring[i], ring[i + 1]) + 0.014,
          latToZ(ring[i + 1]),
        );
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', floatAttribute(vertices, 3));
  settledGeometries.push([geometry, 0.001]);
  const lines = new THREE.LineSegments(
    geometry,
    new THREE.ShaderMaterial({
      uniforms: uniforms,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      vertexShader: `void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `uniform float uU,uCloseness,uFade;void main(){gl_FragColor=vec4(1.,1.,1.,(.07+.30*smoothstep(0.,.35,uCloseness))*(1.-uU*.7)*uFade);}`,
    }),
  );
  lines.renderOrder = 3;
  scene.add(lines);
}

const outlineGroup = new THREE.Group();

scene.add(outlineGroup);

patchListeners.push((changed) => {
  for (const { geometry } of outlineGroup.children) settleOnGround(geometry, 0.002, changed);
});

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

export function outlinePlace(place, provinceName) {
  for (const mesh of [...outlineGroup.children]) {
    outlineGroup.remove(mesh);
    mesh.geometry.dispose();
  }
  if (!place) return;
  const toPoints = (ring) => {
    const points = [];
    for (let i = 0; i < ring.length; i += 2) points.push([ring[i], ring[i + 1]]);
    return points;
  };
  for (const ring of place.outline) {
    const mesh = new THREE.Mesh(createRibbon(densify(toPoints(ring))), outlineMaterial);
    mesh.renderOrder = 6;
    mesh.frustumCulled = false;
    outlineGroup.add(mesh);
  }
  if (provinceName) {
    const vertices = [];
    for (const district of districts)
      if (district.province === provinceName)
        for (const ring of district.outline)
          for (let i = 2; i < ring.length; i += 2)
            vertices.push(
              lonToX(ring[i - 2]),
              groundY(ring[i - 2], ring[i - 1]) + 0.015,
              latToZ(ring[i - 1]),
              lonToX(ring[i]),
              groundY(ring[i], ring[i + 1]) + 0.015,
              latToZ(ring[i + 1]),
            );
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', floatAttribute(vertices, 3));
    const lines = new THREE.LineSegments(geometry, innerLineMaterial);
    lines.renderOrder = 4;
    outlineGroup.add(lines);
  }
}
