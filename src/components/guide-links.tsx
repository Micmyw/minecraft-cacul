import Link from "next/link";
import { ArrowRightIcon } from "@/components/icons";
import { TrackedGuideLink } from "@/components/tracked-guide-link";

const guideSources = {
  "prior-work": "prior_work",
  "too-expensive": "too_expensive",
  "packed-ice": "packed_ice",
  "silk-touch-vs-fortune": "silk_touch_vs_fortune",
  "pickaxe-enchantments": "pickaxe_enchantments",
  "throwing-disc": "throwing_disc",
} as const;

export function GuideLinks({
  current,
}: {
  current: keyof typeof guideSources;
}) {
  return (
    <nav className="guide-links" aria-label="Related anvil guides">
      <strong>Continue learning</strong>
      {current !== "too-expensive" && (
        <Link href="/minecraft-anvil-too-expensive">Why the Anvil Says Too Expensive <ArrowRightIcon size={15} /></Link>
      )}
      {current !== "prior-work" && (
        <Link href="/minecraft-prior-work-penalty">Minecraft Prior Work Penalty <ArrowRightIcon size={15} /></Link>
      )}
      {current !== "packed-ice" && (
        <Link href="/minecraft-packed-ice-bricks">Packed Ice Bricks Guide <ArrowRightIcon size={15} /></Link>
      )}
      {current !== "silk-touch-vs-fortune" && (
        <Link href="/minecraft-silk-touch-vs-fortune">Silk Touch vs Fortune <ArrowRightIcon size={15} /></Link>
      )}
      {current !== "pickaxe-enchantments" && (
        <Link href="/minecraft-pickaxe-enchantments">Best Pickaxe Enchantments <ArrowRightIcon size={15} /></Link>
      )}
      {current !== "throwing-disc" && (
        <Link href="/minecraft-throwing-disc">Throwing Disc Guide <ArrowRightIcon size={15} /></Link>
      )}
      <Link href="/minecraft-enchantments">Minecraft Enchantments Reference <ArrowRightIcon size={15} /></Link>
      <TrackedGuideLink href="/#calculator" source={guideSources[current]}>Minecraft Enchantment Calculator <ArrowRightIcon size={15} /></TrackedGuideLink>
    </nav>
  );
}
