import Link from "next/link";
import { ArrowRightIcon, InventoryCrateIcon } from "@/components/icons";
import { GearPixel } from "@/components/icons/gear-pixel";
import { TrackedGuideLink } from "@/components/tracked-guide-link";
import { priorWorkGuideExample, tooExpensiveGuideExample } from "@/content/guide-examples";
import { getExamplePlan } from "@/features/planner/example-plans";
import { encodePlanState } from "@/lib/share-state";
import { MergeCheck } from "./merge-check";
import styles from "./anvil-guide.module.css";

type Source = "prior_work" | "too_expensive";

export function AnvilArtwork({ gear }: { gear: "pickaxe" | "boots" }) {
  return (
    <div className={styles.artwork} data-gear={gear} aria-hidden="true">
      <GearPixel itemId="anvil" size={124} />
      <GearPixel itemId={gear} size={70} />
      <GearPixel itemId="book" size={56} />
    </div>
  );
}

export function AnvilWorkshop({ source }: { source: Source }) {
  const budget = source === "prior_work";
  return (
    <div className={styles.workshop}>
      <MergeCheck source={source} />
      <div className={styles.help}>
        <span className="section-kicker">{budget ? "READ YOUR ITEM" : "CHECK ONE STEP"}</span>
        {budget ? (
          <>
            <h2>How do I find my prior work?</h2>
            <p>
              Put the item alone in the left slot. Type a different name and check the price
              without taking the output. A 32-level rename means prior work 5.
              {" "}<a href="#rename-check">Look up the other prices</a>.
            </p>
            <p>
              Enter the cost of the compatible enchantments on the book before either
              penalty. For a fresh Mending I book, enter 2. Leave out repairs and renaming.
            </p>
          </>
        ) : (
          <>
            <h2>What does your anvil show?</h2>
            <p>
              <strong>Red level cost</strong> — Earn the levels shown to take the result.
            </p>
            <p>
              <strong>Too Expensive</strong> — Check the <Link href="/minecraft-prior-work-penalty#rename-check">prior work</Link> of
              both inputs. A 31-level penalty leaves 8 levels for a fresh book. Try lowering the transfer from 9 to 8.
            </p>
            <p>
              <strong>No result or price</strong> — Put the item on the left and the book on the right.
              Check that the book adds a <Link href="/minecraft-enchantments">compatible enchantment</Link>.
            </p>
            <p>This check covers a book transfer without repairs or renaming. Enter your actual books in Inventory Plan to find the transfer cost.</p>
          </>
        )}
        <TrackedGuideLink className={styles.inventory} source={source} href="/#inventory">
          <InventoryCrateIcon size={22} />Check my current gear<ArrowRightIcon size={16} />
        </TrackedGuideLink>
      </div>
    </div>
  );
}

function CostRow({ title, costs, highlight }: { title: string; costs: readonly number[]; highlight?: number }) {
  return (
    <>
      <div className={styles.costTitle}>{title}</div>
      <ol className={styles.costs} aria-label={title}>
        {costs.map((cost, index) => (
          <li key={index} data-highest={cost === highlight} data-blocked={cost > 39}>
            <span className="sr-only">Step {index + 1}, </span>
            {cost}<span className="sr-only"> levels{cost > 39 ? ", blocked" : ""}</span>
          </li>
        ))}
      </ol>
    </>
  );
}

export function AnvilWalkthrough({ source }: { source: Source }) {
  const pickaxe = source === "prior_work";
  const example = pickaxe ? priorWorkGuideExample : tooExpensiveGuideExample;
  const presetId = pickaxe ? "fortune_pickaxe" : "survival_boots";
  const state = getExamplePlan(presetId).state;
  const { steps, summary } = example.optimized;
  const id = pickaxe ? "prior-work-example" : "too-expensive-example";

  return (
    <section className={styles.walkthrough} aria-labelledby={id}>
      <div>
        <span className="section-kicker">ANVIL ORDER · LEVELS PER STEP</span>
        <h2 id={id}>{example.title}</h2>
        {pickaxe ? (
          <p>
            A fresh pickaxe takes {example.sequential.totalLevels} levels if you add Efficiency V,
            Fortune III, Unbreaking III and Mending I in that order. Starting with Fortune
            and pairing Unbreaking with Mending saves four levels and leaves prior work at 3.
          </p>
        ) : (
          <p>
            Applying Protection IV, Feather Falling IV, Depth Strider III, Soul Speed III, Thorns III
            and Unbreaking III one by one leaves the boots at prior work 6. Even a fresh
            Mending I book would cost 63 + 2 = {tooExpensiveGuideExample.sequential.tooExpensiveStepCost} levels.
          </p>
        )}
        <CostRow title="One book at a time" costs={example.sequential.stepCosts} />
        <CostRow title="Optimized order" costs={steps.map((step) => step.cost)} highlight={summary.highestStepCost} />
        <p className={styles.explanation}>
          Highest optimized step · <strong>{summary.highestStepCost} levels</strong><br />
          Total cost · <strong>{summary.totalLevels} levels</strong>
        </p>
        <TrackedGuideLink
          source={source}
          presetId={presetId}
          className={styles.preset}
          href={`/#plan=${encodePlanState(state)}`}
        >
          {pickaxe ? "Try the four-book pickaxe order" : "Try the seven-book boots order"}
          <ArrowRightIcon size={18} />
        </TrackedGuideLink>
      </div>
      <ol className={styles.order} aria-label="Optimized anvil steps in slot order">
        {steps.map((step, index) => (
          <li key={step.action}>
            <span aria-hidden="true">
              0{index + 1}
              <GearPixel itemId={step.combinesBooks ? "book" : state.targetItemId} size={34} />
            </span>
            <span>
              {step.action}
              <small>Prior work ({step.leftPriorWork}, {step.rightPriorWork}) → {step.resultPriorWork}</small>
            </span>
            <strong>{step.cost} lv</strong>
          </li>
        ))}
      </ol>
    </section>
  );
}
