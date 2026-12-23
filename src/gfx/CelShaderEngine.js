import * as THREE from 'three';

// The cartoon (cel-shaded) look, on unless switched off with menu > CARTOON. It changes three's own
// shader parts before anything is compiled, so every brick, vehicle and instanced mesh gets it with no
// extra draw calls. Changing it restarts the game, which is what rebuilds the shaders.
// Outlines come from the depth of the picture already drawn (see INK), not from drawing each model a
// second time: that would double the triangles, and splits apart on hard-edged bricks.
const KEY = 'legocity.cel';
let on = true;
try { on = localStorage.getItem(KEY) !== 'false'; } catch { /* private mode, or no page at all */ }
export const CEL = on;

export function bindCelSwitch() {
  const button = document.getElementById('cel');
  button.classList.toggle('off', !CEL);
  button.setAttribute('aria-pressed', CEL);
  button.addEventListener('click', () => {
    try { localStorage.setItem(KEY, !CEL); } catch { return; /* nothing to remember it with */ }
    location.reload();
  });
}

function swap(chunk, from, to) {
  const code = THREE.ShaderChunk[chunk];
  if (!code.includes(from)) console.error(`cartoon look: ${chunk} has changed`);
  THREE.ShaderChunk[chunk] = code.replaceAll(from, to);
}

if (CEL) {
  // Three flat steps of light (shade, middle, bright) and one hard-edged glint on shiny plastic.
  swap('lights_physical_pars_fragment', `float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;`, `float nl = dot( geometryNormal, directLight.direction );
	float dotNL = smoothstep(0.0, 0.03, nl) * 0.62 + smoothstep(0.5, 0.53, nl) * 0.38;
	vec3 irradiance = dotNL * directLight.color;
	float glint = smoothstep(0.965, 0.972, dot(geometryNormal, normalize(directLight.direction + geometryViewDir))) * step(0.01, nl) * (1.0 - smoothstep(0.3, 0.5, material.roughness));`);
  swap('lights_physical_pars_fragment', 'reflectedLight.directSpecular += irradiance * BRDF_GGX', 'reflectedLight.directSpecular += glint * 0.16 * directLight.color + 0.0 * BRDF_GGX');
  swap('lights_physical_pars_fragment', 'clearcoatSpecularDirect += ccIrradiance', 'clearcoatSpecularDirect += 0.0 * ccIrradiance');
  // Shadows with a crisp edge.
  const shadow = 'getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] )';
  swap('lights_fragment_begin', `? ${shadow}`, `? smoothstep(0.4, 0.6, ${shadow})`);
}

// Ink lines, inside the final pass. `inv` is one over the distance: exactly straight across any flat
// face, so a face never draws lines on itself. A jump is an outline, a fold is a finer crease.
export const INK = /* glsl */`
  uniform highp sampler2D tDepth;   // phones read it at half precision otherwise: stripes everywhere
  uniform vec2 view;        // tangents of half the view angle, across and up
  uniform vec2 range;       // camera near and far
  uniform float inkWidth;   // line width in picture pixels, a whole number
  float inv(vec2 o) { return (range.y - texture2D(tDepth, min(uv + o * texel, crop - 0.5 * texel)).x * (range.y - range.x)) / (range.x * range.y); }
  vec3 face(float wx, float wy, float w) {
    vec2 at = (vUv * 2.0 - 1.0) * view;
    return normalize(vec3(wx, wy, w - wx * at.x - wy * at.y));
  }
  vec3 ink(vec3 c) {
    float R = inkWidth;
    float w0 = inv(vec2(0.0)), wr = inv(vec2(R, 0.0)), wl = inv(vec2(-R, 0.0)), wu = inv(vec2(0.0, R)), wd = inv(vec2(0.0, -R));
    // How far apart the two sides are, against how far away they are.
    float gap = max(abs(wr + wl - 2.0 * w0), abs(wu + wd - 2.0 * w0)) / w0;
    if (gap < 0.0008) return c;   // a flat face: nothing more to work out
    float far = 1.0 / max(w0, 0.0005);
    vec2 per = 1.0 / (2.0 * view * R * texel / crop);
    float ar = (wr - w0) * per.x, al = (w0 - wl) * per.x, au = (wu - w0) * per.y, ad = (w0 - wd) * per.y;
    float fold = 1.0 - min(dot(face(ar, au, w0), face(al, ad, w0)), dot(face(ar, ad, w0), face(al, au, w0)));
    float outline = smoothstep(0.012, 0.03, gap) * (1.0 - smoothstep(350.0, 900.0, far));
    float crease = smoothstep(0.25, 0.5, fold) * (1.0 - smoothstep(90.0, 230.0, far)) * smoothstep(0.0008, 0.002, gap);
    return mix(c, c * c * vec3(0.10, 0.09, 0.2) + vec3(0.006, 0.005, 0.02), max(outline, crease * 0.75) * 0.92);
  }`;
