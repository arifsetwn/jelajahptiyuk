// Finer looks for the character's materials than plain glTF can describe: light that bleeds
// through skin, pores, woven cloth, and soft hair edges. Matched by material name in the model.
import * as THREE from 'three';

const N = 128;

/** Deterministic tiling height field (0..1) with mipmaps. */
function heightTexture(height) {
  const data = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    data.fill(THREE.MathUtils.clamp(height(x, y), 0, 1) * 255, (y * N + x) * 4, (y * N + x) * 4 + 4);
  }
  const t = new THREE.DataTexture(data, N, N);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}

function random(seed) {
  return () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
}

/** Skin cells: ridges between scattered points, as seen on a cheek up close. */
function poreTexture() {
  const rnd = random(11);
  const dots = Array.from({ length: 220 }, () => [rnd() * N, rnd() * N, 0.6 + rnd() * 0.4]);
  const wrap = (d) => { d = Math.abs(d); return Math.min(d, N - d); };
  return heightTexture((x, y) => {
    let a = 1e9, b = 1e9;
    for (const [px, py] of dots) {
      const u = wrap(x - px), v = wrap(y - py), d = Math.sqrt(u * u + v * v);
      if (d < a) { b = a; a = d; } else if (d < b) b = d;
    }
    return Math.min((b - a) / 5, 1) * 0.7 + 0.3 * Math.min(a / 3, 1);
  });
}

/** Plain weave, sixteen threads each way, no two quite alike. */
function weaveTexture() {
  const rnd = random(5);
  const T = 16, w = N / T;
  const across = Array.from({ length: T }, () => 0.75 + rnd() * 0.25);
  const down = Array.from({ length: T }, () => 0.75 + rnd() * 0.25);
  return heightTexture((x, y) => {
    const i = Math.floor(x / w), j = Math.floor(y / w);
    const u = Math.sin(((x + 0.5) / w - i) * Math.PI), v = Math.sin(((y + 0.5) / w - j) * Math.PI);
    return ((i + j) % 2 ? u * across[i] * (0.55 + 0.45 * v) : v * down[j] * (0.55 + 0.45 * u));
  });
}

const DETAIL = /* glsl */`
  uniform sampler2D detailMap;
  uniform vec2 detailScale; // tiles per UV unit, depth in metres
  float detailHeight;
  vec3 detailNormal(vec3 p, vec3 n) {
    vec2 uv = vMapUv * detailScale.x, dx = dFdx(uv), dy = dFdy(uv);
    detailHeight = texture2D(detailMap, uv).r;
    vec2 dh = detailScale.y * vec2(texture2D(detailMap, uv + dx).r - detailHeight, texture2D(detailMap, uv + dy).r - detailHeight);
    vec3 px = dFdx(p), py = dFdy(p);
    vec3 r1 = cross(py, n), r2 = cross(n, px);
    float det = dot(px, r1);
    vec3 slope = (dh.x * r1 + dh.y * r2) / (det + sign(det) * 1e-12);
    return normalize(n - slope * min(1.0, 0.6 / max(length(slope), 1e-6))); // edge-on pixels stay calm
  }
`;

