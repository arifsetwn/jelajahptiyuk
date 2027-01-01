import * as T from "three";
import type { Role } from "./routes";

export type BatikRole = "student" | "scarf";

const PTI_ROUTES = new Set([
  "Prodi PTI",
  "Gedung C",
  "Gedung E",
  "Griya Mahasiswa",
]);

export function isBatikRole(role: Role): role is BatikRole {
  return role === "student" || role === "scarf";
}

export function usesBatikPti(person: {
  role: Role;
  id: number;
  route?: { name: string; solo?: boolean };
}): boolean {
  if (!isBatikRole(person.role)) return false;
  if (person.route) {
    if (person.route.solo) return false;
    if (PTI_ROUTES.has(person.route.name)) return true;
  }
  return person.id % 2 === 0;
}

/**
 * Classify whether a vertex in bind pose belongs to the character's shirt/tunic.
 * RGB values are in normalized 0..1 space from the GLB COLOR_0 attribute.
 */
export function batikShirtMask(
  role: BatikRole,
  r: number,
  g: number,
  b: number,
  y: number,
  z: number,
): number {
  if (role === "student") {
    if (y < 0.78 || y > 1.5) return 0;
    // Teal/blue shirt clusters (#25545f, #47869a, #193d45, #0e1732);
    // cleanly excludes warm peach skin (#d69273), brown backpack (#4a3a24),
    // dark pants (#20201e), and hair (#040302).
    if (b > r + 0.015 && g >= r * 0.92) return 1;
    // Light front shirt placket/buttons (#bcc6ca) on the chest.
    if (y >= 0.9 && y <= 1.4 && z > 0.07 && r > 0.45 && g > 0.45 && b > 0.45) {
      return 1;
    }
    return 0;
  }

  // role === "scarf": covers the full upper shirt (outer olive #746739/#3b3319/#1f1a0b,
  // inner navy front #182032, and waist hem #0d1013) so the batik shirt looks fully buttoned
  // at normal hip length (y >= 0.78), while excluding skin (#be734e) and hijab (#973d2f/#431510).
  if (y < 0.78 || y > 1.36) return 0;
  const isSkin = r > 0.45 && r > g * 1.3 && r > b * 1.7;
  if (isSkin || isScarfHijab(r, g, b, y)) return 0;
  return 1;
}

export function isScarfSkirtHem(
  r: number,
  g: number,
  b: number,
  y: number,
): boolean {
  return (
    y >= 0.38 &&
    y < 0.78 &&
    r > b + 0.035 &&
    g > b + 0.035 &&
    g >= r * 0.74
  );
}

export function isScarfLowerTunic(
  r: number,
  g: number,
  b: number,
  y: number,
): boolean {
  if (y < 0.38 || y >= 0.78) return false;
  const isNavy = b > r + 0.02 && b < 0.35 && r < 0.25;
  return isScarfSkirtHem(r, g, b, y) || isNavy;
}

export function isScarfHijab(
  r: number,
  g: number,
  b: number,
  y: number,
): boolean {
  return y >= 1.22 && y <= 1.66 && r > g * 1.75 && r > b * 1.9;
}

const geometryCache = new WeakMap<T.BufferGeometry, T.BufferGeometry>();

