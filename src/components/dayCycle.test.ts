import { edges, isCampusLane, roadLength, roadPoint } from "../data/roadNetwork";
import { surface, WORLD_RADIUS } from "../worldGeometry";
import { describe, expect, it } from "vitest";
import {
  DEFAULT_TIME_OF_DAY,
  currentLocalHour,
  formatClock,
  isDarkSky,
  normalizeHour,
  sampleDaylight,
  sunDirectionForHour,
  timeLabel,
} from "./dayCycle";
import { LAMP_SPOTS } from "./NightLamps";

describe("Day cycle clock & labels", () => {
  it("formats hours and minutes cleanly across 24 hours", () => {
    expect(formatClock(0)).toBe("00:00");
    expect(formatClock(9)).toBe("09:00");
    expect(formatClock(12.5)).toBe("12:30");
    expect(formatClock(17.75)).toBe("17:45");
    expect(formatClock(24)).toBe("00:00");
  });

  it("maps hours to Indonesian time-of-day labels", () => {
    expect(timeLabel(5)).toBe("Subuh");
    expect(timeLabel(9)).toBe("Pagi");
    expect(timeLabel(12.5)).toBe("Siang");
    expect(timeLabel(16)).toBe("Sore");
    expect(timeLabel(17.75)).toBe("Senja");
    expect(timeLabel(21)).toBe("Malam");
    expect(timeLabel(2)).toBe("Malam");
  });

  it("normalizes out-of-range and non-finite hours safely", () => {
    expect(normalizeHour(25)).toBe(1);
    expect(normalizeHour(-1)).toBe(23);
    expect(normalizeHour(Number.NaN)).toBe(DEFAULT_TIME_OF_DAY);
    expect(currentLocalHour(new Date(2027, 0, 2, 13, 30))).toBeCloseTo(13.5, 4);
  });
});

describe("Day cycle lighting & sky sampling", () => {
  it("preserves exact default morning lighting at 09:00", () => {
    const sample = sampleDaylight(9);
    expect(sample.sunIntensity).toBeCloseTo(3.05, 2);
    expect(sample.hemiIntensity).toBeCloseTo(1.34, 2);
    expect(sample.ambientIntensity).toBeCloseTo(0.56, 2);
    expect(sample.starStrength).toBe(0);
    expect(sample.lampStrength).toBe(0);
    expect(sample.sunDir.x).toBeLessThan(0);
    expect(sample.sunDir.y).toBeGreaterThan(0.5);
  });

  it("renders a genuinely dark night sky with lamps turned on at night", () => {
    const sunset = sampleDaylight(17.75);
    const night = sampleDaylight(21);
    const midnight0 = sampleDaylight(0);
    const midnight24 = sampleDaylight(24);

    // Sunset is warmer (higher red than blue) than night
    expect(sunset.sunColor.r).toBeGreaterThan(sunset.sunColor.b);
    expect(sunset.sunIntensity).toBeGreaterThan(night.sunIntensity);

    // Night sky is genuinely dark (not bright blue) with stars & street lamps active
    expect(night.starStrength).toBeCloseTo(1, 2);
    expect(night.lampStrength).toBeCloseTo(1, 2);
    expect(night.zenithColor.b).toBeLessThan(0.05);
    expect(night.middleColor.b).toBeLessThan(0.08);
    expect(night.horizonColor.b).toBeLessThan(0.12);
    expect(sunset.lampStrength).toBeGreaterThan(0);
    expect(sunset.lampStrength).toBeLessThan(1);
    expect(isDarkSky(9)).toBe(false);
    expect(isDarkSky(12.5)).toBe(false);
    expect(isDarkSky(17.75)).toBe(true);
    expect(isDarkSky(21)).toBe(true);
    expect(isDarkSky(2)).toBe(true);

    // Seamless wrap between 00:00 and 24:00
    expect(midnight0.sunIntensity).toBeCloseTo(midnight24.sunIntensity, 4);
    expect(midnight0.starStrength).toBeCloseTo(midnight24.starStrength, 4);
    expect(midnight0.lampStrength).toBeCloseTo(midnight24.lampStrength, 4);

    // Street lamps cover both UMS campus and Kota Solo
    expect(LAMP_SPOTS.some((s) => !s.solo)).toBe(true);
    expect(LAMP_SPOTS.some((s) => s.solo)).toBe(true);
  });

  it("moves the sun from east (-X) in the morning to west (+X) in the afternoon", () => {
    const morning = sunDirectionForHour(8);
    const noon = sunDirectionForHour(12);
    const afternoon = sunDirectionForHour(16);

    expect(morning.x).toBeLessThan(0);
    expect(Math.abs(noon.x)).toBeLessThan(0.05);
    expect(noon.y).toBeGreaterThan(morning.y);
    expect(afternoon.x).toBeGreaterThan(0);
  });
});

it("keeps lamp bases off traffic lanes and crossings on the globe", () => {
  const conflicts = [];
  for (const { x, z, solo } of LAMP_SPOTS) {
    const point = surface(x, z, solo);
    for (const [a, b] of edges) {
      const steps = Math.ceil(roadLength(a, b) * 5);
      const clearance = (isCampusLane(a, b) ? 1.45 : 3) + 0.2;
      for (let i = 0; i <= steps; i++) {
        if (point.distanceTo(roadPoint(a, b, i / steps)) * WORLD_RADIUS < clearance) {
          conflicts.push({ x, z, a, b });
          break;
        }
      }
    }
  }
  expect(conflicts).toEqual([]);
});
