import { Color, Vector3 } from "three";

export const DEFAULT_TIME_OF_DAY = 9;

export const TIME_PRESETS = [
  { label: "Pagi", hour: 9 },
  { label: "Siang", hour: 12.5 },
  { label: "Senja", hour: 17.75 },
  { label: "Malam", hour: 21 },
] as const;

export interface DaylightSample {
  sunDir: Vector3;
  sunColor: Color;
  sunIntensity: number;
  shadowStrength: number;
  skyColor: Color;
  groundColor: Color;
  hemiIntensity: number;
  ambientIntensity: number;
  horizonColor: Color;
  middleColor: Color;
  zenithColor: Color;
  fogColor: Color;
  starStrength: number;
}

interface Stop {
  hour: number;
  sunColor: string;
  sunIntensity: number;
  shadowStrength: number;
  skyColor: string;
  groundColor: string;
  hemiIntensity: number;
  ambientIntensity: number;
  horizonColor: string;
  middleColor: string;
  zenithColor: string;
  fogColor: string;
  starStrength: number;
}

const STOPS: Stop[] = [
  {
    hour: 0,
    sunColor: "#9ab8eb",
    sunIntensity: 0.72,
    shadowStrength: 0.35,
    skyColor: "#263a66",
    groundColor: "#1b2434",
    hemiIntensity: 0.52,
    ambientIntensity: 0.34,
    horizonColor: "#182742",
    middleColor: "#0e1a33",
    zenithColor: "#060c1b",
    fogColor: "#16233b",
    starStrength: 1,
  },
  {
    hour: 5,
    sunColor: "#a8b8e4",
    sunIntensity: 0.78,
    shadowStrength: 0.38,
    skyColor: "#3a4c78",
    groundColor: "#2a2c3a",
    hemiIntensity: 0.62,
    ambientIntensity: 0.38,
    horizonColor: "#46496e",
    middleColor: "#263258",
    zenithColor: "#101a36",
    fogColor: "#384162",
    starStrength: 0.65,
  },
  {
    hour: 6.25,
    sunColor: "#ffb884",
    sunIntensity: 1.95,
    shadowStrength: 0.68,
    skyColor: "#ffdcc4",
    groundColor: "#9e8571",
    hemiIntensity: 1.05,
    ambientIntensity: 0.48,
    horizonColor: "#f7c7a3",
    middleColor: "#c2b6d9",
    zenithColor: "#5b7bb5",
    fogColor: "#e6cfc3",
    starStrength: 0,
  },
  {
    // Exact original Jelajah PTI UMS morning lighting
    hour: 9,
    sunColor: "#ffebce",
    sunIntensity: 3.05,
    shadowStrength: 0.8,
    skyColor: "#e3f2ff",
    groundColor: "#c0ac91",
    hemiIntensity: 1.34,
    ambientIntensity: 0.56,
    horizonColor: "#e6efeb",
    middleColor: "#b1d6eb",
    zenithColor: "#699fd0",
    fogColor: "#d6e7ec",
    starStrength: 0,
  },
  {
    hour: 12.5,
    sunColor: "#fff8ea",
    sunIntensity: 3.35,
    shadowStrength: 0.85,
    skyColor: "#ecf7ff",
    groundColor: "#c9bba2",
    hemiIntensity: 1.44,
    ambientIntensity: 0.62,
    horizonColor: "#e3f3f7",
    middleColor: "#96cef0",
    zenithColor: "#478ed1",
    fogColor: "#d9eef5",
    starStrength: 0,
  },
  {
    hour: 15.75,
    sunColor: "#ffe0b3",
    sunIntensity: 2.85,
    shadowStrength: 0.78,
    skyColor: "#e7ecfa",
    groundColor: "#b89f82",
    hemiIntensity: 1.24,
    ambientIntensity: 0.52,
    horizonColor: "#f0e1cc",
    middleColor: "#adc9e3",
    zenithColor: "#5a8bc2",
    fogColor: "#dfd9cf",
    starStrength: 0,
  },
  {
    // Golden hour / Senja Solo
    hour: 17.75,
    sunColor: "#ff9b57",
    sunIntensity: 2.25,
    shadowStrength: 0.72,
    skyColor: "#ffc9a3",
    groundColor: "#8a6d62",
    hemiIntensity: 0.98,
    ambientIntensity: 0.44,
    horizonColor: "#f59d6c",
    middleColor: "#c47e96",
    zenithColor: "#425285",
    fogColor: "#d99e8b",
    starStrength: 0.1,
  },
  {
    hour: 19,
    sunColor: "#98a9df",
    sunIntensity: 0.92,
    shadowStrength: 0.42,
    skyColor: "#434f7d",
    groundColor: "#2d2f42",
    hemiIntensity: 0.64,
    ambientIntensity: 0.36,
    horizonColor: "#48446e",
    middleColor: "#242c54",
    zenithColor: "#0e1630",
    fogColor: "#333859",
    starStrength: 0.75,
  },
  {
    hour: 21,
    sunColor: "#9ab8eb",
    sunIntensity: 0.75,
    shadowStrength: 0.35,
    skyColor: "#2a3f6e",
    groundColor: "#1d2638",
    hemiIntensity: 0.54,
    ambientIntensity: 0.34,
    horizonColor: "#1a2a47",
    middleColor: "#101d38",
    zenithColor: "#070e20",
    fogColor: "#182640",
    starStrength: 1,
  },
  {
    hour: 24,
    sunColor: "#9ab8eb",
    sunIntensity: 0.72,
    shadowStrength: 0.35,
    skyColor: "#263a66",
    groundColor: "#1b2434",
    hemiIntensity: 0.52,
    ambientIntensity: 0.34,
    horizonColor: "#182742",
    middleColor: "#0e1a33",
    zenithColor: "#060c1b",
    fogColor: "#16233b",
    starStrength: 1,
  },
];

