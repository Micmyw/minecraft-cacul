import { AnvilIcon, ArrowRightIcon } from "@/components/icons";
import { TrackedGuideLink } from "@/components/tracked-guide-link";
import type { GuideSource } from "@/lib/product-analytics";

export function GuideCta({ source }: { source: GuideSource }) {
  return (
    <aside className="guide-cta">
      <span className="guide-cta-icon" aria-hidden="true"><AnvilIcon size={38} /></span>
      <div>
        <span className="section-kicker">BUILD A VERIFIED PLAN</span>
        <h2>Plan your enchantment order</h2>
        <p>Enter the books and prior-work values you actually have, then compare every anvil step.</p>
      </div>
      <TrackedGuideLink source={source} href="/#calculator">Open the Minecraft Enchantment Calculator <ArrowRightIcon size={18} /></TrackedGuideLink>
    </aside>
  );
}
