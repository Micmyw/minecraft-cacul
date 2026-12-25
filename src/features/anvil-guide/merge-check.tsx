"use client";

import { useState } from "react";
import { AlertIcon, CheckIcon, PlusIcon, RemoveIcon, ResetIcon } from "@/components/icons";
import { GearPixel } from "@/components/icons/gear-pixel";
import { nextPriorWork, priorWorkPenalty } from "@/domain/enchanting/prior-work";
import { trackGuideInteraction } from "@/lib/product-analytics";
import styles from "./anvil-guide.module.css";

const survivalLimit = 39;
const workCounts = [0, 1, 2, 3, 4, 5, 6];

function WorkSlot({
  side, icon, value, onChange,
}: {
  side: "Left" | "Right";
  icon: "boots" | "pickaxe" | "book";
  value: number;
  onChange: (value: number) => void;
}) {
  return (
    <label className={styles.slot}>
      <span className={styles.slotLabel}>
        <GearPixel itemId={icon} size={38} />
        {side} prior work
      </span>
      <select value={value} onChange={(event) => onChange(Number(event.target.value))}>
        {workCounts.map((count) => (
          <option value={count} key={count}>
            {count} · {count ? `+${priorWorkPenalty(count)} penalty` : "Fresh"}
          </option>
        ))}
      </select>
    </label>
  );
}

function levels(value: number) {
  return `${value} ${value === 1 ? "level" : "levels"}`;
}

function validTransfer(value: number, penalties: number) {
  return Number.isSafeInteger(value) && value > 0 && Number.isSafeInteger(value + penalties);
}

function blockedAdvice(leftFee: number, rightFee: number, transfer: number) {
  const freshBudget = survivalLimit - leftFee;
  if (freshBudget < 1) {
    return "The left item alone costs too much, even with a fresh book. Keep its current enchantments or start with new gear.";
  }
  if (transfer <= freshBudget) {
    return `Keep the left item. A fresh book with the same transfer cost would bring this step down to ${levels(leftFee + transfer)}.`;
  }
  const reduction = levels(transfer - freshBudget);
  return rightFee > 0
    ? `Even with a fresh book, reduce the transfer by at least ${reduction}. Choose one costing at most ${levels(freshBudget)} before penalties.`
    : `Reduce the cost by at least ${reduction}. Choose a book with a transfer cost of ${levels(freshBudget)} or less.`;
}

export function MergeCheck({ source }: { source: "prior_work" | "too_expensive" }) {
  const budget = source === "prior_work";
  const [left, setLeft] = useState(5);
  const [right, setRight] = useState(0);
  const [input, setInput] = useState(budget ? "8" : "9");
  const transfer = Number(input);
  const leftFee = priorWorkPenalty(left);
  const rightFee = priorWorkPenalty(right);
  const total = leftFee + rightFee + transfer;
  const valid = validTransfer(transfer, leftFee + rightFee);
  const blocked = total > survivalLimit;
  const next = nextPriorWork(left, right);
  const title = budget ? "How much can I still add?" : "Why is my merge blocked?";
  const result = !valid ? "Enter a whole number of levels, starting at 1."
    : blocked ? `Too Expensive · ${levels(total)}` : `Within limit · ${levels(total)}`;
  const advice = blocked
    ? blockedAdvice(leftFee, rightFee, transfer)
    : `${levels(survivalLimit - total)} to spare. The result has prior work ${next}, adding ${levels(priorWorkPenalty(next))} to its next merge.`;

  function updateTransfer(raw: string) {
    setInput(raw);
    if (validTransfer(Number(raw), leftFee + rightFee)) trackGuideInteraction(source, "calculate");
  }

  return (
    <div className={styles.bench} data-capture={budget ? "anvil-budget" : "anvil-limit"}>
      <div className={styles.heading}>
        <h2>{title}</h2>
        <button
          type="button" className={styles.reset}
          onClick={() => { setLeft(5); setRight(0); setInput(budget ? "8" : "9"); }}
        >
          <ResetIcon size={18} />Reset
        </button>
      </div>
      <div className={styles.slots}>
        <WorkSlot side="Left" icon={budget ? "pickaxe" : "boots"} value={left}
          onChange={(value) => { setLeft(value); trackGuideInteraction(source, "select"); }} />
        <PlusIcon size={22} />
        <WorkSlot side="Right" icon="book" value={right}
          onChange={(value) => { setRight(value); trackGuideInteraction(source, "select"); }} />
      </div>
      <div className={styles.transfer}>
        <label htmlFor="transfer-cost">Transfer cost<small>Before penalties</small></label>
        <div className={styles.stepper}>
          <button type="button" aria-label="Subtract one level" disabled={!valid || transfer === 1}
            onClick={() => updateTransfer(String(transfer - 1))}>
            <RemoveIcon size={20} />
          </button>
          <input
            id="transfer-cost" type="number" inputMode="numeric" min={1} step={1}
            value={input} aria-invalid={!valid} aria-describedby="merge-verdict"
            onChange={(event) => updateTransfer(event.target.value)}
          />
          <button type="button" aria-label="Add one level" disabled={valid && total === Number.MAX_SAFE_INTEGER}
            onClick={() => updateTransfer(String(valid ? transfer + 1 : 1))}>
            <PlusIcon size={20} />
          </button>
        </div>
      </div>
      <div className={styles.verdict} data-blocked={blocked || !valid} role="status" aria-atomic="true" id="merge-verdict">
        <strong>{!valid || blocked ? <AlertIcon size={22} /> : <CheckIcon size={22} />}{result}</strong>
        {valid && (
          <>
            <div className={styles.gauge} aria-hidden="true">
              <div style={{ width: `${Math.min(total / survivalLimit, 1) * 100}%` }} />
            </div>
            <div className={styles.amounts}>
              <span>{leftFee} left + {rightFee} right + {transfer} transfer</span>
              <span>Max {survivalLimit}</span>
            </div>
            <span>{advice}</span>
          </>
        )}
      </div>
    </div>
  );
}
