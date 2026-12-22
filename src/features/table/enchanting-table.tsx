"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { CheckIcon, CopyIcon, EnchantedBookIcon, ResetIcon, ShareIcon } from "@/components/icons";
import { GearPixel } from "@/components/icons/gear-pixel";
import { DEFAULT_GAME_VERSION } from "@/data/java/versions";
import {
  calculateTableOdds, defaultTableInput, getTableOffers, TABLE_ITEMS,
  type TableInput, type TableOffer, type TableResult,
} from "@/domain/table";
import { romanLevels } from "@/features/planner/planner-format";
import { copyText } from "@/features/sharing/clipboard";
import sharing from "@/features/sharing/sharing.module.css";
import type { ShareMedia } from "@/features/sharing/share-media";
import type { SocialPost } from "@/features/sharing/social-targets";
import { trackGuideInteraction, trackSocialLanding, trackSocialShare } from "@/lib/product-analytics";
import { AnvilHandoff } from "./anvil-handoff";
import { readTableSetup, tableSetupHash } from "./table-link";
import { Lapis, TableScene } from "./table-scene";
import styles from "./table.module.css";

const SharePanel = dynamic(() => import("@/features/sharing/share-panel").then(m => m.SharePanel), {
  loading: () => <p role="status">Loading sharing options…</p>,
});

const slotNames = ["Top", "Middle", "Bottom"];
const materialAdjectives: Record<string, string> = { wood: "Wooden", gold: "Golden" };
const levelRange = (offer: TableOffer) =>
  offer.min === offer.max ? String(offer.max) : offer.min + "–" + offer.max;

function percent(probability: number) {
  if (probability === 0) return "0%";
  if (probability < 0.001) return "<0.1%";
  if (probability >= 1 - 1e-10) return "100%";
  if (probability > 0.999) return ">99.9%";
  return (probability * 100).toFixed(1) + "%";
}

function withItem(input: TableInput, itemId: string): TableInput {
  const item = TABLE_ITEMS.find((entry) => entry.id === itemId);
  if (!item) return input;
  const material = item.materials.find(({ id }) => id === input.materialId)
    ?? item.materials.find(({ id }) => id === "diamond") ?? item.materials[0];
  return { ...input, itemId, materialId: material.id };
}

type SetupShare = { post: SocialPost; media: ShareMedia };

function TableShareDialog({ post, media, onClose }: SetupShare & { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current!;
    element.showModal();
    return () => element.close();
  }, []);

  return createPortal(
    <dialog
      ref={dialog} className={sharing.dialog} aria-labelledby="table-share-title"
      data-clarity-mask="true"
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}
    >
      <header className={sharing.header}>
        <h2 id="table-share-title"><EnchantedBookIcon size={26} /> Share setup</h2>
        <button type="button" onClick={onClose} aria-label="Close" className={sharing.close}>×</button>
      </header>
      <div className={sharing.body}>
        <p className={styles.caption}>{post.text}</p>
        <SharePanel post={post} media={media} />
      </div>
    </dialog>,
    document.body,
  );
}

function ShareSetup({ input, name, offer, rows }: {
  input: TableInput;
  name: string;
  offer: TableOffer;
  rows: TableResult["rows"];
}) {
  const [copied, setCopied] = useState(false);
  const [manual, setManual] = useState("");
  const [share, setShare] = useState<SetupShare | null>(null);

  function setupUrl() {
    return window.location.origin + "/minecraft-enchanting-table-calculator" + tableSetupHash(input);
  }

  function shareSetup() {
    const shelves = input.shelves === 1 ? "1 bookshelf" : `${input.shelves} bookshelves`;
    const slot = slotNames[input.slot - 1];
    const level = input.shownLevel ?? levelRange(offer);
    const setup = `${name} · ${shelves} · ${slot} slot · level ${level}`;
    const best = rows[0];
    const result = best
      ? `${percent(best.obtain)} chance to receive ${best.name} ${romanLevels[best.level]}.`
      : "No eligible enchantments for this setup.";
    const url = setupUrl();
    const post: SocialPost = {
      kind: "table",
      title: `Minecraft enchanting odds for ${name} with ${shelves}`,
      text: `${setup}\n${result}\nCompare all the odds for Minecraft Java ${DEFAULT_GAME_VERSION} on AnvilPilot.`,
      shortText: `Minecraft Java ${DEFAULT_GAME_VERSION} · ${setup}\n${result}`,
      url,
    };
    setShare({
      post,
      media: {
        filename: "anvilpilot-" + input.itemId + "-odds",
        story: {
          kind: "table", itemId: input.itemId, gear: name, version: DEFAULT_GAME_VERSION,
          url, shelves: input.shelves, slot, level: String(level),
          odds: rows.slice(0, 3).map(row => ({
            name: row.name + " " + romanLevels[row.level], percent: percent(row.obtain),
          })),
        },
      },
    });
  }

  async function copySetup() {
    const url = setupUrl();
    try {
      await copyText(url);
      setManual("");
      setCopied(true);
      trackGuideInteraction("enchanting_table", "step");
      trackSocialShare("table", "clipboard", "copy_link");
    } catch {
      setCopied(false);
      setManual(url);
    }
  }

  return (
    <div className={styles.share}>
      <button type="button" onClick={copySetup} aria-live="polite">
        {copied ? <><CheckIcon size={17} /> Link copied</> : <><CopyIcon size={17} /> Copy setup link</>}
      </button>
      <button type="button" className={styles.shareButton} onClick={shareSetup} aria-haspopup="dialog">
        <ShareIcon size={17} /> Share setup
      </button>
      <a href="#table-odds">See odds ↓</a>
      {manual && (
        <label>
          Select and copy this link
          <input type="text" readOnly value={manual} onFocus={(event) => event.currentTarget.select()} />
        </label>
      )}
      {share && <TableShareDialog {...share} onClose={() => setShare(null)} />}
    </div>
  );
}

