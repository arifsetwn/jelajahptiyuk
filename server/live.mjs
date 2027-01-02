import { randomUUID } from "node:crypto";
import { Server } from "socket.io";

function profile(input) {
  const name = input?.name;
  if (
    typeof name !== "string" ||
    !/^[\p{L}\p{N}][\p{L}\p{N} ._-]{0,15}$/u.test(name) ||
    /anjing|bangsat|kontol|memek|admin|moderator/i.test(
      name.normalize("NFKC").replace(/[ ._-]/g, ""),
    )
  )
    return;
  const result = { name };
  for (const [key, max] of Object.entries({
    hair: 8,
    hijab: 4,
    shade: 7,
    hat: 4,
    glasses: 4,
    bag: 4,
  })) {
    const value = input[key];
    if (!Number.isInteger(value) || value < 0 || value > max) return;
    result[key] = value;
  }
  return result;
}

// Rapier centre on the globe, orientation quaternion and walking flag.
export function validPose(p) {
  if (
    !Array.isArray(p) ||
    p.length !== 8 ||
    !p.slice(0, 7).every(Number.isFinite) ||
    typeof p[7] !== "boolean"
  )
    return false;
  const [x, y, z, a, b, c, d] = p;
  const radius = Math.hypot(x, y + 35, z);
  const alignment =
    2 * (a * b - c * d) * x +
    (1 - 2 * (a * a + c * c)) * (y + 35) +
    2 * (b * c + a * d) * z;
  return (
    Math.abs(radius - 35.956) < 0.18 &&
    Math.abs(Math.hypot(a, b, c, d) - 1) < 0.001 &&
    alignment > radius * 0.995
  );
}

export function multiplayer(http, { grace = 15000, now = Date.now } = {}) {
  const io = new Server(http, {
    serveClient: false,
    transports: ["websocket"],
    maxHttpBufferSize: 2048,
    allowRequest: (req, done) => {
      const origin = req.headers.origin;
      done(
        null,
        !origin ||
          ["http://", "https://"].some((s) => origin === s + req.headers.host),
      );
    },
  });
  const sessions = new Map();
  const changes = new Map();
  io.use((socket, next) => {
    if (io.engine.clientsCount > 80) return next(new Error("Dunia penuh"));
    const avatar = profile(socket.handshake.auth?.avatar);
    if (!avatar) return next(new Error("Avatar tidak valid"));
    socket.data.avatar = avatar;
    next();
  });
  io.on("connection", (socket) => {
    const old = sessions.get(socket.handshake.auth.token);
    const token =
      old && !old.socket ? socket.handshake.auth.token : randomUUID();
    const player = sessions.get(token) ?? { id: randomUUID() };
    const { id } = player;
    clearTimeout(player.timer);
    Object.assign(player, {
      socket,
      avatar: socket.data.avatar,
      last: now(),
      pose: null,
      afk: false,
    });
    sessions.set(token, player);
    const roster = [];
    for (const other of sessions.values())
      if (other.socket && other !== player)
        roster.push({
          id: other.id,
          avatar: other.avatar,
          pose: other.pose,
          afk: other.afk,
        });
    socket.emit("world", { id, token, roster });
    if (player.counted) socket.emit("plays", http.playTotal());
    socket.broadcast.emit("join", { id, avatar: player.avatar });
    let last = now(),
      budget = 1,
      packets = 0,
      start = last;
    socket.use((_, next) => {
      if (now() - start >= 1000) {
        start = now();
        packets = 0;
      }
      if (++packets > 40) return socket.disconnect(true);
      next();
    });
    let lastStyle = -Infinity;
    socket.on("reaction", (index) => {
      if (
        !Number.isInteger(index) ||
        index < 0 ||
        index >= 4 ||
        now() - (player.reacted ?? -Infinity) < 3000
      )
        return;
      player.reacted = player.last = now();
      io.emit("reaction", id, index);
    });
    socket.on("avatar", (input) => {
      if (now() - lastStyle < 500) return;
      lastStyle = now();
      const avatar = profile(input);
      if (!avatar) return;
      player.avatar = avatar;
      socket.broadcast.emit("style", { id, avatar });
    });
    socket.on("active", () => {
      player.last = now();
    });
    socket.on("pose", (p) => {
      if (!validPose(p)) return;
      const t = now(),
        prev = player.pose;
      if (prev) {
        const distance = Math.hypot(
          p[0] - prev[0],
          p[1] - prev[1],
          p[2] - prev[2],
        );
        // Allow missed updates to catch up without banking time while idle.
        const allowance = budget + Math.max(0, t - last) * 0.006;
        if (distance > allowance) return;
        last = t;
        budget = Math.min(1, allowance - distance);
        if (distance > 0.001) player.last = t;
      }
      if (!player.counted && http.recordPlay) {
        const key = socket.handshake.auth.playId;
        try {
          const total = http.recordPlay(typeof key === "string" && /^[a-f0-9]{32}$/.test(key) ? key : id);
          player.counted = true;
          io.emit("plays", total);
        } catch (error) {
          // Keep movement available even if storage is temporarily unavailable.
          console.error("Failed to record play", error.message);
        }
      }
      player.pose = p;
      changes.set(id, p);
    });
    socket.on("disconnect", () => {
      changes.delete(id);
      player.socket = null;
      socket.broadcast.emit("leave", id);
      player.timer = setTimeout(() => sessions.delete(token), grace).unref();
    });
  });
  const tick = setInterval(() => {
    for (const player of sessions.values()) {
      if (!player.socket) continue;
      const idle = now() - player.last;
      if (idle >= 900000) player.socket.disconnect(true);
      else if (player.afk !== idle >= 180000) {
        player.afk = idle >= 180000;
        io.emit("afk", player.id, player.afk);
      }
    }
    if (changes.size) {
      io.volatile.emit("poses", [...changes]);
      changes.clear();
    }
  }, 100).unref();
  http.once("close", () => clearInterval(tick));
  return io;
}
