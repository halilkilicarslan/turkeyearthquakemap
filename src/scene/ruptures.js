// Earthquake ruptures: a ribbon on the ground and a curtain below it.
import * as THREE from 'three';
import {
  DEPTH_SCALE,
  LAT_SCALE,
  LON_SCALE,
  MAX_SOURCES,
  RUPTURE_SPEED,
  distanceKm,
  latToZ,
  lonToX,
  nearestPoint,
  smoothLine,
} from '../geo.js';
import { EARTHQUAKES } from '../content/earthquakes.js';
import { ruptures } from '../data.js';
import { PATCHES, groundY } from './height.js';
import { NOISE_GLSL, floatAttribute, scene, uniforms } from './scene.js';
import { settleOnGround, settledGeometries } from './patches.js';

const RIBBON_VERTEX = `attribute vec2 aN;attribute float aS,aY;uniform float uW;varying float vS,vY;void main(){vS=aS;vY=aY;vec3 p=position;p.xz+=aN*aY*uW;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`;

const RIBBON_FRAGMENT = `uniform float uE,uDelay,uSelected,uU,uZ,uW,uBlind;varying float vS,vY;${NOISE_GLSL}void main(){float age=uE-uDelay-abs(vS)/${RUPTURE_SPEED}.;if(age<0.)discard;
 float w=uW*100.,s=vS/w,sc=exp(-age/10.),yy=vY+(fb(vec2(s*1.3,3.))-.5)*.34+(gu(vec2(s*6.5,9.))-.5)*.09,y=abs(yy);
 if(uBlind>.5){float yk=abs(vY),f=abs(fract(s/2.3)-.5),t=(1.-smoothstep(.28,.36,f))*(1.-smoothstep(.30,.38,yk)),n=.8+.2*sin(s*1.6-uZ*1.5),h=exp(-yk*yk*5.)*(.26+.75*sc);
  vec3 c=mix(vec3(1.,.74,.42),vec3(1.,.95,.78),clamp(sc*1.2,0.,1.))*t*n*(1.+sc*.4)+vec3(1.,.27,.07)*h;float g=mix(.6,1.,uSelected);gl_FragColor=vec4(c*g,clamp(t+h*.45,0.,1.)*g);return;}
 float en=(.075+.17*fb(vec2(s*1.9,21.)))*(1.+1.5*sc),inner=1.-smoothstep(en*.45,en*.75,y),edge=1.-smoothstep(en,en+.07,y);
 float ak=.72+.28*sin(s*2.6-uZ*1.7+fb(vec2(s*.8,uZ*.25))*6.),g=mix(.60,1.,uSelected);
 /* thin branches that leave the main crack */
 float branchAt=fract(s*.62+yy*1.15+fb(vec2(s*.5,40.))*.9),branches=(1.-smoothstep(.0,.055*(1.-y*.8),abs(branchAt-.5)))*smoothstep(.86,.18,y)*step(.42,gu(vec2(floor(s*.62+yy*1.15+fb(vec2(s*.5,40.))*.9),7.)))*smoothstep(0.,7.,age);
 float ha=exp(-y*y*7.)*(.20+.9*sc)+exp(-y*y*2.2)*.28*sc;
 vec3 core=mix(vec3(.10,.018,.006),vec3(1.,.90,.66),clamp(sc*1.3-.1,0.,1.)),ember=mix(vec3(1.,.42,.10),vec3(1.,.86,.52),clamp(sc*1.2,0.,1.))*(ak+sc*.5);
 vec3 r=mix(ember*edge,core,inner*.85)+vec3(1.,.36,.09)*branches*(.55+.8*sc)*ak*(1.-edge)+vec3(1.,.24,.05)*ha*ak;
 gl_FragColor=vec4(r*g,clamp(max(edge,branches*.75)+ha*.45,0.,1.)*g);}`;

