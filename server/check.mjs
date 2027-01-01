import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { board } from "./menfess.mjs";
test("Private queue, moderation, ownership and limits", async (t) => {
  let time = Date.now();
  const secret = "test-only-nonproduction-key";
  const s = board(":memory:", secret, () => time);
  s.listen(0, "127.0.0.1");
  await once(s, "listening");
  t.after(() => s.close());
  const base = "http://127.0.0.1:" + s.address().port + "/api/menfess";
  const client = () => {
    let cookie = "";
    return async (path = "", data, status = 200, key = "") => {
      const res = await fetch(base + path, {
        method: data ? "POST" : "GET",
        headers: { "x-pti": "board", cookie, authorization: "Bearer " + key },
        body: data ? JSON.stringify(data) : undefined,
      });
      cookie = res.headers.get("set-cookie")?.split(";")[0] || cookie;
      const value = await res.json();
      assert.equal(res.status, status, JSON.stringify(value));
      return value;
    };
  };
  const a = client(),
    b = client(),
    mod = client();
  await a();
  await b();
  const msg = { action: "send", category: 0, body: "Halo PTI" };
  await a("", { ...msg, body: "https://example.org" }, 400);
  await a("", msg);
  await a("", msg, 429);
  assert.equal((await a("?mine"))[0].status, "pending");
  assert.deepEqual(await b(), []);
  await b("?admin", null, 401);
  await b("", { action: "approve", id: 1 }, 403);
  assert.equal((await mod("?admin", null, 200, secret)).length, 1);
  await mod("?admin", { action: "approve", id: 1 }, 200, secret);
  const note = (await b())[0];
  assert.equal(note.body, msg.body);
  assert.equal(note.owner, undefined);
  await b("", { action: "delete", id: 1 }, 400);
  for (const reaction of [1, 2])
    await b("", { action: "react", id: 1, reaction });
  assert.equal((await a())[0].r1, 0);
  assert.equal((await a())[0].r2, 1);
  await b("", { action: "report", id: 1 });
  assert.equal((await mod("?admin", null, 200, secret))[0].reports, 1);
  await mod("?admin", { action: "reject", id: 1 }, 200, secret);
  assert.deepEqual(await b(), []);
  await a("", { action: "delete", id: 1 });
  assert.deepEqual(await a("?mine"), []);
  for (let i = 0; i < 3; i++) {
    time += 301000;
    await a("", msg, i === 2 ? 429 : 200);
  }
  await mod("?admin", { action: "block", id: 2 }, 200, secret);
  await a("", msg, 403);
  time += 31 * 86400000;
  assert.deepEqual(await a("?mine"), []);
});
