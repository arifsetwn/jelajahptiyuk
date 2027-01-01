// @vitest-environment jsdom
import { useDialogue } from "../street/dialogue";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { QuickChat } from "./QuickChat";
import { initial } from "./profile";
import * as live from "./live";
import { playerFeet } from "../crowd/routes";

it("shows nearby reactions with separate entry and exit radii and respects cooldown", () => {
  vi.useFakeTimers();
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const el = document.createElement("div");
  const root = createRoot(el);
  const before = live.useLive.getState();
  const peer: live.Peer = { id: "other", avatar: initial };
  const send = vi.spyOn(live, "reactToWorld");
  function move(x: number) {
    peer.pose = [
      playerFeet.x + x,
      playerFeet.y,
      playerFeet.z,
      0,
      0,
      0,
      1,
      false,
    ];
    act(() => {
      vi.advanceTimersByTime(250);
    });
  }
  try {
    live.useLive.setState({ connected: true, peers: [peer] });
    act(() => root.render(<QuickChat />));
    move(7);
    expect(el.childElementCount).toBe(0);
    move(6);
    expect(useDialogue.getState().quickChat).toBe(true);
    expect(el.querySelectorAll("button")).toHaveLength(4);
    move(7);
    el.querySelector("button")!.click();
    expect(send).toHaveBeenCalledWith(0);
    act(() => live.useLive.setState({ reaction: 0 }));
    expect(el.querySelectorAll(":disabled")).toHaveLength(4);
    act(() => live.useLive.setState({ open: true }));
    expect(el.childElementCount).toBe(0);
    act(() => live.useLive.setState({ open: false, reaction: undefined }));
    move(8.1);
    expect(useDialogue.getState().quickChat).toBe(false);
    expect(el.childElementCount).toBe(0);
  } finally {
    act(() => root.unmount());
    live.useLive.setState(before);
    send.mockRestore();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  }
});
