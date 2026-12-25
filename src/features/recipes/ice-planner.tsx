"use client";

import { useRef, useState } from "react";
import { iceIngredients, packedIceRecipes, type IceProduct } from "@/content/packed-ice-guide";
import { trackGuideInteraction } from "@/lib/product-analytics";
import { iceMaterials, iceRecipe, maxIceQuantity } from "./ice-materials";
import { CraftingGrid, RecipeArt } from "./recipe-art";
import styles from "./recipes.module.css";

const format = new Intl.NumberFormat("en-US").format;

function stackCount(count: number) {
  const full = Math.floor(count / 64);
  const extra = count % 64;
  if (!full) return null;
  return `${format(full)} ${full === 1 ? "stack" : "stacks"}${extra ? ` + ${extra}` : ""}`;
}

function RouteTotal({ label, packed, regular }: { label: string; packed: number; regular: number }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>
        <span className={styles.count}><RecipeArt piece="ice" />{format(packed)}</span>
        <small>{stackCount(packed)}</small>
        <span className={styles.regular}>or <b>{format(regular)}</b> regular Ice</span>
        <small>{stackCount(regular)}</small>
      </dd>
    </div>
  );
}

function TreeBaseDiagram() {
  return (
    <svg viewBox="0 0 90 90" width="90" height="90" aria-hidden="true" shapeRendering="crispEdges">
      <rect width="90" height="90" fill="#79caf7" />
      <path stroke="#34699b" strokeWidth="1.5" d="M10 0v90M20 0v90M30 0v90M40 0v90M50 0v90M60 0v90M70 0v90M80 0v90M0 10h90M0 20h90M0 30h90M0 40h90M0 50h90M0 60h90M0 70h90M0 80h90" />
      <path fill="#12634d" d="M30 20h30v10h10v30H60v10H30V60H20V30h10z" />
      <path fill="#38a373" d="M40 20h10v10h10v10h10v10H60v10H50v10H40V60H30V50H20V40h10V30h10z" />
      <rect x="40" y="40" width="10" height="10" fill="#ffdb75" />
      {["0 0", "0 80", "80 0", "80 80"].map((point) => (
        <g key={point} transform={`translate(${point})`}>
          <rect width="10" height="10" fill="#df4d51" />
          <path stroke="#ffedaa" strokeWidth="2" d="M0 5h10M5 0v10" />
        </g>
      ))}
    </svg>
  );
}

export function IcePlanner() {
  const [product, setProduct] = useState<IceProduct>("bricks");
  const [amount, setAmount] = useState("64");
  const initialAmount = useRef(amount);
  const bricksButton = useRef<HTMLButtonElement>(null);
  const recipe = iceRecipe(product);
  const plan = iceMaterials(product, Number(amount));
  return (
    <div className={styles.workbench} data-guide-tool="ice-materials">
      <div className={styles.controls}>
        <div className={styles.choices} role="group" aria-label="Choose a block">
          {packedIceRecipes.map(({ id, result }) => (
            <button key={id} type="button" aria-pressed={id === product} aria-label={result}
              ref={id === "bricks" ? bricksButton : null}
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
              <RouteTotal label="Crafting table" packed={plan.table} regular={plan.tableIce} />
              <RouteTotal label="Stonecutter" packed={plan.cutter} regular={plan.cutterIce} />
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
      <aside className={styles.treeBase} id="tree-base" aria-labelledby="tree-base-title">
        <TreeBaseDiagram />
        <div>
          <h3 id="tree-base-title">A 9 × 9 Christmas tree base</h3>
          <p>Lay 81 bricks in a solid square. Put the trunk on the center brick and a chest on each corner. In Java Edition, chests look like gifts from December 24 to 26.</p>
        </div>
        <button type="button" onClick={() => {
          setProduct("bricks");
          setAmount("81");
          trackGuideInteraction("packed_ice", "calculate");
          bricksButton.current?.focus({ preventScroll: true });
          bricksButton.current?.scrollIntoView?.({ block: "start" });
        }}>Calculate 81 bricks</button>
      </aside>
    </div>
  );
}
