import { useEffect, useState } from "react";
import type { CatalogSnapshot, CombineStep, Ingredient, PlanStateV1, SolveResult } from "@/domain/enchanting/types";
import { formatEnchantmentLevel } from "@/domain/enchanting/combine";
import { stepSources } from "@/features/planner/planner-format";
import { planStateToSolveRequest } from "@/lib/share-state";
import { EnchantmentSolverClient } from "@/workers/worker-client";
import styles from "./sharing.module.css";

// A preview never participates in the main workbench's save or cancellation cycle.
export function usePreviewSolution(plan: PlanStateV1) {
  const [result, setResult] = useState<SolveResult | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let current = true;
    const worker = new EnchantmentSolverClient();
    worker.solve(planStateToSolveRequest(plan))
      .then((value) => { if (current) setResult(value); })
      .catch(() => { if (current) setFailed(true); });
    return () => { current = false; worker.terminate(); };
  }, [plan]);
  return { result, failed };
}

export function OrderList({ steps, catalog, plan }: {
  steps: CombineStep[]; catalog: CatalogSnapshot; plan: PlanStateV1;
}) {
  const sources = stepSources(steps);
  const label = (item: Ingredient, from?: number) => {
    if (from) return "Step " + from;
    if (item.kind === "target") return catalog.items.find((gear) => gear.id === item.itemId)?.name;
    const index = plan.plannerMode === "inventory" ? plan.sacrifices.findIndex(book => book.id === item.id) : -1;
    return (index < 0 ? "" : "Book " + (index + 1) + " · ") + item.enchantments.map(formatEnchantmentLevel).join(", ");
  };
  return (
    <div className={styles.order}>
      <small>Left slot + right slot</small>
      <ol>
        {steps.map((step, i) => (
          <li key={step.id}>
            <span>{i + 1}</span>
            <div>{label(step.left, sources[i].left)} <em>+</em> {label(step.right, sources[i].right)}</div>
            <b>{step.levelCost} {step.levelCost === 1 ? "level" : "levels"}</b>
          </li>
        ))}
      </ol>
    </div>
  );
}
