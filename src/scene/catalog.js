// Catalogue of the 14,000 earthquakes since 1990.
import * as THREE from 'three';
import { DEPTH_SCALE, latToZ, lonToX } from '../geo.js';
import { earthquakesCsv } from '../data.js';
import { floatAttribute, scene, uniforms } from './scene.js';

export const catalogRows = earthquakesCsv
  .trim()
  .split('\n')
  .slice(1)
  .map((line) => line.split(','));

export const catalogSize = catalogRows.length;

export const catalogPositions = [];

export const catalogMagnitudes = new Float32Array(catalogSize);

export const catalogYears = new Float32Array(catalogSize);

export const catalogFixedDepth = new Float32Array(catalogSize);

export const catalogDays = new Float64Array(catalogSize);

catalogRows.forEach((row, i) => {
  const [lon, lat, depth, magnitude, date] = row,
    depthKm = +depth;
  catalogPositions.push(lonToX(+lon), -depthKm * DEPTH_SCALE, latToZ(+lat));
  catalogMagnitudes[i] = +magnitude;
  const time = Date.parse(date + 'T00:00Z'),
    year = new Date(time).getUTCFullYear();
  catalogDays[i] = time / 864e5;
  catalogYears[i] = year + (time - Date.UTC(year, 0, 1)) / 3.156e10;
  catalogFixedDepth[i] = [0, 5, 10, 33].includes(depthKm) ? 1 : 0;
});

// The rows are sorted by date. Rounded up, so that the last earthquake is inside the slider and the chart.
export const CATALOG_START = 1990,
  CATALOG_END = Math.ceil(catalogYears.at(-1) * 10) / 10;

/** Year of the newest earthquake. The timeline of the overview ends here and moves on when the catalogue is refreshed. */
export const CURRENT_YEAR = +catalogRows.at(-1)[4].slice(0, 4);

const catalogGeometry = new THREE.BufferGeometry();

catalogGeometry.setAttribute('position', floatAttribute(catalogPositions, 3));

catalogGeometry.setAttribute('aM', new THREE.BufferAttribute(catalogMagnitudes, 1));

catalogGeometry.setAttribute('aT', new THREE.BufferAttribute(catalogYears, 1));

catalogGeometry.setAttribute('aF', new THREE.BufferAttribute(catalogFixedDepth, 1));

export const DOT_FRAGMENT = `varying vec3 vC;varying float vA;void main(){float r=length(gl_PointCoord-.5)*2.;if(r>1.)discard;gl_FragColor=vec4(vC,(smoothstep(1.,.75,r)*.45+exp(-r*r*7.)*.9)*vA);}`;

export const catalogMaterial = new THREE.ShaderMaterial({
  uniforms: { ...uniforms, uO: { value: 0 }, uK: { value: 1 } },
  transparent: true,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
  vertexShader: `attribute float aM,aT,aF;uniform float uB,uYear,uU,uO,uK;varying vec3 vC;varying float vA;
 void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;float age=uYear-aT,f=age<0.?0.:exp(-age*5.);
  float d=-position.y/${DEPTH_SCALE};vec3 c=mix(vec3(1.,.86,.58),vec3(1.,.45,.22),smoothstep(3.,16.,d));c=mix(c,vec3(.95,.22,.42),smoothstep(16.,42.,d));c=mix(c,vec3(.50,.42,1.),smoothstep(42.,95.,d));c=mix(c,vec3(.32,.78,1.),smoothstep(95.,160.,d));
  float s=pow(max(aM-2.2,.3),1.75)*.0075*(1.+2.2*f);gl_PointSize=clamp(s*uB/-p.z,1.7,90.);
  float g=step(0.,age)*(1.-uO*aF);vC=mix(c,vec3(1.,.95,.85),f*.6);vA=g*uU*uK*mix(.9,.32,aF)*(1.+1.5*f);if(g*uU<.01)gl_Position=vec4(9.,9.,9.,1.);}`,
  fragmentShader: DOT_FRAGMENT,
});

export const catalogPoints = new THREE.Points(catalogGeometry, catalogMaterial);

catalogPoints.frustumCulled = false;

scene.add(catalogPoints);
