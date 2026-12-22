import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createSkyTexture } from './Textures.js';
import { createBrickMaterial } from './LegoMaterials.js';

// Tilt-shift: blur grows with distance from a horizontal focus band, so the middle reads sharp
// and the top and bottom read as a miniature. One pass, 9 taps per axis.
const TiltShift = {
  uniforms: {
    tDiffuse: { value: null },
    focusY: { value: 0.5 },     // focus band centre, 0..1 of screen height
    band: { value: 0.22 },      // half-height of the sharp band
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
      vec4 c = mix(sharp, blurred, clamp(amount, 0.0, 1.0));
      // Warm, punchy grade to match the mock screenshots.
      float lum = dot(c.rgb, vec3(0.2126, 0.7152, 0.0722));
      c.rgb = max(mix(vec3(lum), c.rgb, 1.22), 0.0) * vec3(1.02, 1.0, 0.98);
      gl_FragColor = c;
    }`,
};

// Creates the renderer, scene, tilt-shift camera and light rig.
// Returns { renderer, scene, camera, update(dt), resize() }.
export function createScene(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  // Phones have far more pixels than they can fill at speed, so start modest and adapt.
  const MAX_RATIO = Math.min(window.devicePixelRatio, 1.5), MIN_RATIO = 0.85;
  let ratio = MAX_RATIO;
  renderer.setPixelRatio(ratio);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.background = createSkyTexture();
  scene.fog = new THREE.Fog(0xf3dfc4, 220, 480);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;

  // Studio reflections, so the plastic shines like the real thing.
  const room = new RoomEnvironment(renderer);
  // The stock room is studio-bright and washes the colours out: keep a fraction of its light.
  room.traverse((o) => {
    if (o.isLight) o.intensity *= 0.1;
    else if (o.material) o.material.color.multiplyScalar(0.1);
  });
  const env = new THREE.PMREMGenerator(renderer).fromScene(room, 0.04).texture;
  scene.environment = env;

  // Tilt-shift miniature look: narrow FOV, high elevation, 45 degree yaw.
  const camera = new THREE.PerspectiveCamera(36, 1, 1, 600);
  camera.position.set(40, 45, 40);
  camera.lookAt(0, 0, 0);

  const hemi = new THREE.HemisphereLight(0xdcebff, 0x8a7a68, 1.0);
  scene.add(hemi);

  const key = new THREE.DirectionalLight(0xffdcae, 2.3);
  const sun = new THREE.Vector3(-45, 70, 25);
  key.position.copy(sun);
  key.castShadow = true;
  const shadowSize = matchMedia('(pointer: coarse)').matches ? 1024 : 2048;
  key.shadow.mapSize.set(shadowSize, shadowSize);
  key.shadow.camera.left = -80;
  key.shadow.camera.right = 80;
  key.shadow.camera.top = 80;
  key.shadow.camera.bottom = -80;
  key.shadow.radius = 4;
  key.shadow.camera.far = 250;
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.3;
  scene.add(key, key.target);

  // Keep the shadow box centred on the car.
  function follow(p) {
    key.target.position.copy(p);
    key.position.copy(p).add(sun);
  }

  const composer = new EffectComposer(renderer);
  // The canvas's antialias does not reach the post-processing buffers, so they need their own.
  composer.renderTarget1.samples = composer.renderTarget2.samples = 2;
  const view = new RenderPass(scene, camera);
  composer.addPass(view);
  const tilt = new ShaderPass(TiltShift);
  composer.addPass(tilt);
  // Night only: lamps, windows and neon glow.
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.35, 0.4, 0.85);
  bloom.enabled = false;
  composer.addPass(bloom);
  composer.addPass(new OutputPass());  // applies sRGB output after the linear pass chain

  function resize() {
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false);
    composer.setPixelRatio(renderer.getPixelRatio());
    composer.setSize(w, h);
    tilt.uniforms.resolution.value.set(w * renderer.getPixelRatio(), h * renderer.getPixelRatio());
    camera.aspect = w / h;
    camera.fov = w < h ? 52 : 36;   // a tall phone screen needs a wider lens to see the street
    camera.updateProjectionMatrix();
  }

  // Night city: dark blue sky, moonlight, glowing windows and lamps.
  const daySky = scene.background;
  const nightSky = createSkyTexture('#05081c', '#2a2f66');
  let night = false;
  function toggleNight() {
    night = !night;
    scene.background = night ? nightSky : daySky;
    bloom.enabled = night;
    scene.userData.night = night;
    scene.fog.color.set(night ? 0x1a1f45 : 0xf3dfc4);
    scene.environment = night ? null : env;
    hemi.intensity = night ? 0.8 : 1.0;
    hemi.color.set(night ? 0xc3ccf0 : 0xdcebff);
    hemi.groundColor.set(night ? 0x5c4f66 : 0x8a7a68);
    key.intensity = night ? 1.0 : 2.3;
    key.color.set(night ? 0xc4d2ff : 0xffdcae);
    const lamp = createBrickMaterial('lamp');
    lamp.emissive.set(night ? 0xc89030 : 0x8a6a20);
    lamp.emissiveIntensity = night ? 0.9 : 1;
  }

  // A weaker phone trades sharpness for speed: step the resolution down while frames are slow,
  // and back up once there is plenty of headroom.
  let frames = 0, since = performance.now();
  function adapt() {
    if (++frames < 45) return;
    const fps = (frames * 1000) / (performance.now() - since);
    frames = 0;
    since = performance.now();
    const next = fps < 45 ? Math.max(MIN_RATIO, ratio - 0.2) : fps > 57 ? Math.min(MAX_RATIO, ratio + 0.1) : ratio;
    if (next !== ratio) {
      ratio = next;
      renderer.setPixelRatio(ratio);
      resize();
    }
  }

  // Swap what is drawn: the city or the garage. Bloom stays a city-only effect.
  function showScene(s, c) {
    view.scene = s;
    view.camera = c;
    bloom.enabled = night && s === scene;
  }

  // The miniature blur is for the high camera; first person turns it off.
  function setBlur(on) { tilt.uniforms.blur.value = on ? 5 : 0; }

  function update() {
    adapt();
    composer.render();
  }

  window.addEventListener('resize', resize);
  resize();

  return { renderer, scene, camera, update, resize, follow, setBlur, toggleNight, showScene, environment: env };
}
