"use client";

import { useState } from "react";
import { trackGuideInteraction } from "@/lib/product-analytics";
import { CraftingGrid, RecipeArt } from "./recipe-art";
import styles from "./recipes.module.css";

export function DiscRecipe() {
  const [iron, setIron] = useState(true);
  return (
    <div className={`${styles.workbench} ${styles.metal}`} data-guide-tool="disc-recipe">
      <div className={styles.controls}>
        <div className={styles.choices} role="group" aria-label="Disc recipes">
          {(["Iron", "Netherite"] as const).map((material) => {
            const isIron = material === "Iron";
            return (
              <button key={material} type="button" aria-pressed={isIron === iron} onClick={() => {
                if (isIron !== iron) trackGuideInteraction("throwing_disc", "select");
                setIron(isIron);
              }}>
                <RecipeArt piece={isIron ? "disc" : "netherite"} />{material}
              </button>
            );
          })}
        </div>
        <span className={styles.kicker}>Unreleased · Subject to change</span>
      </div>
      <div className={styles.split} aria-live="polite" aria-atomic="true">
        <div className={styles.diagram}>
          <span className={styles.kicker}>{iron ? "Crafting table" : "Smithing table"}</span>
          {iron ? <CraftingGrid slots={[1, 3, 5, 7]} input="ingot" output="disc" count={1} /> :
            <div className={styles.upgrade} aria-hidden="true">
              <RecipeArt piece="template" />+<RecipeArt piece="diamond" />+<RecipeArt piece="alloy" />→<RecipeArt piece="netherite" />
            </div>}
          <strong>{iron ? "Iron" : "Netherite"} Throwing Disc</strong>
        </div>
        <div className={styles.results}>
          {iron ? <>
            <span className={styles.kicker}>Mojang reveal</span>
            <h3>4 iron ingots → 1 disc</h3>
            <p>Leave the center of the crafting grid empty. Place one iron ingot above it, one below it and one on each side. Keep all four corners empty.</p>
            <p className={styles.note}>Minecraft showed this layout on November 14, 2026. You can’t craft the disc in the current release.</p>
          </> : <>
            <span className={styles.kicker}>Minecraft Wiki · Planned upgrade</span>
            <h3>Upgrade a diamond disc</h3>
            <p>The planned smithing slots, from left to right, are a Netherite Upgrade template, a Diamond Throwing Disc and a Netherite Ingot.</p>
            <p className={styles.note}>This upgrade comes from the Wiki’s feature notes. A released recipe still needs verification.</p>
          </>}
        </div>
      </div>
    </div>
  );
}
