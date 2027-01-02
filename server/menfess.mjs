import { DatabaseSync } from "node:sqlite";
import { createServer } from "node:http";
import { randomBytes, createHash, timingSafeEqual } from "node:crypto";
import { pathToFileURL } from "node:url";
const hash = (v) => createHash("sha256").update(v).digest("hex");
const day = 86400000;
function requireThat(ok, message, status = 400) {
  if (!ok) throw Object.assign(new Error(message), { status });
}
export function board(file, secret, now = Date.now) {
  const db = new DatabaseSync(file);
  db.exec(`PRAGMA journal_mode=WAL;
 CREATE TABLE IF NOT EXISTS game_stats(id INTEGER PRIMARY KEY, plays INTEGER NOT NULL);
 INSERT OR IGNORE INTO game_stats VALUES(1,0);
 CREATE TABLE IF NOT EXISTS recent_plays(id TEXT PRIMARY KEY, expires INTEGER NOT NULL);
 CREATE INDEX IF NOT EXISTS play_expiry ON recent_plays(expires);
 CREATE TRIGGER IF NOT EXISTS count_play AFTER INSERT ON recent_plays
 BEGIN UPDATE game_stats SET plays=plays+1 WHERE id=1; END;
 CREATE TABLE IF NOT EXISTS notes(id INTEGER PRIMARY KEY AUTOINCREMENT, owner TEXT, category INTEGER, body TEXT, created INTEGER, status TEXT);
 CREATE TABLE IF NOT EXISTS actions(note INTEGER REFERENCES notes ON DELETE CASCADE, user TEXT, reaction INTEGER, reported INTEGER DEFAULT 0, PRIMARY KEY(note,user));
 CREATE TABLE IF NOT EXISTS blocked(owner TEXT PRIMARY KEY);
 CREATE TABLE IF NOT EXISTS audit(note INTEGER, decision TEXT, time INTEGER);
 CREATE TABLE IF NOT EXISTS limits(key TEXT PRIMARY KEY, hits INTEGER, untilTime INTEGER);
 CREATE INDEX IF NOT EXISTS byOwner ON notes(owner,created);`);
  const run = (q, ...a) => db.prepare(q).run(...a);
  const get = (q, ...a) => db.prepare(q).get(...a);
  const all = (q, ...a) => db.prepare(q).all(...a);
  const playTotal = () => get("SELECT plays FROM game_stats WHERE id=1").plays;
  const server = createServer(async (req, res) => {
    const send = (value, status = 200) => {
      res.writeHead(status, {
        "Content-Type": "application/json",
        "Cache-Control": "no-store",
      });
      res.end(JSON.stringify(value));
    };
    try {
      const time = now();
      const { pathname, searchParams } = new URL(req.url, "http://localhost");
      if (pathname === "/api/stats") {
        requireThat(req.method === "GET", "Metode tidak didukung", 405);
        return send({ plays: playTotal() });
      }
      requireThat(pathname === "/api/menfess", "Tidak ditemukan", 404);
      const admin = searchParams.has("admin");
      const write = req.method === "POST";
      requireThat(write || req.method === "GET", "Metode tidak didukung", 405);
      requireThat(
        req.headers["x-pti"] === "board" &&
          (!req.headers.origin ||
            new URL(req.headers.origin).host === req.headers.host),
        "Permintaan tidak valid",
        403,
      );
      const ip = hash(req.headers["x-real-ip"] || req.socket.remoteAddress);
      function limit(key, max, period) {
        const { hits } = get(
          "INSERT INTO limits VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET hits=hits+1 RETURNING hits",
          key,
          time + period,
        );
        requireThat(
          hits <= max,
          "Terlalu banyak permintaan. Coba lagi nanti.",
          429,
        );
      }
      run("DELETE FROM limits WHERE untilTime<=?", time);
      limit(ip, 600, 60000);
      if (admin) {
        requireThat(
          secret?.length >= 24,
          "Moderator belum dikonfigurasi.",
          503,
        );
        if (
          !timingSafeEqual(
            Buffer.from(hash(req.headers.authorization || "")),
            Buffer.from(hash("Bearer " + secret)),
          )
        ) {
          limit("login" + ip, 10, 300000);
          requireThat(false, "Kunci moderator salah.", 401);
        }
      }
      const cookie = req.headers.cookie?.match(
        /(?:^|; *)pti_board=([a-f0-9]{64})(?:;|$)/,
      )?.[1];
      const token = cookie || randomBytes(32).toString("hex");
      if (!cookie)
        res.setHeader(
          "Set-Cookie",
          "pti_board=" +
            token +
            "; Path=/api; HttpOnly; SameSite=Strict; Max-Age=2592000" +
            (process.env.COOKIE_SECURE === "1" ? "; Secure" : ""),
        );
      const user = hash(token);
      run("DELETE FROM notes WHERE created<=?", time - 30 * day);
      if (write) {
        requireThat(cookie, "Aktifkan cookie dan buka kembali mading.", 403);
        limit("write" + ip, 90, 60000);
        let raw = "";
        req.setEncoding("utf8");
        for await (const chunk of req) {
          raw += chunk;
          requireThat(raw.length <= 3000, "Pesan terlalu panjang.");
        }
        let input;
        try {
          input = JSON.parse(raw);
        } catch {}
        requireThat(input && typeof input === "object", "Data tidak valid.");
        const { action, id, category, reaction } = input;
        if (!admin)
          requireThat(
            !get("SELECT 1 FROM blocked WHERE owner=?", user),
            "Sesi ini diblokir.",
            403,
          );
        if (action === "send" && !admin) {
          const body =
            typeof input.body === "string"
              ? input.body.trim().replace(/\s+/g, " ")
              : "";
          requireThat(
            Number.isInteger(category) &&
              category >= 0 &&
              category < 7 &&
              body.length > 0 &&
              body.length <= 250,
            "Pilih kategori dan tulis 1–250 karakter.",
          );
          requireThat(
            !/@|https?:|www\.|[\w-]+\.[a-z]{2,}|(?:\d[ .+-]*){7}|\b[a-z]\d{6,}|\b(?:anjing|bangsat|kontol|memek)\b/iu.test(
              body,
            ),
            "Hapus tautan, data pribadi, atau kata kasar.",
          );
          const stats = get(
            "SELECT count(*) n,max(created) last FROM notes WHERE owner=? AND created>?",
            user,
            time - day,
          );
          requireThat(stats.n < 3, "Maksimal tiga kiriman dalam 24 jam.", 429);
          requireThat(
            !stats.n || time - stats.last >= 300000,
            "Tunggu lima menit sebelum mengirim lagi.",
            429,
          );
          limit("send" + ip, 60, 3600000);
          run(
            "INSERT INTO notes(owner,category,body,created,status) VALUES(?,?,?,?,'pending')",
            user,
            category,
            body,
            time,
          );
        } else {
          requireThat(Number.isSafeInteger(id), "ID tidak valid.");
          const note = get(
            "SELECT * FROM notes WHERE id=? AND status!=?",
            id,
            "deleted",
          );
          requireThat(note, "Pesan tidak tersedia.", 404);
          if (admin) {
            requireThat(
              ["approve", "reject", "block"].includes(action),
              "Keputusan tidak valid.",
            );
            db.exec("BEGIN");
            try {
              if (action === "block") {
                run("INSERT OR IGNORE INTO blocked VALUES(?)", note.owner);
                run(
                  "UPDATE notes SET status='rejected' WHERE owner=? AND status!='deleted'",
                  note.owner,
                );
              } else
                run(
                  "UPDATE notes SET status=? WHERE id=?",
                  action === "approve" ? "public" : "rejected",
                  id,
                );
              run("UPDATE actions SET reported=0 WHERE note=?", id);
              run("INSERT INTO audit VALUES(?,?,?)", id, action, time);
              db.exec("COMMIT");
            } catch (e) {
              db.exec("ROLLBACK");
              throw e;
            }
          } else if (action === "delete" && note.owner === user)
            run("UPDATE notes SET status='deleted',body='' WHERE id=?", id);
          else {
            requireThat(note.status === "public", "Aksi tidak diizinkan.", 403);
            if (action === "report")
              run(
                "INSERT INTO actions(note,user,reported) VALUES(?,?,1) ON CONFLICT(note,user) DO UPDATE SET reported=1",
                id,
                user,
              );
            else {
              requireThat(
                action === "react" &&
                  Number.isInteger(reaction) &&
                  reaction >= 0 &&
                  reaction < 5,
                "Reaksi tidak valid.",
              );
              run(
                "INSERT INTO actions(note,user,reaction) VALUES(?,?,?) ON CONFLICT(note,user) DO UPDATE SET reaction=CASE WHEN reaction=excluded.reaction THEN NULL ELSE excluded.reaction END",
                id,
                user,
                reaction,
              );
            }
          }
        }
        return send({ ok: true });
      }
      const mine = searchParams.has("mine");
      const filter = admin
        ? "status IN ('pending','public')"
        : mine
          ? "owner=$user AND status!='deleted'"
          : "status='public'";
      const notes = all(
        `SELECT id,category,body,created,status,owner=$user mine,
 max(CASE WHEN user=$user THEN reaction END) reaction,
 max(CASE WHEN user=$user THEN reported END) reported,
 ${admin ? "sum(reported)" : "0"} reports,
 ${[0, 1, 2, 3, 4].map((i) => "count(CASE WHEN reaction=" + i + " THEN 1 END) r" + i).join(",")}
 FROM notes LEFT JOIN actions ON note=id WHERE ${filter} GROUP BY id ORDER BY ${admin ? "coalesce(sum(reported),0) DESC,status='pending' DESC," : ""} id DESC LIMIT 300`,
        { user },
      );
      send(notes);
    } catch (e) {
      send(
        { error: e.status ? e.message : "Mading sedang tidak tersedia." },
        e.status || 500,
      );
    }
  });
  server.playTotal = playTotal;
  server.recordPlay = (id) => {
    const time = now();
    run("DELETE FROM recent_plays WHERE expires<=?", time);
    run("INSERT OR IGNORE INTO recent_plays VALUES(?,?)", id, time + day);
    return playTotal();
  };
  server.on("close", () => db.close());
  return server;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const app = board(
    process.env.BOARD_DB || "menfess.sqlite",
    process.env.BOARD_ADMIN_KEY,
  );
  const {multiplayer} = await import("./live.mjs");
  multiplayer(app);
  app.listen(8787, "127.0.0.1");
}
