import { useEffect, useState, useSyncExternalStore } from "react";
import { snapshot, subscribe } from "../loading";

const tips = [
  "Cari tiga kucing oren di Kampus 1.",
  "Abadikan wisuda di Edutorium.",
  "Coba memancing di dermaga danau.",
];

export function LoadingTip() {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const timer = window.setInterval(() => setTick(n => n + 1), 4500);
    return () => clearInterval(timer);
  }, []);
  return tick >= 4 ? <>Koneksi lambat? <button type="button" onClick={() => location.reload()}>Coba lagi</button></>
    : tips[tick % tips.length];
}

export function LoadingProgress() {
  const [percent, label] = useSyncExternalStore(subscribe, snapshot);
  return <span role="status">
    {label} · {percent}%
    <span className="planet-track" aria-hidden="true"><span style={{width: percent + "%"}} /></span>
  </span>;
}
