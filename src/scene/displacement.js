// The measured ground movement of February 2023: moves the ground (see map.js), draws arrows along its way and the fault.
import * as THREE from 'three';
import { distanceKm, latToZ, lonToX, xToLon, zToLat } from '../geo.js';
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
import { NOISE_GLSL, floatAttribute, scene, uniforms } from './scene.js';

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

/*
 * The line along which the ground broke, drawn as a crack that glows from deep inside. This is an illustration: the
 * ground slid sideways and did not open like this. The crack is wider and brighter where the two sides moved further
 * apart.
 * aD: its own movement in metres, aN: to its side, aY: -1 and 1
 * aK: distance along the line in km, metres between the two sides, distance to the nearer end in km
 * All lengths in the shader are multiples of uW. vView: line of sight along the crack, across it and down
 */
export const faultTrace = new THREE.Mesh(
  new THREE.BufferGeometry(),
  new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: `attribute vec2 aD,aN;attribute vec3 aK;attribute float aY;uniform float uMove,uW;varying float vY;varying vec2 vN;varying vec3 vK,vView;
      void main(){vY=aY*3.2;vK=aK;vN=aN;vec3 p=position;p.xz+=vec2(aD.x,-aD.y)*uMove+aN*vY*uW;vec3 v=p-cameraPosition;
      vView=vec3(dot(v.xz,vec2(aN.y,-aN.x)),dot(v.xz,aN),max(-v.y,length(v)*.35));gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
    fragmentShader: `uniform float uMove,uMoveShown,uW,uZ;varying float vY;varying vec2 vN;varying vec3 vK,vView;${NOISE_GLSL}
      float rim(float s,float size,float seed){return max(.03,size*(.32+.55*gu(vec2(s*1.2,seed))+.68*abs(fract(s*.77+gu(vec2(s*.45,seed+2.)))-.5)+.2*gu(vec2(s*4.8,seed+5.))));}
      /* where the two jagged rims are */
      vec2 rims(float s,float size){float middle=(fb(vec2(s*.45,3.))-.5)*.9;return vec2(middle-rim(s,size,71.),middle+rim(s,size,21.));}
      void main(){float w=uW*100.,s=vK.x/w,taper=smoothstep(0.,w*7.,vK.z),after=clamp(uMove/${UNITS.toFixed(6)},0.,1.),heat=smoothstep(.3,6.,vK.y);
      float size=(.3+.75*heat)*(.12+.88*taper)*mix(.3,1.,after),pulse=.85+.15*sin(s*.9-uZ*1.1+fb(vec2(s*.5,uZ*.2))*6.);
      vec2 r=rims(s,size);float inside=min(vY-r.x,r.y-vY),away=max(-inside,0.),side=vY>(r.x+r.y)*.5?1.:-1.,sunny=dot(vN,vec2(-.77,-.64));
      /* the ground next to it: darker, one rim in the light, short thin cracks */
      float shade=exp(-away*away*3.5)*.62*smoothstep(0.,.25,r.y-r.x),lit=exp(-pow((away-.07)/.09,2.))*(.35+.65*clamp(.5+sunny*side*.9,0.,1.))*.75;
      float q=s*.55*side+away*.9+fb(vec2(s*.6,40.+side))*1.3,cell=floor(q);
      float hair=(1.-smoothstep(.015,.06,abs(fract(q)-.5)))*step(.45,hs1(vec2(cell,side+7.)))*(1.-smoothstep(size*.7,size*(1.2+hs1(vec2(cell,3.))),away));
      vec3 ground=vec3(.80,.68,.53)*lit*taper+vec3(1.,.30,.06)*exp(-away*away*2.)*.16*heat*pulse*taper;
      float cover=max(max(shade,hair*.8),lit)*taper;
      /* follow the line of sight down until it meets a wall */
      vec2 step1=vView.xy/vView.z*(2.3*size+.25)/14.,at=vec2(s,vY);float depth=1.,wall=0.;
      for(int i=1;i<=14;i++){vec2 next=vec2(s,vY)+step1*float(i);float t=float(i)/14.;vec2 e=rims(next.x,size);float off=next.y-(e.x+e.y)*.5;
        if(abs(off)>(e.y-e.x)*.5*(1.-t*.72)){depth=t;at=next;wall=sign(off);break;}}
      float layers=.55+.45*gu(vec2(at.x*.8,depth*9.+gu(vec2(at.x*1.7,3.))*2.))-.35*smoothstep(.55,.8,gu(vec2(at.x*5.,depth*2.)));
      vec3 rock=vec3(.69,.53,.37)*abs(wall)*layers*(.45+.8*clamp(.5-sunny*wall*.9,0.,1.))*pow(1.-depth,1.6);
      float glow=smoothstep(.22,.95,depth)*(.6+.4*heat)*mix(.4,1.,after);
      vec3 inner=rock+(vec3(1.,.24,.03)*glow*1.1+vec3(1.,.62,.2)*pow(glow,4.)*1.2)*pulse*(.6+.55*gu(vec2(at.x*2.3,depth*4.)));
      float open=smoothstep(-.045,.045,inside);
      gl_FragColor=vec4(mix(ground,inner,open),mix(cover,1.,open))*uMoveShown;}`,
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
    along = [],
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
        sum = [0, 0, 0],
        last = [0, 0];
      for (const side of [-1.5, 1.5]) {
        const movement = drawnMovementAt(cells, lon + (x * side) / 100, lat - (z * side) / 100),
          share = shownShare(movement.distance) / 2;
        sum[0] += movement.east * share;
        sum[1] += movement.north * share;
        sum[2] = Math.hypot(movement.east - last[0], movement.north - last[1]);
        last.splice(0, 2, movement.east, movement.north);
      }
      return sum;
    });
    const distances = [0];
    for (let i = 1; i < points.length; i++) distances.push(distances[i - 1] + distanceKm(points[i - 1], points[i]));
    const first = positions.length / 3,
      start = first / 5; // so that the noise of two lines differs
    points.forEach(([lon, lat], i) => {
      const near = own.slice(Math.max(0, i - 4), i + 5),
        [east, north, apart] = [0, 1, 2].map(
          (axis) => near.reduce((sum, movement) => sum + movement[axis], 0) / near.length,
        );
      for (const side of [-1, 1]) {
        positions.push(lonToX(lon), groundY(lon, lat) + 0.01, latToZ(lat));
        movements.push(east, north);
        along.push(start + distances[i], apart, Math.min(distances[i], distances.at(-1) - distances[i]));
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
  geometry.setAttribute('aK', floatAttribute(along, 3));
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
