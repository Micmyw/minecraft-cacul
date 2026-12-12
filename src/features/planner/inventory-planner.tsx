import { useEffect, useState } from "react";
import { EnchantedBookIcon, PlusIcon } from "@/components/icons";
import { MAX_SACRIFICES, type Ingredient } from "@/domain/enchanting/types";
import type { InventoryPlanStateV1 } from "@/lib/share-state";
import type { CatalogSnapshot } from "@/workers/protocol";
import { IngredientEditor } from "./ingredient-editor";
import { TargetEditor } from "./target-editor";

function nextId(ingredients: Ingredient[]): string {
  let index = 1;
  while (ingredients.some((item) => item.id === `book-${index}`)) index += 1;
  return `book-${index}`;
}

export function InventoryPlanner({
  state,
  catalog,
  onChange,
}: {
  state: InventoryPlanStateV1;
  catalog: CatalogSnapshot;
  onChange: (state: InventoryPlanStateV1) => void;
}) {
  const [addedBookId, setAddedBookId] = useState<string>();
  const [announcement, setAnnouncement] = useState("");

  useEffect(() => {
    if (addedBookId) document.getElementById(`${addedBookId}-prior-work`)?.focus();
  }, [addedBookId]);

  const updateTarget = (target: Ingredient) => {
    onChange({ ...state, target });
  };
  const addBook = (source?: Ingredient) => {
    if (state.sacrifices.length >= MAX_SACRIFICES) return;
    const ingredient: Ingredient = {
      id: nextId([state.target, ...state.sacrifices]),
      kind: "book",
      itemId: null,
      enchantments: source?.enchantments.map((entry) => ({ ...entry })) ?? [],
      priorWork: source?.priorWork ?? 0,
    };
    setAddedBookId(ingredient.id);
    setAnnouncement(`Book ${state.sacrifices.length + 1} added. Prior-work count focused.`);
    onChange({ ...state, sacrifices: [...state.sacrifices, ingredient] });
  };
  const targetReady = Boolean(state.target.itemId);
  const incomplete = state.sacrifices.findIndex((book) => book.enchantments.length === 0);
  return (
    <div
      id="planner-panel-inventory"
      className="planner-form inventory-form"
      role="tabpanel"
      aria-labelledby="planner-tab-inventory"
    >
      <p className="sr-only" role="status" aria-live="polite">{announcement}</p>
      <TargetEditor target={state.target} catalog={catalog} onChange={updateTarget} />
      {targetReady ? (
        <>
          <div className="section-heading"><h3>Enchanted books</h3></div>
          <p className="field-hint" role="note">
            Sacrifice books must be mutually compatible unless the target item already
            determines which conflicting enchantment is kept.
          </p>
          <div className="ingredient-list">
            {state.sacrifices.map((ingredient, index) => (
              <IngredientEditor
                key={ingredient.id}
                ingredient={ingredient}
                targetItemId={state.target.itemId}
                catalog={catalog}
                position={index + 1}
                initiallyCollapsed={state.sacrifices.length > 1 && ingredient.id !== addedBookId && ingredient.enchantments.length > 0}
                onDuplicate={state.sacrifices.length < MAX_SACRIFICES ? () => addBook(ingredient) : undefined}
                onChange={(updated) =>
                  onChange({
                    ...state,
                    sacrifices: state.sacrifices.map((item, itemIndex) =>
                      itemIndex === index ? updated : item,
                    ),
                  })
                }
                onRemove={() => {
                  if (ingredient.id === addedBookId) setAddedBookId(undefined);
                  onChange({
                    ...state,
                    sacrifices: state.sacrifices.filter((_, itemIndex) => itemIndex !== index),
                  });
                }}
              />
            ))}
          </div>
          {incomplete >= 0 && <p className="incomplete-book">Add an enchantment to Book {incomplete + 1} or remove it to continue.</p>}
          <div className="add-ingredient-actions">
            <button type="button" aria-label="+ Add enchanted book" onClick={() => addBook()} disabled={state.sacrifices.length >= MAX_SACRIFICES}>
              <PlusIcon size={18} />
              <EnchantedBookIcon size={22} />
              Add enchanted book
            </button>
            <span>{state.sacrifices.length} / {MAX_SACRIFICES} materials</span>
          </div>
        </>
      ) : (
        <p className="inventory-next-step" role="status">
          Finish the target gear above to unlock your materials.
        </p>
      )}
    </div>
  );
}