function addDetail(shader, map, tiles, depth, shade) {
  shader.uniforms.detailMap = { value: map };
  shader.uniforms.detailScale = { value: new THREE.Vector2(tiles, depth) };
  shader.fragmentShader = shader.fragmentShader
    .replace('void main() {', `${DETAIL}\nvoid main() {`)
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      normal = detailNormal(-vViewPosition, normal);
      diffuseColor.rgb *= mix(1.0, 0.55 + detailHeight, ${shade.toFixed(2)});`);
}

// Light scatters under skin, red the furthest: shadows end in a warm, soft edge instead of a line.
const SCATTER = THREE.ShaderChunk.lights_physical_pars_fragment.replace(
  'vec3 irradiance = dotNL * directLight.color;',
  `const vec3 bleed = vec3(0.22, 0.09, 0.05);
   float facing = dot(geometryNormal, directLight.direction);
   vec3 irradiance = pow(saturate((facing + bleed) / (1.0 + bleed)), 1.0 + bleed) * directLight.color;`)
  // the gloss on top does not scatter: without this it blows up into red sparks past the shadow line
  .replace('reflectedLight.directSpecular += irradiance * specularBRDF', 'reflectedLight.directSpecular += dotNL * directLight.color * specularBRDF');

// Skin from close by has two glosses: a broad one, and a tight one of oil on nose, forehead and lips.
const OILED = SCATTER.replace(/reflectedLight\.directSpecular \+= dotNL \* directLight\.color \* specularBRDF([^;]*);/, `reflectedLight.directSpecular += dotNL * directLight.color * specularBRDF$1 * 0.8;
   PhysicalMaterial oil = material; oil.roughness = max(material.roughness * 0.55, 0.12);
   reflectedLight.directSpecular += dotNL * directLight.color * 0.35 * BRDF_GGX(directLight.direction, geometryViewDir, geometryNormal, oil);`);

// Lines on forehead, brow and cheeks deepen as the face moves. They are the spare channels of the roughness picture.
const CREASE = /* glsl */`
  uniform vec3 crease;
  float creaseAt(vec2 uv) {
    vec2 h = texture2D(roughnessMap, uv).rb;
    float between = step(uv.x, 0.2) * step(abs(uv.y - 0.5), 0.02);
    return h.x * crease.x + h.y * mix(crease.y, crease.z, between);
  }
  vec3 creased(vec3 p, vec3 n) {
    if (crease.x + crease.y + crease.z < 0.02) return n;
    vec2 dx = dFdx(vMapUv), dy = dFdy(vMapUv);
    float h = creaseAt(vMapUv);
    vec2 dh = -0.0011 * vec2(creaseAt(vMapUv + dx) - h, creaseAt(vMapUv + dy) - h);
    vec3 px = dFdx(p), py = dFdy(p), r1 = cross(py, n), r2 = cross(n, px);
    float det = dot(px, r1);
    vec3 slope = (dh.x * r1 + dh.y * r2) / (det + sign(det) * 1e-12);
    return normalize(n - slope * min(1.0, 0.7 / max(length(slope), 1e-6)));
  }
`;

/** Read the face as it is now, whoever moved it. */
function feel(mesh, crease, folds = 1) {
  const at = mesh.morphTargetDictionary, w = mesh.morphTargetInfluences, of = (n) => w[at[n]] ?? 0;
  const both = (n) => of(n) + (of(`${n}L`) + of(`${n}R`)) / 2;
  crease.value.set(both('browUp') + of('browInnerUp') * 0.45, both('smile') * 0.2 + of('mouthWide') * 0.2 + both('sneer') * 0.3 + both('squint') * 0.12, both('browDown') + of('browInnerUp') * 0.35)
    .clampScalar(0, 1.3).multiplyScalar(folds);
}

// The tiny hairs on cloth catch light at its edge.
const FUZZ = THREE.ShaderChunk.lights_physical_pars_fragment.replace('vec3 irradiance = dotNL * directLight.color;',
  'vec3 irradiance = dotNL * directLight.color * (1.0 + 0.7 * pow(1.0 - saturate(dot(geometryNormal, geometryViewDir)), 3.0));');

// The iris lies behind the clear front of the eye: seen from the side it shifts, as through water.
const IRIS = /* glsl */`
  vec3 eyeN = normalize(vNormal), eyeV = normalize(vViewPosition), eyeIn = refract(-eyeV, eyeN, 0.75);
  vec3 eyeX = dFdx(-vViewPosition), eyeY = dFdy(-vViewPosition), eyeA = cross(eyeY, eyeN), eyeB = cross(eyeN, eyeX);
  vec2 uvX = dFdx(vMapUv), uvY = dFdy(vMapUv), eyeC = vMapUv.x > vMapUv.y ? vec2(0.7051, 0.2969) : vec2(0.2910, 0.7090);
  float eyeD = dot(eyeX, eyeA), eyeR = distance(vMapUv, eyeC) / 0.1133;
  vec3 eyeStep = eyeIn * 0.0016 * (1.0 - smoothstep(0.55, 1.1, eyeR)) / max(-dot(eyeIn, eyeN), 0.3);
  vec2 eyeUv = vMapUv + vec2(dot(eyeStep, eyeA * uvX.x + eyeB * uvY.x), dot(eyeStep, eyeA * uvX.y + eyeB * uvY.y)) / (eyeD + sign(eyeD) * 1e-14);
  vec4 sampledDiffuseColor = textureGrad(map, eyeUv, uvX, uvY);
  diffuseColor *= sampledDiffuseColor;`;

// Hair shines in bands across the strands (Kajiya-Kay): a sharp one the colour of the light and a
// broad one tinted by the hair. Strands run along V in the model's hair texture.
const SHINE = THREE.ShaderChunk.lights_physical_pars_fragment.replace(
  'reflectedLight.directSpecular += irradiance * specularBRDF * material.multiScatteringCompensation;',
  `vec3 halfway = normalize(directLight.direction + geometryViewDir);
   vec2 along = vec2(dot(normalize(hairStrand + geometryNormal * (hairShift - 0.12)), halfway),
                     dot(normalize(hairStrand + geometryNormal * (hairShift + 0.10)), halfway));
   vec2 band = pow(sqrt(max(1.0 - along * along, 0.0)), vec2(160.0, 28.0));
   reflectedLight.directSpecular += irradiance * (0.030 * band.x + vec3(0.014, 0.012, 0.010) * band.y) * hairGloss;`);

function addShine(shader) {
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', '#include <common>\nvec3 hairStrand; float hairShift; float hairGloss;')
    .replace('#include <lights_physical_pars_fragment>', SHINE)
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      vec2 du = vec2(dFdx(vMapUv.x), dFdy(vMapUv.x));
      vec3 strand = dFdy(-vViewPosition) * du.x - dFdx(-vViewPosition) * du.y;
      strand -= normal * dot(strand, normal);
      hairStrand = strand / max(length(strand), 1e-9);
      float tone = dot(sampledDiffuseColor.rgb, vec3(0.333));
      hairShift = clamp((tone - 0.02) * 6.0, -0.15, 0.25);
      hairGloss = clamp(tone * 45.0, 0.2, 2.0);`);
}

