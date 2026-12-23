// Glow, desktop only.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { isPhone } from '../utils.js';
import { state } from '../state.js';
import { camera, renderer, scene } from './scene.js';

if (!isPhone) {
  const renderTarget = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, samples: 4 });
  state.composer = new EffectComposer(renderer, renderTarget);
  state.composer.addPass(new RenderPass(scene, camera));
  const bloomPass = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.34, 0.5, 0.93);
  state.composer.addPass(bloomPass);
}
