// @vitest-environment jsdom
import { it, expect } from "vitest";
import { locations } from "../data/locations";
import { mapsUrl, recommend } from "./passportData";
import { useExperience } from "../store/useExperience";

it("recommends distinct remaining entrances until complete", () => {
  const ids = [locations[0].id];
  while (ids.length < locations.length) {
    const next = recommend(ids[ids.length - 1], ids)!;
    expect(ids).not.toContain(next.id);
    ids.push(next.id);
  }
  expect(recommend(ids[0], ids)).toBeUndefined();
  expect(
    locations.every((l) => new URL(mapsUrl(l)).protocol === "https:"),
  ).toBe(true);
});
it("records each stamp once and celebrates completion once", () => {
  const store = useExperience.getState();
  store.resetProgress();
  for (const l of locations) {
    store.openLocation(l.id);
    expect(useExperience.getState().discovery).toBe(true);
    store.closeLocation();
  }
  expect(useExperience.getState().completionOpen).toBe(true);
  store.setCompletionOpen(false);
  store.openLocation(locations[0].id);
  expect(useExperience.getState().discovery).toBe(false);
  store.closeLocation();
  expect(useExperience.getState().completionOpen).toBe(false);
  expect(useExperience.getState().visitedLocationIds).toHaveLength(
    locations.length,
  );
  store.resetProgress();
});
