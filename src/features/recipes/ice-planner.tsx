"use client";

import { useRef, useState } from "react";
import { iceIngredients, packedIceRecipes, type IceProduct } from "@/content/packed-ice-guide";
import { trackGuideInteraction } from "@/lib/product-analytics";
import { iceMaterials, iceRecipe, maxIceQuantity } from "./ice-materials";
import { CraftingGrid, RecipeArt } from "./recipe-art";
import styles from "./recipes.module.css";

const format = new Intl.NumberFormat("en-US").format;

export function IcePlanner() {
  const [product, setProduct] = useState<IceProduct>("stairs");
  const [amount, setAmount] = useState("64");
  const initialAmount = useRef(amount);
  const recipe = iceRecipe(product);
  const plan = iceMaterials(product, Number(amount));
  return (
    <div className={styles.workbench} data-guide-tool="ice-materials">
      <div className={styles.controls}>
        <div className={styles.choices} role="group" aria-label="Choose a block">
          {packedIceRecipes.map(({ id, result }) => (
            <button key={id} type="button" aria-pressed={id === product} aria-label={result}
              onClick={() => {
                if (id !== product) trackGuideInteraction("packed_ice", "select");
                setProduct(id);
              }}>
              <RecipeArt piece={id} />{id}
            </button>
          ))}
        </div>
        <div className={styles.quantity}>
          <label htmlFor="ice-quantity">Quantity</label>
          <input id="ice-quantity" type="number" inputMode="numeric" min={1} max={maxIceQuantity}
            value={amount} aria-invalid={!plan} aria-describedby={plan ? undefined : "ice-error"}
            onFocus={(event) => { initialAmount.current = event.target.value; }}
            onChange={(event) => setAmount(event.target.value)}
            onBlur={() => {
              if (plan && Number(initialAmount.current) !== Number(amount)) trackGuideInteraction("packed_ice", "calculate");
            }} />
          {[1, 64, 128].map((value) => (
            <button key={value} type="button" onClick={() => {
              if (Number(amount) !== value) trackGuideInteraction("packed_ice", "calculate");
              setAmount(String(value));
            }}>{value}</button>
          ))}
        </div>
      </div>
      <div className={styles.split}>
        <div className={styles.diagram}>
          <span className={styles.kicker}>One craft</span>
          <CraftingGrid slots={recipe.slots} input={recipe.input} output={product} count={recipe.yield} />
          <div><strong>{recipe.result}</strong>
            <p>{recipe.slots.length} {iceIngredients[recipe.input]} · {recipe.pattern}</p>
          </div>
        </div>
        <div className={styles.results} aria-live="polite" aria-atomic="true">
          {plan ? <>
            <span className={styles.kicker}>Packed Ice needed</span>
            <dl className={styles.totals} data-large={plan.table >= 10_000}>
              <div><dt>Crafting table</dt><dd><RecipeArt piece="ice" />{format(plan.table)}</dd></div>
              <div><dt>Stonecutter</dt><dd><RecipeArt piece="ice" />{format(plan.cutter)}</dd></div>
            </dl>
            <strong className={styles.savings}>{plan.saved > 0
              ? `Save ${format(plan.saved)} Packed Ice with a stonecutter`
              : "Both methods use the same amount of ice"}</strong>
            <div>
              <span className={styles.kicker}>Crafting steps</span>
              <ol className={styles.steps}>{plan.steps.map(({ recipe: step, batches, consumed, made, spare }) => (
                <li key={step.id}>
                  <span>{format(consumed)} {step.input === "ice" ? "Packed Ice" : step.input} → {format(made)} {step.id === "chiseled" ? "Chiseled Packed Ice" : step.id}
                    {spare > 0 && <em> ({format(spare)} spare)</em>}
                  </span>
                  <small>{format(batches)} {batches === 1 ? "craft" : "crafts"}</small>
                </li>
              ))}</ol>
              {plan.cutterSpare > 0 && <p>Stonecutting leaves one extra slab.</p>}
            </div>
          </> : <p id="ice-error">Enter a whole number from 1 to {format(maxIceQuantity)} to compare materials.</p>}
        </div>
      </div>
    </div>
  );
}
