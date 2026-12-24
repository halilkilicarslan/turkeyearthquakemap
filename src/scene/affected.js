// Film: outlines of the provinces the narrator talks about, most of them hit by an earthquake.
import * as THREE from 'three';
import { clamp, smoothstep } from '../utils.js';
import { densify } from '../geo.js';
import { provinces } from '../data.js';
import { FILM_PROVINCES } from '../content/film.js';
import { floatAttribute, scene, uniforms } from './scene.js';
import { PATCHES } from './height.js';
import { patchListeners, settleOnGround } from './patches.js';
import { createRibbon } from './ruptures.js';

const DRAWING_TIME = 1.6;

const STAGGER = 0.22;

/** hit: an earthquake struck here, home: people live here */
const COLORS = { hit: new THREE.Color(1, 0.84, 0.62), home: new THREE.Color(0.62, 0.89, 0.96) };

const VERTEX = `attribute vec2 aN;attribute float aY,aS;uniform float uW;varying float vY,vS;void main(){vY=aY;vS=aS;vec3 p=position;p.xz+=aN*aY*uW*.62;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`;

const FRAGMENT = `uniform float uDrawn,uOpacity;uniform vec3 uColor;varying float vY,vS;void main(){if(vS>uDrawn)discard;float y=abs(vY),tip=uDrawn<1.?exp(-(uDrawn-vS)*26.):0.;gl_FragColor=vec4(mix(uColor,vec3(1.),tip),((1.-smoothstep(.13,.3,y))*.92+exp(-y*y*6.)*(.24+.5*tip))*uOpacity);}`;

const group = new THREE.Group();

group.visible = false;

scene.add(group);

/** One entry per province and scene, with the moment its line begins and ends. */
let outlines = null;

function createOutlines() {
  const shapes = new Map();
  const shapeOf = (name) => {
    if (!shapes.has(name))
      shapes.set(
        name,
        provinces
          .find((province) => province.name === name)
          .outline.map((ring) => {
            const points = [];
            for (let i = 0; i < ring.length; i += 2) points.push([ring[i], ring[i + 1]]);
            const line = densify(points),
              geometry = createRibbon(line);
            geometry.setAttribute(
              'aS',
              floatAttribute(
                line.flatMap((_, i) => [i / (line.length - 1), i / (line.length - 1)]),
                1,
              ),
            );
            settleOnGround(
              geometry,
              0.002,
              PATCHES.filter((patch) => patch.heights),
            );
            return geometry;
          }),
      );
    return shapes.get(name);
  };
  outlines = FILM_PROVINCES.flatMap(([names, starts, end, style]) =>
    names.map((name, i) => {
      const material = new THREE.ShaderMaterial({
          uniforms: {
            ...uniforms,
            uDrawn: { value: 0 },
            uOpacity: { value: 0 },
            uColor: { value: COLORS[style ?? 'hit'] },
          },
          transparent: true,
          depthTest: false,
          depthWrite: false,
          side: THREE.DoubleSide,
          vertexShader: VERTEX,
          fragmentShader: FRAGMENT,
        }),
        meshes = shapeOf(name).map((geometry) => {
          const mesh = new THREE.Mesh(geometry, material);
          mesh.renderOrder = 4;
          mesh.frustumCulled = false;
          group.add(mesh);
          return mesh;
        });
      return { name, start: Array.isArray(starts) ? starts[i] : starts + i * STAGGER, end, material, meshes };
    }),
  );
  patchListeners.push((changed) => {
    for (const geometries of shapes.values())
      for (const geometry of geometries) settleOnGround(geometry, 0.002, changed);
  });
}

export const prepareAffected = () => {
  if (!outlines) createOutlines();
};

export function updateAffected(time) {
  if (!outlines) return;
  group.visible = true;
  for (const { start, end, material, meshes } of outlines) {
    const opacity = clamp((time - start) / 0.3) * clamp((end - time) / 0.7);
    for (const mesh of meshes) mesh.visible = opacity > 0;
    material.uniforms.uOpacity.value = opacity;
    material.uniforms.uDrawn.value = smoothstep(clamp((time - start) / DRAWING_TIME));
  }
}

export const hideAffected = () => (group.visible = false);

/** For the tests: the provinces that are outlined right now. */
export const affectedNow = () =>
  group.visible ? outlines.filter(({ meshes }) => meshes[0].visible).map(({ name }) => name) : [];
