"use client";

import { useRef, useState } from "react";
import { GearPixel } from "@/components/icons/gear-pixel";
import { trackGuideInteraction } from "@/lib/product-analytics";
import styles from "./gear.module.css";

export function ArrowPlanner() {
  const [normal, setNormal] = useState("128");
  const [special, setSpecial] = useState("16");
  const valid = [normal, special].every((count) => /^\d+$/.test(count) && Number(count) <= 4096);
  const regular = Number(normal);
  const extras = Number(special);
  const retained = regular > 0 ? 1 : 0;
  const edited = useRef(false);
  function recordChange() {
    if (edited.current && valid) trackGuideInteraction("infinity_vs_mending", "calculate");
    edited.current = false;
  }
  const countLabel = (count: number) => count === 1 ? "1 arrow" : `${count} arrows`;

  return (
    <section className={styles.ammo} id="arrow-calculator">
      <div>
        <h2>How many arrows should I bring?</h2>
        <p>Enter the shots you expect to take. This assumes you pick up no arrows along the way.</p>
        <div className={styles.counts}>
          <label>Normal shots
            <input type="number" min="0" max="4096" inputMode="numeric" value={normal}
              onBlur={recordChange} onChange={(event) => { edited.current = true; setNormal(event.target.value); }} />
          </label>
          <label>Tipped or spectral
            <input type="number" min="0" max="4096" inputMode="numeric" value={special}
              onBlur={recordChange} onChange={(event) => { edited.current = true; setSpecial(event.target.value); }} />
          </label>
        </div>
      </div>
      <div className={styles.quiver} role="status" aria-atomic="true">
        {valid ? (
          <>
            <div><GearPixel itemId="bow" size={28} /><strong>Infinity</strong><b>{countLabel(retained + extras)}</b></div>
            <p>{retained} normal + {extras} special</p>
            <div><GearPixel itemId="bow" size={28} /><strong>Mending</strong><b>{countLabel(regular + extras)}</b></div>
            <p>{regular} normal + {extras} special</p>
            <small>{regular > 1 ? `You save ${regular - 1} normal ${regular === 2 ? "arrow" : "arrows"} with Infinity.`
              : "Both bows need the same starting supply for these shots."}</small>
          </>
        ) : <p>Use whole numbers from 0 to 4,096 for each arrow type.</p>}
      </div>
    </section>
  );
}
