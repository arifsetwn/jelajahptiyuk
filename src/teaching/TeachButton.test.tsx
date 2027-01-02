// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { TeachButton } from "./TeachButton";
import { TeachingOverlay } from "./TeachingOverlay";
import { useTeaching } from "./useTeaching";
import { useExperience } from "../store/useExperience";

vi.mock("./Classroom", () => ({ default: () => null }));
let root: ReturnType<typeof createRoot>;
beforeEach(async () => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  useExperience.setState({
    started: true, activeLocationId: null, mapOpen: false, helpOpen: false, completionOpen: false,
  });
  useTeaching.getState().close();
  root = createRoot(document.createElement("div"));
  await act(async () => root.render(<><TeachButton /><TeachingOverlay /></>));
});
afterEach(async () => {
  await act(async () => root.unmount());
  useExperience.setState({ started: false, completionOpen: false });
});
const pressG = () => act(async () => {
  window.dispatchEvent(new KeyboardEvent("keydown", { code: "KeyG" }));
});

it("memulai kelas dengan G, kecuali saat dialog penyelesaian terbuka", async () => {
  await act(async () => useExperience.setState({ completionOpen: true }));
  await pressG();
  expect(useTeaching.getState().session.phase).toBe("idle");
  await act(async () => useExperience.setState({ completionOpen: false }));
  await pressG();
  expect(useTeaching.getState().session.phase).toBe("intro");
});
it("tidak menyisakan sesi tersembunyi jika kelas dimulai di balik dialog", async () => {
  await act(async () => useExperience.setState({ completionOpen: true }));
  await act(async () => useTeaching.getState().start());
  expect(useTeaching.getState().session.phase).toBe("idle");
});