export function prepareBatikGeometry(
  source: T.BufferGeometry,
  role: BatikRole,
): T.BufferGeometry {
  const cached = geometryCache.get(source);
  if (cached) return cached;

  const geo = source.clone();
  const pos = geo.getAttribute("position");
  const col = geo.getAttribute("color");
  const count = pos.count;
  const mask = new Float32Array(count);

  const posClone = role === "scarf" ? pos.clone() : null;
  if (posClone) geo.setAttribute("position", posClone);

  const colorClone =
    role === "scarf" && col ? col.clone() : null;
  if (colorClone) geo.setAttribute("color", colorClone);

  const color = new T.Color();
  const darkHijab = new T.Color("#1a1d22");
  const darkSkirt = new T.Color("#14171d");

  for (let i = 0; i < count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    let r = 0,
      g = 0,
      b = 0;
    if (col) {
      r = col.getX(i);
      g = col.getY(i);
      b = col.getZ(i);
    }
    mask[i] = batikShirtMask(role, r, g, b, y, z);

    // Match the black hijab & tuck old open-front lower tunic cleanly inside the closed black skirt.
    if (colorClone && isScarfHijab(r, g, b, y)) {
      const shade = Math.min(1, Math.max(0.55, r * 1.5));
      color.copy(darkHijab).multiplyScalar(shade);
      colorClone.setXYZ(i, color.r, color.g, color.b);
    } else if (colorClone && isScarfLowerTunic(r, g, b, y)) {
      const shade = Math.min(1, Math.max(0.6, r * 1.6));
      color.copy(darkSkirt).multiplyScalar(shade);
      colorClone.setXYZ(i, color.r, color.g, color.b);
      if (posClone && isScarfSkirtHem(r, g, b, y)) {
        // Tuck the original open-front cardigan flaps inward so they never poke through the closed skirt.
        posClone.setXYZ(i, x * 0.82, y, z * 0.82);
      }
    }
  }
  if (posClone) {
    posClone.needsUpdate = true;
    geo.computeBoundingBox();
    geo.computeBoundingSphere();
  }
  if (colorClone) colorClone.needsUpdate = true;

  geo.setAttribute("aBatik", new T.BufferAttribute(mask, 1));
  geometryCache.set(source, geo);
  return geo;
}

function drawMedallion(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
) {
  ctx.save();
  ctx.translate(cx, cy);

  // Soft dark halo behind the golden emblem
  ctx.fillStyle = "#0a1710";
  ctx.beginPath();
  ctx.arc(0, 0, radius * 1.16, 0, Math.PI * 2);
  ctx.fill();

  // Outer golden sunburst petals (Muhammadiyah/UMS emblem silhouette)
  const rays = 16;
  ctx.fillStyle = "#e6d247";
  for (let i = 0; i < rays; i++) {
    const a = (i / rays) * Math.PI * 2;
    ctx.save();
    ctx.rotate(a);
    ctx.beginPath();
    ctx.moveTo(radius * 0.72, -radius * 0.12);
    ctx.lineTo(radius * 1.08, 0);
    ctx.lineTo(radius * 0.72, radius * 0.12);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Main golden circular medallion
  ctx.fillStyle = "#f2e15e";
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.84, 0, Math.PI * 2);
  ctx.fill();

  // Concentric batik linework rings inside emblem
  ctx.strokeStyle = "#5c5a18";
  ctx.lineWidth = radius * 0.085;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.68, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = "#18331e";
  ctx.lineWidth = radius * 0.065;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.44, 0, Math.PI * 2);
  ctx.stroke();

  // Inner stylized motif dots & calligraphy strokes
  ctx.fillStyle = "#8a7a1d";
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.24, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#faf08c";
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.11, 0, Math.PI * 2);
  ctx.fill();

  // Accent gold dots around the ring
  ctx.fillStyle = "#18331e";
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(
      Math.cos(a) * radius * 0.56,
      Math.sin(a) * radius * 0.56,
      radius * 0.045,
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }

  ctx.restore();
}

