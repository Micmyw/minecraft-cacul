"use client";

import { useState } from "react";
import { GearPixel } from "@/components/icons/gear-pixel";
import { CheckIcon, ResetIcon } from "@/components/icons";
import type { CombineStep } from "@/domain/enchanting/types";
import type { CatalogSnapshot } from "@/workers/protocol";
import { formatIngredient, slotOrigin, stepSources } from "./planner-format";

function costBand(cost: number): { className: string; label: string | null; detail: string | null } {
  if (cost >= 40) return {
    className: "cost-too-expensive",
    label: "Too Expensive",
    detail: `This step costs ${cost} levels. Survival mode blocks any single anvil operation at 40 levels or more.`,
  };
  if (cost >= 36) return {
    className: "cost-danger",
    label: "Close to the limit",
    detail: "This step is legal, but it is close to the 40-level Survival limit.",
  };
  if (cost >= 30) return {
    className: "cost-caution",
    label: "Cost watch",
    detail: "This step is legal and is approaching the Survival limit.",
  };
  return { className: "cost-safe", label: null, detail: null };
}

export function ResultSteps({
  steps,
  catalog,
  diagnostic = false,
  bookIds = [],
}: {
  steps: CombineStep[];
  catalog: CatalogSnapshot;
  diagnostic?: boolean;
  bookIds?: string[];
}) {
  const planKey = JSON.stringify(steps);
  const [checklist, setChecklist] = useState({ planKey, completed: new Set<string>() });
  const completed = checklist.planKey === planKey ? checklist.completed : new Set<string>();
  const sources = stepSources(steps);
  const current = steps.findIndex((step) => !completed.has(step.id));
  const remaining = steps.reduce((cost, step) =>
    completed.has(step.id) ? cost : cost + step.levelCost, 0);
  const toggleStep = (stepId: string) => {
    const next = new Set(completed);
    if (next.has(stepId)) next.delete(stepId);
    else next.add(stepId);
    setChecklist({ planKey, completed: next });
  };

  return (
    <div className="result-steps">
      {diagnostic ? (
        <h3>Where this order gets blocked</h3>
      ) : (
        <div className="step-execution-bar">
          <div>
            <p role="status" aria-live="polite">
              {completed.size} of {steps.length} steps complete
            </p>
            <span>{current === -1 ? "All done!" : `${remaining} ${remaining === 1 ? "level" : "levels"} left · Next up, step ${current + 1}`}</span>
          </div>
          <button
            type="button"
            disabled={completed.size === 0}
            aria-label="Reset step checklist"
            onClick={() => setChecklist({ planKey, completed: new Set() })}
          >
            <ResetIcon size={15} /> Reset
          </button>
          <progress aria-label="Anvil work order progress" max={steps.length} value={completed.size} />
        </div>
      )}
      {steps.map((step, index) => {
        const band = costBand(step.levelCost);
        const done = completed.has(step.id);
        return (
          <article
            className={`step-card ${band.className}${done ? " is-complete" : ""}`}
            aria-current={!diagnostic && index === current ? "step" : undefined}
            key={step.id}
          >
            <div className="step-card-heading">
              <strong>Step {index + 1}</strong>
              <span className="step-cost">{step.levelCost} {step.levelCost === 1 ? "level" : "levels"}</span>
              {!diagnostic && (
                <label>
                  <input
                    type="checkbox"
                    checked={done}
                    aria-label={`Mark step ${index + 1} complete`}
                    onChange={() => toggleStep(step.id)}
                  />
                  {done ? "Done" : "Mark done"}
                </label>
              )}
            </div>
            <div className="merge-slots">
              {(["left", "right"] as const).map((side) => {
                const item = step[side];
                const origin = slotOrigin(item, sources[index][side], bookIds);
                const name = side === "left" ? "Left" : "Right";
                return (
                  <div key={side} className="anvil-slot">
                    <span><GearPixel itemId={item.itemId ?? "book"} size={23} />{name} slot</span>
                    {origin && <b>{origin}</b>}
                    <strong>{formatIngredient(item, catalog)}</strong>
                    <small>{name} prior work: {item.priorWork}</small>
                  </div>
                );
              })}
            </div>
            <div className="step-result">
              <span><CheckIcon size={16} /> Result of step {index + 1}</span>
              <strong>{formatIngredient(step.result, catalog)}</strong>
              <small>New prior work: {step.result.priorWork}</small>
            </div>
            {band.label && <p className="cost-note"><strong>{band.label}</strong> {band.detail}</p>}
          </article>
        );
      })}
    </div>
  );
}
