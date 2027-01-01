import { useEffect, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { type Group } from "three";
import {
  ArrowClockwise,
  Shuffle,
  DiceFive,
  X,
  ArrowRight,
  Check,
} from "@phosphor-icons/react";
import { VoxelHero } from "../components/VoxelHero";
import { useExperience } from "../store/useExperience";
import {
  type Avatar,
  type StyleKey,
  initial,
  validName,
  options,
  shades,
  saveAvatar,
  useAvatar,
} from "./profile";
import "./avatar.css";
const tabs = {
  hair: "Rambut",
  hijab: "Hijab",
  hat: "Topi",
  glasses: "Kacamata",
  bag: "Tas",
};
const pick = (a: readonly unknown[]) => Math.floor(Math.random() * a.length);
const names = [
  "SiOren",
  "BebekSolo",
  "KawanPTI",
  "AnakLab",
  "PejuangSKS",
  "RajaDebug",
];
function Preview({
  draft,
  yaw,
  close,
  waving,
}: {
  draft: Avatar;
  yaw: number;
  close: boolean;
  waving: boolean;
}) {
  const leftArm = useRef<Group>(null),
    rightArm = useRef<Group>(null),
    leftLeg = useRef<Group>(null),
    rightLeg = useRef<Group>(null);
  const group = useRef<Group>(null);
  const still = useMemoMotion();
  useFrame(({ clock }, dt) => {
    const g = group.current;
    if (!g || !rightArm.current) return;
    const t = still ? 0 : clock.elapsedTime,
      k = still ? 1 : 1 - Math.exp(-12 * dt);
    g.rotation.y +=
      Math.atan2(Math.sin(yaw - g.rotation.y), Math.cos(yaw - g.rotation.y)) *
      k;
    g.scale.setScalar(g.scale.x + ((close ? 1.52 : 1) - g.scale.x) * k);
    g.position.y +=
      ((close ? -2.42 : -1.07) + 0.022 * Math.sin(t * 2) - g.position.y) * k;
    rightArm.current.rotation.z +=
      ((waving
        ? 2.26 + 0.23 * Math.sin(t * 16)
        : 0.09 + 0.04 * Math.sin(t * 2)) -
        rightArm.current.rotation.z) *
      k;
  });
  return (
    <group ref={group} position={[0, -1.07, 0]}>
      <VoxelHero {...{ leftArm, rightArm, leftLeg, rightLeg }} avatar={draft} />
    </group>
  );
}
function useMemoMotion() {
  return useState(
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  )[0];
}
export function Editor() {
  const { saved, enter } = useAvatar();
  const [draft, set] = useState(saved);
  const [tab, select] = useState<keyof typeof tabs>("hair");
  const [yaw, turn] = useState(-0.28);
  const [zoom, setZoom] = useState(false);
  const [done, finish] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const drag = useRef(0);
  const name = draft.name.trim();
  const valid = validName(name);
  const close = () => useAvatar.setState({ editing: false, enter: false });
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    useExperience.getState().setMoveInput({ x: 0, z: 0 });
    return () => el.close();
  }, []);
  useEffect(() => {
    if (!done) return;
    const timer = setTimeout(() => {
      close();
      if (enter) useExperience.getState().launch();
    }, 700);
    return () => clearTimeout(timer);
  }, [done, enter]);
  function change(field: StyleKey, i: number) {
    set({ ...draft, [field]: i, ...(field === "hair" ? { hijab: 0 } : {}) });
    turn(field === "bag" ? Math.PI + 0.26 : -0.24);
    setZoom(field !== "bag");
  }
  function random() {
    set({
      ...draft,
      hair: pick(options.hair),
      hijab: Math.random() < 0.5 ? 0 : pick(options.hijab),
      shade: pick(shades),
      hat: pick(options.hat),
      glasses: pick(options.glasses),
      bag: pick(options.bag),
    });
    setZoom(false);
    turn(-0.28);
  }
  return (
    <dialog
      ref={dialog}
      className="av"
      aria-labelledby="av-title"
      onKeyDown={(e) => e.stopPropagation()}
      onCancel={(e) => {
        e.preventDefault();
        if (!done) close();
      }}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!valid || done) return;
          saveAvatar({ ...draft, name });
          turn(-0.1);
          setZoom(false);
          finish(true);
        }}
      >
        <header>
          <h2 id="av-title">{saved.name ? "Edit avatar" : "Buat avatarmu"}</h2>
          <button
            disabled={done}
            type="button"
            aria-label="Tutup"
            onClick={close}
          >
            <X />
          </button>
        </header>
        <div className="av-body">
          <div className="av-stage">
            <div
              className="av-drag"
              onPointerDown={(e) => {
                drag.current = e.clientX;
                e.currentTarget.setPointerCapture(e.pointerId);
              }}
              onPointerMove={(e) => {
                if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                  const dx = e.clientX - drag.current;
                  turn((y) => y + dx * 0.019);
                  drag.current = e.clientX;
                }
              }}
            >
              <Canvas camera={{ position: [0, 0, 6], fov: 31 }} dpr={[1, 1.5]}>
                <ambientLight intensity={1.8} />
                <directionalLight position={[-4, 6, 4]} intensity={2} />
                <Preview draft={draft} yaw={yaw} close={zoom} waving={done} />
              </Canvas>
            </div>
            <div className="av-turn">
              <button
                type="button"
                aria-label="Putar kiri"
                onClick={() => turn((y) => y - 0.78)}
              >
                ‹
              </button>
              <button type="button" onClick={() => setZoom(!zoom)}>
                {zoom ? "Seluruh badan" : "Perbesar"}
              </button>
              <button
                type="button"
                aria-label="Putar kanan"
                onClick={() => turn((y) => y + 0.78)}
              >
                ›
              </button>
            </div>
          </div>
          <fieldset disabled={done}>
            <label htmlFor="av-name">
              Nama panggilan <small>{draft.name.length}/16</small>
            </label>
            <div className="av-name">
              <input
                id="av-name"
                placeholder="Misalnya SiOren"
                maxLength={16}
                value={draft.name}
                onChange={(e) => set({ ...draft, name: e.target.value })}
                aria-invalid={!!draft.name && !valid}
              />
              <button
                type="button"
                aria-label="Acak nama"
                onClick={() =>
                  set({
                    ...draft,
                    name: names[pick(names)] + Math.floor(Math.random() * 1000),
                  })
                }
              >
                <DiceFive size={24} />
              </button>
            </div>
            {draft.name && !valid && (
              <small role="alert">
                Pilih nama yang sopan dan awali dengan huruf atau angka.
              </small>
            )}
            <nav>
              {(Object.keys(tabs) as (keyof typeof tabs)[]).map((k) => (
                <button
                  type="button"
                  key={k}
                  aria-pressed={tab === k}
                  onClick={() => {
                    select(k);
                    setZoom(k !== "bag");
                    turn(k === "bag" ? Math.PI + 0.26 : -0.24);
                  }}
                >
                  {tabs[k]}
                </button>
              ))}
            </nav>
            {tab === "hair" && draft.hijab !== 0 && (
              <small>Pilih rambut untuk melepas hijab.</small>
            )}
            <div className="av-options">
              {options[tab].map((label, i) => (
                <button
                  key={label}
                  type="button"
                  aria-pressed={
                    draft[tab] === i && !(tab === "hair" && draft.hijab)
                  }
                  onClick={() => change(tab, i)}
                >
                  {label}
                </button>
              ))}
            </div>
            {tab === "hijab" && draft.hijab !== 0 && (
              <>
                <label>Warna · {options.shade[draft.shade]}</label>
                <div className="av-swatches">
                  {shades.map((color, i) => (
                    <button
                      key={color}
                      type="button"
                      style={{ background: color }}
                      aria-label={options.shade[i]}
                      aria-pressed={draft.shade === i}
                      onClick={() => change("shade", i)}
                    />
                  ))}
                </div>
              </>
            )}
            <div className="av-actions">
              <button type="button" onClick={random}>
                <Shuffle />
                Acak gaya
              </button>
              <button
                type="button"
                onClick={() => {
                  set({ ...initial, name: draft.name });
                  setZoom(false);
                  turn(-0.28);
                }}
              >
                <ArrowClockwise />
                Gaya awal
              </button>
            </div>
          </fieldset>
        </div>
        <button className="av-save" disabled={!valid || done}>
          {done ? (
            <>
              <Check />
              Halo, {name}!
            </>
          ) : (
            <>
              {enter ? "Simpan & masuk kampus" : "Simpan avatar"}
              <ArrowRight />
            </>
          )}
        </button>
      </form>
    </dialog>
  );
}
