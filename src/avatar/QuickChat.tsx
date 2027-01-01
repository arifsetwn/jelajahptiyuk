import { useDialogue } from "../street/dialogue";
import { useEffect, useState } from "react";
import { playerFeet } from "../crowd/routes";
import { useExperience } from "../store/useExperience";
import { useSports } from "../sports/useSports";
import { useFishing } from "../fishing/useFishing";
import { reactions, reactToWorld, useLive } from "./live";

export function QuickChat() {
  const { peers, connected, open, reaction } = useLive();
  const blocked = useExperience(
    (s) =>
      !!(s.mapOpen || s.helpOpen || s.activeLocationId || s.completionOpen),
  );
  const prompt = useExperience((s) => !!(s.boardNear || s.nearbyLocationId));
  const sports = useSports((s) => s.nearby !== null);
  const fishing = useFishing((s) => s.nearby);
  const [near, setNear] = useState(false);

  useEffect(() => {
    if (!peers.length) {
      setNear(false);
      return;
    }
    // Peer coordinates are updated in place, independently of React renders.
    // A wider exit radius keeps the tray stable near the boundary.
    function check() {
      setNear((visible) =>
        peers.some(({ pose }) => {
          if (!pose) return false;
          const dx = pose[0] - playerFeet.x;
          const dy = pose[1] - playerFeet.y;
          const dz = pose[2] - playerFeet.z;
          return dx * dx + dy * dy + dz * dz <= (visible ? 8 : 6) ** 2;
        }),
      );
    }
    check();
    const timer = window.setInterval(check, 250);
    return () => window.clearInterval(timer);
  }, [peers]);

  const visible = connected && near && !blocked && !open;
  useEffect(() => {
    useDialogue.setState({ quickChat: visible });
    return () => { useDialogue.setState({ quickChat: false }); };
  }, [visible]);
  if (!visible) return null;
  return (
    <div
      className="quick-chat"
      role="group"
      aria-label="Quick Chat"
      data-raised={!!(prompt || sports || fishing)}
    >
      {reactions.map(([emoji, label], index) => (
        <button
          key={label}
          type="button"
          aria-label={label}
          disabled={reaction !== undefined}
          data-sent={reaction === index}
          onClick={() => reactToWorld(index)}
        >
          <span aria-hidden="true">{emoji}</span>
          {label}
        </button>
      ))}
    </div>
  );
}
