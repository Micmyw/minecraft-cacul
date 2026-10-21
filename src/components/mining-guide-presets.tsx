import { ArrowRightIcon, ToolIcon } from "@/components/icons";
import { TrackedGuideLink } from "@/components/tracked-guide-link";
import { miningGuidePresets, type MiningGuideSource } from "@/content/mining-guides";
import { formatEnchantmentLevel } from "@/domain/enchanting/combine";
import { encodePlanState } from "@/lib/share-state";

export function MiningGuidePresets({ source }: { source: MiningGuideSource }) {
  return miningGuidePresets.map((preset) => (
    <aside className="guide-cta" key={preset.id}>
      <span className="guide-cta-icon" aria-hidden="true"><ToolIcon size={38} /></span>
      <div>
        <span className="section-kicker">READY TO LOAD</span>
        <h3>{preset.label}</h3>
        <p>{preset.state.enchantments.map(formatEnchantmentLevel).join(" · ")}</p>
      </div>
      <TrackedGuideLink href={`/#plan=${encodePlanState(preset.state)}`} source={source} presetId={preset.id === "fortune_pickaxe" ? "fortune_pickaxe" : "silk_touch_pickaxe"}>
        Load {preset.label} <ArrowRightIcon size={18} aria-hidden="true" />
      </TrackedGuideLink>
    </aside>
  ));
}
