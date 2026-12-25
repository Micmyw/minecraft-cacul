"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, type ReactNode } from "react";
import { ArrowRightIcon } from "@/components/icons";
import sizes from "./guide-sizes.json";

const shots = {
  "sword-challenge": ["Maxed sword", "Pair the books before the last strike", "Start with Looting III, then plan the next six steps.", "Seven-book sword challenge with Looting III selected"],
  "bow-inventory": ["Inventory plan", "Upgrade an existing bow", "Enter Power IV and your current prior work on the target.", "Bow with Power IV already on the target in Inventory Plan"],
  "table-roll": ["Inventory plan", "Keep a good roll", "Enter the Fortune III you got from the table and set the prior work to zero for a fresh tool.", "Choosing Fortune III and Mending before opening an inventory plan"],
  inventory: ["Inventory plan", "Start with the pickaxe you own", "Enter the enchantments already on the tool. Set its prior work separately from the books so the first merge includes the right penalty.", "Pickaxe and prior work fields in Inventory Plan"],
  "fortune-result": ["Fortune III", "Four books for 23 levels", "This total assumes a fresh pickaxe and separate max-level books. Keep the numbered results in order when you move to the next pair.", "Fortune pickaxe anvil result with a total cost of 23 levels", "/minecraft-pickaxe-enchantments", "Follow the pickaxe order"],
  "silk-result": ["Silk Touch", "Bring the block home for 21 levels", "For this four-book build, Silk Touch replaces Fortune. Use the finished tool on blocks you want to collect intact.", "Silk Touch pickaxe result with a total cost of 21 levels", "/minecraft-silk-touch-vs-fortune", "Compare block drops"],
  "boots-result": ["Survival boots", "66 levels in total. Just 16 at once.", "The limit applies to each operation. Compare the most expensive step with 40 before you rule out the whole build.", "Boots anvil order showing 66 total levels with a peak cost of 16"],
  challenge: ["Anvil challenge", "Can you beat book order?", "Pick a book for the right slot or merge two books first. Finish the build, post your best score and send a friend the exact same puzzle.", "Choosing a book and previewing the merge cost in the pickaxe challenge", "/minecraft-anvil-challenge", "Play for a place on the board"],
  pickaxe: ["Anvil checklist", "Keep track of both slots", "The item on the left stays. The book on the right is consumed. Check off each merge as you go so you know which result to use next.", "Fortune pickaxe checklist with completed and remaining anvil steps", "/minecraft-pickaxe-enchantments#anvil-order", "Open the checklist"],
  "table-odds": ["Enchanting table", "The clue tells only part of the story", "On a diamond pickaxe with 15 bookshelves, the bottom offer can include Fortune III even when another enchantment is shown. Compare the clue with the chance of actually getting it.", "Diamond pickaxe enchanting table odds comparing the visible hint and final enchantments", "/minecraft-enchanting-table-calculator", "Check the odds"],
  trident: ["Enchantment finder", "Plan a trident for the weather", "Riptide sends you flying in water or rain. Choose Loyalty if you want the thrown trident to come back instead. Check the conflicts before collecting books.", "Trident enchantments filtered by equipment in the Java reference", "/minecraft-enchantments", "Browse enchantments"],
  "anvil-budget": ["Prior work", "What will the next merge cost?", "A used tool and a used book both add a penalty. Try changing just one side to see how much room you have left for enchantments.", "Interactive prior work budget for the two anvil slots", "/minecraft-prior-work-penalty", "Check prior work"],
  "anvil-limit": ["Survival limit", "Find the step that hits 40", "Check the base enchantment cost and both penalties before you spend more time collecting XP.", "Anvil Too Expensive check with a breakdown of the cost", "/minecraft-anvil-too-expensive", "Check a blocked merge"],
  ice: ["Packed Ice Bricks", "Build a 9 × 9 winter tree base", "A square of 81 ice bricks takes 84 Packed Ice at a crafting table or 81 with a stonecutter. Try the layout, then adjust the size for your build.", "Packed ice materials calculator and crafting quantities", "/minecraft-packed-ice-bricks#tree-base", "Try the ice brick layout"],
  disc: ["First drop of 2027", "Inside the throwing disc reveal", "See the four-ingot layout Mojang showed, the planned Netherite upgrade and what remains unknown about enchantments.", "Throwing disc reveal recipe and iron ingot quantities", "/minecraft-throwing-disc", "See the disc recipe"],
  relay: ["Pass it on", "Send the puzzle with your score", "Copy the invitation for Discord, open a WhatsApp chat or save a vertical story. Friends can tap the link or scan the QR code to play the same books and pass on their score. Posting to the leaderboard is optional.", "Completed pickaxe run with a score, Copy challenge and Save QR card buttons"],
} as const;

export function GuideShot({ shot, reverse, children }: { shot: keyof typeof shots; reverse?: boolean; children?: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [label, title, description, alt, href, cta] = shots[shot];
  const [width, height] = sizes[shot];
  const picture = <Image src={`/images/guides/${shot}.png`} alt={alt} width={width} height={height} unoptimized />;
  return (
    <figure className="field-shot" data-reverse={!!reverse}>
      <button className="field-image" type="button" onClick={() => dialog.current?.showModal()} aria-label={`Enlarge screenshot of ${label}`} aria-haspopup="dialog">
        {picture}
        <span aria-hidden="true">⤢</span>
      </button>
      <figcaption>
        <span className="section-kicker">{label}</span>
        {children ?? <><h2>{title}</h2><p>{description}</p>
          {href && <Link href={href}>{cta} <ArrowRightIcon size={17} /></Link>}</>}
      </figcaption>
      <dialog className="shot-viewer" ref={dialog} aria-label={alt} onClick={event => {
        if (event.target === event.currentTarget) dialog.current?.close();
      }}>
        <button type="button" onClick={() => dialog.current?.close()}>Close ×</button>
        {picture}
      </dialog>
    </figure>
  );
}
