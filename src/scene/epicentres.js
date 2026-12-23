// Epicentres of the earthquakes without a known rupture.
import * as THREE from 'three';
import { latToZ, lonToX } from '../geo.js';
import { EARTHQUAKES } from '../content/earthquakes.js';
import { groundY } from './height.js';
import { floatAttribute, scene, uniforms } from './scene.js';

const positions = [],
  attributes = [];
EARTHQUAKES.forEach((quake, i) => {
  if (!quake.pointOnly) return;
  const [lon, lat] = quake.epicentre;
  positions.push(lonToX(lon), groundY(lon, lat) + 0.02, latToZ(lat));
  attributes.push(i, quake.magnitude);
});

const geometry = new THREE.BufferGeometry();
geometry.setAttribute('position', floatAttribute(positions, 3));
geometry.setAttribute('aA', floatAttribute(attributes, 2));

/* uShown: earthquakes up to this index, uSelected: index of the one in view */
export const epicentreUniforms = {
  ...uniforms,
  uShown: { value: -1 },
  uSelected: { value: -1 },
  uOpacity: { value: 0 },
};

export const epicentres = new THREE.Points(
  geometry,
  new THREE.ShaderMaterial({
    uniforms: epicentreUniforms,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: `attribute vec2 aA;uniform float uShown,uSelected,uB,uW;varying float vS;void main(){vS=abs(aA.x-uSelected)<.5?1.:0.;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=aA.x>uShown+.5?vec4(9.,9.,9.,1.):projectionMatrix*p;gl_PointSize=clamp(uW*(aA.y-3.)*(.7+vS*3.15)*uB/-p.z,5.+vS*24.,mix(26.,110.,vS));}`,
    fragmentShader: `uniform float uZ,uOpacity;varying float vS;void main(){float r=length(gl_PointCoord-.5)*2.;if(r>1.)discard;
      float dot_=1.-smoothstep(.42,.62,r),core=1.-smoothstep(.0,.42,r);vec3 small=mix(vec3(.13,.03,.01),vec3(1.,.44,.13),dot_)+vec3(.0,.42,.34)*core;float smallA=(1.-smoothstep(.74,1.,r))*.86;
      float h=fract(uZ*.45),ring=(1.-smoothstep(.0,.07,abs(r-h)))*(1.-h),bead=1.-smoothstep(.13,.19,r),halo=exp(-r*r*14.);vec3 big=mix(vec3(1.,.42,.12),vec3(1.,.93,.75),bead);float bigA=clamp(bead+halo*.7+ring*.8,0.,1.);
      vec4 c=mix(vec4(small*smallA,smallA),vec4(big*bigA,bigA),vS);gl_FragColor=c*uOpacity*mix(.8,1.,vS);}`,
  }),
);

epicentres.frustumCulled = false;
epicentres.renderOrder = 6;
scene.add(epicentres);
