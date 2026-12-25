// Colours of the shaking map and the part of the ground shader that draws them.
import * as THREE from 'three';
import { MAX_SOURCES, S_WAVE_SPEED } from '../geo.js';

/** Intensity and colour, close to the scale of USGS so that both maps can be compared. */
export const INTENSITY_COLORS = [
  [3, '#86a9dc'],
  [4, '#62c4dc'],
  [5, '#69cf8d'],
  [6, '#f2e14c'],
  [7, '#f8a622'],
  [8, '#ee561c'],
  [9, '#c2131b'],
  [10, '#6d0726'],
];

const emptyTexture = new THREE.DataTexture(new Uint8Array(1), 1, 1, THREE.RedFormat);

emptyTexture.needsUpdate = true;

export const intensityUniforms = {
  uIntensity: { value: emptyTexture },
  /** Offset and scale from the coordinates of the map to those of the picture */
  uIntensityArea: { value: new THREE.Vector4(0, 0, 1, 1) },
  uIntensityLevel: { value: 0 },
  /** Second of the earthquake up to which the strong wave has coloured the ground */
  uIntensityTime: { value: -1 },
};

/** Needs uN and uS of WAVE_GLSL. Second in which the strong wave arrives. */
export const ARRIVAL_GLSL = `float arrival(vec2 p){float a=1e9;
 for(int i=0;i<${MAX_SOURCES};i++){if(i>=uN)break;a=min(a,uS[i].z+length(p-uS[i].xy)*${(100 / S_WAVE_SPEED).toFixed(4)});}
 return a;}`;

const vec3 = (hex) => {
  const { r, g, b } = new THREE.Color().setStyle(hex, THREE.LinearSRGBColorSpace);
  return `vec3(${[r, g, b].map((channel) => channel.toFixed(3)).join()})`;
};

const [[, firstColor], ...otherColors] = INTENSITY_COLORS;

export const INTENSITY_GLSL = `uniform sampler2D uIntensity;uniform vec4 uIntensityArea;uniform float uIntensityLevel,uIntensityTime;
 vec3 shaken(vec3 k,vec2 u,float light,float arrival){
  if(uIntensityLevel<.004)return k;
  vec2 q=uIntensityArea.xy+u*uIntensityArea.zw;
  if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)return k;
  float m=texture2D(uIntensity,q).r*25.5;vec3 c=${vec3(firstColor)};
  ${otherColors.map(([value, color]) => `c=mix(c,${vec3(color)},clamp(m-${value - 1}.,0.,1.));`).join('')}
  vec2 edge=min(q,1.-q);
  float a=smoothstep(2.6,4.2,m)*smoothstep(0.,.14,min(edge.x,edge.y))*smoothstep(0.,5.,uIntensityTime-arrival);
  return mix(k,c*(.12+light*1.75),a*.8*uIntensityLevel);}`;
