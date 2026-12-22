import { useCallback, useEffect, useRef, useState } from "react";
import type { QuickPlanStateV1 } from "@/domain/enchanting/types";
import { trackSharingEvent, type SharingSource } from "@/lib/product-analytics";
import { boardKey, type Standings } from "./standings";
import { Trophy } from "@/components/icons/trophy";
import { ResetIcon } from "@/components/icons";
import styles from "./arena.module.css";

type Action = "submit" | "read" | "remove";

export function ChallengeBoard({ plan, relay, source, total }: {
  plan: QuickPlanStateV1; relay?: string; source: SharingSource; total?: number;
}) {
  const [board, setBoard] = useState<Standings>();
  const [pending, setPending] = useState(true);
  const [confirm, setConfirm] = useState(false);
  const [status, setStatus] = useState("");
  const seen = useRef(false);

  const load = useCallback(async (action: Action, run?: string, signal?: AbortSignal) => {
    setPending(true);
    setStatus("");
    setConfirm(false);
    try {
      const key = await boardKey(plan);
      const response = await fetch("/api/challenge-board", {
        method: "POST", signal, headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, key, relay: run }),
      });
      if (!response.ok) {
        setStatus(response.status === 429 ? "Too many attempts. Try again in a minute."
          : response.status === 400 ? "That run could not be verified. Try another order."
          : "Leaderboard unavailable. You can still play and share.");
        return;
      }
      const next: Standings = await response.json();
      setBoard(next);
      if (!seen.current) {
        seen.current = true;
        trackSharingEvent("leaderboard_view", source);
      }
      if (action === "remove") setStatus("Your score has been removed.");
      if (action === "submit") {
        if (next.personal) {
          trackSharingEvent("leaderboard_post", source);
          setStatus("Verified. Your best score is on the board.");
        } else setStatus("Verified. Try a lower cost to make the top 100.");
      }
    } catch {
      if (!signal?.aborted) setStatus("Leaderboard unavailable. You can still play and share.");
    } finally {
      if (!signal?.aborted) setPending(false);
    }
  }, [plan, source]);

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => void load("read", undefined, controller.signal), 0);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [load]);

  const best = board?.personal;
  const canPost = relay && total !== undefined && (!best || total < best.levels);
  return (
    <aside id="leaderboard" className={styles.board} aria-label="Leaderboard" aria-busy={pending}>
      <header>
        <Trophy />
        <div><h3>Leaderboard</h3><p>Lowest level cost wins</p></div>
        <button type="button" aria-label="Refresh scores" disabled={pending} onClick={() => void load("read")}><ResetIcon size={18} /></button>
      </header>
      {board?.local && <small>Local preview · scores on this server only</small>}
      {best && <div className={styles.personal}>Your best <strong>#{best.rank} · {best.levels} levels</strong></div>}
      {canPost && <div className={styles.post}>
        <button type="button" disabled={pending} onClick={() => void load("submit", relay)}>Post my score</button>
        <p>Send these moves for verification. A generated nickname and your best score appear publicly. A cookie lets you remove it here for up to 90 days.</p>
      </div>}
      <div role="status">{status || (pending ? "Checking scores…" : "")}</div>
      {board && (board.count ? <>
        <ol aria-label="Best scores">
          {board.top.map((row, i) => (
            <li key={i} data-mine={row.mine}>
              <b>#{row.rank}</b>
              <span>{row.alias}{row.mine && <em> You</em>}</span>
              <strong>{row.levels} <small>lv</small></strong>
            </li>
          ))}
        </ol>
        <p>Showing {board.top.length} of {board.count} saved scores. Equal costs share a rank.</p>
      </> : <div className={styles.first}>
        <strong>First place is open</strong>
        <p>{relay ? "Claim it with this run or invite a friend to try first." : "Finish a run and post your score to set the first record."}</p>
      </div>)}
      {best && <div className={styles.remove}>
        {confirm ? <>
          <button type="button" disabled={pending} onClick={() => void load("remove")}>Confirm removal</button>
          <button type="button" onClick={() => setConfirm(false)}>Cancel</button>
        </> : <button type="button" disabled={pending} onClick={() => setConfirm(true)}>Remove my score</button>}
      </div>}
    </aside>
  );
}
