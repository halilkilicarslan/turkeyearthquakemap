// Points of the recent earthquakes. Those of the last 24 hours are red with a white rim and send out a ring, the older
// ones are amber with a black rim. The rims set both apart from the orange faults, also without the colours. Uncertain
// ones are hollow.
import * as THREE from 'three';
import { latToZ, lonToX } from '../geo.js';
import { reducedMotion } from '../utils.js';
import { isNew } from '../recent-feed.js';
import { groundY } from './height.js';
import { floatAttribute, scene, uniforms } from './scene.js';

export const recentUniforms = {
  ...uniforms,
  uSelected: { value: -1 },
  uRing: { value: reducedMotion ? 0 : 1 },
};

export const recentPoints = new THREE.Points(
  new THREE.BufferGeometry(),
  new THREE.ShaderMaterial({
    uniforms: recentUniforms,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    // aA: position in the list, magnitude, age in days, 1 if uncertain
    vertexShader: `attribute vec4 aA;uniform float uSelected,uB,uW;varying float vNew,vS,vAge,vPhase,vHollow;
      void main(){vS=abs(aA.x-uSelected)<.5?1.:0.;vNew=1.-step(1.,aA.z);vAge=aA.z;vPhase=fract(aA.x*.37);vHollow=aA.w;
      vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;
      float s=clamp(uW*pow(max(aA.y-1.,.6),1.35)*.62*uB/-p.z,mix(6.+3.*vHollow,11.,vNew),46.);gl_PointSize=s*(1.+max(vNew,vS)*1.6);}`,
    fragmentShader: `uniform float uZ,uFade,uRing;varying float vNew,vS,vAge,vPhase,vHollow;
      void main(){float big=max(vNew,vS),r=length(gl_PointCoord-.5)*2.*(1.+big*1.6);
      float dot_=1.-smoothstep(.62,.78,r),edge=1.-smoothstep(.88,1.,r);
      vec3 c=mix(vec3(1.,.64,.08),vec3(1.,.10,.20),vNew);
      vec4 old=vec4(c*dot_,1.)*edge,fresh=vec4(mix(vec3(1.),c,dot_),1.)*(1.-smoothstep(.88,1.,r)),point=mix(old,fresh,vNew)*(1.-.9*vHollow*(1.-smoothstep(.3,.45,r)));
      float h=fract(uZ*.4+vPhase),ring=(1.-smoothstep(.0,.12,abs(r-1.-h*1.5)))*(1.-h)*vNew*uRing;
      float mark=(1.-smoothstep(.06,.16,abs(r-1.5)))*vS;
      vec4 glow=mix(vec4(c,1.)*ring,vec4(1.),clamp(mark,0.,1.));
      gl_FragColor=(point+glow*(1.-point.a))*uFade;}`,
  }),
);

recentPoints.frustumCulled = false;

// Above the glow of the ruptures.
recentPoints.renderOrder = 9;

recentPoints.visible = false;

scene.add(recentPoints);

export const recentPosition = ({ lon, lat }) => new THREE.Vector3(lonToX(lon), groundY(lon, lat) + 0.02, latToZ(lat));

/** The last 24 hours lie on top, and small ones on top of large ones in the same place. */
export function setRecentPoints(quakes) {
  const now = Date.now(),
    order = quakes
      .map((quake, i) => [quake, i])
      .sort(([a], [b]) => isNew(a, now) - isNew(b, now) || b.magnitude - a.magnitude),
    geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    'position',
    floatAttribute(
      order.flatMap(([quake]) => recentPosition(quake).toArray()),
      3,
    ),
  );
  geometry.setAttribute(
    'aA',
    floatAttribute(
      order.flatMap(([quake, i]) => [i, quake.magnitude, Math.max(0, now - quake.time) / 864e5, +!!quake.uncertain]),
      4,
    ),
  );
  recentPoints.geometry.dispose();
  recentPoints.geometry = geometry;
}
