import { useEffect, useRef, useState } from "react";
import { useExperience } from "../store/useExperience";
import "./board.css";
const categories = [
  "Lucu",
  "Curhat",
  "Titip salam",
  "Tips kuliah",
  "Motivasi",
  "Lost & Found",
  "Saran kampus",
];
const colors = [
  "#fff0a8",
  "#cfeaff",
  "#ffd9e4",
  "#d3f6d6",
  "#e8dcff",
  "#ffdfba",
  "#bdf4ea",
];
const aliases = [
  "Si Oren",
  "Pejuang SKS",
  "Bebek Danau",
  "Raja Debugging",
  "Anak Kos",
  "Merpati UMS",
];
const faces = ["❤️", "😂", "🥲", "🔥", "🤝"];
type Note = {
  id: number;
  category: number;
  body: string;
  created: number;
  status: string;
  mine: number;
  reaction: number | null;
  reported: number;
  reports: number;
} & Record<`r${number}`, number>;
const total = (n: Note) => faces.reduce((sum, _, i) => sum + n[`r${i}`], 0);
const labels: Record<string, string> = {
  pending: "Menunggu moderasi",
  public: "Tayang",
  rejected: "Ditolak",
};
export function openBoard() {
  useExperience.setState({
    boardOpen: true,
    helpOpen: false,
    moveInput: { x: 0, z: 0 },
  });
}
function closeBoard() {
  useExperience.setState({ boardOpen: false });
}
export function Moderator() {
  return <Board admin />;
}
export function Board({ admin = false }: { admin?: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [key, setKey] = useState("");
  const [tab, setTab] = useState("Terbaru");
  const [list, setList] = useState<Note[]>([]);
  const [category, setCategory] = useState(0);
  const [filter, setFilter] = useState(-1);
  const [body, setBody] = useState("");
  const [info, setInfo] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [refresh, reload] = useState(0);
  const [ready, setReady] = useState(false);
  const writing = tab === "Tulis";
  const url =
    "/api/menfess" + (admin ? "?admin" : tab === "Pesanku" ? "?mine" : "");
  async function request(payload?: object, signal?: AbortSignal) {
    const res = await fetch(url, {
      signal,
      headers: {
        "X-PTI": "board",
        ...(admin ? { Authorization: "Bearer " + key } : {}),
        "Content-Type": "application/json",
      },
      method: payload ? "POST" : "GET",
      body: JSON.stringify(payload),
    });
    if (!res.headers.get("content-type")?.includes("application/json"))
      throw Error("Layanan mading belum tersambung.");
    const data = await res.json();
    if (!res.ok) throw Error(data.error);
    return data;
  }
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  useEffect(() => {
    if (admin && !key) return;
    const ctrl = new AbortController();
    async function read() {
      try {
        const data = await request(undefined, ctrl.signal);
        if (!ctrl.signal.aborted) {
          setList(data);
          setReady(true);
          setError("");
        }
      } catch (e) {
        if (!ctrl.signal.aborted) {
          setError((e as Error).message);
          if (admin && !ready) setKey("");
        }
      }
    }
    read();
    const timer = setInterval(() => {
      if (!document.hidden) read();
    }, 30000);
    return () => {
      ctrl.abort();
      clearInterval(timer);
    };
  }, [url, refresh, key]);
  function switchTab(name: string) {
    setFilter(-1);
    setTab(name);
    setInfo("");
    setList([]);
    setReady(false);
    reload((x) => x + 1);
  }
  async function act(action: string, id?: number, reaction?: number) {
    if (busy) return;
    if (
      ["delete", "block"].includes(action) &&
      !confirm(
        action === "delete"
          ? "Hapus pesan ini?"
          : "Blokir sesi ini dan sembunyikan semua pesannya?",
      )
    )
      return;
    setBusy(true);
    setInfo("");
    setError("");
    try {
      await request({
        action,
        id,
        reaction,
        ...(action === "send" ? { category, body } : {}),
      });
      if (action === "send") {
        setBody("");
        switchTab("Pesanku");
        setInfo("Terkirim! Pesanmu akan diperiksa moderator.");
      } else {
        if (action === "report") setInfo("Laporan diterima moderator.");
        reload((x) => x + 1);
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const notes = list.filter((n) => filter < 0 || n.category === filter);
  if (tab === "Populer") notes.sort((a, b) => total(b) - total(a));
  const close = () =>
    admin ? location.assign(location.pathname) : closeBoard();
  return (
    <dialog
      ref={dialog}
      className="mf"
      aria-labelledby="mf-title"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onKeyDown={(e) => e.stopPropagation()}
    >
      <header>
        <div>
          <small>MADING PTI • UMS</small>
          <h2 id="mf-title">{admin ? "Moderasi menfess" : "Menfess PTI"}</h2>
        </div>
        <button aria-label="Tutup" onClick={close}>
          ✕
        </button>
      </header>
      {admin && !key ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setKey(String(new FormData(e.currentTarget).get("key")).trim());
          }}
        >
          <label>
            Kunci moderator
            <input
              name="key"
              type="password"
              required
              autoComplete="current-password"
            />
          </label>
          <button>Masuk</button>
        </form>
      ) : (
        <>
          {!admin && (
            <nav>
              {["Terbaru", "Populer", "Pesanku", "Tulis"].map((t) => (
                <button
                  key={t}
                  disabled={busy}
                  aria-pressed={tab === t}
                  onClick={() => switchTab(t)}
                >
                  {t === "Tulis" ? "+ Tulis" : t}
                </button>
              ))}
            </nav>
          )}
          {writing ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                act("send");
              }}
            >
              <label>
                Kategori
                <select
                  value={category}
                  onChange={(e) => setCategory(+e.target.value)}
                >
                  {categories.map((c, i) => (
                    <option key={c} value={i}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Pesan anonim
                <textarea
                  style={{ background: colors[category] }}
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder="Ada cerita apa di kampus hari ini?"
                  maxLength={250}
                  required
                />
              </label>
              <small>{body.length}/250</small>
              <p>
                Jaga privasi. Hindari nama lengkap, kontak, tautan, dan hinaan.
                Moderator memeriksa kiriman sebelum tayang. Pesan dihapus
                setelah 30 hari.
              </p>
              <p>
                Cookie anonim menghubungkan pesanmu dengan peramban ini. Batas 3
                pesan per 24 jam dengan jeda 5 menit.
              </p>
              <button
                className="mf-send"
                disabled={busy || !ready || !body.trim()}
              >
                Kirim untuk dimoderasi
              </button>
            </form>
          ) : (
            <>
              <div className="mf-tools">
                <select
                  aria-label="Filter kategori"
                  value={filter}
                  onChange={(e) => setFilter(+e.target.value)}
                >
                  <option value={-1}>Semua kategori</option>
                  {categories.map((c, i) => (
                    <option key={c} value={i}>
                      {c}
                    </option>
                  ))}
                </select>
                <button onClick={() => reload((x) => x + 1)}>↻ Perbarui</button>
              </div>
              {admin && (
                <p>
                  {list.filter((n) => n.status === "pending").length} menunggu ·{" "}
                  {list.filter((n) => n.reports).length} dilaporkan
                </p>
              )}
              <div role="status">{info}</div>
              {!error && !notes.length && (
                <div className="mf-empty">
                  {!ready
                    ? "Membuka mading…"
                    : filter >= 0
                      ? "Belum ada pesan di kategori ini."
                      : admin
                        ? "Antrean kosong."
                        : tab === "Pesanku"
                          ? "Belum ada kiriman dari peramban ini."
                          : "Belum ada pesan yang tayang. Punya cerita kampus?"}
                  {ready && !admin && (
                    <button
                      className="mf-send"
                      onClick={() => switchTab("Tulis")}
                    >
                      Tulis menfess
                    </button>
                  )}
                </div>
              )}
              <section>
                {notes.map((n) => (
                  <article
                    key={n.id}
                    style={{ background: colors[n.category] }}
                  >
                    <small>
                      {categories[n.category]} ·{" "}
                      {new Date(n.created).toLocaleDateString("id-ID", {
                        day: "numeric",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </small>
                    <p>{n.body}</p>
                    <strong>{aliases[n.id % aliases.length]} · Anonim</strong>
                    {(admin || !!n.mine) && <div>{labels[n.status]}</div>}
                    {admin ? (
                      <footer>
                        {!!n.reports && <b>{n.reports} laporan</b>}
                        {(n.status === "pending" || !!n.reports) && (
                          <button
                            disabled={busy}
                            onClick={() => act("approve", n.id)}
                          >
                            Setujui
                          </button>
                        )}
                        <button
                          disabled={busy}
                          onClick={() => act("reject", n.id)}
                        >
                          Tolak
                        </button>
                        <button
                          disabled={busy}
                          onClick={() => act("block", n.id)}
                        >
                          Blokir sesi
                        </button>
                      </footer>
                    ) : (
                      <>
                        {n.status === "public" && (
                          <footer>
                            {faces.map((f, i) => (
                              <button
                                key={f}
                                disabled={busy}
                                aria-pressed={n.reaction === i}
                                onClick={() => act("react", n.id, i)}
                              >
                                {f} {n[`r${i}`]}
                              </button>
                            ))}
                          </footer>
                        )}
                        {n.mine ? (
                          <button
                            disabled={busy}
                            onClick={() => act("delete", n.id)}
                          >
                            Hapus
                          </button>
                        ) : (
                          <button
                            disabled={busy || !!n.reported}
                            onClick={() => act("report", n.id)}
                          >
                            {n.reported ? "Dilaporkan" : "Laporkan"}
                          </button>
                        )}
                      </>
                    )}
                  </article>
                ))}
              </section>
            </>
          )}
        </>
      )}
      {error && <p role="alert">{error}</p>}
    </dialog>
  );
}
