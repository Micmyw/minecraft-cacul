"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRightIcon, ResetIcon, SearchIcon } from "@/components/icons";
import { TrackedGuideLink } from "@/components/tracked-guide-link";
import { GearPixel } from "@/components/icons/gear-pixel";
import { getEnchantmentDefinition, getItemDefinition, items } from "@/data/java/catalog";
import { canEnchantAtTable, TABLE_ITEMS } from "@/domain/table/items";
import { ContextGuide } from "@/features/planner/context-guide";
import { trackGuideInteraction } from "@/lib/product-analytics";
import { LoadoutLibrary, SuggestedBuilds } from "./loadout-library";
import { enchantmentList } from "./enchantment-list";
import styles from "./reference.module.css";

const romanLevels = ["", "I", "II", "III", "IV", "V"];
const shortcuts = ["sword", "pickaxe", "axe", "bow", "trident", "mace", "helmet", "chestplate", "boots", "elytra"];
const oddsPath = "/minecraft-enchanting-table-calculator";
const itemNames = (ids: readonly string[]) =>
  ids.map((id) => getItemDefinition(id)?.name ?? id).join(", ");

const catalog = enchantmentList.map((entry) => ({
  ...entry,
  direct: entry.supportedItemIds.filter((id) => canEnchantAtTable(id, entry.id)),
  viaBook: entry.supportedItemIds.filter((id) => !canEnchantAtTable(id, entry.id)),
  conflicts: entry.incompatibleWith.map((id) => getEnchantmentDefinition(id)!),
}));

