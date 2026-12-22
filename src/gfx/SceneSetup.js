import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { createSkyTexture } from './Textures.js';

// Tilt-shift: blur grows with distance from a horizontal focus band, so the middle reads sharp
// and the top and bottom read as a miniature. One pass, 9 taps per axis.
const TiltShift = {
  uniforms: {
    tDiffuse: { value: null },
    focusY: { value: 0.5 },     // focus band centre, 0..1 of screen height
    band: { value: 0.12 },      // half-height of the sharp band
    blur: { value: 5.0 },       // max blur radius in pixels
    resolution: { value: new THREE.Vector2(1, 1) },
  },
  vertexShader: /* glsl */`
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }`,
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse;
    uniform float focusY;
    uniform float band;
    uniform float blur;
    uniform vec2 resolution;
    varying vec2 vUv;
    void main() {
      float d = max(0.0, abs(vUv.y - focusY) - band);
      float amount = clamp(d * 3.0, 0.0, 1.0) * blur;
      vec4 sum = vec4(0.0);
      float total = 0.0;
      for (int i = -4; i <= 4; i++) {
        float t = float(i) / 4.0;
        float w = 1.0 - abs(t) * 0.5;
        vec2 off = vec2(0.0, t * amount / resolution.y);
        sum += texture2D(tDiffuse, vUv + off) * w;
        total += w;
      }
      vec4 blurred = sum / total;
      vec4 sharp = texture2D(tDiffuse, vUv);
      gl_FragColor = mix(sharp, blurred, clamp(amount, 0.0, 1.0));
    }`,
};

// Creates the renderer, scene, tilt-shift camera and light rig.
// Returns { renderer, scene, camera, update(dt), resize() }.
export function createScene(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.background = createSkyTexture();

  // Tilt-shift miniature look: narrow FOV, high elevation, 45 degree yaw.
  const camera = new THREE.PerspectiveCamera(22, 1, 0.5, 500);
  camera.position.set(40, 45, 40);
  camera.lookAt(0, 0, 0);

  const hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 0.8);
  scene.add(hemi);

  const key = new THREE.DirectionalLight(0xffffff, 1.8);
  key.position.set(20, 40, 15);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = -30;
  key.shadow.camera.right = 30;
  key.shadow.camera.top = 30;
  key.shadow.camera.bottom = -30;
  key.shadow.radius = 4;
  scene.add(key);

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const tilt = new ShaderPass(TiltShift);
  composer.addPass(tilt);
  composer.addPass(new OutputPass());  // applies sRGB output after the linear pass chain

  function resize() {
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false);
    composer.setSize(w, h);
    tilt.uniforms.resolution.value.set(w * renderer.getPixelRatio(), h * renderer.getPixelRatio());
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  function update() {
    composer.render();
  }

  window.addEventListener('resize', resize);
  resize();

  return { renderer, scene, camera, update, resize };
}