function drawScrollDiamond(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  half: number,
) {
  ctx.save();
  ctx.translate(cx, cy);

  // Deep emerald diamond fill
  ctx.fillStyle = "#163b22";
  ctx.beginPath();
  ctx.moveTo(0, -half * 0.88);
  ctx.lineTo(half * 0.88, 0);
  ctx.lineTo(0, half * 0.88);
  ctx.lineTo(-half * 0.88, 0);
  ctx.closePath();
  ctx.fill();

  // Outer vibrant green geometric frame
  ctx.strokeStyle = "#48a642";
  ctx.lineWidth = half * 0.095;
  ctx.beginPath();
  ctx.moveTo(0, -half * 0.9);
  ctx.lineTo(half * 0.9, 0);
  ctx.lineTo(0, half * 0.9);
  ctx.lineTo(-half * 0.9, 0);
  ctx.closePath();
  ctx.stroke();

  // Bright lime inner stepped border
  ctx.strokeStyle = "#88d658";
  ctx.lineWidth = half * 0.045;
  ctx.beginPath();
  ctx.moveTo(0, -half * 0.66);
  ctx.lineTo(half * 0.66, 0);
  ctx.lineTo(0, half * 0.66);
  ctx.lineTo(-half * 0.66, 0);
  ctx.closePath();
  ctx.stroke();

  // Javanese batik ukel/scroll curls in 4 quadrants
  for (let q = 0; q < 4; q++) {
    ctx.save();
    ctx.rotate((q * Math.PI) / 2);

    ctx.strokeStyle = "#6bc44a";
    ctx.lineWidth = half * 0.055;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(0, -half * 0.16);
    ctx.quadraticCurveTo(half * 0.28, -half * 0.22, half * 0.26, -half * 0.44);
    ctx.quadraticCurveTo(half * 0.24, -half * 0.56, half * 0.12, -half * 0.52);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, -half * 0.16);
    ctx.quadraticCurveTo(
      -half * 0.28,
      -half * 0.22,
      -half * 0.26,
      -half * 0.44,
    );
    ctx.quadraticCurveTo(
      -half * 0.24,
      -half * 0.56,
      -half * 0.12,
      -half * 0.52,
    );
    ctx.stroke();

    // Fine cecek (batik dots) in pale yellow-green
    ctx.fillStyle = "#c2eb7a";
    ctx.beginPath();
    ctx.arc(0, -half * 0.42, half * 0.04, 0, Math.PI * 2);
    ctx.arc(half * 0.16, -half * 0.34, half * 0.032, 0, Math.PI * 2);
    ctx.arc(-half * 0.16, -half * 0.34, half * 0.032, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  // Center lime cross-flower motif
  ctx.fillStyle = "#9ae364";
  ctx.beginPath();
  ctx.arc(0, 0, half * 0.1, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

let cachedTexture: T.CanvasTexture | null = null;

/**
 * Procedural 512x512 seamless Batik PTI UMS texture matching the green-gold
 * geometric scroll & Muhammadiyah/UMS emblem motif.
 */
export function getBatikPtiTexture(): T.CanvasTexture {
  if (cachedTexture) return cachedTexture;

  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    // 1. Deep forest-black batik base
    ctx.fillStyle = "#0b1a12";
    ctx.fillRect(0, 0, size, size);

    // Subtle diagonal woven fabric grain
    ctx.strokeStyle = "rgba(42, 112, 58, 0.16)";
    ctx.lineWidth = 2;
    for (let i = -size; i < size * 2; i += 16) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + size, size);
      ctx.stroke();
    }

    // 2. Seamless interlocking green geometric diamonds (4x4 grid, wrapped across edges)
    const step = size / 4; // 128px
    for (let row = -1; row <= 4; row++) {
      for (let col = -1; col <= 4; col++) {
        const cx = col * step + (row % 2 === 0 ? 0 : step / 2);
        const cy = row * step;
        drawScrollDiamond(ctx, cx, cy, step * 0.48);
      }
    }

    // 3. Secondary bright lime-green scroll connectors between diamonds
    ctx.strokeStyle = "#76cc4f";
    ctx.lineWidth = 3;
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 4; col++) {
        const x = col * step + step * 0.5;
        const y = row * step + step * 0.5;
        ctx.beginPath();
        ctx.arc(x, y, 10, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // 4. Staggered golden-yellow UMS/Muhammadiyah emblem medallions (seamless wrap)
    const medallions: [number, number][] = [
      [128, 128],
      [384, 128],
      [0, 384],
      [256, 384],
      [512, 384],
    ];
    for (const [mx, my] of medallions) {
      drawMedallion(ctx, mx, my, 42);
    }
  }

  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.wrapS = T.RepeatWrapping;
  texture.wrapT = T.RepeatWrapping;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  cachedTexture = texture;
  return texture;
}

export function applyBatikMaterial(
  material: T.MeshStandardMaterial,
  texture: T.Texture,
  role: BatikRole,
) {
  const minY = role === "scarf" ? 0.78 : 0.0;
  material.customProgramCacheKey = () => `batik-pti-ums-v2-${role}`;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uBatikMap = { value: texture };
    shader.uniforms.uBatikMinY = { value: minY };

    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
attribute float aBatik;
varying vec3 vBatikPos;
varying float vBatikMask;`,
      )
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
vBatikPos = position;
vBatikMask = aBatik;`,
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
uniform sampler2D uBatikMap;
uniform float uBatikMinY;
varying vec3 vBatikPos;
varying float vBatikMask;`,
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
if (vBatikMask > 0.01 && vBatikPos.y >= uBatikMinY) {
  vec3 bNorm = abs(cross(dFdx(vBatikPos), dFdy(vBatikPos))) + vec3(1e-5);
  vec3 bW = bNorm / (bNorm.x + bNorm.y + bNorm.z);
  float bScale = 2.65;
  vec3 bCol =
    texture2D(uBatikMap, vBatikPos.xy * bScale).rgb * bW.z +
    texture2D(uBatikMap, vBatikPos.zy * bScale).rgb * bW.x +
    texture2D(uBatikMap, vBatikPos.xz * bScale).rgb * bW.y;
  diffuseColor.rgb = mix(diffuseColor.rgb, bCol, smoothstep(0.62, 0.82, vBatikMask));
}`,
      );
  };
  material.needsUpdate = true;
}

