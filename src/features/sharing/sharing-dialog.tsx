import { useEffect, useRef } from "react";
import dynamic from "next/dynamic";
import { EditIcon, GemIcon, ShareIcon, SpinnerIcon } from "@/components/icons";
import { GearPixel } from "@/components/icons/gear-pixel";
import { DEFAULT_GAME_VERSION } from "@/data/java/versions";
import type {
  CatalogSnapshot, PlanStateV1, SolveResult,
} from "@/domain/enchanting/types";
import { formatEnchantmentLevel } from "@/domain/enchanting/combine";
import { formatIngredient } from "@/features/planner/planner-format";
import { trackSharingEvent, type SharingSource } from "@/lib/product-analytics";
import { planStateToSolveRequest } from "@/lib/share-state";
import { OrderList, usePreviewSolution } from "./preview";
import { canPlayRelay } from "./relay";
import { buildUrl, type SharingView } from "./use-sharing";
import styles from "./sharing.module.css";

const BuildCard = dynamic(() => import("./build-card").then(m => m.BuildCard), {
  loading: () => <p role="status">Preparing your card…</p>,
});
const Challenge = dynamic(() => import("./challenge").then(m => m.Challenge), {
  loading: () => <p role="status">Preparing the anvil…</p>,
});

type Props = {
  view: SharingView;
  catalog: CatalogSnapshot;
  onOpen: (next: SharingView) => void;
  onClose: () => void;
  onUse: (plan: PlanStateV1, result: SolveResult | null, source: SharingSource) => void;
};

const headings = {
  card: "Share your build", challenge: "Anvil challenge", build: "Shared build",
  guide: "Preview guide plan", broken: "Incomplete link",
};

export function SharingDialog({ view, catalog, onClose, onUse, onOpen }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current!;
    element.showModal();
    return () => element.close();
  }, []);

  return (
    <dialog className={styles.dialog} data-kind={view.kind} ref={dialog} aria-labelledby="sharing-heading"
      data-clarity-mask="true" onCancel={(event) => { event.preventDefault(); onClose(); }}>
      <header className={styles.header}>
        <h2 id="sharing-heading">
          <GearPixel itemId={view.kind === "card" ? view.result.steps.at(-1)?.result.itemId ?? "book" : "anvil"} size={26} />
          {headings[view.kind]}
        </h2>
        <button type="button" onClick={onClose} aria-label="Close" className={styles.close}>×</button>
      </header>
      <div className={styles.body}>
        {view.kind === "broken" && (
          <p role="alert">This link is damaged or unsupported. Ask for the full link. Your saved plan is unchanged.</p>
        )}
        {view.kind === "card" && (
          <>
            {view.fromPreview && <button type="button" className={styles.back} onClick={() => onOpen({ kind: "build", plan: view.plan })}>
              ← Back to shared build
            </button>}
            <BuildCard state={view.plan} result={view.result} catalog={catalog} url={view.url}
              onAction={(event) => trackSharingEvent(event, view.source)} />
          </>
        )}
        {(view.kind === "build" || view.kind === "guide") && (
          <PlanPreview plan={view.plan} catalog={catalog} onOpen={onOpen} onUse={onUse}
            onKeepDraft={view.kind === "guide" ? onClose : undefined} />
        )}
        {view.kind === "challenge" && <Challenge view={view} catalog={catalog} onUse={onUse} />}
      </div>
    </dialog>
  );
}

function PlanPreview({ plan, catalog, onUse, onOpen, onKeepDraft }: Pick<Props, "catalog" | "onUse" | "onOpen"> & {
  plan: PlanStateV1; onKeepDraft?: () => void;
}) {
  const { result, failed } = usePreviewSolution(plan);
  const request = planStateToSolveRequest(plan);
  const gear = catalog.items.find(item => item.id === request.target.itemId);
  const final = result?.status === "success" ? result.steps.at(-1)?.result : undefined;
  return (
    <>
      <div className={styles.hero}>
        <div>
          <small>Java {plan.gameVersion ?? DEFAULT_GAME_VERSION} · {request.sacrifices.length} {request.sacrifices.length === 1 ? "book" : "books"}</small>
          <h3>{gear?.name}</h3>
          {final && <p>{final.enchantments.map(formatEnchantmentLevel).join(" · ")}</p>}
        </div>
        <GearPixel itemId={gear?.id ?? "anvil"} size={72} />
      </div>
      {!result && !failed && <p className={styles.pending} role="status"><SpinnerIcon size={19} /> Checking the order…</p>}
      {failed && <p role="alert">Could not calculate the preview. You can try again in the calculator.</p>}
      {result?.status === "success" && (
        <p className={styles.total} role="status">
          <GemIcon size={20} /><b>{result.totalLevels} {result.totalLevels === 1 ? "level" : "levels"}</b> · highest step {result.highestStepCost} / 39
        </p>
      )}
      {result?.status === "no-legal-plan" && (
        <p className={styles.blocked} role="status">
          {result.quality === "exact-optimal" ? "No Survival order works with these materials." : "No Survival order found in the limited search."}
          {" "}Try changing the materials or prior work.
        </p>
      )}
      {result?.status === "invalid-input" && <p role="alert">{result.errors.join(" ")}</p>}
      <div className={styles.actions}>
        {onKeepDraft ? (
          <>
            <button type="button" className={styles.primary} onClick={() => onUse(plan, null, "calculator")}>
              <EditIcon size={17} /> Use this plan
            </button>
            <button type="button" onClick={onKeepDraft}>Keep my draft</button>
          </>
        ) : (
          <>
            <button type="button" className={styles.primary} disabled={!result && !failed} onClick={() => {
              trackSharingEvent("build_remix", "build_link");
              onUse(plan, result, "build_link");
            }}><EditIcon size={17} /> Use this build</button>
            {canPlayRelay(plan, catalog) && <button type="button" onClick={() => onOpen({
              kind: "challenge", plan: { ...plan, optimizeMode: "least-total-levels" }, source: "build_link",
            })}>Play challenge</button>}
            {result?.status === "success" && <button type="button" onClick={() => onOpen({
              kind: "card", plan, result, url: buildUrl(plan), source: "build_link", fromPreview: true,
            })}><ShareIcon size={17} /> Share this build</button>}
          </>
        )}
      </div>
      <p className={styles.note}>Using this {onKeepDraft ? "plan" : "build"} replaces your {plan.plannerMode === "quick" ? "Quick" : "Inventory"} Plan. You can undo it before editing.</p>
      {result?.status === "success" && <OrderList steps={result.steps} catalog={catalog} plan={plan} />}
      {result?.status === "success" && result.warnings.map(warning => <p key={warning} className={styles.note}>{warning}</p>)}
      <details className={styles.details} open={result?.status === "no-legal-plan"}>
        <summary>Starting materials</summary>
        {[request.target, ...request.sacrifices].map((item, index) => (
          <p key={item.id}>{index ? index + ". " : ""}{formatIngredient(item, catalog)} · prior work {item.priorWork}</p>
        ))}
      </details>
    </>
  );
}
