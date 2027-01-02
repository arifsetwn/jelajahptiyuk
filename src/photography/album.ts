import { photoSlots } from "./missions";
export type Photo = { blob: Blob; thumb: Blob; date: number };
export type Album = { done: string[]; images: Record<string, Photo> };
export function savePhoto(a: Album, p: Photo, ids: string[]): Album {
  const images = { ...a.images };
  for (const id of ids) if (photoSlots.includes(id)) images[id] = p;
  return { images, done: [...new Set([...a.done, ...Object.keys(images)])] };
}
// A single finite album, replaced atomically. Reused photo objects share one blob.
export function access(album?: Album): Promise<Album> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open("jelajah-pti-foto", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("album");
    req.onerror = req.onblocked = () =>
      reject(new Error("Album lokal tidak tersedia"));
    req.onsuccess = () => {
      const db = req.result;
      try {
        const tx = db.transaction("album", album ? "readwrite" : "readonly");
        const table = tx.objectStore("album");
        const task = album ? table.put(album, "v1") : table.get("v1");
        tx.onabort = () => reject(tx.error);
        tx.oncomplete = () => {
          if (album) return resolve(album);
          const raw = task.result;
          const images: Album["images"] = {};
          for (const id of photoSlots) {
            const p = raw?.images?.[id];
            if (
              p?.blob instanceof Blob &&
              p.thumb instanceof Blob &&
              Number.isFinite(p.date)
            )
              images[id] = p;
          }
          resolve({
            images,
            done: photoSlots.filter(
              (id) => Array.isArray(raw?.done) && raw.done.includes(id),
            ),
          });
        };
      } catch (e) {
        reject(e);
      } finally {
        db.close();
      }
    };
  });
}
function encode(canvas: HTMLCanvasElement) {
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("Gagal membuat foto"))),
      "image/webp",
      0.88,
    ),
  );
}
export async function capture(source: HTMLCanvasElement) {
  function copy(from: HTMLCanvasElement, max: number) {
    const c = document.createElement("canvas"),
      scale = Math.min(1, max / Math.max(from.width, from.height));
    c.width = Math.round(from.width * scale);
    c.height = Math.round(from.height * scale);
    c.getContext("2d")!.drawImage(from, 0, 0, c.width, c.height);
    return c;
  }
  const full = copy(source, 1280),
    date = Date.now();
  const [blob, thumb] = await Promise.all([
    encode(full),
    encode(copy(full, 320)),
  ]);
  return { blob, thumb, date };
}
