// Opening of the film: the three plates around Anatolia light up on the map.
import * as THREE from 'three';
import { clamp, smoothstep } from '../utils.js';
import { BOUNDS, LAT_SCALE, LON_SCALE, latToZ, lonToX } from '../geo.js';
import { FILM_MARKS, OPENING_PLATES } from '../content/film.js';
import { scene, uniforms } from './scene.js';

const SIZE = [9.5, 4.6];

const geometry = new THREE.PlaneGeometry(...SIZE).rotateX(-Math.PI / 2);

const edges = [lonToX(BOUNDS.west), lonToX(BOUNDS.east), latToZ(BOUNDS.north), latToZ(BOUNDS.south)];

/** opacity and position change with the film, the labels follow them. */
export const plates = OPENING_PLATES.map(([name, lon, lat, start, end, [east, north], color]) => {
  const drift = new THREE.Vector3(east * LON_SCALE, 0, -north * LAT_SCALE),
    material = new THREE.ShaderMaterial({
      uniforms: {
        uZ: uniforms.uZ,
        uK: { value: 0 },
        uMoving: { value: 0 },
        uColor: { value: new THREE.Color(color) },
        uDirection: { value: new THREE.Vector2(drift.x, drift.z).normalize() },
        uEdges: { value: new THREE.Vector4(...edges) },
      },
      transparent: true,
      depthTest: false,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `varying vec2 vU,vP;void main(){vU=uv*2.-1.;vec4 p=modelMatrix*vec4(position,1.);vP=p.xz;gl_Position=projectionMatrix*viewMatrix*p;}`,
      fragmentShader: `uniform float uZ,uK,uMoving;uniform vec3 uColor;uniform vec2 uDirection;uniform vec4 uEdges;varying vec2 vU,vP;
 void main(){float glow=pow(max(0.,1.-length(vU)),1.6);
 /* soft bands run in the direction of the movement */
 glow*=1.+uMoving*.55*sin(dot(vP,uDirection)*7.-uZ*2.6);
 vec2 edge=smoothstep(vec2(0.),vec2(1.),min(vP-uEdges.xz,uEdges.yw-vP));
 gl_FragColor=vec4(uColor*glow*edge.x*edge.y*uK*.5,1.);}`,
    }),
    mesh = new THREE.Mesh(geometry, material),
    home = new THREE.Vector3(lonToX(lon), 0.05, latToZ(lat));
  mesh.renderOrder = 4;
  mesh.visible = false;
  scene.add(mesh);
  return { name, start, end, drift, home, mesh, position: mesh.position, opacity: 0 };
});

export function updatePlates(time) {
  const moved = smoothstep(clamp((time - FILM_MARKS.platesMove) / 2.4));
  for (const plate of plates) {
    plate.opacity = smoothstep(clamp((time - plate.start) / 0.9)) * clamp(plate.end + 0.9 - time);
    plate.position.copy(plate.home).addScaledVector(plate.drift, moved);
    plate.mesh.visible = plate.opacity > 0;
    plate.mesh.material.uniforms.uK.value = plate.opacity;
    plate.mesh.material.uniforms.uMoving.value = moved;
  }
}

export function hidePlates() {
  for (const plate of plates) plate.mesh.visible = false;
}
