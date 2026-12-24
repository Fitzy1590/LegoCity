// Moving water: ripples that catch the light, drifting foam and darker troughs, all worked out per
// pixel so the flat sheets need no extra triangles. Used by the river, the harbours and the ocean.
const uTime = { get value() { return (performance.now() / 1000) % 1000; } };

export function ripple(material, key = 'flat') {
  const before = material.onBeforeCompile;
  material.onBeforeCompile = (shader, renderer) => {
    before.call(material, shader, renderer);
    shader.uniforms.uRipple = uTime;
    shader.vertexShader = `varying vec2 vWater;\n${shader.vertexShader}`
      .replace('#include <project_vertex>', '#include <project_vertex>\nvWater = (modelMatrix * vec4(transformed, 1.0)).xz;');
    shader.fragmentShader = `uniform float uRipple; varying vec2 vWater;\n${shader.fragmentShader}`
      .replace('#include <color_fragment>', `#include <color_fragment>
        // Three crossing waves, bent by each other so they never line up into a grid.
        vec2 bend = vWater + 3.0 * vec2(sin(vWater.y * 0.07 + uRipple * 0.6), sin(vWater.x * 0.05 - uRipple * 0.5));
        float wa = dot(bend, vec2(0.21, 0.09)) + uRipple * 1.8;
        float wb = dot(bend, vec2(-0.11, 0.27)) + uRipple * 1.4;
        float wc = dot(bend, vec2(0.33, -0.29)) + uRipple * 2.6;
        float wave = (sin(wa) + sin(wb) * 0.8 + sin(wc) * 0.5) / 2.3;
        vec2 lean = cos(wa) * vec2(0.21, 0.09) + 0.8 * cos(wb) * vec2(-0.11, 0.27) + 0.5 * cos(wc) * vec2(0.33, -0.29);
        diffuseColor.rgb *= 1.0 + wave * 0.3;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.03, 0.55, 0.6), smoothstep(0.1, 0.9, sin(vWater.x * 0.031 + sin(vWater.y * 0.023 + uRipple * 0.2) * 2.0)) * 0.25);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.85, 0.95, 1.0), smoothstep(0.72, 0.96, wave) * 0.55);`)
      .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
        normal = normalize(normal - (viewMatrix * vec4(lean.x, 0.0, lean.y, 0.0)).xyz * 0.55);`);
  };
  // Its own key: the two kinds share this wrapper's text but not their shader.
  material.customProgramCacheKey = () => `water-${key}`;
  material.roughness = 0.42;
  return material;
}
