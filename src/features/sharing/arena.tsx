"use client";

import { useEffect, useState } from "react";
import { GearPixel } from "@/components/icons/gear-pixel";
import { loadoutPresets, type LoadoutPresetId } from "@/content/loadout-presets";
import { guideLinkHref, trackGuideCtaClick, trackSharingEvent } from "@/lib/product-analytics";
import { encodePlanState } from "@/lib/share-state";
import { createCatalogSnapshot } from "@/workers/protocol";
import { Challenge } from "./challenge";
import styles from "./arena.module.css";

const catalog = createCatalogSnapshot();
const choices: LoadoutPresetId[] = ["fortune_pickaxe", "silk_touch_pickaxe", "infinity_bow", "mending_bow", "maxed_sword", "survival_boots"];
const games = choices.map(id => loadoutPresets.find(p => p.id === id)!);

export function Arena() {
  const [game, setGame] = useState(games[0]);

  useEffect(() => {
    function selectHash() {
      const next = games.find(p => p.id === window.location.hash.slice(1)) ?? games[0];
      setGame(next);
    }
    selectHash();
    window.addEventListener("hashchange", selectHash);
    return () => window.removeEventListener("hashchange", selectHash);
  }, []);

  useEffect(() => {
    const selected = games.find(p => p.id === window.location.hash.slice(1)) ?? games[0];
    if (selected !== game) return;
    const timer = setTimeout(() => trackSharingEvent("challenge_open", "challenge_hub"), 0);
    return () => clearTimeout(timer);
  }, [game]);

  return (
    <div className={styles.arena} data-clarity-mask="true">
      <div className={styles.jump}>
        <span>{game.label}</span>
        <button type="button" onClick={() => document.getElementById("leaderboard")?.scrollIntoView()}>Leaderboard ↓</button>
      </div>
      <div className={styles.choices} role="group" aria-label="Challenge equipment">
        {games.map(preset => (
          <button type="button" key={preset.id} aria-pressed={game.id === preset.id} onClick={() => {
            setGame(preset);
            window.history.replaceState(null, "", "#" + preset.id);
          }}>
            <GearPixel itemId={preset.state.targetItemId} size={32} />
            <span>{preset.label}<small>{preset.state.enchantments.length} books</small></span>
          </button>
        ))}
      </div>
      <Challenge key={game.id} view={{ kind: "challenge", plan: game.state, source: "challenge_hub" }}
        catalog={catalog} onUse={(plan) => {
          trackGuideCtaClick("anvil_challenge", game.id);
          window.location.assign(guideLinkHref("/#plan=" + encodePlanState(plan), "anvil_challenge", game.id));
        }} />
    </div>
  );
}
