import { ArrowRightIcon } from "@/components/icons";
import { GearPixel } from "@/components/icons/gear-pixel";
import { TrackedGuideLink } from "@/components/tracked-guide-link";
import { loadoutPresets, type LoadoutPreset } from "@/content/loadout-presets";
import { formatEnchantmentLevel } from "@/domain/enchanting/combine";
import { encodePlanState } from "@/lib/share-state";
import styles from "./reference.module.css";

const builds = loadoutPresets.map((preset) => ({
  ...preset,
  href: `/#plan=${encodePlanState(preset.state)}`,
  books: preset.state.enchantments.map(formatEnchantmentLevel).join(" · "),
}));

function BuildLink({ build, compact = false }: {
  build: LoadoutPreset & { href: string; books: string };
  compact?: boolean;
}) {
  return (
    <TrackedGuideLink
      className={compact ? styles.suggestion : styles.build}
      href={build.href}
      source="enchantments_reference"
      presetId={build.id}
      aria-label={`Load ${build.label} in calculator`}
    >
      <GearPixel itemId={build.state.targetItemId} size={compact ? 32 : 44} />
      <span>
        <strong>{build.label}</strong>
        {!compact && <span>{build.purpose}</span>}
        <small>{build.books}</small>
      </span>
      <span className={styles.open}>Load <ArrowRightIcon size={16} /></span>
    </TrackedGuideLink>
  );
}

/** Promote matching builds without duplicating links or dropping the other gear. */
export function SuggestedBuilds({ itemId }: { itemId: string }) {
  const matches = builds.filter((build) => build.state.targetItemId === itemId);
  if (!matches.length) return null;

  return (
    <aside className={styles.suggestions} aria-label="Anvil builds for this item">
      {matches.map((build) => <BuildLink key={build.id} build={build} compact />)}
    </aside>
  );
}

export function LoadoutLibrary({ promotedItemId }: { promotedItemId?: string }) {
  const remaining = builds.filter((build) => build.state.targetItemId !== promotedItemId);
  const promoted = remaining.length !== builds.length;
  return (
    <section id="loadout-library" aria-labelledby="loadout-library-title" className={styles.library}>
      <h2 id="loadout-library-title">{promoted ? "Builds for other gear" : "Start from a proven build"}</h2>
      <p>Choose a build to load its fresh books in the anvil calculator. Change any book before calculating the order.</p>
      <div className={styles.builds}>
        {remaining.map((build) => <BuildLink key={build.id} build={build} />)}
      </div>
    </section>
  );
}
