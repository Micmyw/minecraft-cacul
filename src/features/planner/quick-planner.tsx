import { useState } from "react";
import { GearPixel } from "@/components/icons/gear-pixel";
import { CheckIcon, ResetIcon } from "@/components/icons";
import type { QuickPlanStateV1 } from "@/lib/share-state";
import type { CatalogSnapshot } from "@/workers/protocol";
import { ContextGuide } from "./context-guide";
import { EnchantmentSearch } from "./enchantment-search";
import { ExamplePlanButtons } from "./example-plan-buttons";
import type { ExamplePlan } from "./example-plans";
import { romanLevels } from "./planner-format";

const commonItems = [
  "sword", "pickaxe", "axe", "bow", "trident",
  "helmet", "chestplate", "leggings", "boots", "elytra",
];

type QuickPlannerProps = {
  state: QuickPlanStateV1;
  catalog: CatalogSnapshot;
  onChange: (state: QuickPlanStateV1) => void;
  onLoadExample: (example: ExamplePlan) => void;
  onChallenge?: () => void;
};

function QuickEnchantments({ state, catalog, onChange }: Omit<QuickPlannerProps, "onLoadExample">) {
  const { targetItemId, enchantments } = state;
  const options = catalog.enchantments.filter((entry) => entry.supportedItemIds.includes(targetItemId));
  const chosen = new Map(enchantments.map((entry) => [entry.enchantmentId, entry.level]));

  const select = (id: string) => {
    const definition = options.find((entry) => entry.id === id);
    if (!definition) return;
    const next = chosen.has(id)
      ? enchantments.filter((entry) => entry.enchantmentId !== id)
      : [...enchantments, { enchantmentId: id, level: definition.maxLevel }];
    onChange({ ...state, enchantments: next });
  };

  return (
    <section className="enchantments-section" aria-labelledby="quick-books-heading">
      <div className="section-heading">
        <h3 id="quick-books-heading"><span>2</span> Enchantments</h3>
        {targetItemId && (
          <EnchantmentSearch
            key={targetItemId}
            catalog={catalog}
            itemId={targetItemId}
            selected={enchantments}
            onSelect={select}
          />
        )}
      </div>
      {targetItemId ? (
        <>
          <div className="selection-count">
            <span aria-live="polite">{chosen.size} selected · One fresh book each</span>
            {chosen.size > 0 && (
              <button type="button" onClick={() => onChange({ ...state, enchantments: [] })}>Clear all</button>
            )}
          </div>
          <div className="book-options">
            {options.map(({ id, name, maxLevel, incompatibleWith }) => {
              const level = chosen.get(id);
              const conflicts = options.filter((option) =>
                chosen.has(option.id) && incompatibleWith.includes(option.id),
              );
              const conflictHint = conflicts.length
                ? "Conflicts with " + conflicts.map((entry) => entry.name).join(", ")
                : "";
              return (
                <div className={level ? "book-choice selected-enchantments" : "book-choice"} key={id}>
                  <button
                    type="button"
                    aria-pressed={level !== undefined}
                    aria-label={[`${name} ${romanLevels[level ?? maxLevel]}`, conflictHint].filter(Boolean).join(". ")}
                    disabled={Boolean(conflictHint)}
                    onClick={() => select(id)}
                  >
                    <span className="choice-check" aria-hidden="true">{level && <CheckIcon size={15} />}</span>
                    <span>
                      <strong>{name}</strong>
                      {conflictHint && <small>{conflictHint}</small>}
                    </span>
                    {(!level || maxLevel === 1) && <span className="choice-level">{romanLevels[maxLevel]}</span>}
                  </button>
                  {level && maxLevel > 1 && (
                    <select
                      aria-label={name + " level"}
                      value={level}
                      onChange={(event) => onChange({
                        ...state,
                        enchantments: enchantments.map((entry) => entry.enchantmentId === id
                          ? { ...entry, level: Number(event.target.value) }
                          : entry),
                      })}
                    >
                      {Array.from({ length: maxLevel }, (_, i) => (
                        <option key={i} value={i + 1}>{romanLevels[i + 1]}</option>
                      ))}
                    </select>
                  )}
                </div>
              );
            })}
          </div>
          <ContextGuide topic={targetItemId === "pickaxe" && !chosen.has("silk_touch") && !chosen.has("fortune")
            ? "mining" : targetItemId} />
        </>
      ) : (
        <div className="book-placeholder">
          <GearPixel itemId="book" size={34} />
          <p>Choose an item to see compatible enchantments.</p>
        </div>
      )}
    </section>
  );
}

export function QuickPlanner({ state, catalog, onChange, onLoadExample, onChallenge }: QuickPlannerProps) {
  const [undo, setUndo] = useState<{ before: QuickPlanStateV1; after: QuickPlanStateV1; reason: string }>();
  const chooseItem = (targetItemId: string) => {
    if (state.targetItemId === targetItemId) return;
    const enchantments = state.enchantments.filter((selected) =>
      catalog.enchantments.find((entry) => entry.id === selected.enchantmentId)
        ?.supportedItemIds.includes(targetItemId),
    );
    const next = { ...state, targetItemId, enchantments };
    if (enchantments.length !== state.enchantments.length) setUndo({ before: state, after: next, reason: "Removed enchantments that don’t fit this item." });
    onChange(next);
  };

  return (
    <div
      id="planner-panel-quick"
      className="planner-form"
      role="tabpanel"
      aria-labelledby="planner-tab-quick"
    >
      <ExamplePlanButtons onLoad={onLoadExample} onChallenge={onChallenge} />
      <section className="gear-section" aria-labelledby="gear-heading">
        <div className="section-heading">
          <h3 id="gear-heading"><span>1</span> Choose an item</h3>
          <select
            id="quick-target"
            aria-label="Target item"
            value={state.targetItemId}
            onChange={(event) => chooseItem(event.target.value)}
          >
            <option value="">All {catalog.items.length} items</option>
            {catalog.items.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
        </div>
        <div className="gear-grid">
          {commonItems.map((itemId) => {
            const item = catalog.items.find((entry) => entry.id === itemId);
            if (!item) return null;
            const selected = itemId === state.targetItemId;
            return (
              <button type="button" key={itemId} aria-pressed={selected} onClick={() => chooseItem(itemId)}>
                <GearPixel itemId={itemId} size={40} />
                <span>{item.name}</span>
                {selected && <CheckIcon className="gear-check" size={17} />}
              </button>
            );
          })}
        </div>
        {undo?.after === state && (
          <div className="selection-note">
            <span aria-live="polite">{undo.reason}</span>
            <button type="button" onClick={() => onChange(undo.before)}><ResetIcon size={15} /> Undo</button>
          </div>
        )}
      </section>
      <QuickEnchantments
        state={state}
        catalog={catalog}
        onChange={(next) => {
          if (state.enchantments.length && !next.enchantments.length) {
            setUndo({ before: state, after: next, reason: "All enchantments cleared." });
          }
          onChange(next);
        }}
      />
    </div>
  );
}
