import { formatPlayCount } from "../playCount";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { UsersThree } from "@phosphor-icons/react";
import { useAvatar } from "./profile";
import { reactToWorld, reactions, useLive } from "./live";

export function Social() {
  const { plays, peers, status, connected, reaction } = useLive();
  const name = useAvatar((s) => s.saved.name);
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  useEffect(
    () => () => {
      useLive.setState({ open: false });
    },
    [],
  );
  return (
    <>
      <button
        className="social-toggle"
        type="button"
        aria-label="Pemain dan reaksi"
        aria-haspopup="dialog"
        onClick={() => {
          useLive.setState({ open: true });
          setOpen(true);
          dialog.current?.showModal();
        }}
      >
        <UsersThree size={20} weight="fill" />
        {status}
      </button>
      {createPortal(
        <dialog
          ref={dialog}
          className="social-panel"
          aria-labelledby="social-title"
          onClose={() => {
            useLive.setState({ open: false });
            setOpen(false);
          }}
          onKeyDown={(e) => e.stopPropagation()}
        >
          {open && (
            <>
              <header>
                <h2 id="social-title">Teman jelajah</h2>
                <button
                  aria-label="Tutup"
                  onClick={() => dialog.current?.close()}
                >
                  ×
                </button>
              </header>
              <p role="status">
                {status} · Titik toska di minimap menandai pemain lain.
              </p>
              {plays !== null && <p><strong>{formatPlayCount(plays)}</strong></p>}
              <h3>Kirim reaksi</h3>
              <div className="social-actions">
                {reactions.map(([emoji, label], index) => (
                  <button
                    key={label}
                    disabled={!connected || reaction !== undefined}
                    onClick={() => {
                      reactToWorld(index);
                      dialog.current?.close();
                    }}
                  >
                    <span>{emoji}</span>
                    {label}
                  </button>
                ))}
              </div>
              <h3>Pemain</h3>
              <ul>
                <li>
                  {name} <b>Kamu</b>
                </li>
                {peers.map((peer) => (
                  <li key={peer.id}>
                    {peer.avatar.name}
                    <b>
                      {peer.reaction !== undefined
                        ? reactions[peer.reaction][0]
                        : peer.afk
                          ? "AFK"
                          : "Online"}
                    </b>
                  </li>
                ))}
              </ul>
            </>
          )}
        </dialog>,
        document.body,
      )}
    </>
  );
}
