import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { once } from "node:events";
import { io } from "socket.io-client";
import { multiplayer, validPose } from "./live.mjs";

const avatar = {
  name: "Bima",
  hair: 0,
  hijab: 0,
  shade: 2,
  hat: 1,
  glasses: 0,
  bag: 1,
};
const pose = [0, 0.956, 0, 0, 0, 0, 1, false];
test("globe validation", () => {
  assert.ok(validPose(pose));
  for (const bad of [
    null,
    [],
    [NaN, ...pose.slice(1)],
    [0, 500, ...pose.slice(2)],
    [0, 0.956, 0, 1, 0, 0, 0, false],
  ])
    assert.ok(!validPose(bad));
});
test(
  "two players, appearance, movement, reconnect and inactivity",
  { timeout: 6000 },
  async (t) => {
    const http = createServer();
    let time = 0;
    const world = multiplayer(http, { now: () => time });
    http.listen(0, "127.0.0.1");
    await once(http, "listening");
    const clients = [];
    t.after(() => {
      clients.forEach((c) => c.close());
      world.close();
    });
    function connect(token, name = "Bima") {
      const c = io("http://127.0.0.1:" + http.address().port, {
        auth: { token, avatar: { ...avatar, name } },
        transports: ["websocket"],
        forceNew: true,
        reconnection: false,
      });
      clients.push(c);
      return c;
    }
    await once(connect(null, "admin"), "connect_error");
    const a = connect();
    const [first] = await once(a, "world");
    const join = once(a, "join");
    const b = connect(undefined, "Dina");
    const [second] = await once(b, "world");
    assert.equal(second.roster[0].id, first.id);
    assert.ok(!("token" in second.roster[0]));
    assert.equal((await join)[0].id, second.id);
    b.emit("reaction", "pesan bebas");
    b.emit("reaction", 4);
    b.emit("reaction", 0);
    b.emit("reaction", 2);
    assert.deepEqual(await once(a, "reaction"), [second.id, 0]);
    const extra = [];
    a.on("reaction", (index) => extra.push(index));
    b.emit("avatar", { ...avatar, hijab: 3 });
    assert.equal((await once(a, "style"))[0].avatar.hijab, 3);
    b.emit("pose", pose);
    b.emit("pose", [0, -70.956, 0, 1, 0, 0, 0, false]);
    assert.deepEqual((await once(a, "poses"))[0], [[second.id, pose]]);
    assert.deepEqual(extra, []);
    b.disconnect();
    assert.equal((await once(a, "leave"))[0], second.id);
    const c = connect(second.token);
    assert.equal((await once(c, "world"))[0].id, second.id);
    time = 180001;
    assert.equal((await once(c, "afk"))[1], true);
    time = 900001;
    await once(c, "disconnect");
  },
);

test("count the first valid pose once per page, even after a new socket", async t => {
  const { board } = await import("./menfess.mjs");
  const http = board(":memory:");
  const world = multiplayer(http);
  http.listen(0, "127.0.0.1");
  await once(http, "listening");
  const base = "http://127.0.0.1:" + http.address().port;
  const stats = async () => (await (await fetch(base + "/api/stats")).json()).plays;
  t.after(() => world.close());
  assert.equal(await stats(), 0);
  for (const [key, before, total] of [["a", 0, 1], ["a", 1, 1], ["b", 1, 2]]) {
    const client = io(base, {
      auth: { avatar, playId: key.repeat(32) },
      transports: ["websocket"], forceNew: true,
    });
    try {
      await once(client, "world");
      client.emit("pose", []);
      client.emit("reaction", 0);
      await once(client, "reaction");
      assert.equal(await stats(), before);
      client.emit("pose", pose);
      client.emit("pose", pose);
      assert.equal((await once(client, "plays"))[0], total);
      assert.equal(await stats(), total);
    } finally {
      client.close();
    }
  }
});
