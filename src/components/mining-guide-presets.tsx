import { ArrowRightIcon } from "@/components/icons";
import { GearPixel } from "@/components/icons/gear-pixel";
import { TrackedGuideLink } from "@/components/tracked-guide-link";
import { miningGuidePresets, type MiningGuideSource } from "@/content/mining-guides";
import styles from "@/features/mining/mining.module.css";
import { encodePlanState } from "@/lib/share-state";

export function MiningGuidePresets({ source }: { source: MiningGuideSource }) {
  return (
    <div className={styles.presets}>
      {miningGuidePresets.map((preset) => (
        <TrackedGuideLink
          key={preset.id}
          data-build={preset.id === "fortune_pickaxe" ? "fortune" : "silk"}
          href={`/#plan=${encodePlanState(preset.state)}`}
          source={source}
          presetId={preset.id}
        >
          <GearPixel itemId="pickaxe" size={26} />
          Load {preset.label}
          <ArrowRightIcon size={17} aria-hidden="true" />
        </TrackedGuideLink>
      ))}
    </div>
  );
}
