"use client";

import { useState } from "react";
import { ArrowRightIcon, InventoryCrateIcon, ResetIcon } from "@/components/icons";
import { GearPixel } from "@/components/icons/gear-pixel";
import { TrackedGuideLink } from "@/components/tracked-guide-link";
import { trackGuideInteraction, type GuideSource } from "@/lib/product-analytics";
import type { GearOption } from "./gear-plans";
import styles from "./gear.module.css";

type Props = {
  source: GuideSource;
  title: string;
  choices: [GearOption, GearOption];
  optionalBook?: string;
};

export function AnvilOrder({ source, title, choices, optionalBook }: Props) {
  const [choice, setChoice] = useState(0);
  const [include, setInclude] = useState(true);
  const [progress, setProgress] = useState<Record<string, number[]>>({});
  const option = choices[choice];
  const plan = include ? option.full : option.lighter ?? option.full;
  const key = `${choice}-${include}`;
  const done = progress[key] ?? [];
  const complete = done.length === plan.steps.length;
  const remaining = plan.steps.reduce((sum, step, index) => sum + (done.includes(index) ? 0 : step.cost), 0);

  function toggle(index: number) {
    const checked = done.includes(index);
    const updated = checked ? done.filter((n) => n !== index) : [...done, index];
    setProgress({ ...progress, [key]: updated });
    if (!checked) trackGuideInteraction(source, updated.length === plan.steps.length ? "complete" : "step");
  }

  return (
    <section id="anvil-order" className={styles.workshop} aria-label={title}>
      <div className={styles.controls}>
        <h2>{title}</h2>
        <div className={styles.choices} role="group" aria-label="Choose a build">
          {choices.map(({ name, purpose, full, lighter }, index) => (
            <button key={name} type="button" aria-pressed={choice === index} onClick={() => {
              if (choice === index) return;
              setChoice(index);
              trackGuideInteraction(source, "select");
            }}>
              <span><strong>{name}</strong><small>{purpose}</small></span>
              <b>{(!include && lighter ? lighter : full).total} lv</b>
            </button>
          ))}
        </div>
        {optionalBook && option.lighter && (
          <label className={styles.include}>
            <input type="checkbox" checked={include} onChange={(event) => {
              setInclude(event.target.checked);
              trackGuideInteraction(source, "select");
            }} />
            Include {optionalBook}
            <small>+{option.full.total - option.lighter.total} levels</small>
          </label>
        )}
        <div className={styles.kit}>
          <GearPixel itemId={plan.itemId} size={48} />
          <p><strong>{plan.books.length} separate books</strong>{plan.books.join(" · ")}</p>
        </div>
        <TrackedGuideLink className={styles.load} source={source} href={plan.href} presetId={plan.presetId}>
          Edit {option.name} build <ArrowRightIcon size={17} />
        </TrackedGuideLink>
        <TrackedGuideLink className={styles.inventory} source={source} href="/#inventory">
          <InventoryCrateIcon size={21} /> Use my own inventory
        </TrackedGuideLink>
      </div>

      <div className={styles.order}>
        <div className={styles.summary} aria-live="polite" aria-atomic="true">
          <strong>{plan.total} levels total</strong>
          <span>Highest step <b>{plan.peak}</b></span>
        </div>
        <div className={styles.row} aria-hidden="true">
          <span>#</span><span>Left slot</span><span>Right slot</span><span>Cost</span>
        </div>
        <ol aria-label={`${option.name} anvil checklist`}>
          {plan.steps.map((step, index) => (
            <li key={index}>
              <label className={styles.row} data-done={done.includes(index)}>
                <span>
                  <input type="checkbox" checked={done.includes(index)} onChange={() => toggle(index)}
                    aria-label={`Step ${index + 1}. Left slot ${step.left}. Right slot ${step.right}. ${step.cost} levels.`} />
                  {index + 1}
                </span>
                <span><GearPixel itemId={step.isBook ? "book" : plan.itemId} size={22} />{step.left}</span>
                <span>{step.right}</span>
                <b>{step.cost} lv</b>
              </label>
            </li>
          ))}
        </ol>
        <div className={styles.status}>
          <span role="status">{complete ? "Build complete" : `${done.length} of ${plan.steps.length} done · ${remaining} levels left`}</span>
          <button type="button" disabled={!done.length} onClick={() => setProgress({ ...progress, [key]: [] })}>
            <ResetIcon size={15} /> Reset
          </button>
        </div>
        <p>Start with fresh gear and books. Use each result in the slot shown. The finished item adds {plan.penalty} levels of prior work to a future merge.</p>
      </div>
    </section>
  );
}
