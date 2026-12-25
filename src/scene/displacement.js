// The measured ground movement of February 2023: moves the ground (see map.js) and draws an arrow along its way.
import * as THREE from 'three';
import { latToZ, lonToX, xToLon, zToLat } from '../geo.js';
import { AREA, EXAGGERATION, SMALLEST, decodeCells, movementAt, shownShare } from '../displacement.js';
import { loadFile } from '../data.js';
import { groundY } from './height.js';
import { floatAttribute, scene, uniforms } from './scene.js';

/** Units of the scene per metre at full movement. One unit is 100 km. */
const UNITS = EXAGGERATION / 1e5;

const ARROW_STEP = 0.16; // degrees

let cells = null;

let request = null;

export const arrows = new THREE.Mesh(
  new THREE.BufferGeometry(),
  new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    side: THREE.DoubleSide,
    // aD: movement to the east and north in metres. aV: 0 at the tail to 1 at the tip, side, 1 for the head.
    vertexShader: `attribute vec2 aD;attribute vec3 aV;uniform float uMove,uW;
      void main(){vec2 d=vec2(aD.x,-aD.y)*uMove;float l=length(d),head=min(l*.55,uW*1.5);
      vec2 f=normalize(vec2(aD.x,-aD.y)),s=vec2(-f.y,f.x);
      float along=aV.z>.5?l-head*(1.-aV.x):(l-head*.9)*aV.x,wide=aV.z>.5?head*.42*(1.-aV.x):min(uW*.13,l*.08);
      vec3 p=position;p.xz+=f*along+s*aV.y*wide;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
    fragmentShader: `uniform float uMoveShown;void main(){gl_FragColor=vec4(1.,1.,1.,.92*uMoveShown);}`,
  }),
);

arrows.frustumCulled = false;

arrows.renderOrder = 7;

arrows.visible = false;

scene.add(arrows);

// Tail and tip of the shaft, then the head.
const SHAPE = [
  [0, -1, 0],
  [0, 1, 0],
  [1, -1, 0],
  [1, 1, 0],
  [0, -1, 1],
  [0, 1, 1],
  [1, 0, 1],
];

function buildArrows() {
  const positions = [],
    movements = [],
    shapes = [],
    indices = [];
  for (let lat = AREA.south + ARROW_STEP / 2; lat < AREA.north; lat += ARROW_STEP * 0.78)
    for (let lon = AREA.west + ARROW_STEP / 2; lon < AREA.east; lon += ARROW_STEP) {
      const movement = movementAt(cells, lon, lat);
      if (!movement || movement.distance < SMALLEST) continue;
      const first = positions.length / 3;
      for (const corner of SHAPE) {
        positions.push(lonToX(lon), groundY(lon, lat) + 0.012, latToZ(lat));
        movements.push(movement.east, movement.north);
        shapes.push(...corner);
      }
      indices.push(...[0, 1, 2, 1, 3, 2, 4, 5, 6].map((corner) => first + corner));
    }
  const { geometry } = arrows;
  geometry.setAttribute('position', floatAttribute(positions, 3));
  geometry.setAttribute('aD', floatAttribute(movements, 2));
  geometry.setAttribute('aV', floatAttribute(shapes, 3));
  geometry.setIndex(indices);
}

async function load() {
  const image = await loadFile('displacement-2023.png', 'image/png', 0),
    { width, height } = image,
    context = new OffscreenCanvas(width, height).getContext('2d', { willReadFrequently: true });
  context.drawImage(image, 0, 0);
  image.close();
  cells = decodeCells(context.getImageData(0, 0, width, height).data);
  // Half precision, because not every phone can smooth full precision.
  const texture = new THREE.DataTexture(
    Uint16Array.from(cells, THREE.DataUtils.toHalfFloat),
    width,
    height,
    THREE.RGBAFormat,
    THREE.HalfFloatType,
  );
  texture.minFilter = texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  uniforms.uMovement.value = texture;
  buildArrows();
}

/** Loads the measurements once. A failed download can be tried again. */
export const loadDisplacement = () =>
  (request ??= load().catch((error) => {
    request = null;
    throw error;
  }));

export const measuredAt = (lon, lat) => cells && movementAt(cells, lon, lat);

/** progress: 0 before the earthquakes, 1 after them. */
export function setDisplacement(progress) {
  uniforms.uMove.value = UNITS * progress;
}

/** Where a point of the ground is drawn right now: x and z in the scene. */
function shiftedPoint(lon, lat) {
  const movement = measuredAt(lon, lat),
    scale = movement ? uniforms.uMove.value * shownShare(movement.distance) : 0;
  return scale
    ? [lonToX(lon) + movement.east * scale, latToZ(lat) - movement.north * scale]
    : [lonToX(lon), latToZ(lat)];
}

export function placeOnShiftedGround(position, lon, lat) {
  const [x, z] = shiftedPoint(lon, lat);
  position.set(x, groundY(lon, lat) + 0.02, z);
}

/** The point of the ground that is drawn at x and z: longitude and latitude before the earthquakes. */
export function groundPointAt(x, z) {
  let best = [xToLon(x), zToLat(z)],
    smallest = Infinity;
  // Next to the fault two sides are close together, so the search starts from several places.
  for (const startX of [0, -0.06, 0.06])
    for (const startZ of [0, -0.06, 0.06]) {
      let fromX = x + startX,
        fromZ = z + startZ;
      for (let i = 0; i < 12; i++) {
        const lon = xToLon(fromX),
          lat = zToLat(fromZ),
          [atX, atZ] = shiftedPoint(lon, lat),
          error = Math.hypot(atX - x, atZ - z);
        if (error < smallest - 1e-4) {
          smallest = error;
          best = [lon, lat];
        }
        fromX += x - atX;
        fromZ += z - atZ;
      }
    }
  return best;
}
