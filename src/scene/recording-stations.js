// Points where a station recorded the earthquake in view.
import * as THREE from 'three';
import { scene } from './scene.js';

export const recordingStations = new THREE.Points(
  new THREE.BufferGeometry(),
  new THREE.ShaderMaterial({
    uniforms: { uPixelRatio: { value: 1 } },
    transparent: true,
    depthTest: false,
    depthWrite: false,
    vertexShader: `uniform float uPixelRatio;void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=12.*uPixelRatio;}`,
    fragmentShader: `void main(){float r=length(gl_PointCoord-.5)*2.,dot_=1.-smoothstep(.5,.66,r);gl_FragColor=vec4(mix(vec3(.02,.06,.08),vec3(.62,.89,.96),dot_),(1.-smoothstep(.82,1.,r))*.9);}`,
  }),
);

recordingStations.frustumCulled = false;
recordingStations.renderOrder = 7;
recordingStations.visible = false;
recordingStations.onBeforeRender = (renderer) => {
  recordingStations.material.uniforms.uPixelRatio.value = renderer.getPixelRatio();
};
scene.add(recordingStations);

export function showRecordingStations(positions) {
  recordingStations.geometry.setFromPoints(positions);
  recordingStations.visible = true;
}
