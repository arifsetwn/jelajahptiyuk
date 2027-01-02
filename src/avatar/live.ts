import { io, type Socket } from "socket.io-client";
import { create } from "zustand";
import { useAvatar, type Avatar } from "./profile";

export const reactions = [
  ["👋", "Halo"],
  ["👏", "Keren"],
  ["😂", "Haha"],
  ["❤️", "Suka"],
] as const;
export function reactToWorld(index: number) {
  socket?.emit("reaction", index);
}
type Pose = [number, number, number, number, number, number, number, boolean];
export type Peer = {
  id: string;
  avatar: Avatar;
  afk?: boolean;
  reaction?: number;
  pose?: Pose;
  at?: number;
};
export const useLive = create(() => ({
  plays: null as number | null,
  peers: [] as Peer[],
  open: false,
  connected: false,
  reaction: undefined as number | undefined,
  status: "Menghubungkan…",
}));
// Keep the same anonymous key across transports and reconnects for this page.
const playId = Array.from(crypto.getRandomValues(new Uint8Array(16)), byte =>
  byte.toString(16).padStart(2, "0")).join("");
let socket: Socket | undefined;
let token: string | undefined;
let sent = 0;
let previous: Pose | undefined;
type XYZ = { x: number; y: number; z: number };
export function publish(
  position: XYZ,
  rotation: XYZ & { w: number },
  walking: boolean,
) {
  const now = performance.now();
  if (!socket?.connected || now - sent < 95) return;
  const { x, y, z } = position;
  const p: Pose = [
    x,
    y,
    z,
    rotation.x,
    rotation.y,
    rotation.z,
    rotation.w,
    walking,
  ];
  if (previous && now - sent < 2000 && p.every((v, i) => v === previous![i]))
    return;
  socket.volatile.emit("pose", p);
  sent = now;
  previous = p;
}
export function connectWorld() {
  const client = io({
    transports: ["websocket"],
    auth: (done) => done({ token, playId, avatar: useAvatar.getState().saved }),
  });
  const players = new Map<string, Peer>();
  let self = "";
  const timers = new Map<string, number>();
  function clearReactions() {
    timers.forEach((t) => window.clearTimeout(t));
    timers.clear();
    useLive.setState({ connected: false, reaction: undefined });
  }
  const refresh = () =>
    useLive.setState({
      peers: [...players.values()],
      status: players.size + 1 + " online",
    });
  client.on("plays", (plays: number) => useLive.setState({ plays }));
  client.on("world", (data: { token: string; id: string; roster: Peer[] }) => {
    token = data.token;
    self = data.id;
    useLive.setState({ connected: true });
    players.clear();
    for (const peer of data.roster) players.set(peer.id, peer);
    previous = undefined;
    socket = client;
    refresh();
  });
  client.on("join", (p: Peer) => {
    players.set(p.id, p);
    refresh();
  });
  client.on("leave", (id: string) => {
    players.delete(id);
    refresh();
  });
  client.on("style", ({ id, avatar }: Peer) => {
    const peer = players.get(id);
    if (peer) {
      players.set(id, { ...peer, avatar });
      refresh();
    }
  });
  client.on("afk", (id: string, afk: boolean) => {
    const peer = players.get(id);
    if (peer) {
      players.set(id, { ...peer, afk });
      refresh();
    }
  });
  client.on("reaction", (id: string, index: number) => {
    function show(reaction?: number) {
      if (id === self) useLive.setState({ reaction });
      else {
        const peer = players.get(id);
        if (peer) {
          players.set(id, { ...peer, reaction });
          refresh();
        }
      }
    }
    show(index);
    window.clearTimeout(timers.get(id));
    timers.set(
      id,
      window.setTimeout(() => {
        show();
        timers.delete(id);
      }, 3000),
    );
  });
  client.on("poses", (list: [string, Pose][]) => {
    for (const [id, pose] of list) {
      if (id === self) continue;
      const peer = players.get(id);
      if (peer) {
        peer.pose = pose;
        peer.at = performance.now();
      }
    }
  });
  function offline() {
    clearReactions();
    socket = undefined;
    players.clear();
    useLive.setState({
      peers: [],
      status: client.active ? "Menghubungkan kembali…" : "Ketuk untuk aktif",
    });
  }
  client.on("disconnect", offline);
  client.on("connect_error", (error) => {
    offline();
    if (error.message === "Dunia penuh")
      useLive.setState({ status: "Penuh · ketuk lagi" });
  });
  const unsubscribe = useAvatar.subscribe((a, b) => {
    if (client.connected && a.saved !== b.saved) client.emit("avatar", a.saved);
  });
  let last = 0;
  function active() {
    if (!client.active) client.connect();
    if (client.connected && Date.now() - last > 10000) {
      client.emit("active");
      last = Date.now();
    }
  }
  window.addEventListener("pointerdown", active);
  window.addEventListener("keydown", active);
  return () => {
    window.removeEventListener("pointerdown", active);
    window.removeEventListener("keydown", active);
    unsubscribe();
    client.removeAllListeners().disconnect();
    clearReactions();
    socket = undefined;
    useLive.setState({ peers: [], status: "Menghubungkan…" });
  };
}
