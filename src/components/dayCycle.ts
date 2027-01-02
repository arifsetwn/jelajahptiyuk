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
  lampStrength: number;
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
  lampStrength: number;
}

const STOPS: Stop[] = [
  {
    hour: 0,
    sunColor: "#9fb6de",
    sunIntensity: 0.34,
    shadowStrength: 0.28,
    skyColor: "#111521",
    groundColor: "#0a0b0f",
    hemiIntensity: 0.26,
    ambientIntensity: 0.18,
    horizonColor: "#090b10",
    middleColor: "#040509",
    zenithColor: "#010205",
    fogColor: "#080a10",
    starStrength: 1,
    lampStrength: 1,
  },
  {
    hour: 4.75,
    sunColor: "#a2b2d8",
    sunIntensity: 0.42,
    shadowStrength: 0.32,
    skyColor: "#1c2338",
    groundColor: "#14151c",
    hemiIntensity: 0.36,
    ambientIntensity: 0.24,
    horizonColor: "#1a1d2b",
    middleColor: "#0c0f1b",
    zenithColor: "#04060d",
    fogColor: "#161926",
    starStrength: 0.72,
    lampStrength: 0.85,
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
    lampStrength: 0,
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
    lampStrength: 0,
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
    lampStrength: 0,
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
    lampStrength: 0,
  },
  {
    // Golden hour / Senja Solo
    hour: 17.75,
    sunColor: "#ff9b57",
    sunIntensity: 2.15,
    shadowStrength: 0.7,
    skyColor: "#ffc9a3",
    groundColor: "#8a6d62",
    hemiIntensity: 0.94,
    ambientIntensity: 0.42,
    horizonColor: "#f09460",
    middleColor: "#9c6278",
    zenithColor: "#283052",
    fogColor: "#cf937e",
    starStrength: 0.15,
    lampStrength: 0.45,
  },
  {
    hour: 19,
    sunColor: "#96a6d4",
    sunIntensity: 0.48,
    shadowStrength: 0.32,
    skyColor: "#1b2033",
    groundColor: "#12131a",
    hemiIntensity: 0.34,
    ambientIntensity: 0.22,
    horizonColor: "#181a26",
    middleColor: "#0a0c16",
    zenithColor: "#03050a",
    fogColor: "#141621",
    starStrength: 0.82,
    lampStrength: 0.95,
  },
  {
    hour: 21,
    sunColor: "#9fb6de",
    sunIntensity: 0.34,
    shadowStrength: 0.28,
    skyColor: "#111521",
    groundColor: "#0a0b0f",
    hemiIntensity: 0.26,
    ambientIntensity: 0.18,
    horizonColor: "#090b10",
    middleColor: "#040509",
    zenithColor: "#010205",
    fogColor: "#080a10",
    starStrength: 1,
    lampStrength: 1,
  },
  {
    hour: 24,
    sunColor: "#9fb6de",
    sunIntensity: 0.34,
    shadowStrength: 0.28,
    skyColor: "#111521",
    groundColor: "#0a0b0f",
    hemiIntensity: 0.26,
    ambientIntensity: 0.18,
    horizonColor: "#090b10",
    middleColor: "#040509",
    zenithColor: "#010205",
    fogColor: "#080a10",
    starStrength: 1,
    lampStrength: 1,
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

export function currentLocalHour(date = new Date()): number {
  return normalizeHour(date.getHours() + date.getMinutes() / 60);
}

export function isDarkSky(hour: number): boolean {
  return sampleDaylight(hour).lampStrength >= 0.35;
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
    lampStrength: 0,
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
  out.lampStrength = a.lampStrength + (b.lampStrength - a.lampStrength) * t;
  return out;
}
