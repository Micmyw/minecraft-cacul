import type { Metadata } from "next";
import Link from "next/link";
import { GuideCta } from "@/components/guide-cta";
import { GuideLinks } from "@/components/guide-links";
import { GuideShot } from "@/components/guide-shot";
import {
  throwingDiscComparison, throwingDiscFaq, throwingDiscGuide,
  throwingDiscMechanics, throwingDiscMetadata,
  throwingDiscStructuredData, throwingDiscTiers,
} from "@/content/throwing-disc-guide";
import { DiscRecipe } from "@/features/recipes/disc-recipe";
import { RecipeArt } from "@/features/recipes/recipe-art";
import { formatIsoDate } from "@/lib/date-format";
import { siteConfig } from "@/lib/site-config";
import "./guide.css";

export const metadata: Metadata = throwingDiscMetadata();
const { reviewedAt, announcementDate } = throwingDiscGuide;
const comparisons = [
  ["range", "Range"], ["returns", "Returns to thrower"], ["pierces", "Pierces entities"],
  ["ricochets", "Ricochets"], ["offHand", "Off-hand return behavior"],
] as const;

export default function ThrowingDiscPage() {
  return (
    <article className="guide-page field-guide disc-guide page-width">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(throwingDiscStructuredData()).replaceAll("<", "\u003c") }} />
      <nav className="guide-breadcrumbs" aria-label="Breadcrumb">
        <Link href="/">Home</Link><span aria-hidden="true">/</span><span aria-current="page">Throwing Disc</span>
      </nav>
      <header className="guide-header">
        <div className="disc-flight" aria-hidden="true"><RecipeArt piece="disc" /></div>
        <span className="section-kicker">WEAPON REVEAL · FIRST DROP OF 2027</span>
        <h1>Minecraft Throwing Disc</h1>
        <p className="page-lede">{throwingDiscGuide.tldr}</p>
        <aside className="disc-status" aria-label="Throwing disc announcement status">
          <strong>Unreleased</strong>
          <span>No confirmed release date</span>
          <span>Checked <time dateTime={reviewedAt}>{formatIsoDate(reviewedAt)}</time></span>
        </aside>
      </header>
      <nav className="guide-contents" aria-label="On this page">
        <a href="#recipe">Recipe and tiers</a><a href="#release">Release status</a><a href="#mechanics">How it works</a><a href="#comparison">Disc vs trident</a><a href="#enchantments">Enchantments</a><a href="#disc-faq">FAQ</a>
      </nav>

      <section id="recipe">
        <h2>Throwing disc recipe</h2>
        <DiscRecipe />
        <div className="disc-tiers">
          <div id="stats">
            <h3>Five material tiers</h3>
            <p>Only the iron layout is shown here as a Mojang demonstration. Substituting copper, gold or diamond in the same slots is still unverified.</p>
            <p>Damage, durability, cooldown and charge time remain unknown for every tier.</p>
          </div>
          <table aria-label="Throwing disc material tiers">
            <thead><tr><th scope="col">Material</th><th scope="col">Planned recipe</th></tr></thead>
            <tbody>{throwingDiscTiers.map((tier) => <tr key={tier.material}><th scope="row">{tier.material}</th><td>{tier.obtaining}</td></tr>)}</tbody>
          </table>
        </div>
      </section>

      <section id="release">
        <h2>When is the throwing disc coming out?</h2>
        <p>Mojang revealed the disc on {formatIsoDate(announcementDate)} at TwitchCon San Diego for the first game drop of 2027. Mojang has not announced a specific release date.</p>
        <p>The Minecraft Wiki estimates Q1 2027 and lists Java Edition 27.1 and Bedrock Edition 27.10. Those release labels are provisional.</p>
        <aside className="disc-note">
          <strong>Can I play with it now?</strong>
          <p>As of {formatIsoDate(reviewedAt)}, we couldn’t verify a public Java snapshot with the disc. The item is absent from the Bedrock 27.0.22 Preview registry. Enabling Off-hand Parity in Bedrock 26.70 won’t add it.</p>
        </aside>
      </section>

      <section id="mechanics">
        <h2>How does the throwing disc work?</h2>
        <dl className="disc-mechanics">{throwingDiscMechanics.map(({ label, text }) => <div key={label}><dt>{label}</dt><dd>{text}</dd></div>)}</dl>
      </section>

      <section id="comparison">
        <h2>Throwing disc vs trident, crossbow and bow</h2>
        <p>The disc combines a returning throw with piercing and ricochets. For a returning weapon you can use today, put Loyalty on a trident.</p>
        <table className="disc-comparison" aria-label="Throwing disc vs trident, crossbow, and bow">
          <thead><tr><th scope="col">Weapon</th>{comparisons.map(([key, label]) => <th scope="col" key={key}>{label}</th>)}</tr></thead>
          <tbody>{throwingDiscComparison.map((weapon) => (
            <tr key={weapon.weapon}>
              <th scope="row">{weapon.weapon}</th>
              {comparisons.map(([key, label]) => <td key={key}><span aria-hidden="true">{label}</span>{weapon[key]}</td>)}
            </tr>
          ))}</tbody>
        </table>
      </section>
      <GuideShot shot="trident" />

      <section id="enchantments">
        <h2>Minecraft throwing disc enchantments</h2>
        <p><strong>Mojang has yet to confirm any enchantments for the disc.</strong> The return and piercing effects are part of the announced throw. They don’t establish compatibility with Loyalty or Piercing books.</p>
        <p>Unbreaking and Mending are also unconfirmed. Save your books until the disc’s enchantment list is available.</p>
        <p className="disc-note">The calculator covers current Java {siteConfig.gameVersion} equipment. Throwing disc enchantments and anvil costs are unavailable.</p>
        <GuideCta source="throwing_disc" />
      </section>

      <section id="disc-faq">
        <h2>Minecraft throwing disc FAQ</h2>
        <div className="faq-list guide-faq">{throwingDiscFaq.map(({ question, answer }) => <details key={question}><summary>{question}</summary><p>{answer}</p></details>)}</div>
      </section>

      <section className="guide-sources" aria-labelledby="disc-sources">
        <h2 id="disc-sources">Sources and announcement checks</h2>
        <p>Reviewed {formatIsoDate(reviewedAt)}. Sofia Dankis’s TwitchCon article covers the reveal. The iron grid follows the second image in Minecraft’s official YouTube community post on {formatIsoDate(announcementDate)}. The Minecraft Wiki’s Throwing Disc and First Drop 2027 articles describe the planned smithing upgrade and estimated versions.</p>
      </section>
      <GuideLinks current="throwing-disc" />
    </article>
  );
}
