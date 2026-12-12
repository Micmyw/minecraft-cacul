import { useId, useState } from "react";
import { GearPixel } from "@/components/icons/gear-pixel";
import { romanLevels } from "./planner-format";
import { DuplicateIcon, EditIcon, ExpandIcon, RemoveIcon } from "@/components/icons";
import { MAX_PRIOR_WORK, type Ingredient } from "@/domain/enchanting/types";
import { priorWorkPenalty } from "@/domain/enchanting/prior-work";
import type { CatalogSnapshot } from "@/workers/protocol";
import { EnchantmentPicker } from "./enchantment-picker";

export function IngredientEditor({
  ingredient,
  targetItemId,
  catalog,
  onChange,
  onRemove,
  onDuplicate,
  initiallyCollapsed,
  position,
}: {
  ingredient: Ingredient;
  targetItemId: string | null;
  catalog: CatalogSnapshot;
  onChange: (ingredient: Ingredient) => void;
  onRemove: () => void;
  onDuplicate?: () => void;
  initiallyCollapsed: boolean;
  position: number;
}) {
  const editorId = useId();
  const [collapsed, setCollapsed] = useState(initiallyCollapsed);
  const label = `Book ${position}`;
  const summary = ingredient.enchantments.map(({ enchantmentId, level }) =>
    `${catalog.enchantments.find((entry) => entry.id === enchantmentId)?.name ?? enchantmentId} ${romanLevels[level]}`,
  ).join(", ");

  return (
    <section className={`ingredient-card${collapsed ? " is-collapsed" : ""}`}>
      <div className="ingredient-title">
        <span className="ingredient-item-icon" aria-hidden="true"><GearPixel itemId="book" size={28} /></span>
        <div className="ingredient-title-copy">
          <strong>{label}</strong>
          <small>
            {summary || "No enchantments yet"}
            {" · "}prior work {ingredient.priorWork}
          </small>
        </div>
        <button
          type="button"
          className="ingredient-toggle"
          aria-expanded={!collapsed}
          aria-controls={`${editorId}-details`}
          aria-label={`${collapsed ? "Edit" : "Collapse"} ${label} details`}
          onClick={() => setCollapsed((value) => !value)}
        >
          {collapsed ? <EditIcon size={16} /> : <ExpandIcon size={16} />}
          {collapsed ? "Edit" : "Collapse"}
        </button>
        {summary && onDuplicate && (
          <button type="button" className="ingredient-toggle" aria-label={`Duplicate ${label}`} onClick={onDuplicate}>
            <DuplicateIcon size={16} /> Duplicate
          </button>
        )}
        <button
          type="button"
          className="text-button danger"
          aria-label={`Remove ${label}`}
          onClick={onRemove}
        >
          <RemoveIcon size={16} />
          Remove
        </button>
      </div>
      <div id={`${editorId}-details`} className="ingredient-editor-body" hidden={collapsed}>
        <label className="field-label" htmlFor={`${ingredient.id}-prior-work`}>
          <span className="sr-only">{label} </span>Prior-work count
        </label>
        <input
          id={`${ingredient.id}-prior-work`}
          aria-label={`${label} Prior-work count`}
          type="number"
          inputMode="numeric"
          min={0}
          max={MAX_PRIOR_WORK}
          step={1}
          value={ingredient.priorWork}
          onChange={(event) => onChange({
            ...ingredient,
            priorWork: Math.min(
              MAX_PRIOR_WORK,
              Math.max(0, Math.trunc(Number(event.target.value) || 0)),
            ),
          })}
        />
        <p className="prior-work-preview" role="note">
          Adds {priorWorkPenalty(ingredient.priorWork)} penalty levels to the next anvil operation.
        </p>
        <EnchantmentPicker
          catalog={catalog}
          itemId={targetItemId}
          selected={ingredient.enchantments}
          onChange={(enchantments) => onChange({ ...ingredient, enchantments })}
          label={`${label} enchantments`}
          allowAll
        />
      </div>
    </section>
  );
}
