import { useRef, useState } from "react";
import { CheckIcon, GemIcon, ResetIcon } from "@/components/icons";
import { GearPixel } from "@/components/icons/gear-pixel";
import { DEFAULT_GAME_VERSION } from "@/data/java/versions";
import { combineIngredients, formatEnchantmentLevel } from "@/domain/enchanting/combine";
import { calculateSequentialBaseline } from "@/domain/enchanting/sequential-baseline";
import type { CatalogSnapshot, PlanStateV1, SolveResult } from "@/domain/enchanting/types";
import { trackSharingEvent, type SharingSource } from "@/lib/product-analytics";
import { planStateToSolveRequest } from "@/lib/share-state";
import { SharePanel } from "./share-panel";
import { renderChallenge } from "./challenge-poster";
import { ChallengeBoard } from "./challenge-board";
import arena from "./arena.module.css";
import { encodeRelay, playRelay, type Move } from "./relay";
import { OrderList, usePreviewSolution } from "./preview";
import styles from "./sharing.module.css";
import type { SharingView } from "./use-sharing";

type Props = {
  view: Extract<SharingView, { kind: "challenge" }>;
  catalog: CatalogSnapshot;
  onUse: (plan: PlanStateV1, result: SolveResult | null, source: SharingSource) => void;
};

function levels(value: number) {
  return value + (value === 1 ? " level" : " levels");
}

export function Challenge({ view, catalog, onUse }: Props) {
  const { plan, score, source } = view;
  const hub = source === "challenge_hub";
  const gear = catalog.items.find(item => item.id === plan.targetItemId)!.name;
  const count = plan.enchantments.length;
  const { result, failed } = usePreviewSolution(plan);
  const [moves, setMoves] = useState<Move[]>([]);
  const [pair, setPair] = useState(false);
  const [left, setLeft] = useState(0);
  const [right, setRight] = useState(0);
  const started = useRef(false);
  const [showBoard, setShowBoard] = useState(false);
  const top = useRef<HTMLDivElement>(null);
  const game = playRelay(plan, moves);
  const books = game.items.slice(1);
  const target = game.items[0].ingredient;
  const prior = game.steps.at(-1);
  const solution = result?.status === "success" && result.quality === "exact-optimal" ? result : null;
  const goal = score ?? calculateSequentialBaseline(planStateToSolveRequest(plan)).totalLevels;
  const chosenLeft = game.items.find(item => item.slot === left);
  const chosenRight = books.find(item => item.slot === right);
  const merge = chosenLeft && chosenRight ? combineIngredients(chosenLeft.ingredient, chosenRight.ingredient, 39) : null;

  function clearChoices(combine = false) {
    setPair(combine);
    setLeft(0);
    setRight(0);
  }
  function choose(slot: number) {
    if (pair && left === slot) {
      setLeft(right);
      setRight(0);
    } else if (pair && !left) setLeft(slot);
    else setRight(slot === right ? 0 : slot);
  }
  function position() {
    requestAnimationFrame(() => {
      top.current?.focus({ preventScroll: true });
      top.current?.closest("dialog")?.scrollTo?.({ top: 0, behavior: "instant" });
      if (hub && top.current && top.current.getBoundingClientRect().top < 70) {
        top.current.scrollIntoView({ block: "start", behavior: "instant" });
      }
    });
  }
  function commit() {
    if (!merge?.legalInSurvival) return;
    if (!started.current) {
      started.current = true;
      trackSharingEvent("challenge_start", source);
    }
    const next: Move[] = [...moves, [left, right]];
    setMoves(next);
    clearChoices();
    if (next.length === count) trackSharingEvent("challenge_complete", source);
    position();
  }

  const goalTitle = score !== undefined ? "Friend’s score" : "In book order";
  return (
    <div className={hub ? arena.stage : undefined}>
    <div className={styles.play} ref={top} tabIndex={-1} data-challenge="play">
      <div className={styles.hero}>
        <div>
          <small>Java {plan.gameVersion ?? DEFAULT_GAME_VERSION} · {count} fresh books</small>
          <h3>{gear}</h3>
          <p>{goal !== null ? <>{goalTitle} <strong>{levels(goal)}</strong></> : "Book order hits Too Expensive"}</p>
        </div>
        <GearPixel itemId={plan.targetItemId} size={72} />
      </div>
      {game.complete ? (
        <>
          <div className={styles.finish} role="status">
            <b><GemIcon size={25} />{levels(game.total)}</b>
            <strong>{goal === null ? "Survival ready!" : goal === game.total ? "A tie!" :
              game.total < goal ? levels(goal - game.total) + " saved" : levels(game.total - goal) + " over"}</strong>
          </div>
          <p className={styles.verdict}>{solution
            ? solution.totalLevels === game.total
              ? "Perfect order! You matched the lowest possible cost."
              : "The lowest cost is " + levels(solution.totalLevels) + ". Can you match it?"
            : failed || result ? "Your order works in Survival." : "Checking the lowest cost…"}</p>
          <PassChallenge view={view} gear={gear} moves={moves} total={game.total} perfect={solution?.totalLevels === game.total} />
          <div className={styles.actions}>
            <button type="button" onClick={() => {
              started.current = false;
              trackSharingEvent("challenge_retry", source);
              setMoves([]);
              position();
            }}><ResetIcon size={17} /> Try again</button>
            <button type="button" onClick={() => onUse(plan, solution, source)}>Use in calculator</button>
          </div>
          <details className={styles.details}>
            <summary>Your order · {levels(game.total)}</summary>
            <OrderList plan={plan} catalog={catalog} steps={game.steps} />
          </details>
          {solution && (
            <details className={styles.details}>
              <summary>Best order · {levels(solution.totalLevels)}</summary>
              <OrderList plan={plan} catalog={catalog} steps={solution.steps} />
            </details>
          )}
        </>
      ) : (
        <>
          <div className={styles.score} role="status">
            <b>Step {moves.length + 1} of {count}</b>
            <span>{prior && <small>Last +{prior.levelCost}</small>}<strong>{levels(game.total)} spent</strong></span>
          </div>
          <div className={styles.progress} aria-hidden="true">
            {plan.enchantments.map((item, i) => <span key={item.enchantmentId} data-filled={i < moves.length} />)}
          </div>
          <p className={styles.description}>
            {target.enchantments.length
              ? <><b>On the {gear.toLowerCase()}</b> · {target.enchantments.map(formatEnchantmentLevel).join(", ")}</>
              : "Use all the books for the fewest levels. Keep each step under 40."}
          </p>
          <div className={styles.mode}>
            <button type="button" aria-pressed={!pair} onClick={() => clearChoices()}>Apply to item</button>
            <button type="button" aria-pressed={pair} disabled={books.length < 2}
              onClick={() => clearChoices(true)}>Merge books</button>
          </div>
          <div className={styles.pick}>
            <span>{pair ? "Pick left, then right" : "Pick a book for the right slot"}</span>
            {pair && !!right && <button type="button" onClick={() => { setRight(left); setLeft(right); }}>Swap slots</button>}
          </div>
          <div className={styles.books}>
            {books.map(({ slot, ingredient }) => {
              const picked = slot === left || slot === right;
              const name = ingredient.enchantments.map(formatEnchantmentLevel).join(" + ");
              return (
                <button type="button" key={slot} aria-pressed={picked} onClick={() => choose(slot)}>
                  <GearPixel itemId="book" size={22} />
                  <span>{name}{pair && picked && <small>{slot === left ? "Left slot" : "Right slot"}</small>}</span>
                  {picked && <CheckIcon size={15} />}
                </button>
              );
            })}
          </div>
          <div className={styles.actions}>
            <button type="button" disabled={!moves.length} onClick={() => {
              setMoves(moves.slice(0, -1));
              clearChoices();
              position();
            }}><ResetIcon size={17} /> Undo</button>
            <button type="button" className={styles.primary} disabled={!merge?.legalInSurvival} onClick={commit}>
              {merge ? "Merge · " + levels(merge.levelCost) : pair && !left ? "Choose left slot" : "Choose a book"}
            </button>
          </div>
          <div aria-live="polite">
            {merge && !merge.legalInSurvival && (
              <p className={styles.blocked}>Too Expensive! Change the book order or undo a step.</p>
            )}
          </div>
        </>
      )}
    </div>
    {!hub && !game.complete &&
      <button type="button" className={arena.reveal} aria-expanded={showBoard} onClick={() => setShowBoard(!showBoard)}>
        {showBoard ? "Hide leaderboard" : "View leaderboard"}
      </button>}
    {(hub || game.complete || showBoard) && <ChallengeBoard plan={plan} source={source}
      relay={game.complete ? encodeRelay(plan, moves) : undefined}
      total={game.complete ? game.total : undefined} />}
    </div>
  );
}