function Matches({ itemId, query, availability, conflictsOnly, reset }: {
  itemId: string;
  query: string;
  availability: string;
  conflictsOnly: boolean;
  reset: () => void;
}) {
  const [expanded, setExpanded] = useState<string | null>(null);
  const search = query.trim().toLowerCase().replaceAll("_", " ");
  const matches = catalog.flatMap((entry) => {
    if (itemId && !entry.supportedItemIds.includes(itemId)) return [];
    if (search && !entry.name.toLowerCase().includes(search) && !entry.effect.toLowerCase().includes(search) &&
      !entry.id.replaceAll("_", " ").includes(search)) return [];

    const direct = itemId ? entry.direct.includes(itemId) : entry.inEnchantingTable;
    if (availability === "table" && !direct) return [];
    if (availability === "book" && direct) return [];
    if (availability === "treasure" && !entry.treasure) return [];
    if (availability === "tradeable" && !entry.tradeable) return [];
    if (availability === "curse" && !entry.curse) return [];

    // A global exclusive set can also include enchantments for a different weapon.
    const conflicts = entry.conflicts.filter((other) => !itemId || other.supportedItemIds.includes(itemId));
    if (conflictsOnly && !conflicts.length) return [];
    return [{ entry, direct, conflicts }];
  });

  const item = getItemDefinition(itemId);
  const supportsTable = TABLE_ITEMS.some(({ id }) => id === itemId);

  return (
    <>
      <div className={styles.count}>
        <p role="status">Showing {matches.length} of {catalog.length} enchantments{item && ` · ${item.name}`}</p>
        <div>
          {item ? <ContextGuide topic={itemId} /> : <a href="#loadout-library">Browse builds</a>}
          {item && !supportsTable
            ? <TrackedGuideLink source="enchantments_reference" href="/#calculator">Plan a book transfer <ArrowRightIcon size={16} /></TrackedGuideLink>
            : <Link href={supportsTable ? `${oddsPath}#item=${itemId}` : oddsPath}>
                Check enchanting table odds <ArrowRightIcon size={16} />
              </Link>}
        </div>
      </div>
      {matches.length ? (
        <div data-testid="enchantment-ledger" className={styles.ledger}>
          <div className={styles.columns} aria-hidden="true">
            <span>Enchantment &amp; effect</span>
            <span>Max</span>
            <span>{item ? "On this item" : "Availability"}</span>
            <span>Max book cost</span>
            <span>Conflicts</span>
          </div>
          {matches.map(({ entry, direct, conflicts }) => {
            const isOpen = expanded === entry.id;
            const price = entry.maxLevel * entry.bookCost;
            const conflictNames = conflicts.map((other) => other.name).join(", ");
            return (
              <article key={entry.id} id={entry.id} className={styles.row}>
                <header>
                  <div className={styles.name}>
                    <h3>
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        aria-controls={`details-${entry.id}`}
                        onClick={() => {
                          setExpanded(isOpen ? null : entry.id);
                          if (!isOpen) trackGuideInteraction("enchantments_reference", "step");
                        }}
                      >
                        {entry.name}
                      </button>
                    </h3>
                    <p>{entry.effect}</p>
                  </div>
                  <span className={styles.level}><span>Max </span>{romanLevels[entry.maxLevel]}</span>
                  <span className={direct ? styles.direct : styles.book}>
                    {direct ? (item ? "Direct at table" : "Table eligible") : "Book via anvil"}
                  </span>
                  <span className={styles.cost}><span>Max book </span>{price} {price === 1 ? "level" : "levels"}</span>
                  <span className={conflicts.length ? styles.conflict : styles.none}>
                    <span>Conflicts </span>{conflictNames || "None"}
                  </span>
                  <span className={styles.toggle} aria-hidden="true">{isOpen ? "−" : "+"}</span>
                </header>
                <div id={`details-${entry.id}`} hidden={!isOpen} className={styles.detail}>
                  <dl>
                    <div><dt>Book cost</dt><dd>{entry.bookCost} × resulting level</dd></div>
                    <div><dt>Enchanting weight</dt><dd>{entry.weight}{!direct && " · No direct roll"}</dd></div>
                    <div><dt>Treasure</dt><dd>{entry.treasure ? "Yes" : "No"}</dd></div>
                    <div><dt>Tradeable tag</dt><dd>{entry.tradeable ? "Yes" : "No"}</dd></div>
                  </dl>
                  {!!entry.direct.length && <p><strong>Direct at the table</strong> {itemNames(entry.direct)}</p>}
                  {!!entry.viaBook.length && <p><strong>Use a book at the anvil</strong> {itemNames(entry.viaBook)}</p>}
                  {entry.curse && <p><strong>Curse</strong> A grindstone will leave this curse in place.</p>}
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className={styles.empty} data-testid="enchantment-ledger">
          <h3>No enchantments match</h3>
          <p>{item && !supportsTable && availability === "table"
            ? `${item.name} cannot go on an enchanting table. Use an enchanted book at an anvil.`
            : "Try a shorter name or change the filters."}</p>
          <button type="button" onClick={reset}>{item ? `Show all for ${item.name}` : "Show all enchantments"}</button>
        </div>
      )}
    </>
  );
}

export function EnchantmentExplorer() {
  const [query, setQuery] = useState("");
  const [itemId, setItemId] = useState("");
  const [availability, setAvailability] = useState("all");
  const [conflictsOnly, setConflictsOnly] = useState(false);
  const hasFilters = !!(query || itemId || availability !== "all" || conflictsOnly);

  function chooseItem(id: string) {
    setItemId(id);
    trackGuideInteraction("enchantments_reference", "select");
  }

  function resetSearch() {
    setQuery("");
    setAvailability("all");
    setConflictsOnly(false);
  }

  return (
    <>
      <section className={styles.finder} id="enchantment-finder" aria-labelledby="enchantment-ledger-title">
        <div className={styles.filters}>
          <div className={styles.heading}>
            <h2 id="enchantment-ledger-title">Find the right enchantment</h2>
            <button type="button" disabled={!hasFilters} onClick={() => {
              resetSearch();
              setItemId("");
            }}>
              <ResetIcon size={17} /> Clear filters
            </button>
          </div>
          <div className={styles.gear} role="group" aria-label="Quick item filters">
            {shortcuts.map((id) => (
              <button
                type="button"
                key={id}
                data-gear={id}
                aria-label={getItemDefinition(id)?.name}
                aria-pressed={itemId === id}
                onClick={() => chooseItem(itemId === id ? "" : id)}
              >
                <GearPixel itemId={id} size={38} />
                {getItemDefinition(id)?.shortName}
              </button>
            ))}
          </div>
          <div className={styles.fields}>
            <label className={styles.search}>
              Search enchantments
              <span className="search-input-shell">
                <SearchIcon size={19} />
                <input
                  type="search"
                  value={query}
                  placeholder="Try Mending or underwater"
                  onChange={(event) => {
                    if (!query && event.target.value) trackGuideInteraction("enchantments_reference", "select");
                    setQuery(event.target.value);
                  }}
                />
              </span>
            </label>
            <label>
              Filter by item
              <select value={itemId} onChange={(event) => chooseItem(event.target.value)}>
                <option value="">All {items.length} items</option>
                {items.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
              </select>
            </label>
            <label>
              Filter by availability
              <select value={availability} onChange={(event) => {
                setAvailability(event.target.value);
                trackGuideInteraction("enchantments_reference", "select");
              }}>
                <option value="all">All sources</option>
                <option value="table">Enchanting table</option>
                <option value="book">Book via anvil only</option>
                <option value="treasure">Treasure only</option>
                <option value="tradeable">In tradeable tag</option>
                <option value="curse">Curses</option>
              </select>
            </label>
            <label className={styles.check}>
              <input type="checkbox" checked={conflictsOnly} onChange={(event) => {
                setConflictsOnly(event.target.checked);
                trackGuideInteraction("enchantments_reference", "select");
              }} />
              Has conflicts only
            </label>
          </div>
        </div>
        <SuggestedBuilds itemId={itemId} />
        <Matches itemId={itemId} query={query} availability={availability} conflictsOnly={conflictsOnly} reset={resetSearch} />
      </section>
      <LoadoutLibrary promotedItemId={itemId} />
    </>
  );
}