const PARSED_STOPS = STOPS.map((s) => ({
  ...s,
  sunColorObj: new Color(s.sunColor),
  skyColorObj: new Color(s.skyColor),
  groundColorObj: new Color(s.groundColor),
  horizonColorObj: new Color(s.horizonColor),
  middleColorObj: new Color(s.middleColor),
  zenithColorObj: new Color(s.zenithColor),
  fogColorObj: new Color(s.fogColor),
}));

export function normalizeHour(hour: number): number {
  if (!Number.isFinite(hour)) return DEFAULT_TIME_OF_DAY;
  if (hour === 24) return 24;
  return ((hour % 24) + 24) % 24;
}

export function formatClock(hour: number): string {
  const h = normalizeHour(hour);
  const totalMinutes = Math.round(h * 60) % (24 * 60);
  const hh = Math.floor(totalMinutes / 60);
  const mm = totalMinutes % 60;
  return `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
}

export function timeLabel(hour: number): string {
  const h = normalizeHour(hour) % 24;
  if (h >= 4.5 && h < 6) return "Subuh";
  if (h >= 6 && h < 10.5) return "Pagi";
  if (h >= 10.5 && h < 14.5) return "Siang";
  if (h >= 14.5 && h < 17.25) return "Sore";
  if (h >= 17.25 && h < 18.75) return "Senja";
  return "Malam";
}

export function createDaylightSample(): DaylightSample {
  return {
    sunDir: new Vector3(-0.78, 1, 0.62).normalize(),
    sunColor: new Color("#ffebce"),
    sunIntensity: 3.05,
    shadowStrength: 0.8,
    skyColor: new Color("#e3f2ff"),
    groundColor: new Color("#c0ac91"),
    hemiIntensity: 1.34,
    ambientIntensity: 0.56,
    horizonColor: new Color("#e6efeb"),
    middleColor: new Color("#b1d6eb"),
    zenithColor: new Color("#699fd0"),
    fogColor: new Color("#d6e7ec"),
    starStrength: 0,
  };
}

export function sunDirectionForHour(hour: number, target = new Vector3()): Vector3 {
  const h = normalizeHour(hour) % 24;
  if (Math.abs(h - DEFAULT_TIME_OF_DAY) < 1e-4) {
    return target.set(-0.78, 1, 0.62).normalize();
  }
  if (h >= 6 && h <= 18) {
    // Daytime sun arc: rises in the east (-X) at 06:00, zenith near 12:00, sets in the west (+X) at 18:00.
    // Calibrated so 09:00 aligns closely with the original morning vector (-0.78, 1, 0.62).
    const progress = (h - 6) / 12; // 0..1
    const angle = progress * Math.PI; // 0..pi
    const x = -Math.cos(angle) * 1.1;
    const y = Math.max(0.24, Math.sin(angle) * 1.35 + 0.05);
    const z = 0.62 - 0.14 * Math.sin(angle);
    return target.set(x, y, z).normalize();
  }
  // Nighttime cool moonlight arc: stays comfortably above horizon for clean 3D depth.
  const nightProgress = h > 18 ? (h - 18) / 12 : (h + 6) / 12;
  const angle = nightProgress * Math.PI;
  const x = -Math.cos(angle) * 0.85;
  const y = 0.55 + Math.sin(angle) * 0.55;
  const z = -0.45;
  return target.set(x, y, z).normalize();
}

export function sampleDaylight(
  hour: number,
  out: DaylightSample = createDaylightSample(),
): DaylightSample {
  const h = normalizeHour(hour);
  let i = 0;
  while (i < PARSED_STOPS.length - 2 && PARSED_STOPS[i + 1].hour < h) i++;
  const a = PARSED_STOPS[i];
  const b = PARSED_STOPS[i + 1];
  const span = Math.max(1e-4, b.hour - a.hour);
  const t = Math.min(1, Math.max(0, (h - a.hour) / span));

  sunDirectionForHour(h, out.sunDir);
  out.sunColor.copy(a.sunColorObj).lerp(b.sunColorObj, t);
  out.sunIntensity = a.sunIntensity + (b.sunIntensity - a.sunIntensity) * t;
  out.shadowStrength =
    a.shadowStrength + (b.shadowStrength - a.shadowStrength) * t;
  out.skyColor.copy(a.skyColorObj).lerp(b.skyColorObj, t);
  out.groundColor.copy(a.groundColorObj).lerp(b.groundColorObj, t);
  out.hemiIntensity = a.hemiIntensity + (b.hemiIntensity - a.hemiIntensity) * t;
  out.ambientIntensity =
    a.ambientIntensity + (b.ambientIntensity - a.ambientIntensity) * t;
  out.horizonColor.copy(a.horizonColorObj).lerp(b.horizonColorObj, t);
  out.middleColor.copy(a.middleColorObj).lerp(b.middleColorObj, t);
  out.zenithColor.copy(a.zenithColorObj).lerp(b.zenithColorObj, t);
  out.fogColor.copy(a.fogColorObj).lerp(b.fogColorObj, t);
  out.starStrength = a.starStrength + (b.starStrength - a.starStrength) * t;
  return out;
}
