"use client";

import { useState, type ReactNode } from "react";
import { GearPixel } from "@/components/icons/gear-pixel";
import { trackGuideInteraction } from "@/lib/product-analytics";
import { drops, toolFor } from "./drops";
import { OreSample } from "./ore-sample";
import styles from "./mining.module.css";

const recommendation = {
  fortune: "Use Fortune III",
  silk: "Use Silk Touch I",
  either: "Either pickaxe works",
  plain: "Use a plain pickaxe",
};

export function DropSelector({ children }: { children: ReactNode }) {
  const [block, setBlock] = useState(drops[0]);
  const [goalIndex, setGoalIndex] = useState(0);
  const goal = block.goals[goalIndex];

  return (
    <section id="pickaxe-plans" aria-labelledby="pickaxe-choice" className={styles.workbench} data-active={goal.choose}>
      <div className={styles.comparison}>
        <div className={styles.controls}>
          <label className={styles.label} htmlFor="mining-block">Block to mine</label>
          <select id="mining-block" value={block.block} onChange={(event) => {
            setBlock(drops[event.target.selectedIndex]);
            setGoalIndex(0);
            trackGuideInteraction("silk_touch_vs_fortune", "select");
          }}>
            {drops.map(({ block }) => <option key={block}>{block}</option>)}
          </select>
          <div className={styles.sample} style={{ color: block.color }}>
            <OreSample color={block.color} ore={block.block.endsWith(" ore")} />
          </div>
          <div className={styles.material}>
            <GearPixel itemId="pickaxe" size={25} />
            <div><span className={styles.label}>Tool material</span>{toolFor(block)}</div>
          </div>
        </div>
        <div className={styles.decision}>
          <div role="group" aria-label="Desired drop">
            <span className={styles.label}>I want</span>
            <div className={styles.goals}>
              {block.goals.map(({ item }, index) => (
                <button type="button" key={item} aria-pressed={index === goalIndex}
                  onClick={() => {
                    setGoalIndex(index);
                    trackGuideInteraction("silk_touch_vs_fortune", "select");
                  }}>{item}</button>
              ))}
            </div>
          </div>
          <div aria-live="polite" aria-atomic="true">
            <h2 id="pickaxe-choice">{recommendation[goal.choose]}</h2>
            <p>{goal.reason}</p>
            <dl className={styles.yields}>
              <div data-build="fortune">
                <dt>Fortune III</dt>
                <dd>{block.fortune}</dd>
              </div>
              <div data-build="silk">
                <dt>Silk Touch I</dt>
                <dd>1 {block.block.toLowerCase()}</dd>
              </div>
            </dl>
          </div>
        </div>
      </div>
      {children}
    </section>
  );
}
