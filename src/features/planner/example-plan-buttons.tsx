import { useId } from "react";
import { GearPixel } from "@/components/icons/gear-pixel";
import { examplePlans, type ExamplePlan } from "./example-plans";

export function ExamplePlanButtons({
  onLoad,
  onChallenge,
}: {
  onLoad: (example: ExamplePlan) => void;
  onChallenge?: () => void;
}) {
  const headingId = useId();

  return (
    <section className="example-plans" aria-labelledby={headingId}>
      <div className="build-heading">
        <h3 id={headingId}>Quick builds</h3>
        {onChallenge && (
          <button type="button" aria-haspopup="dialog" onClick={onChallenge}>
            <GearPixel itemId="anvil" size={20} /> Anvil challenge
          </button>
        )}
      </div>
      <div className="example-plan-grid">
        {examplePlans.map((example) => {
          const descriptionId = `${headingId}-${example.id}`;
          return (
            <button
              key={example.id}
              type="button"
              className="example-plan-button"
              aria-label={example.label}
              aria-describedby={descriptionId}
              onClick={() => onLoad(example)}
            >
              <GearPixel itemId={example.state.targetItemId} size={32} />
              <span><strong>{example.label}</strong><small>{example.state.enchantments.length} books</small></span>
              <span className="sr-only" id={descriptionId}>{example.description}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
