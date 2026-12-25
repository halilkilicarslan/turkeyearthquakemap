// The measured ground movement of February 2023: moves the ground (see map.js), draws arrows along its way and the fault.
import * as THREE from 'three';
import { latToZ, lonToX, xToLon, zToLat } from '../geo.js';
import {
  AREA,
  EXAGGERATION,
  SMALLEST,
  coverage,
  decodeCells,
  drawnMovementAt,
  movementAt,
  shownShare,
} from '../displacement.js';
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

/** The line along which the ground broke. aD: its own movement in metres, aN: to its side, aY: -1 and 1. */
export const faultTrace = new THREE.Mesh(
  new THREE.BufferGeometry(),
  new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    side: THREE.DoubleSide,
    vertexShader: `attribute vec2 aD,aN;attribute float aY;uniform float uMove,uW;varying float vY;
      void main(){vY=aY;vec3 p=position;p.xz+=vec2(aD.x,-aD.y)*uMove+aN*aY*uW*.42;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
    fragmentShader: `uniform float uMoveShown;varying float vY;void main(){float y=abs(vY),core=1.-smoothstep(.3,.5,y);
      gl_FragColor=vec4(mix(vec3(.10,.03,.01),vec3(1.,.50,.17),core),max(core,(1.-smoothstep(.45,1.,y))*.6)*uMoveShown);}`,
  }),
);

faultTrace.frustumCulled = false;

faultTrace.renderOrder = 6;

faultTrace.visible = false;

scene.add(faultTrace, arrows);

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

const TRACE_STEP = 0.01; // degrees

/** The fault itself moves by the mean of its two sides. Without that it would leave the edge of the coloured ground. */
function buildTrace(lines) {
  const positions = [],
    movements = [],
    sides = [],
    acrosses = [],
    indices = [];
  for (const line of lines) {
    const points = line.slice(0, 1);
    for (let i = 1; i < line.length; i++) {
      const [fromLon, fromLat] = line[i - 1],
        [lon, lat] = line[i],
        parts = Math.ceil(Math.hypot(lon - fromLon, lat - fromLat) / TRACE_STEP);
      for (let j = 1; j <= parts; j++)
        points.push([fromLon + ((lon - fromLon) * j) / parts, fromLat + ((lat - fromLat) * j) / parts]);
    }
    const normals = points.map((_, i) => {
      const [fromLon, fromLat] = points[Math.max(0, i - 2)],
        [lon, lat] = points[Math.min(points.length - 1, i + 2)],
        x = lonToX(lon) - lonToX(fromLon),
        z = latToZ(lat) - latToZ(fromLat),
        length = Math.hypot(x, z) || 1;
      return [-z / length, x / length];
    });
    const own = points.map(([lon, lat], i) => {
      const [x, z] = normals[i],
        sum = [0, 0];
      for (const side of [-1.5, 1.5]) {
        const movement = drawnMovementAt(cells, lon + (x * side) / 100, lat - (z * side) / 100),
          share = shownShare(movement.distance) / 2;
        sum[0] += movement.east * share;
        sum[1] += movement.north * share;
      }
      return sum;
    });
    const first = positions.length / 3;
    points.forEach(([lon, lat], i) => {
      const near = own.slice(Math.max(0, i - 4), i + 5),
        mean = [0, 1].map((axis) => near.reduce((sum, movement) => sum + movement[axis], 0) / near.length);
      for (const side of [-1, 1]) {
        positions.push(lonToX(lon), groundY(lon, lat) + 0.01, latToZ(lat));
        movements.push(...mean);
        acrosses.push(...normals[i]);
        sides.push(side);
      }
      if (i) indices.push(...[-2, -1, 0, -1, 1, 0].map((corner) => first + i * 2 + corner));
    });
  }
  const { geometry } = faultTrace;
  geometry.setAttribute('position', floatAttribute(positions, 3));
  geometry.setAttribute('aD', floatAttribute(movements, 2));
  geometry.setAttribute('aN', floatAttribute(acrosses, 2));
  geometry.setAttribute('aY', floatAttribute(sides, 1));
  geometry.setIndex(indices);
}

async function load() {
  const [image, trace] = await Promise.all([
      loadFile('displacement-2023.png', 'image/png', 0),
      loadFile('fault-trace-2023.json', 'text/plain', 0),
    ]),
    { width, height } = image,
    context = new OffscreenCanvas(width, height).getContext('2d', { willReadFrequently: true });
  context.drawImage(image, 0, 0);
  image.close();
  cells = decodeCells(context.getImageData(0, 0, width, height).data);
  // Half precision, because not every phone can smooth full precision.
  const drawn = cells.slice();
  coverage(cells).forEach((value, i) => (drawn[i * 4 + 3] = value));
  const texture = new THREE.DataTexture(
    Uint16Array.from(drawn, THREE.DataUtils.toHalfFloat),
    width,
    height,
    THREE.RGBAFormat,
    THREE.HalfFloatType,
  );
  texture.minFilter = texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  uniforms.uMovement.value = texture;
  buildArrows();
  buildTrace(JSON.parse(trace));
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
  const movement = drawnMovementAt(cells, lon, lat),
    scale = uniforms.uMove.value * shownShare(movement.distance);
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
