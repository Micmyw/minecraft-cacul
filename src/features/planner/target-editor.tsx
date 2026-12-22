import Link from "next/link";
import { MAX_PRIOR_WORK, type Ingredient } from "@/domain/enchanting/types";
import { GearPixel } from "@/components/icons/gear-pixel";
import { priorWorkPenalty } from "@/domain/enchanting/prior-work";
import type { CatalogSnapshot } from "@/workers/protocol";
import { EnchantmentPicker } from "./enchantment-picker";

export function TargetEditor({
  target,
  catalog,
  onChange,
}: {
  target: Ingredient;
  catalog: CatalogSnapshot;
  onChange: (target: Ingredient) => void;
}) {
  return (
    <section className="ingredient-card target-card">
      <div className="ingredient-title">
        <span className="ingredient-item-icon" aria-hidden="true"><GearPixel itemId={target.itemId ?? "anvil"} size={30} /></span>
        <div className="ingredient-title-copy"><strong>Target gear</strong><small>The item you keep</small></div>
      </div>
      <label className="field-label" htmlFor="inventory-target">Target item</label>
      <select
        id="inventory-target"
        value={target.itemId ?? ""}
        onChange={(event) => {
          const itemId = event.target.value;
          onChange({
            ...target,
            itemId: itemId || null,
            enchantments: target.enchantments.filter((selected) =>
              catalog.enchantments
                .find((entry) => entry.id === selected.enchantmentId)
                ?.supportedItemIds.includes(itemId),
            ),
          });
        }}
      >
        <option value="">Choose an item</option>
        {catalog.items.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
      </select>
      <label className="field-label" htmlFor="target-prior-work">Prior-work count</label>
      <input
        id="target-prior-work"
        type="number"
        inputMode="numeric"
        min={0}
        max={MAX_PRIOR_WORK}
        step={1}
        value={target.priorWork}
        onChange={(event) => onChange({
          ...target,
          priorWork: Math.min(
            MAX_PRIOR_WORK,
            Math.max(0, Math.trunc(Number(event.target.value) || 0)),
          ),
        })}
      />
      <p className="prior-work-preview" role="note">
        Adds {priorWorkPenalty(target.priorWork)} penalty levels to the next anvil operation.{" "}
        <Link className="inline-link" href="/minecraft-prior-work-penalty">Check the count</Link>
      </p>
      <EnchantmentPicker
        catalog={catalog}
        itemId={target.itemId}
        selected={target.enchantments}
        onChange={(enchantments) => onChange({ ...target, enchantments })}
        label="Enchantments already on the target"
      />
    </section>
  );
}