function PassChallenge({ view, gear, total, moves, perfect }: {
  view: Props["view"]; gear: string; total: number; moves: Move[]; perfect: boolean;
}) {
  const passed = useRef(false);
  const { plan, source } = view;
  const incoming = view.score !== undefined;
  const url = window.location.origin + "/" + encodeRelay(plan, moves, incoming);
  const invitation = `I used ${levels(total)}. Can you ${perfect ? "match" : "beat"} my score?`;
  const shortText = `Minecraft anvil challenge · ${gear} · ${moves.length} books\n${invitation}`;
  return (
    <div className={styles.pass}>
      <h4>{incoming ? "Pass the challenge on" : "Challenge a friend"}</h4>
      <p>Send your score and books. Friends work out the order themselves.</p>
      <SharePanel
        nativeTitle="Anvil challenge"
        post={{
          kind: "challenge", url, title: `Minecraft ${gear} challenge · ${invitation}`,
          shortText, text: shortText + " Play the same books and join the AnvilPilot leaderboard.",
        }}
        media={{
          filename: "anvilpilot-" + plan.targetItemId + "-challenge",
          card: surface => renderChallenge(surface, plan, gear, total, perfect, url),
          story: {
            kind: "challenge", itemId: plan.targetItemId, gear, title: gear, levels: total, url,
            version: plan.gameVersion ?? DEFAULT_GAME_VERSION, enchantments: plan.enchantments.map(formatEnchantmentLevel),
          },
        }}
        onComplete={action => {
          if (action === "save_card") {
            trackSharingEvent("challenge_poster", source);
            return;
          }
          trackSharingEvent(action === "native" ? "challenge_native" : "challenge_copy", source);
          if (incoming && !passed.current) {
            passed.current = true;
            trackSharingEvent("challenge_reshare", source);
          }
        }}
      />
    </div>
  );
}
