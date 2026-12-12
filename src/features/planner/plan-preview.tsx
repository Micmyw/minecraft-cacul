import Image from "next/image";
import { GearPixel } from "@/components/icons/gear-pixel";
import type { PlanStateV1 } from "@/lib/share-state";
import type { CatalogSnapshot } from "@/workers/protocol";
import { romanLevels } from "./planner-format";

export function PlanPreview({ state, catalog }: { state: PlanStateV1; catalog: CatalogSnapshot }) {
  const quick = state.plannerMode === "quick";
  const itemId = quick ? state.targetItemId : state.target.itemId;
  const item = catalog.items.find((entry) => entry.id === itemId);
  const books = quick ? state.enchantments : state.sacrifices;
  const missing = quick ? -1 : state.sacrifices.findIndex((book) => !book.enchantments.length);
  const prompt = !item
    ? "Choose your gear and books to plan each anvil step."
    : books.length === 0
      ? quick ? "Select the enchantments you want on your item." : "Add the books you have in your inventory."
      : missing >= 0 ? `Book ${missing + 1} still needs an enchantment.` : "";

  return (
    <div className={`plan-preview${books.length && item ? " has-books" : ""}`}>
      <div className="forge-scene" aria-hidden="true">
        <Image src="/images/enchanted-forge-core.webp" width={1152} height={768}
          loading="eager" unoptimized alt="" />
      </div>
      <div className="preview-copy">
        {item && (
          <div className="preview-item">
            <GearPixel itemId={item.id} size={32} />
            <strong>{item.name}</strong>
            <span>{books.length} {books.length === 1 ? "book" : "books"}</span>
          </div>
        )}
        {prompt && <h3>Your steps will appear here</h3>}
        {prompt && <p>{prompt}</p>}
        {quick && state.enchantments.length > 0 && (
          <ul aria-label="Books in input order">
            {state.enchantments.map(({ enchantmentId, level }) => (
              <li key={enchantmentId}>
                <GearPixel itemId="book" size={19} />
                {catalog.enchantments.find((entry) => entry.id === enchantmentId)?.name} {romanLevels[level]}
              </li>
            ))}
          </ul>
        )}
        {!quick && !prompt && (
          <p>Target prior work {state.target.priorWork} · {state.sacrifices.filter((book) => book.enchantments.length > 1).length} mixed books</p>
        )}
      </div>
    </div>
  );
}
