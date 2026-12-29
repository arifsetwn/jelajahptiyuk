import {
  DataTexture,
  EquirectangularReflectionMapping,
  LinearFilter,
  LinearMipmapLinearFilter,
  RepeatWrapping,
  SRGBColorSpace,
} from "three";

export type Finish = "asphalt" | "paving" | "plaster" | "tile" | "grass";
const byte = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
function repeat(data: Uint8Array, n: number, color: boolean) {
  const t = new DataTexture(data, n, n);
  if (color) t.colorSpace = SRGBColorSpace;
  t.wrapS = t.wrapT = RepeatWrapping;
  t.magFilter = LinearFilter;
  t.minFilter = LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = color ? 2 : 1;
  t.needsUpdate = true;
  return t;
}

// Periodic noise and its central differences share the same repeat boundary.
// The scalar field is generated once per surface, never inside the frame loop.
export function surfaceMaps(kind: Finish, detail: boolean) {
  const n = detail ? 512 : 256;
  const rgba = new Uint8Array(n * n * 4);
  const relief = detail && kind !== "grass" ? new Float32Array(n * n) : null;
  let seed = 1789;
  function noise() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296 - 0.5;
  }
  const patch = Float32Array.from({ length: 256 }, noise);
  const sample = (x: number, y: number) => patch[(y & 15) * 16 + (x & 15)];
  const wave = Float32Array.from({ length: n }, (_, i) =>
    Math.sin((2 * Math.PI * i) / n),
  );
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const k = y * n + x,
        u = x / n,
        v = y / n;
      const grain = noise();
      const broad =
        wave[(x + 2 * y) % n] * wave[(y + 3 * x) % n] +
        0.6 * wave[(x * 5 + 3 * y) % n];
      const i = Math.floor(u * 16),
        j = Math.floor(v * 16);
      const a = u * 16 - i,
        b = v * 16 - j;
      const mottled =
        (1 - b) * ((1 - a) * sample(i, j) + a * sample(i + 1, j)) +
        b * ((1 - a) * sample(i, j + 1) + a * sample(i + 1, j + 1));
      let value = 242 + grain * 15 + mottled * 10,
        height = grain * 0.08;
      if (kind === "asphalt") {
        const grit = sample(x >> 1, y >> 1) * 0.35 + grain;
        value = 197 + grit * 68 + broad * 6 + mottled * 18;
        height = grit * 0.28;
      } else if (kind === "paving") {
        // Six half-metre concrete slabs per three-metre repeat.
        const px = u * 6,
          py = v * 6;
        const edge = Math.min(
          Math.abs(px - Math.round(px)),
          Math.abs(py - Math.round(py)),
        );
        const joint = Math.max(0, 1 - edge / 0.036);
        value =
          229 +
          grain * 21 +
          sample(Math.floor(px), Math.floor(py)) * 19 -
          joint * 83;
        height = grain * 0.1 - joint * 0.8;
      } else if (kind === "tile") {
        const col = u * 10,
          row = v * 8;
        const seam = Math.max(0, 1 - Math.abs(row - Math.round(row)) / 0.09);
        const roll = wave[(10 * x) % n];
        value =
          224 +
          roll * 18 +
          grain * 12 +
          sample(Math.floor(col), Math.floor(row)) * 15 -
          seam * 62;
        height = roll * 0.88 - seam * 0.9 + grain * 0.035;
      } else if (kind === "grass") {
        value = 224 + grain * 36 + mottled * 36 + broad * 7;
      }
      rgba[4 * k] = byte(value);
      rgba[4 * k + 1] = byte(value + (kind === "grass" ? 5 : 0));
      rgba[4 * k + 2] = byte(value + (kind === "grass" ? mottled * 20 : 0));
      rgba[4 * k + 3] = 255;
      if (relief) relief[k] = height;
    }
  const map = repeat(rgba, n, true);
  if (detail && kind === "grass") map.anisotropy = 1;
  if (!relief) return { map, normalMap: null };
  const normal = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const dx =
        relief[y * n + ((x + n - 1) % n)] - relief[y * n + ((x + 1) % n)];
      const dy =
        relief[((y + n - 1) % n) * n + x] - relief[((y + 1) % n) * n + x];
      const f = 127 / Math.hypot(dx, dy, 1);
      const k = 4 * (y * n + x);
      normal[k] = byte(128 + dx * f);
      normal[k + 1] = byte(128 + dy * f);
      normal[k + 2] = byte(128 + f);
      normal[k + 3] = 255;
    }
  return { map, normalMap: repeat(normal, n, false) };
}

// A small synthetic morning panorama for the glass, with a soft tree line.
export function skyReflection() {
  const data = new Uint8Array(128 * 64 * 4);
  for (let y = 0; y < 64; y++)
    for (let x = 0; x < 128; x++) {
      const angle = (x * Math.PI) / 64;
      const ridge = 32 + Math.sin(5 * angle) + 2 * Math.cos(13 * angle);
      const sky = y > ridge;
      const t = Math.max(0, y - 32) / 32;
      const cloud =
        18 * Math.sin(4 * angle + y * 0.45) * Math.cos(7 * angle - y * 0.22);
      data.set(
        sky
          ? [byte(231 - 116 * t + cloud), byte(241 - 68 * t + cloud), 249, 255]
          : [61, 83, 75, 255],
        4 * (y * 128 + x),
      );
    }
  const map = new DataTexture(data, 128, 64);
  map.colorSpace = SRGBColorSpace;
  map.mapping = EquirectangularReflectionMapping;
  map.magFilter = map.minFilter = LinearFilter;
  map.needsUpdate = true;
  return map;
}