const refined = new WeakSet();
const textures = {}; // drawn once and shared by every character on the page

/**
 * Upgrade the materials of a loaded character.glb in place. Safe to call again, for example after
 * cloning materials to recolour them: three.js does not copy shader changes to a clone.
 */
export function refineMaterials(root) {
  root.traverse((o) => {
    if (!o.isMesh) return;
    for (const m of [o.material].flat()) refine(m);
  });
}

function refine(m) {
  if (refined.has(m)) return;
  if (m.map) m.map.anisotropy = 8;
  const fine = Boolean(m.userData.detail); // of the close-up copy, tools/character/nyata.py
  if (m.name === 'Skin') {
    if (fine) m.userData.crease = { value: new THREE.Vector3() }; // raised brows, smile, frown; set while drawing
    if (fine) m.onBeforeRender = (renderer, scene, camera, geometry, mesh) => { if (mesh.morphTargetDictionary) feel(mesh, m.userData.crease, m.userData.folds); }; // on the material, so that copies of him have them too
    const pores = textures.pores ??= poreTexture();
    m.onBeforeCompile = (s) => {
      // the close-up copy has its pores in its own picture; what is added is the net between them
      if (fine) addDetail(s, pores, 90, 0.000018, 0.02); else addDetail(s, pores, 60, 0.00005, 0.025);
      s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_pars_fragment>', fine ? OILED : SCATTER);
      if (fine) {
        s.uniforms.crease = m.userData.crease;
        s.fragmentShader = s.fragmentShader.replace('void main() {', `${CREASE}\nvoid main() {`)
          .replace('normal = detailNormal(', 'normal = creased(-vViewPosition, normal);\n      normal = detailNormal(')
          .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n      reflectedLight.indirectSpecular *= vColor.r * smoothstep(0.35, 0.95, vColor.r);');
      }
    };
  } else if (m.name === 'Clothes') {
    const weave = textures.weave ??= weaveTexture();
    m.onBeforeCompile = (s) => {
      addDetail(s, weave, fine ? 130 : 90, fine ? 0.00022 : 0.0003, fine ? 0.35 : 0.5);
      if (fine) s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_pars_fragment>', FUZZ);
    };
  } else if (fine && m.userData.weave) { // any other cloth of a close-up copy; how fine depends on how its picture is laid out
    const weave = textures.weave ??= weaveTexture();
    m.onBeforeCompile = (s) => {
      addDetail(s, weave, m.userData.weave, 0.00016, 0.22);
      s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_pars_fragment>', FUZZ);
    };
  } else if (m.name === 'Cuffs' && fine) {
    m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_pars_fragment>', FUZZ); };
  } else if (m.name === 'Eyes') {
    m.envMapIntensity = fine ? 0.45 : m.userData.glint ? 0.7 : 2.2; // wet
    if (!m.userData.glint) m.onBeforeCompile = (s) => { // a window of light in each eye, wherever the camera is, as bright as the light that falls on the eye
      s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        vec3 bounce = reflect(-normalize(vViewPosition), normal);
        float lit = dot(reflectedLight.directDiffuse + reflectedLight.indirectDiffuse, vec3(1.0)) / max(dot(diffuseColor.rgb, vec3(1.0)), 0.01);
        reflectedLight.directSpecular += 0.8 * min(1.4 * lit, 1.0) * smoothstep(0.984, 0.994, dot(bounce, normalize(vec3(-0.22, -0.24, 0.94)))) * vColor.r;`);
      if (fine) s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', IRIS);
    };
  } else if (m.name === 'Hair' || m.name === 'HairCap') {
    if (m.name === 'Hair') m.onBeforeCompile = addShine;
    m.alphaToCoverage = true; // feathered tips where the canvas is antialiased
    Object.assign(m, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor,
      blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor }); // but keep the canvas itself opaque
  } else return;
  m.customProgramCacheKey = () => `character-${fine && m.userData.weave ? 'weave' : m.name}${m.userData.glint ? '-glint' : ''}${fine ? '-fine' : ''}`;
  refined.add(m);
  m.needsUpdate = true;
}
