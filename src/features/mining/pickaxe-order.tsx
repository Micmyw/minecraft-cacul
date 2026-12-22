"use client";

import { useState, type ReactNode } from "react";
import { CheckIcon, GemIcon, PlusIcon, ResetIcon } from "@/components/icons";
import type { freshPickaxeExamples } from "@/content/mining-guides";
import { trackGuideInteraction } from "@/lib/product-analytics";
import { OreSample } from "./ore-sample";
import styles from "./mining.module.css";

type Examples = typeof freshPickaxeExamples;
type Preset = Examples[number]["presetId"];

const builds = {
  fortune_pickaxe: { id: "fortune", label: "Fortune III", use: "More resources" },
  silk_touch_pickaxe: { id: "silk", label: "Silk Touch I", use: "Intact blocks" },
};

export function PickaxeOrder({ examples, children }: { examples: Examples; children: ReactNode }) {
  const [active, setActive] = useState<Preset>(examples[0].presetId);
  const [progress, setProgress] = useState<Record<Preset, number[]>>({
    fortune_pickaxe: [], silk_touch_pickaxe: [],
  });
  const selected = examples.find(({ presetId }) => presetId === active)!;
  const done = progress[active];
  const remaining = selected.steps.reduce((sum, step, index) => sum + (done.includes(index) ? 0 : step.cost), 0);

  function toggle(index: number) {
    const next = done.includes(index) ? done.filter((step) => index !== step) : [...done, index];
    setProgress({ ...progress, [active]: next });
    trackGuideInteraction("pickaxe_enchantments", next.length === selected.steps.length ? "complete" : "step");
  }

  return (
    <section id="anvil-order" aria-labelledby="order-heading" className={styles.workbench} data-active={builds[active].id}>
      <div className={styles.order}>
        <div className={styles.buildChoice}>
          <h2 id="order-heading">Pickaxe anvil order</h2>
          <p>Start with a fresh pickaxe and four separate max-level books.</p>
          <div id="recommended-builds" className={styles.builds} role="group" aria-label="Pickaxe build">
            {examples.map(({ presetId, totalLevels, highestStepCost }) => (
              <button type="button" key={presetId} data-build={builds[presetId].id} aria-pressed={active === presetId}
                onClick={() => {
                  setActive(presetId);
                  trackGuideInteraction("pickaxe_enchantments", "select");
                }}>
                {presetId === "fortune_pickaxe" ? <GemIcon size={40} /> : <OreSample color="#67f9ee" />}
                <span>
                  <strong>{builds[presetId].label}</strong>
                  <span>{builds[presetId].use}</span>
                </span>
                <span className={styles.total}>
                  <b>{totalLevels}</b> levels
                  <span>Peak {highestStepCost}</span>
                </span>
              </button>
            ))}
          </div>
        </div>
        {children}
        <div className={styles.steps}>
          <div className={styles.progress}>
            <span role="status">
              {done.length}/{selected.steps.length} done · {remaining === 0 ? "Pickaxe ready" : `${remaining} levels left`}
            </span>
            <button type="button" disabled={!done.length}
              onClick={() => setProgress({ ...progress, [active]: [] })}>
              <ResetIcon size={15} aria-hidden="true" />Reset
            </button>
          </div>
          {examples.map(({ presetId, steps }) => (
            <ol key={presetId} hidden={active !== presetId} aria-label={`${builds[presetId].label} anvil order`}>
              {steps.map((step, index) => {
                const checked = progress[presetId].includes(index);
                return (
                  <li key={step.left}>
                    <label data-done={checked}>
                      <input type="checkbox" checked={checked} onChange={() => toggle(index)}
                        aria-label={`Step ${index + 1}. Left slot ${step.left}. Right slot ${step.right}. ${step.cost} levels. Result ${step.result}.`} />
                      <span aria-hidden="true" className={styles.stepNumber}>
                        {checked ? <CheckIcon size={18} /> : index + 1}
                      </span>
                      <span className={styles.slot}><small>Left slot</small>{step.left}</span>
                      <PlusIcon size={15} aria-hidden="true" />
                      <span className={styles.slot}><small>Right slot</small>{step.right}</span>
                      <span className={styles.cost}>{step.cost} <small>levels</small></span>
                    </label>
                  </li>
                );
              })}
            </ol>
          ))}
        </div>
      </div>
    </section>
  );
}
