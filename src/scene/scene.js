// Renderer, camera, controls and the uniforms shared by all shaders.
import * as THREE from 'three';
import { MapControls } from 'three/addons/controls/MapControls.js';
import { $, isPhone } from '../utils.js';
import { MAX_SOURCES } from '../geo.js';

export const renderer = new THREE.WebGLRenderer({
  canvas: $('scene'),
  antialias: true,
  powerPreference: 'high-performance',
});

renderer.setPixelRatio(Math.min(devicePixelRatio, isPhone ? 1.75 : 2));

renderer.outputColorSpace = THREE.LinearSRGBColorSpace;

renderer.setClearColor(0, 1);

export const scene = new THREE.Scene();

export const camera = new THREE.PerspectiveCamera(34, 1, 0.05, 90);

export const controls = new MapControls(camera, renderer.domElement);

Object.assign(controls, {
  enableDamping: true,
  dampingFactor: 0.08,
  minDistance: 1.1,
  maxDistance: 44,
  zoomToCursor: true,
});

export const uniforms = {
  uT: { value: -1 },
  uN: { value: 0 },
  uS: { value: Array.from({ length: MAX_SOURCES }, () => new THREE.Vector3()) },
  uG: { value: 0 },
  uU: { value: 0 },
  uW: { value: 0.03 },
  uYear: { value: 9999 },
  uZ: { value: 0 },
  uHazard: { value: 0 },
  uCloseness: { value: 0 },
  uB: { value: 600 },
  uFade: { value: 0 },
  uBy: { value: 1 },
  /* The ground movement of 2023, see displacement.js: measurements, scene units per metre, fading in and out */
  uMovement: { value: null },
  uMove: { value: 0 },
  uMoveShown: { value: 0 },
  uSatellite: { value: 0 },
  uSatelliteBefore: { value: null },
  uSatelliteAfter: { value: null },
  uSatelliteBox: { value: new THREE.Vector4() },
  uSplit: { value: 0 },
  uHoles: { value: Array.from({ length: 8 }, () => new THREE.Vector4(9, 9, 9, 9)) },
  uTileHoles: { value: Array.from({ length: 8 }, () => new THREE.Vector4(9, 9, 9, 9)) },
};

export const floatAttribute = (values, itemSize) => new THREE.Float32BufferAttribute(values, itemSize);

export const WAVE_GLSL = `uniform float uT,uG;uniform int uN;uniform vec3 uS[${MAX_SOURCES}];
float wave(vec2 p){ if(uT<0.||uG<=0.) return 0.; float s=0.;
 for(int i=0;i<${MAX_SOURCES};i++){ if(i>=uN) break; float d=length(p-uS[i].xy)*100., t=uT-uS[i].z;
  float a=(t-d/3.5)/5., b=(t-d/6.)/4.; float z=1./sqrt(1.+d/80.);
  s+=z*(exp(-a*a)*sin(a*3.6+1.2)+.3*exp(-b*b)*sin(b*4.)); }
 return s*uG/sqrt(float(max(uN,1))); }`;

export const createTexture = (image) => {
  const texture = new THREE.Texture(image);
  texture.flipY = false;
  texture.anisotropy = 8;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.needsUpdate = true;
  return texture;
};

export const NOISE_GLSL = `float hs1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float gu(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs1(i),hs1(i+vec2(1,0)),f.x),mix(hs1(i+vec2(0,1)),hs1(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return gu(p)*.55+gu(p*2.3+5.)*.3+gu(p*5.1+11.)*.15;}`;