const CURTAIN_VERTEX = `attribute float aS,aY;varying float vS,vY;void main(){vS=aS;vY=aY;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;

const CURTAIN_FRAGMENT = `uniform float uE,uDelay,uSelected,uU,uZ;uniform vec2 uDepthRange;varying float vS,vY;${NOISE_GLSL}float contour(float v,float a){float f=abs(fract(v/a-.5)-.5)/fwidth(v/a);return 1.-min(f,1.);}
 void main(){float r0=length(vec2(vS,(vY-mix(uDepthRange.x,uDepthRange.y,.61))*1.2)),age=uE-uDelay-r0/${RUPTURE_SPEED}.;if(age<0.)discard;float s=exp(-age/8.),d=fb(vec2(vS*.055+3.,vY*.16)),pa=smoothstep(.36,.72,d),al=(1.-smoothstep(uDepthRange.y-5.,uDepthRange.y,vY+d*3.-1.5))*(uDepthRange.x>0.?smoothstep(uDepthRange.x-1.5,uDepthRange.x+1.5,vY+d*2.-1.):1.),streaks=smoothstep(.55,.95,gu(vec2(vS*.05,vY*3.1)))*.16;
 float ha=exp(-pow((age-1.2)/1.6,2.));vec3 k=mix(vec3(.50,.08,.03),vec3(1.,.55,.20),pa)+vec3(1.,.82,.5)*(s*.9+ha*.8)+streaks;
 gl_FragColor=vec4(k,uU*al*(.20+.42*pa+.5*s+.4*ha+streaks+contour(vY,6.)*.10)*mix(.5,1.,uSelected));}`;

export function createRibbon(line) {
  const count = line.length,
    positions = [],
    normals = [],
    sides = [],
    indices = [];
  line.forEach((point, i) => {
    const before = line[Math.max(0, i - 2)],
      after = line[Math.min(count - 1, i + 2)],
      dx = (after[0] - before[0]) * LON_SCALE,
      dz = -(after[1] - before[1]) * LAT_SCALE,
      length = Math.hypot(dx, dz) || 1;
    for (const side of [-1, 1]) {
      positions.push(lonToX(point[0]), groundY(...point) + 0.018, latToZ(point[1]));
      normals.push(-dz / length, dx / length);
      sides.push(side);
    }
    if (i) indices.push(2 * i - 2, 2 * i - 1, 2 * i, 2 * i - 1, 2 * i + 1, 2 * i);
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', floatAttribute(positions, 3));
  geometry.setAttribute('aN', floatAttribute(normals, 2));
  geometry.setAttribute('aY', floatAttribute(sides, 1));
  geometry.setIndex(indices);
  return geometry;
}

export function createRupture(path, start, delay = 0, maxDistance = 1e9, options = {}) {
  const depth = options.bottomDepth || 18,
    dip = options.dip || 0;
  const allPoints = smoothLine(path, 2);
  const [startIndex] = nearestPoint(allPoints, start),
    distances = [0];
  for (let i = 1; i < allPoints.length; i++)
    distances.push(distances[i - 1] + distanceKm(allPoints[i - 1], allPoints[i]));
  const kept = [...allPoints.keys()].filter((i) => Math.abs(distances[i] - distances[startIndex]) <= maxDistance),
    points = kept.map((i) => allPoints[i]),
    along = kept.map((i) => distances[i] - distances[startIndex]);
  const ruptureUniforms = {
      ...uniforms,
      uE: { value: -1 },
      uDelay: { value: delay },
      uSelected: { value: 0 },
      uBlind: { value: options.blind || 0 },
      uDepthRange: { value: new THREE.Vector2(options.topDepth || 0, depth) },
    },
    group = new THREE.Group(),
    ribbonGeometry = createRibbon(points),
    curtainGeometry = new THREE.BufferGeometry(),
    curtainPositions = [],
    curtainAlong = [],
    curtainDepths = [];
  ribbonGeometry.setAttribute(
    'aS',
    floatAttribute(
      along.flatMap((value) => [value, value]),
      1,
    ),
  );
  points.forEach((point, i) => {
    for (const level of [0, depth]) {
      curtainPositions.push(
        lonToX(point[0]),
        level ? -level * DEPTH_SCALE : groundY(...point),
        latToZ(point[1]) - (level * dip) / 100,
      );
      curtainAlong.push(along[i]);
      curtainDepths.push(level);
    }
  });
  curtainGeometry.setAttribute('position', floatAttribute(curtainPositions, 3));
  curtainGeometry.setAttribute('aS', floatAttribute(curtainAlong, 1));
  curtainGeometry.setAttribute('aY', floatAttribute(curtainDepths, 1));
  curtainGeometry.setIndex(ribbonGeometry.index.clone());
  curtainGeometry.userData.isCurtain = 1;
  if (maxDistance > 1e8) settledGeometries.push([ribbonGeometry, 0.002], [curtainGeometry, 0]);
  else
    settleOnGround(
      ribbonGeometry,
      0.002,
      PATCHES.filter((patch) => patch.heights),
    );
  const materialOptions = { uniforms: ruptureUniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide };
  const ribbon = new THREE.Mesh(
      ribbonGeometry,
      new THREE.ShaderMaterial({
        ...materialOptions,
        depthTest: false,
        blending: THREE.CustomBlending,
        blendSrc: THREE.OneFactor,
        blendDst: THREE.OneMinusSrcAlphaFactor,
        vertexShader: RIBBON_VERTEX,
        fragmentShader: RIBBON_FRAGMENT,
      }),
    ),
    curtain = new THREE.Mesh(
      curtainGeometry,
      new THREE.ShaderMaterial({ ...materialOptions, vertexShader: CURTAIN_VERTEX, fragmentShader: CURTAIN_FRAGMENT }),
    );
  ribbon.renderOrder = options.blind ? 7 : 5;
  curtain.renderOrder = 2;
  ribbon.frustumCulled = curtain.frustumCulled = false;
  group.add(ribbon, curtain);
  scene.add(group);
  return {
    group,
    uniforms: ruptureUniforms,
    points,
    along,
    delay,
    curtain,
    end: delay + Math.max(...along.map(Math.abs)) / RUPTURE_SPEED,
  };
}

/** Takes ruptures of the "Trigger" view off the map and frees their memory. */
export function removeRuptures(parts) {
  for (const { group } of parts) {
    scene.remove(group);
    for (const mesh of group.children) {
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
  }
}

/** Stands in where the rupture is unknown: waves start at the epicentre, nothing is drawn on the ground. */
const createPointSource = (epicentre) => ({
  group: new THREE.Group(),
  uniforms: { uE: { value: -1 }, uSelected: { value: 0 } },
  points: [epicentre],
  along: [0],
  delay: 0,
  curtain: new THREE.Group(),
  end: 20,
});

for (const quake of EARTHQUAKES) {
  if (quake.pointOnly) {
    quake.ruptures = [createPointSource(quake.epicentre)];
    continue;
  }
  const [main, branch] = ruptures[quake.id];
  quake.ruptures = [];
  let delay = 0;
  if (branch) {
    const branchRupture = createRupture(branch, branch[0]);
    quake.ruptures.push(branchRupture);
    delay = branchRupture.end;
  }
  quake.ruptures.unshift(createRupture(main, quake.epicentre, delay, 1e9, quake));
}

export function waveSources(parts) {
  const points = [];
  for (const rupture of parts)
    rupture.points.forEach((point, i) =>
      points.push([lonToX(point[0]), latToZ(point[1]), rupture.delay + Math.abs(rupture.along[i]) / RUPTURE_SPEED]),
    );
  points.sort((a, b) => a[2] - b[2]);
  const count = Math.min(MAX_SOURCES, points.length);
  return Array.from(
    { length: count },
    (_, i) => points[Math.round((i * (points.length - 1)) / Math.max(1, count - 1))],
  );
}
