import { night } from "../mystery/rules";
import { Html } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useRapier } from "@react-three/rapier";
import { useEffect, useMemo, useRef } from "react";
import { Euler, Group, Vector3 } from "three";
import { useLive } from "../avatar/live";
import { useAvatar } from "../avatar/profile";
import { playerFeet } from "../crowd/routes";
import { canteen, coffee, kiosks } from "../data/roadNetwork";
import { shopEntrance, soloShops } from "../data/soloShops";
import { useFishing } from "../fishing/useFishing";
import { usePhoto } from "../photography/store";
import { useSports } from "../sports/useSports";
import { useExperience } from "../store/useExperience";
import { CENTER, worldPoint, worldSurfaceTilt } from "../worldGeometry";
import { Conversation, speakers, useDialogue, type Speaker, type Voice } from "./dialogue";
import "./greeting.css";

const stalls: [string, number, number, Voice][] = [
  ["liwet", kiosks.liwet[0], kiosks.liwet[2], ["Nasi Liwet", "Monggo, nasi liwetnya masih hangat!", "Mau tambah suwiran ayam?"]],
  ["angkringan", kiosks.angkringan[0], kiosks.angkringan[2], ["Angkringan", "Nasi kucing sama sate telur, Mas, Mbak?", "Wedang jahe cocok buat teman ngobrol."]],
  ["tea", kiosks.tea[0], kiosks.tea[2], ["Es Teh Solo", "Es teh Solo, gulanya biasa atau sedikit?", "Habis keliling kampus, ngadem dulu!"]],
  ["coffee", coffee.x, coffee.z, ["Es Kopi", "Ngopi dulu sebelum kuliah?", "Kopi susu satu, ya?"]],
  ["canteen", canteen.x, canteen.z, ["Kantin", "Monggo, pilih menu favoritmu!", "Makan siang dulu, yuk!"]],
];
const alternatives = {
  "koperasi-desa-tutup": "Monggo, berasnya baru datang!",
  "minimarket-sebelah": "Bawa tas belanja sendiri, Kak?",
  "warung-madura": "Lha, kok belum tidur? Mau kopi?",
  "tenda-penyetan": "Ayam atau lele? Sambalnya baru diulek!",
};
for (const shop of soloShops) {
  const [x,z] = shopEntrance(shop);
  stalls.push([shop.id, x, z, [shop.name, shop.greeting, alternatives[shop.id]]]);
}

function blocked() {
  const s = useExperience.getState();
  const { enabled, quickChat } = useDialogue.getState();
  return !enabled || quickChat || !s.started || s.cameraMode !== "follow" ||
    s.mapOpen || s.boardOpen || s.helpOpen || !!s.activeLocationId ||
    s.completionOpen || s.boardNear || !!s.nearbyLocationId ||
    useAvatar.getState().editing || useLive.getState().open ||
    usePhoto.getState().mode !== "off" || useSports.getState().session.phase !== "idle" ||
    useFishing.getState().session.phase !== "idle";
}

export function Greeting() {
  const { world, rapier } = useRapier();
  const bubble = useRef<Group>(null);
  const label = useRef<HTMLDivElement>(null);
  const timer = useRef(0);
  const chat = useMemo(() => new Conversation(), []);
  const { up, point, screen, direction } = useMemo(() => ({
    up: new Vector3(), point: new Vector3(), screen: new Vector3(), direction: new Vector3(),
  }), []);
  useEffect(() => {
    for (const [id,x,z,voice] of stalls) {
      const anchor = worldPoint(x,z);
      if (id === "coffee") {
        anchor.add(new Vector3(0, 0, coffee.sellerZ)
          .applyAxisAngle(new Vector3(0, 1, 0), coffee.yaw)
          .applyEuler(new Euler(...worldSurfaceTilt(x,z))));
      }
      speakers.set(id, { point: anchor, voice, height: id === "canteen" ? 3.75 : 2.05 });
    }
    return () => { for (const [id] of stalls) speakers.delete(id); };
  }, []);

  function locate(s: Speaker) {
    up.subVectors(s.point, CENTER).normalize();
    if (s.head) s.head.getWorldPosition(point);
    else point.copy(s.point);
    return point.addScaledVector(up, s.height ?? (s.head ? .4 : 2));
  }

  useFrame(({ clock, camera, size }) => {
    const el = label.current, g = bubble.current;
    if (!el || !g) return;
    const now = clock.elapsedTime;
    const paused = blocked();
    if (paused && !chat.current) { el.hidden = true; return; }
    function placement() {
      const x = (screen.x + 1) * size.width / 2;
      const y = (1 - screen.y) * size.height / 2;
      const half = Math.min(130, size.width * .375) + 8;
      const right = size.width - (y < Math.min(230, size.height * .42) ? 156 : 0);
      if (right < half * 2 || x < 0 || x > right || y < 105 ||
          y > size.height - 80 || Math.abs(screen.z) > 1) return;
      return Math.max(half, Math.min(right - half, x)) - x;
    }
    function visible(s: Speaker) {
      for (let node = s.head; node; node = node.parent ?? undefined)
        if (!node.visible) return false;
      screen.copy(locate(s)).project(camera);
      if (placement() === undefined) return false;
      direction.subVectors(point, camera.position);
      const distance = direction.length();
      const ray = new rapier.Ray(camera.position, direction.normalize());
      return !world.castRay(ray, Math.max(0, distance - .5), false,
        rapier.QueryFilterFlags.ONLY_FIXED | rapier.QueryFilterFlags.EXCLUDE_SENSORS);
    }
    if (paused || now >= timer.current) {
      timer.current = now + .125;
      const previous = chat.current;
      const message = chat.update(now, playerFeet, speakers, visible, paused);
      if (message && message !== previous) {
        el.children[0].textContent = speakers.get(message.id)!.voice[0];
        const clue = night(useExperience.getState().timeOfDay) && Math.random() < .35
          ? nightClues[speakers.get(message.id)!.voice[0]] : undefined;
        el.children[1].textContent = clue ?? message.text;
      }
    }
    const s = chat.current && speakers.get(chat.current.id);
    if (!s) { el.hidden = true; return; }
    g.position.copy(locate(s));
    screen.copy(point).project(camera);
    const shift = placement();
    el.hidden = shift === undefined;
    if (shift !== undefined) el.style.setProperty("--shift", shift + "px");
  });
  return <group ref={bubble}>
    <Html zIndexRange={[9, 0]} style={{ pointerEvents: "none" }}>
      <div ref={label} hidden className="npc-speech" role="status" aria-atomic="true">
        <strong /><span />
      </div>
    </Html>
  </group>;
}

const nightClues: Record<string,string> = {
  Mahasiswa: "Lab Gedung B sudah tutup. Kok ada yang lompat di lantai empat?",
  Satpam: "Tadi ada yang lewat di lantai tiga Gedung E. Kakinya nggak kelihatan…",
  "Penjual bakso": "Kalau dengar ketukan dari atas Gedung B, itu bukan mangkuk saya, Mas.",
};
