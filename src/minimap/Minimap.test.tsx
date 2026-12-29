// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { it, expect, vi } from "vitest";
import { Minimap } from "./Minimap";
import { useExperience } from "../store/useExperience";
vi.mock("./render", () => ({
  renderer: () => () => ({ turn: 0, distance: 42 }),
}));
it("ends navigation at the entrance without stamping a visit", () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      disconnect() {}
    },
  );
  const div = document.createElement("div");
  const root = createRoot(div);
  const state = useExperience.getState();
  try {
    state.setMapOpen(true, "L01");
    state.navigateTo("L01");
    act(() => root.render(<Minimap hidden={false} />));
    expect(div.textContent).toContain("42 m");
    act(() => state.setNearbyLocation("L02"));
    expect(useExperience.getState().destination).toBe("L01");
    act(() => state.setNearbyLocation("L01"));
    expect(useExperience.getState().destination).toBeNull();
    expect(div.textContent).toContain("Tiba di Bookstore");
    expect(useExperience.getState().visitedLocationIds).toEqual([]);
  } finally {
    act(() => root.unmount());
    vi.unstubAllGlobals();
  }
});
