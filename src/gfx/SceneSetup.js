import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createSkyTexture } from './Textures.js';
import { createBrickMaterial } from './LegoMaterials.js';
import { createAdaptive } from './Adaptive.js';
import { createDiag } from './Diag.js';
import { createUpscaler } from './Upscale.js';
import { CEL, INK, bindCelSwitch } from './CelShaderEngine.js';
import { ULTRA, bindUltraSwitch } from './Ultra.js';
import { detectTier, createEffectsSwitch, createContactShadows } from './LegoGraphicsPipeline.js';

// The one full-screen pass: draws the 3D picture up to the screen's own resolution. It sharpens
// while upscaling, blurs top and bottom for the miniature look, grades and tone maps.
const Final = {
  uniforms: {
    tDiffuse: { value: null },
    texel: { value: new THREE.Vector2() },   // one source pixel in uv
    crop: { value: new THREE.Vector2(1, 1) },   // the part of the off-screen picture in use
    blur: { value: 0 },                      // max tilt-shift radius in uv
    sharpen: { value: 0.15 },
    lens: { value: 0 },                      // screen height over width for the round lens blur, 0 for the cheap one
    tDepth: { value: null },                 // the rest is for the cartoon ink lines
    view: { value: new THREE.Vector2() },
    range: { value: new THREE.Vector2() },
    inkWidth: { value: 1 },
  },
  vertexShader: /* glsl */`
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }`,
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse;
    uniform vec2 texel;
    uniform vec2 crop;
    uniform float blur;
    uniform float sharpen;
    uniform float lens;
    varying vec2 vUv;
    vec2 uv;   // vUv inside the part in use
    vec3 src(vec2 p) { return texture2D(tDiffuse, min(p, crop - 0.5 * texel)).rgb; }
    #ifdef TO_TEXTURE
      #include <tonemapping_pars_fragment>
    #endif
    #ifdef INK
      ${INK}
    #endif
    void main() {
      uv = vUv * crop;
      // Sharp band half-height 0.22 around the middle of the screen.
      float amount = clamp((abs(vUv.y - 0.5) - 0.22) * 3.0, 0.0, 1.0);
      vec3 c = src(uv);
      if (lens > 0.0 && amount * blur > 0.0) {
        // Like a real macro lens: a round blur in which bright spots open up into discs.
        float total = 1.0;
        for (int i = 1; i <= 20; i++) {
          float a = float(i) * 2.39996;
          vec2 off = vec2(cos(a) * lens, sin(a)) * sqrt(float(i) / 20.0) * amount * blur * 2.0;
          vec3 s = src(uv + off);
          float w = 1.0 + min(3.0, dot(s, s));
          c += s * w;
          total += w;
        }
        c /= total;
      } else if (amount > 0.01) {
        float total = 1.0;
        for (int i = 1; i <= 3; i++) {
          float t = float(i) / 3.0, w = 1.0 - t * 0.5;
          vec2 off = vec2(0.0, t * amount * blur);
          c += (src(uv + off) + src(uv - off)) * w;
          total += 2.0 * w;
        }
        c /= total;
      } else {
        vec3 n = src(uv + vec2(0.0, texel.y));
        vec3 s = src(uv - vec2(0.0, texel.y));
        vec3 e = src(uv + vec2(texel.x, 0.0));
        vec3 w = src(uv - vec2(texel.x, 0.0));
        // Limited to the neighbours' range, so edges get crisper without halos.
        vec3 lo = min(c, min(min(n, s), min(e, w))), hi = max(c, max(max(n, s), max(e, w)));
        c = clamp(c + (4.0 * c - n - s - e - w) * sharpen, lo, hi);
      }
      #ifdef INK
        c = ink(c);
      #endif
      // Warm, punchy grade to match the mock screenshots.
      float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c = max(mix(vec3(lum), c, 1.22), 0.0) * vec3(1.02, 1.0, 0.98);
      #ifdef CEL
        // Bright flat colour, with only the very top rounded off.
        c *= 1.32;
        c = mix(c, 0.68 + 0.25 * tanh((c - 0.68) / 0.32), step(0.68, c));
      #endif
      gl_FragColor = vec4(c, 1.0);
      #ifdef TO_TEXTURE
        #ifdef CEL
          gl_FragColor = sRGBTransferOETF(gl_FragColor);
        #else
          gl_FragColor = sRGBTransferOETF(vec4(ACESFilmicToneMapping(c), 1.0));   // three skips both off screen
        #endif
      #else
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      #endif
    }`,
};

// Creates the renderer, scene, tilt-shift camera and light rig.
// Returns { renderer, scene, camera, update(dt), resize() }.
export function createScene(canvas) {
  // The 3D picture is drawn off screen, so the canvas itself needs no antialiasing.
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  const tier = detectTier(renderer.getContext());
  renderer.shadowMap.enabled = tier !== 'LOW';
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;   // redrawn every few frames, see update()
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  // Haze and sky share one colour at the horizon, so the far city fades into the sky without a line.
  const HAZE = CEL ? '#c4e6fb' : '#dde6e8', NIGHT_HAZE = '#1a1f45', SKY = CEL ? '#1f86ec' : '#3f97e8';
  scene.background = createSkyTexture(SKY, HAZE);
  scene.fog = new THREE.Fog(HAZE, 550, 1100);
  renderer.toneMapping = CEL ? THREE.LinearToneMapping : THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = CEL ? 1 : 1.18;

  // Studio reflections, so the plastic shines like the real thing.
  const room = new RoomEnvironment(renderer);
  // The stock room is studio-bright and washes the colours out: keep a fraction of its light. Its lamps
  // stay brighter than its walls, for crisp highlights on the bricks.
  room.traverse((o) => {
    if (o.isLight) o.intensity *= 0.1;
    else if (o.material) o.material.color.multiplyScalar(o.material.isMeshBasicMaterial ? 0.16 : 0.08);
  });
  const env = new THREE.PMREMGenerator(renderer).fromScene(room, 0.04).texture;
  // A black environment rather than none: removing it would rebuild every shader and freeze.
  const darkEnv = new THREE.PMREMGenerator(renderer).fromScene(new THREE.Scene()).texture;
  scene.environment = CEL ? darkEnv : env;   // the cartoon look has no reflections

  // Tilt-shift miniature look: narrow FOV, high elevation, 45 degree yaw.
  const camera = new THREE.PerspectiveCamera(36, 1, 3, 1500);
  camera.position.set(40, 45, 40);
  camera.lookAt(0, 0, 0);

  const hemi = new THREE.HemisphereLight(CEL ? 0xc6d6ff : 0xdcebff, CEL ? 0xa8a4e0 : 0x8a7a68, CEL ? 1.55 : 1.0);
  scene.add(hemi);

  const key = new THREE.DirectionalLight(0xffdcae, 2.3);
  const sun = new THREE.Vector3(-45, 70, 25);
  key.position.copy(sun);
  key.castShadow = true;
  const sharp = ULTRA ? Math.min(4096, renderer.capabilities.maxTextureSize) : 2048;
  key.shadow.mapSize.set(sharp, sharp);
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

  // The picture is rendered at a size that follows the frame rate, then scaled up to the screen.
  const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: tier === 'HIGH' ? 4 : 2 });
  // A slow device keeps the flat colours and goes without outlines.
  const inked = CEL && tier !== 'LOW';
  if (inked) target.depthTexture = new THREE.DepthTexture(1, 1, THREE.UnsignedIntType);
  const final = new THREE.ShaderMaterial(Final);
  const quad = new FullScreenQuad(final);
  final.uniforms.tDiffuse.value = target.texture;
  final.uniforms.tDepth.value = target.depthTexture;
  if (CEL) final.defines.CEL = '';
  if (inked) final.defines.INK = '';
  // Lamps, windows, sirens and flames glow at night, and by day with EFFECTS on.
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.6, 0.4, 0.85);
  bloom.enabled = false;
  // One broken or endlessly bright pixel, blurred by the glow, blacks out the whole picture on some
  // graphics chips: the glow never reads one.
  const high = bloom.materialHighPassFilter;
  high.fragmentShader = high.fragmentShader.replace('vec4 texel = texture2D( tDiffuse, vUv );',
    'vec4 texel = texture2D( tDiffuse, vUv );\n\t\t\ttexel = any( isnan( texel ) ) || any( isinf( texel ) ) ? vec4( 0.0 ) : min( texel, vec4( 16.0 ) );');
  // EFFECTS: contact shadows, the round lens blur and daytime glow.
  const contact = createContactShadows();
  let rich = false;
  // When the 3D picture is smaller than the screen, FSR scales it up instead of the plain stretch.
  const upscaler = createUpscaler();
  const graded = new THREE.ShaderMaterial({ ...Final, defines: { ...final.defines, TO_TEXTURE: '' },
    uniforms: { ...final.uniforms, toneMappingExposure: { value: renderer.toneMappingExposure } } });
  const gradedQuad = new FullScreenQuad(graded);
  let fsr = false;
  const adaptive = createAdaptive(window.devicePixelRatio || 1, applySize, tier);
  // EFFECTS belongs to the realistic look: its blur and soft shading would muddy the cartoon one.
  adaptive.rich = createEffectsSwitch(tier, (on) => { adaptive.rich = on && !CEL; applySize(); }) && !CEL;
  document.getElementById('effects').hidden = CEL;
  bindCelSwitch();
  bindUltraSwitch();
  let width = 1, height = 1;
  let night = false, dusk = false, shown = scene, eye = camera;
  // By day only what is brighter than a sunlit white wall may glow.
  function setBloom() {
    bloom.enabled = shown === scene && tier !== 'LOW' && !dusk && (night || rich);
    bloom.threshold = night ? 1.1 : 1.6;
  }

  // Only the off-screen picture changes size while driving, so nothing on screen flickers.
  function applySize() {
    const { scale, output } = adaptive;
    if (rich !== adaptive.rich) {
      rich = adaptive.rich;
      target.dispose();
      target.depthTexture?.dispose();
      target.depthTexture = rich ? new THREE.DepthTexture(1, 1, THREE.UnsignedIntType) : null;   // three sizes it
      setBloom();
    }
    if (!adaptive.msaa && target.samples) {
      target.samples = 0;
      target.dispose();
    }
    if (renderer.getPixelRatio() !== output) {
      renderer.setPixelRatio(output);
      renderer.setSize(width, height, false);
    }
    const w = Math.round(width * scale), h = Math.round(height * scale);
    // Making new pictures stalls a phone for up to a tenth of a second, so they are made once at the
    // largest size and only a corner is drawn in. Glow and contact shadows read the whole picture, so
    // while either is on it is the exact size.
    const exact = rich || bloom.enabled;
    const W = exact ? w : Math.round(width * adaptive.max), H = exact ? h : Math.round(height * adaptive.max);
    size(target, w, h, W, H);
    if (exact) bloom.setSize(w, h);
    contact.setSize(rich ? w : 2, rich ? h : 2);
    final.uniforms.lens.value = rich ? height / width : 0;
    final.uniforms.texel.value.set(1 / W, 1 / H);
    final.uniforms.crop.value.set(w / W, h / H);
    final.uniforms.inkWidth.value = Math.max(1, Math.round(h / 600));
    const out = renderer.domElement;
    fsr = adaptive.fsr && out.width > w * 1.05;
    if (fsr) {
      size(upscaler.small, w, h, W, H);
      upscaler.setSize(w, h, out.width, out.height);
    }
    final.uniforms.sharpen.value = fsr ? 0 : 0.12 + 0.2 * Math.min(1, Math.max(0, output / scale - 1));
  }

  function size(picture, w, h, W, H) {
    picture.setSize(W, H);   // does nothing when already this size
    picture.viewport.set(0, 0, w, h);
    picture.scissor.set(0, 0, w, h);
    picture.scissorTest = true;
  }

  function resize() {
    width = canvas.clientWidth || window.innerWidth;
    height = canvas.clientHeight || window.innerHeight;
    renderer.setPixelRatio(adaptive.output);
    renderer.setSize(width, height, false);
    applySize();
    final.uniforms.blur.value = CEL ? 0 : 3.3 / height;
    camera.aspect = width / height;
    camera.fov = width < height ? 52 : 36;   // a tall phone screen needs a wider lens to see the street
    camera.updateProjectionMatrix();
  }

  // Night city: dark blue sky, moonlight, glowing windows and lamps.
  const daySky = scene.background;
  const nightSky = createSkyTexture('#05081c', NIGHT_HAZE);
  function toggleNight() {
    night = !night;
    scene.background = night ? nightSky : daySky;
    setBloom();
    applySize();
    scene.userData.night = night;
    scene.fog.color.set(night ? NIGHT_HAZE : HAZE);
    scene.environment = night || CEL ? darkEnv : env;
    hemi.intensity = CEL ? (night ? 1.0 : 1.55) : (night ? 0.8 : 1.0);
    hemi.color.set(CEL ? (night ? 0x8fa0ff : 0xc6d6ff) : (night ? 0xc3ccf0 : 0xdcebff));
    hemi.groundColor.set(CEL ? (night ? 0x6a58b8 : 0xa8a4e0) : (night ? 0x5c4f66 : 0x8a7a68));
    key.intensity = night ? 1.0 : 2.3;
    key.color.set(night ? 0xc4d2ff : 0xffdcae);
    const lamp = createBrickMaterial('lamp');
    lamp.emissive.set(night ? 0xc89030 : 0x8a6a20);
    lamp.emissiveIntensity = night ? 0.9 : 1;
  }

  // Neon Tokyo and Spooky Hollow go without the glow pass: their lights are already bright, and the
  // screen went black there on a Windows handheld.
  function setDusk(on) {
    dusk = on;
    setBloom();
    applySize();
  }

  // Swap what is drawn: the city or the garage. Bloom stays a city-only effect.
  function showScene(s, c) {
    shown = s;
    eye = c;
    setBloom();
    applySize();
    renderer.shadowMap.needsUpdate = true;
  }

  // The miniature blur is for the high camera; first person turns it off.
  function setBlur(on) { final.uniforms.blur.value = on && !CEL ? 3.3 / height : 0; }

  const diag = createDiag(renderer, target, adaptive, tier);
  // Two and a half times the old draw distance. ?far=1 gives the old one, to compare, and so does a phone
  // that is still slow with everything else turned down.
  const wanted = new URLSearchParams(location.search).get('far') !== '1';
  function setView(far) {
    if (scene.userData.farView === far) return;
    scene.userData.farView = far;
    scene.fog.near = far ? 550 : 220;
    scene.fog.far = far ? 1100 : 480;
    camera.far = far ? 1500 : 600;
    camera.updateProjectionMatrix();
  }
  // Asks for every shader of the city without waiting for them, where the browser can build them aside.
  // A share a call, like warm(): asking for them all at once froze a phone for over 400 ms.
  function precompile(step, steps) {
    const once = new Map();   // one mesh of each material and kind is enough to ask for its shader
    scene.traverse((o) => { if (o.material) once.set([].concat(o.material).map((m) => m.id) + (o.isInstancedMesh ? (o.instanceColor ? 'c' : 'i') : o.isSkinnedMesh ? 's' : ''), o); });
    const some = [...once.values()].filter((o, i) => i % steps === step);   // no lights: the scene's are counted already
    renderer.setRenderTarget(target);
    renderer.compileAsync({ traverse: (f) => some.forEach(f), traverseVisible: () => {} }, camera, scene);
    renderer.setRenderTarget(null);
  }
  // Draws the city once, out of sight behind the garage, so the graphics chip has every shape and
  // shader before GO. A share of it each call (step 0 to steps - 1): all at once was a long freeze.
  function warm(step, steps) {
    const culled = [], hidden = [];
    scene.children.forEach((o, i) => {
      if (i % steps === step) o.traverse((c) => { if (c.frustumCulled) { c.frustumCulled = false; culled.push(c); } });
      else if (o.visible && !holdsLight(o)) { o.visible = false; hidden.push(o); }   // a hidden light would mean new shaders
    });
    renderer.shadowMap.needsUpdate = true;
    renderer.setRenderTarget(target);
    renderer.render(scene, camera);
    if (step === steps - 1) {   // nor does the first nightfall freeze
      if (rich) contact.render(renderer, target, camera);
      bloom.render(renderer, null, target);
    }
    renderer.setRenderTarget(null);
    culled.forEach((c) => { c.frustumCulled = true; });
    hidden.forEach((o) => { o.visible = true; });
    renderer.shadowMap.needsUpdate = true;
  }
  function holdsLight(o) {
    let found = false;
    o.traverse((c) => { found ||= !!c.isLight; });
    return found;
  }

  let frame = 0;
  function update() {
    adaptive.frame(performance.now());
    setView(wanted && adaptive.farView);
    if (frame++ % adaptive.shadowEvery === 0) renderer.shadowMap.needsUpdate = true;
    renderer.setRenderTarget(target);
    renderer.render(shown, eye);
    if (inked) {
      const up = Math.tan(eye.fov * Math.PI / 360) / eye.zoom;
      final.uniforms.view.value.set(up * eye.aspect, up);
      final.uniforms.range.value.set(eye.near, eye.far);
    }
    if (rich) contact.render(renderer, target, eye);
    if (bloom.enabled) bloom.render(renderer, null, target);
    if (fsr) {
      renderer.setRenderTarget(upscaler.small);
      gradedQuad.render(renderer);
      upscaler.run(renderer);
    } else {
      renderer.setRenderTarget(null);
      quad.render(renderer);
    }
    diag?.frame();
  }

  window.addEventListener('resize', resize);
  // An iPad turned round can fire 'resize' before the canvas has its new size, which left the old picture
  // stretched over the new screen. This one reports after layout, so the two always match.
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(() => { if (canvas.clientWidth !== width || canvas.clientHeight !== height) resize(); }).observe(canvas);
  resize();

  return { renderer, scene, camera, update, precompile, warm, resize, follow, setBlur, toggleNight, setDusk, showScene, environment: env };
}
