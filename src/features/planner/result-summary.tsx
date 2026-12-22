import type { OptimizeMode, SolveResult } from "@/domain/enchanting/types";
import {
  AlertIcon,
  CopyIcon,
  ErrorIcon,
  ResetIcon,
  ShareIcon,
} from "@/components/icons";
import { GearPixel } from "@/components/icons/gear-pixel";
import { Trophy } from "@/components/icons/trophy";
import { ComparisonCard } from "./comparison-card";
import { ContextGuide } from "./context-guide";
import { PlanQualityBadge } from "./plan-quality-badge";

export function ResultSummary({
  result,
  optimizeMode,
  onCopyLink,
  onCopySteps,
  onStartOver,
  onCard,
  onHelp,
  onChallenge,
}: {
  result: SolveResult;
  optimizeMode: OptimizeMode;
  onCopyLink: () => void;
  onCopySteps: () => void;
  onStartOver: () => void;
  onCard?: () => void;
  onHelp?: () => void;
  onChallenge?: () => void;
}) {
  if (result.status === "invalid-input") {
    return (
      <div className="result-error" role="alert">
        <h3><ErrorIcon size={22} />Check your plan</h3>
        <ul>{result.errors.map((error) => <li key={error}>{error}</li>)}</ul>
      </div>
    );
  }
  if (result.status === "no-legal-plan") {
    const exhaustive = result.quality === "exact-optimal";
    return (
      <div className="result-summary no-plan-summary">
        <div className="result-state-label danger-state"><ErrorIcon size={17} /> No legal plan</div>
        <div className="result-title-row">
          <h3>
            {exhaustive
              ? "No Survival-legal plan exists"
              : "No Survival-legal plan found"}
          </h3>
          <PlanQualityBadge quality={result.quality} context="search" />
        </div>
        <p className="result-context">
          {exhaustive
            ? "The exhaustive search checked every supported merge tree for these inputs."
            : "The bounded search did not find a legal order. This is not proof that no legal order exists; reduce prior work or split the plan and try again."}
        </p>
        {[...new Set(result.warnings)].map((warning) => <p className="result-warning" key={warning}>{warning}</p>)}
        <ContextGuide topic="blocked" />
        {onHelp && <button type="button" className="share-highlight" onClick={onHelp}>
          <CopyIcon size={18} /> Copy a request for help
        </button>}
        <div className="result-actions">
          <button type="button" className="action-share" onClick={onCopyLink}><ShareIcon size={17} />Copy Share Link</button>
          <button type="button" className="action-copy" onClick={onCopySteps}><CopyIcon size={17} />Copy Steps</button>
          <button type="button" className="secondary-button action-reset" onClick={onStartOver}><ResetIcon size={17} />Start Over</button>
        </div>
      </div>
    );
  }
  const visibleWarnings = [...new Set(result.warnings)].filter(
    (warning) =>
      !(
        result.baselineTotalLevels === null &&
        warning === "The sequential order reaches Too Expensive."
      ),
  );
  return (
    <div className="result-summary">
      <div className="result-title-row">
        <h3>Your anvil work order</h3>
        <PlanQualityBadge quality={result.quality} />
      </div>
      <dl className="result-metrics">
        <div><dt>Total Levels</dt><dd>{result.totalLevels}</dd></div>
        <div><dt>Highest step</dt><dd>{result.highestStepCost}<small> / 39</small></dd></div>
        <div><dt>Final Prior Work</dt><dd>{result.finalPriorWork}</dd></div>
      </dl>
      <ComparisonCard
        optimized={result.totalLevels}
        baseline={result.baselineTotalLevels}
        levelsSaved={result.levelsSaved}
        preserveMode={optimizeMode === "preserve-future-work"}
      />
      {visibleWarnings.length > 0 && (
        <div className="warning-list">
          {visibleWarnings.map((warning) => <p key={warning}><AlertIcon size={17} />{warning}</p>)}
        </div>
      )}
      <details className="search-stat">
        <summary>How this order was chosen</summary>
        <p>
          {optimizeMode === "preserve-future-work"
            ? "This plan prioritizes a low final prior-work penalty."
            : "This plan prioritizes a low total cost."}
          {" "}{result.quality === "exact-optimal"
            ? "The full search found no better order for that goal."
            : "The search was limited, so a better order may exist."}
          {" "}All steps are within the Survival limit. The calculator checked {result.statistics.exploredStates.toLocaleString("en")} states.
        </p>
      </details>
      {onCard && (
        <div className="share-tools">
          <button type="button" className="share-highlight" aria-haspopup="dialog" onClick={onCard}>
            <GearPixel itemId={result.steps.at(-1)?.result.itemId ?? "book"} size={32} />
            <span>Share build card<small aria-hidden="true">Post or save a story</small></span>
          </button>
          {onChallenge && <button type="button" aria-haspopup="dialog" onClick={onChallenge}>
            <Trophy /><span>Play challenge<small aria-hidden="true">Invite a friend</small></span>
          </button>}
        </div>
      )}
      <div className="result-actions">
        <button type="button" className="action-share" onClick={onCopyLink}><ShareIcon size={17} />Copy Share Link</button>
        <button type="button" className="action-copy" onClick={onCopySteps}><CopyIcon size={17} />Copy Steps</button>
        <button type="button" className="secondary-button action-reset" onClick={onStartOver}><ResetIcon size={17} />Start Over</button>
      </div>
    </div>
  );
}
