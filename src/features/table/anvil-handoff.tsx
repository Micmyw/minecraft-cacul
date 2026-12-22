import { useState } from "react";
import { AnvilIcon, ArrowRightIcon } from "@/components/icons";
import { TrackedGuideLink } from "@/components/tracked-guide-link";
import { enchantments, isEnchantmentApplicable, items } from "@/data/java/catalog";
import { DEFAULT_GAME_VERSION } from "@/data/java/versions";
import { areEnchantmentsCompatible } from "@/domain/enchanting/compatibility";
import type { TableResult } from "@/domain/table";
import { romanLevels } from "@/features/planner/planner-format";
import { trackGuideInteraction } from "@/lib/product-analytics";
import { encodePlanState } from "@/lib/share-state";
import styles from "./table.module.css";

type TableRows = TableResult["rows"];

// The player chooses a real result. Unseen bonus rolls are never inferred.
export function AnvilHandoff({ itemId, rows }: { itemId: string; rows: TableRows }) {
  const [rollIndex, setRollIndex] = useState(0);
  const [other, setOther] = useState("");
  const rolled = rows[rollIndex];
  if (!rolled) return (
    <div className={styles.handoff} id="anvil-handoff">
      <a href="#enchanting-table">Choose another offer to start an inventory plan ↑</a>
    </div>
  );
  const isBook = itemId === "book";
  const choices = isBook
    ? items.filter((item) => isEnchantmentApplicable(rolled.id, item.id))
    : enchantments.filter((entry) =>
      !entry.curse && entry.id !== rolled.id &&
      entry.supportedItemIds.includes(itemId) &&
      areEnchantmentsCompatible(entry.id, rolled.id),
    ).map((entry) => ({
      id: entry.id,
      name: entry.name + " " + romanLevels[entry.maxLevel],
    }));
  const fallback = choices.find((entry) => entry.id === (isBook ? "pickaxe" : "mending")) ?? choices[0];
  const extra = choices.find(({ id }) => id === other) ?? fallback;
  if (!extra) return null;
  const received = { enchantmentId: rolled.id, level: rolled.level };
  const plan = encodePlanState({
    schemaVersion: 1,
    gameVersion: DEFAULT_GAME_VERSION,
    plannerMode: "inventory",
    optimizeMode: "least-total-levels",
    target: {
      id: "target", kind: "target", priorWork: 0,
      itemId: isBook ? extra.id : itemId,
      enchantments: isBook ? [] : [received],
    },
    sacrifices: [{
      id: "book-1", kind: "book", itemId: null, priorWork: 0,
      enchantments: isBook ? [received] : [{
        enchantmentId: extra.id, level: enchantments.find(({ id }) => id === extra.id)!.maxLevel,
      }],
    }],
  });
  return (
    <div className={styles.handoff} id="anvil-handoff">
      <h3><AnvilIcon size={25} /> Take your roll to the anvil</h3>
      <div className={styles.fields}>
        <label>What you got
          <select
            value={rollIndex}
            onChange={(event) => {
              setRollIndex(Number(event.target.value));
              setOther("");
              trackGuideInteraction("enchanting_table", "step");
            }}
          >
            {rows.map((row, index) => (
              <option key={row.id + row.level} value={index}>{row.name} {romanLevels[row.level]}</option>
            ))}
          </select>
        </label>
        <label>{isBook ? "Apply to" : "Add a book"}
          <select
            value={extra.id}
            onChange={(event) => {
              setOther(event.target.value);
              trackGuideInteraction("enchanting_table", "step");
            }}
          >
            {choices.map((choice) => <option key={choice.id} value={choice.id}>{choice.name}</option>)}
          </select>
        </label>
        <TrackedGuideLink
          className={styles.cta} source="enchanting_table" href={"/#plan=" + plan}
          onClick={() => trackGuideInteraction("enchanting_table", "complete")}
        >
          Open inventory plan <ArrowRightIcon size={17} />
        </TrackedGuideLink>
      </div>
      <p>Starts with one enchantment and no prior anvil work. Add any bonus enchantments in Inventory Plan before calculating.</p>
    </div>
  );
}