function OddsTable({ rows }: Pick<TableResult, "rows">) {
  const [expanded, setExpanded] = useState(false);
  const [query, setQuery] = useState("");
  const search = query.trim().toLowerCase();
  const filtered = rows.filter(({ name, level }) =>
    (name + " " + romanLevels[level]).toLowerCase().includes(search) ||
    (name.toLowerCase() + " " + level).includes(search),
  );
  const preview = 7;
  return (
    <>
      {rows.length > preview && (
        <input
          type="search" aria-label="Filter enchantment odds" placeholder="Find an enchantment"
          value={query} onChange={(event) => { setQuery(event.target.value); setExpanded(false); }}
        />
      )}
      <div
        className={expanded ? styles.scroll : undefined}
        role={expanded ? "region" : undefined}
        aria-label={expanded ? "All enchantment outcomes" : undefined}
        tabIndex={expanded ? 0 : undefined}
      >
        <table aria-label="Estimated enchantment probabilities">
          <thead>
            <tr><th scope="col">Enchantment</th><th scope="col">Hint</th><th scope="col">Receive</th></tr>
          </thead>
          <tbody>
            {(expanded ? filtered : filtered.slice(0, preview)).map((row) => (
              <tr key={row.id + row.level}>
                <th scope="row">{row.name} <span>{romanLevels[row.level]}</span></th>
                <td>{percent(row.hint)}</td>
                <td>
                  <span className={styles.meter} aria-hidden="true">
                    <span style={{ width: row.obtain * 100 + "%" }} />
                  </span>
                  {percent(row.obtain)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {filtered.length === 0 && (
        <div className={styles.none}>
          <p>No matching rolls for this setup.</p>
          <button type="button" onClick={() => setQuery("")}>Clear search</button>
        </div>
      )}
      {filtered.length > preview && (
        <button
          className={styles.more} type="button" aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}
        >
          {expanded ? "Show fewer" : "Show all " + filtered.length + " outcomes"}
        </button>
      )}
    </>
  );
}

export function EnchantingTable() {
  const [input, setInput] = useState<TableInput>(defaultTableInput);
  const [resets, setResets] = useState(0);
  const { itemId, materialId, slot, shelves, shownLevel } = input;
  const item = TABLE_ITEMS.find(({ id }) => id === itemId)!;
  const material = item.materials.find(({ id }) => id === materialId)!;
  const offers = getTableOffers(shelves);
  const selected = offers[slot - 1];
  const adjective = materialAdjectives[materialId] ?? material.name;
  const name = (materialId === "default" ? "" : adjective + " ") + item.name;
  const odds = useMemo(() => calculateTableOdds(input), [input]);
  const { rows } = odds;
  const multiple = odds.counts.slice(2).reduce((sum, p) => sum + p, 0);
  const resultKey = [resets, itemId, materialId, slot, shelves, shownLevel].join("-");

  useEffect(() => {
    function restoreSetup() {
      const hash = window.location.hash;
      const setup = readTableSetup(hash);
      if (!setup) return;
      setInput(setup);
      // Exclude catalog links and repaired settings. The helper consumes the
      // channel marker on the first call, including in React Strict Mode.
      if (hash === tableSetupHash(setup)) trackSocialLanding("table");
    }
    restoreSetup();
    window.addEventListener("hashchange", restoreSetup);
    return () => window.removeEventListener("hashchange", restoreSetup);
  }, []);

  function choose(next: TableInput) {
    setInput(next);
    trackGuideInteraction("enchanting_table", "select");
  }

  function chooseOffer(next: TableInput) {
    setInput(next);
    trackGuideInteraction("enchanting_table", "calculate");
  }

  return (
    <div id="enchanting-table" className={styles.workbench}>
      <div className={styles.board}>
        <div id="table-setup" className={styles.setup}>
          <div className={styles.scene}><TableScene shelves={shelves} /></div>
          <div className={styles.inputs}>
            <div className={styles.fields}>
              <label>Item
                <select value={itemId} onChange={(event) => choose(withItem(input, event.target.value))}>
                  {TABLE_ITEMS.map((entry) => <option key={entry.id} value={entry.id}>{entry.name}</option>)}
                </select>
              </label>
              {item.materials.length > 1 ? (
                <label>Material
                  <select value={materialId} onChange={(event) => choose({ ...input, materialId: event.target.value })}>
                    {item.materials.map((entry) => <option key={entry.id} value={entry.id}>{entry.name}</option>)}
                  </select>
                </label>
              ) : (
                <div className={styles.fixed}>Enchantability<strong>{material.enchantability}</strong></div>
              )}
            </div>
            <div className={styles.shelves}>
              <label htmlFor="table-shelves">Active bookshelves</label>
              <output htmlFor="table-shelves">{shelves} / 15</output>
              <input
                id="table-shelves" type="range" min="0" max="15" value={shelves}
                onChange={(event) => setInput({ ...input, shelves: event.target.valueAsNumber, shownLevel: undefined })}
                onPointerUp={() => trackGuideInteraction("enchanting_table", "calculate")}
                onKeyUp={(event) => {
                  if (event.key.startsWith("Arrow") || event.key === "Home" || event.key === "End") {
                    trackGuideInteraction("enchanting_table", "calculate");
                  }
                }}
              />
            </div>
            <fieldset className={styles.offers}>
              <legend>Choose a slot</legend>
              {offers.map((offer, i) => (
                <button
                  type="button" key={offer.slot} aria-pressed={slot === offer.slot}
                  aria-label={slotNames[i] + " slot, " + offer.slot + " lapis, level " + levelRange(offer)}
                  onClick={() => chooseOffer({ ...input, slot: offer.slot, shownLevel: undefined })}
                >
                  <span className={styles.gems}>
                    {Array.from({ length: offer.slot }, (_, index) => <Lapis key={index} />)}
                  </span>
                  <strong>{slotNames[i]}</strong>
                  <span>{offer.slot} lapis</span>
                  <b>Lvl {levelRange(offer)}</b>
                </button>
              ))}
            </fieldset>
            <div className={styles.required}>
              <label htmlFor="table-shown-level">Level shown in game</label>
              <select
                id="table-shown-level" disabled={selected.levels.length === 1}
                value={shownLevel ?? (selected.levels.length === 1 ? selected.min : "")}
                onChange={(event) => chooseOffer({ ...input, shownLevel: Number(event.target.value) || undefined })}
              >
                {selected.levels.length > 1 && <option value="">Any level</option>}
                {selected.levels.map((level) => <option key={level} value={level}>{level}</option>)}
              </select>
            </div>
            <ShareSetup key={resultKey} input={input} name={name} offer={selected} rows={rows} />
          </div>
        </div>
        <div id="table-odds" className={styles.results}>
          <div className={styles.top}>
            {itemId === "book" ? <EnchantedBookIcon size={38} /> : <GearPixel itemId={itemId} size={38} />}
            <div>
              <h2>{name} odds</h2>
              <span>{slotNames[slot - 1]} slot · Enchantability {odds.enchantability}</span>
            </div>
            <button type="button" aria-label="Reset table" title="Reset table" onClick={() => {
              choose(defaultTableInput);
              setResets((count) => count + 1);
            }}>
              <ResetIcon size={18} /><span>Reset</span>
            </button>
          </div>
          <div className={styles.cost} role="status">
            {rows.length > 0 ? (
              <>Requires <strong>level {shownLevel ?? levelRange(selected)}</strong> · Spend <strong>{slot} {slot === 1 ? "level" : "levels"} + {slot} lapis</strong></>
            ) : "No eligible enchantments at this level. Try a different slot or bookshelf count."}
          </div>
          {rows.length > 0 && (
            <>
              <p className={styles.intro}><b>Hint</b> is the chance of seeing the name and level before you click. <b>Receive</b> includes hidden extras.</p>
              <OddsTable key={resultKey} rows={rows} />
              <div className={styles.summary}>
                {multiple > 0 && <p><strong>{percent(multiple)}</strong> chance of getting two or more enchantments.</p>}
                {odds.counts[0] > 0 && <p><strong>{percent(odds.counts[0])}</strong> chance of no usable offer.</p>}
                <p>Estimated odds per roll. Multiple enchantments can push the Receive column above 100% in total.</p>
              </div>
            </>
          )}
        </div>
      </div>
      <AnvilHandoff key={resultKey} itemId={itemId} rows={rows} />
    </div>
  );
}
