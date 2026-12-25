import type { Metadata } from "next";
import { GuideCta } from "@/components/guide-cta";
import { GuideLinks } from "@/components/guide-links";
import { GuideShot } from "@/components/guide-shot";
import { dataMetadata } from "@/data/java/catalog";
import { priorWorkPenalty } from "@/domain/enchanting/prior-work";
import { AnvilArtwork, AnvilWalkthrough, AnvilWorkshop } from "@/features/anvil-guide/anvil-workshop";
import styles from "@/features/anvil-guide/anvil-guide.module.css";
import { formatIsoDate } from "@/lib/date-format";
import { secondaryPageMetadata } from "@/lib/seo";

const title = "Minecraft Prior Work Penalty Calculator & Grindstone Reset";
const description =
  "Check each anvil slot with a rename preview in Minecraft Java. See how disenchanting resets prior work, which enchantments you lose and what curses cost.";
const pathname = "/minecraft-prior-work-penalty";

export const metadata: Metadata = {
  ...secondaryPageMetadata(title, description, pathname, true),
  title: { absolute: title },
};

const penaltyRows = Array.from({ length: 7 }, (_, priorWork) => ({
  priorWork,
  penalty: priorWorkPenalty(priorWork),
}));

export default function PriorWorkPenaltyPage() {
  return (
    <article className="guide-page page-width field-guide">
      <header className={`guide-header ${styles.cover}`}>
        <AnvilArtwork gear="pickaxe" />
        <span className="section-kicker">JAVA EDITION · ANVIL CALCULATOR</span>
        <h1>Minecraft Prior Work Penalty</h1>
        <p className="page-lede">
          Anvils charge extra for previous work on both inputs. The penalty grows from
          0 to 1, 3, 7, 15, 31 and 63 levels. A grindstone resets an uncursed item
          to zero when it <a href="#grindstone-reset">removes its enchantments</a>.
        </p>
      </header>

      <AnvilWorkshop source="prior_work" />

      <section className={styles.lookup} id="rename-check" aria-labelledby="penalty-table">
        <div>
          <span className="section-kicker">NO XP NEEDED TO PREVIEW</span>
          <h2 id="penalty-table">Prior-work penalty table</h2>
          <p>
            Leave the right anvil slot empty. A rename alone costs one level plus the
            penalty. Match the price to the last column, then take your original item
            back from the left slot. Repeat for each book.
          </p>
          <code>penalty = 2^priorWork − 1</code>
          <p>
            A rename preview stops at 39. That tells you the item has at least six
            generations of work. Its penalty alone already exceeds the Survival merge limit.
          </p>
        </div>
        <table aria-label="Prior-work penalty values">
          <thead>
            <tr><th scope="col">Prior work</th><th scope="col">Penalty</th><th scope="col">Rename price</th></tr>
          </thead>
          <tbody>
            {penaltyRows.map(({ priorWork, penalty }) => (
              <tr key={priorWork}>
                <td>{priorWork}</td><td>{penalty}</td><td>{Math.min(penalty + 1, 39)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section id="grindstone-reset">
        <h2>Does disenchanting remove the prior work penalty?</h2>
        <p>
          Yes, on uncursed gear. A grindstone removes all ordinary enchantments along with the
          penalty. For example, grinding a pickaxe with Efficiency V and Mending removes both.
          To keep them, leave the pickaxe alone and check whether a fresh book fits your budget.
        </p>
        <p>
          Curses stay on the item. After grinding, one remaining curse leaves a 1-level penalty
          and two leave 3 levels. This also applies to gear with only curses. A single item with
          no enchantments gives no grindstone output. Check the <a className="inline-link" href="#rename-check">rename preview</a> again before applying a new book.
        </p>
      </section>

      <GuideShot shot="inventory" />
      <AnvilWalkthrough source="prior_work" />

      <section>
        <h2>How do I keep the next merge cheap?</h2>
        <p>
          A combine takes the higher prior work of the two inputs and adds one.
          Merging two fresh books gives a book with prior work 1. Applying that book
          to a pickaxe with prior work 1 gives a pickaxe with prior work 2.
          You can use this rule to choose an optimization mode.
        </p>
        <div className={styles.modes}>
          <div>
            <h3>Least total levels</h3>
            <p>Choose this for a finished build. It favors the lowest sum of anvil costs across all legal steps.</p>
          </div>
          <div>
            <h3>Preserve future work</h3>
            <p>Choose this if you still need a book. It favors lower final prior work, then a lower total cost.</p>
          </div>
        </div>
      </section>

      <section>
        <h2>Prior work FAQ</h2>
        <div className="faq-list guide-faq">
          <details>
            <summary>Will a fresh anvil reset my prior work?</summary>
            <p>No. The item and book each carry their own penalty. Replacing the anvil leaves both prices unchanged.</p>
          </details>
          <details>
            <summary>Does renaming increase the penalty?</summary>
            <p>A rename by itself leaves prior work unchanged. Combining a book and changing the name in the same step still counts as a combine.</p>
          </details>
          <details>
            <summary>Does enchanting at a table count as prior work?</summary>
            <p>No. A freshly table-enchanted pickaxe starts at prior work 0, even if it rolled several enchantments at once.</p>
          </details>
          <details>
            <summary>How much can I add at prior work 5?</summary>
            <p>The item costs 31 levels before the book. A fresh book leaves 8 levels for transfers. A book with prior work 2 adds its own 3-level penalty, leaving only 5.</p>
          </details>
        </div>
      </section>

      <p className="guide-verification">Verified for Java Edition {dataMetadata.gameVersion} on {formatIsoDate(dataMetadata.verifiedAt)}.</p>
      <p className="guide-verification">Mojang documented the grindstone reset in MC-140236, Java 1.14 Pre-Release 5.</p>
      <GuideCta source="prior_work" />
      <GuideLinks current="prior-work" />
    </article>
  );
}