let cachedSkirtGeometry: T.BufferGeometry | null = null;
let cachedSkirtMaterial: T.MeshStandardMaterial | null = null;

/**
 * Closed 360-degree A-line black skirt (rok panjang) skinned to the scarf.glb
 * skeleton (Hips=0, LeftUpLeg=14, RightUpLeg=18) so there is no front opening
 * and pants are completely covered while walking or sitting.
 */
export function getBatikSkirtGeometry(): T.BufferGeometry {
  if (cachedSkirtGeometry) return cachedSkirtGeometry;

  const topY = 0.79;
  const bottomY = 0.12;
  const height = topY - bottomY;
  const geo = new T.CylinderGeometry(0.21, 0.275, height, 16, 5, true);
  geo.translate(0, bottomY + height / 2, 0);

  const pos = geo.getAttribute("position");
  const count = pos.count;
  const skinIndices = new Uint16Array(count * 4);
  const skinWeights = new Float32Array(count * 4);

  for (let i = 0; i < count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    // Slightly elliptical cross-section matching body proportions, centered at z=+0.01
    const z = pos.getZ(i) * 0.84 + 0.01;
    pos.setXYZ(i, x, y, z);

    const t = Math.min(1, Math.max(0, (topY - y) / height));
    const legInfluence = 0.72 * t;
    const leftShare = T.MathUtils.clamp(0.5 + x / 0.18, 0, 1);

    const wHips = 1 - legInfluence;
    const wLeft = legInfluence * leftShare;
    const wRight = legInfluence * (1 - leftShare);

    skinIndices[i * 4] = 0; // Hips
    skinIndices[i * 4 + 1] = 14; // LeftUpLeg (+X)
    skinIndices[i * 4 + 2] = 18; // RightUpLeg (-X)
    skinIndices[i * 4 + 3] = 0;

    skinWeights[i * 4] = wHips;
    skinWeights[i * 4 + 1] = wLeft;
    skinWeights[i * 4 + 2] = wRight;
    skinWeights[i * 4 + 3] = 0;
  }

  pos.needsUpdate = true;
  geo.computeVertexNormals();
  geo.setAttribute("skinIndex", new T.Uint16BufferAttribute(skinIndices, 4));
  geo.setAttribute("skinWeight", new T.Float32BufferAttribute(skinWeights, 4));
  cachedSkirtGeometry = geo;
  return geo;
}

export function attachBatikSkirt(object: T.Object3D, skin: T.SkinnedMesh) {
  if (!cachedSkirtMaterial) {
    cachedSkirtMaterial = new T.MeshStandardMaterial({
      color: "#14171d",
      roughness: 0.92,
      flatShading: true,
      side: T.DoubleSide,
    });
  }
  const skirt = new T.SkinnedMesh(getBatikSkirtGeometry(), cachedSkirtMaterial);
  skirt.name = "batik-rok-hitam";
  skirt.frustumCulled = false;
  skirt.bind(skin.skeleton, skin.bindMatrix);
  object.add(skirt);
  return skirt;
}
