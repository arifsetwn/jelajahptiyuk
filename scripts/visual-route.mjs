import { spawn } from "node:child_process";
import { mkdtempSync, writeFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { once } from "node:events";
const tag = process.argv[2] || "current";
const dir = "docs/visual/" + tag;
mkdirSync(dir, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const chrome = spawn(
  process.env.CHROME ||
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  [
    "--headless=new",
    "--use-gl=angle",
    "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader",
    "--user-data-dir=" + mkdtempSync(join(tmpdir(), "pti-visual-")),
    "--remote-debugging-port=0",
    "about:blank",
  ],
);
try {
  const port = await new Promise((resolve) =>
    chrome.stderr.on("data", (b) => {
      const p = b
        .toString()
        .match(/DevTools listening on ws:\/\/127.0.0.1:(\d+)/);
      if (p) resolve(p[1]);
    }),
  );
  const tab = (
    await (await fetch("http://127.0.0.1:" + port + "/json")).json()
  ).find((t) => t.type === "page");
  const ws = new WebSocket(tab.webSocketDebuggerUrl);
  await once(ws, "open");
  let id = 0;
  const pending = new Map();
  ws.onmessage = ({ data }) => {
    const m = JSON.parse(data);
    if (m.id) {
      pending.get(m.id)(m.result);
      pending.delete(m.id);
    }
  };
  const send = (method, params = {}) =>
    new Promise((resolve) => {
      pending.set(++id, resolve);
      ws.send(JSON.stringify({ method, id, params }));
    });
  const ev = async (expression) =>
    (await send("Runtime.evaluate", { expression, returnByValue: true })).result
      .value;
  await send("Emulation.setDeviceMetricsOverride", {
    width: 800,
    height: 540,
    deviceScaleFactor: 1,
    mobile: false,
  });
  await send("Page.enable");
  await send("Network.enable");
  await send("Network.setCacheDisabled", { cacheDisabled: true });
  await send("Page.addScriptToEvaluateOnNewDocument", {
    source: `performance.setResourceTimingBufferSize(2000);window.samples=[];document.addEventListener("visual-frame",e=>{const s=e.detail;if(!window.initial)window.initial=performance.getEntriesByType("resource").concat(performance.getEntriesByType("navigation")).reduce((n,r)=>n+r.transferSize,0);window.samples.push(s)})`,
  });
  for (const mode of ["light", "detail"]) {
    if (process.argv[3] && mode !== process.argv[3]) continue;
    await send("Page.navigate", {
      url:
        (process.env.BASE_URL || "http://127.0.0.1:5176/jelajah/") +
        "?benchmark=" +
        mode +
        (tag === "baseline"
          ? "&lighting=original&materials=original"
          : tag === "fase-1"
            ? "&materials=original"
            : ""),
    });
    await sleep(1800);
    const shots = new Set();
    for (let i = 0; i < 450; i++) {
      const f = await ev("window.samples?.at(-1)");
      if (i === 20 && !f) throw Error("No samples");
      if (f?.seconds >= 60) break;
      if (f?.seconds > 0 && f.seconds % 12 >= 1.5 && !shots.has(f.index)) {
        shots.add(f.index);
        console.log(tag, mode, f.index, f.seconds);
        const snap = await send("Page.captureScreenshot", {
          format: "jpeg",
          quality: 91,
        });
        writeFileSync(
          dir +
            "/" +
            mode +
            "-" +
            ["gerbang", "walidah", "danau", "pasar", "stadion"][f.index] +
            ".jpg",
          Buffer.from(snap.data, "base64"),
        );
      }
      await sleep(300);
    }
    const { frames, bytes, ua } = await ev(
      "({frames:window.samples,bytes:window.initial,ua:navigator.userAgent})",
    );
    if (!frames.length || frames.at(-1).seconds < 60)
      throw Error("Route failed");
    const data = frames.filter((f) => f.seconds >= 0 && f.seconds < 60);
    const times = data.slice(1).map((f, i) => f.now - data[i].now);
    const pct = (a, q = 0.5) =>
      +a.sort((a, b) => a - b)[Math.ceil(a.length * q) - 1].toFixed(2);
    const stats = {
      ua,
      bytes,
      readyMs: frames[0].ready,
      frames: data.length,
      medianMs: pct(times),
      p95Ms: pct(times, 0.95),
      calls: pct(data.map((f) => f.calls)),
      triangles: pct(data.map((f) => f.triangles)),
      textures: Math.max(...data.map((f) => f.textures)),
    };
    console.log(stats);
    writeFileSync(dir + "/" + mode + ".json", JSON.stringify(stats, null, 2));
  }
  ws.close();
} finally {
  chrome.kill();
}
