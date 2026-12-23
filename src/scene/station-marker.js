// Marker of the virtual seismometer.
import * as THREE from 'three';
import { scene, uniforms } from './scene.js';

export const stationMarker = new THREE.Mesh(
  new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
  new THREE.ShaderMaterial({
    uniforms: { ...uniforms, uV: { value: 0 } },
    transparent: true,
    depthTest: false,
    depthWrite: false,
    vertexShader: `varying vec2 vU;void main(){vU=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform float uZ,uV;varying vec2 vU;void main(){float r=length(vU),h=fract(uZ*(.5+uV)),a=(1.-smoothstep(.10,.15,r))+(1.-smoothstep(.02,.06,abs(r-.24)))+(1.-smoothstep(.0,.07,abs(r-.24-h*.7)))*(1.-h)*(.35+uV);gl_FragColor=vec4(.62,.89,.96,clamp(a,0.,1.));}`,
  }),
);

stationMarker.renderOrder = 8;

stationMarker.visible = false;

scene.add(stationMarker);
