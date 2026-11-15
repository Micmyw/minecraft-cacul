import type { Metadata } from "next";
import Link from "next/link";
import { GuideCta } from "@/components/guide-cta";
import { GuideLinks } from "@/components/guide-links";
import { ToolIcon } from "@/components/icons";
import {
  throwingDiscComparison, throwingDiscFaq, throwingDiscGuide,
  throwingDiscMechanics, throwingDiscMetadata, throwingDiscSpeculation,
  throwingDiscStructuredData, throwingDiscTiers,
} from "@/content/throwing-disc-guide";
import { formatIsoDate } from "@/lib/date-format";
import { siteConfig } from "@/lib/site-config";

export const metadata: Metadata = throwingDiscMetadata();
const { title, reviewedAt, announcementDate, sources } = throwingDiscGuide;

export default function ThrowingDiscPage() {
  return (
    <article className="guide-page page-width">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(throwingDiscStructuredData()).replaceAll("<", "\\u003c") }} />
      <nav className="guide-breadcrumbs" aria-label="Breadcrumb">
        <Link href="/">Home</Link><span aria-hidden="true">/</span><span aria-current="page">Throwing Disc</span>
      </nav>
      <header className="guide-header">
        <span className="guide-header-icon" aria-hidden="true"><ToolIcon size={46} /></span>
        <span className="section-kicker">ANNOUNCED WEAPON GUIDE</span>
        <h1>{title}</h1>
        <p className="page-lede">{throwingDiscGuide.tldr}</p>
        <aside className="guide-callout throwing-disc-status" aria-labelledby="disc-status">
          <h2 id="disc-status" className="section-kicker">Throwing disc announcement status</h2>
          <ul className="guide-checklist">
            <li><strong>Announced:</strong> {formatIsoDate(announcementDate)}, TwitchCon San Diego</li>
            <li><strong>Not in snapshots or previews yet</strong></li>
            <li><strong>Expected in the first 2027 drop</strong> (Wiki: Q1 2027)</li>
          </ul>
          <p className="guide-verification">Last verified <time dateTime={reviewedAt}>{formatIsoDate(reviewedAt)}</time></p>
        </aside>
      </header>

      <nav className="guide-contents" aria-label="On this page">
        <a href="#release">Release status</a><a href="#mechanics">How it works</a><a href="#recipe">Recipe and tiers</a><a href="#comparison">Disc vs trident</a><a href="#enchantments">Enchantments</a><a href="#disc-faq">FAQ</a>
      </nav>

      <section id="release">
        <h2>When is the throwing disc coming out?</h2>
        <p>Mojang&apos;s <a className="inline-link" href={sources[0].href}>TwitchCon announcement</a>, published {formatIsoDate(announcementDate)}, places the throwing disc in the first game drop of 2027. Mojang has not announced a specific release date.</p>
        <p>The <a className="inline-link" href={sources[2].href}>Minecraft Wiki&apos;s First Drop 2027 page</a> lists Q1 2027, Java Edition 27.1, and Bedrock Edition 27.10. Those window and version labels are attributed to the Wiki; the official article gives no calendar date.</p>
        <p className="guide-warning">As of {formatIsoDate(reviewedAt)}, this is a planned feature. It has not appeared in any Java snapshot or Bedrock preview.</p>
      </section>

      <section id="mechanics">
        <h2>How does the Minecraft throwing disc work?</h2>
        <p>The <a className="inline-link" href={sources[0].href}>Mojang reveal</a> describes its returning throw, ricochets, and piercing. The <a className="inline-link" href={sources[1].href}>Minecraft Wiki&apos;s planned-feature notes</a> also describe its flight and off-hand behavior.</p>
        <ul className="guide-checklist">{throwingDiscMechanics.map(({ label, text }) => <li key={label}><strong>{label}:</strong> {text}</li>)}</ul>
        <h3>Bedrock gets full off-hand support</h3>
        <p>The same update will let Bedrock Edition hold any item in the off-hand, beyond the current short allowlist. The throwing disc is part of that announcement: it can be thrown from either hand and returns to the off-hand when thrown from it.</p>
      </section>

      <section id="recipe">
        <h2>Throwing disc recipe and material tiers</h2>
        <p>Copper, iron, gold, and diamond discs are craftable tiers. Crafting-grid ingredient quantities and output yields: <strong>Not announced</strong>. Mojang has not published complete crafting recipes.</p>
        <div className="guide-table-scroll" role="region" aria-label="Scrollable throwing disc material tiers" tabIndex={0}>
          <table aria-label="Throwing disc tiers, obtaining, and unannounced stats">
            <thead><tr><th scope="col">Material tier</th><th scope="col">How it is obtained</th><th scope="col">Recipe quantities / yield</th><th scope="col">Damage</th><th scope="col">Durability</th><th scope="col">Cooldown</th></tr></thead>
            <tbody>{throwingDiscTiers.map((tier) => <tr key={tier.material}><th scope="row">{tier.material}</th><td>{tier.obtaining}</td><td>{tier.quantities}</td><td>{tier.damage}</td><td>{tier.durability}</td><td>{tier.cooldown}</td></tr>)}</tbody>
          </table>
        </div>
        <p>The <a className="inline-link" href={sources[1].href}>Wiki documents the netherite smithing path</a>: Diamond Throwing Disc + Netherite Ingot + Netherite Upgrade template.</p>
        <div id="stats" className="guide-callout">
          <h3>Throwing disc damage and other stats</h3>
          <ul className="guide-checklist">
            <li>Damage: <strong>Not announced</strong></li>
            <li>Durability: <strong>Not announced</strong></li>
            <li>Cooldown: <strong>Not announced</strong></li>
            <li>Charge time: <strong>Not announced</strong></li>
            <li>Usable enchantments: <strong>Not announced</strong></li>
          </ul>
          <p>These fields remain unannounced across all material tiers.</p>
        </div>
      </section>

      <section id="comparison">
        <h2>Throwing disc vs trident, crossbow, and bow</h2>
        <p>The disc&apos;s returning, piercing, and ricochet behavior is announced for the upcoming item. Loyalty and Piercing below describe existing trident and crossbow enchantments; usable throwing disc enchantments are <strong>Not announced</strong>.</p>
        <div className="guide-table-scroll" role="region" aria-label="Scrollable throwing disc weapon comparison" tabIndex={0}>
          <table aria-label="Throwing disc vs trident, crossbow, and bow">
            <thead><tr><th scope="col">Weapon</th><th scope="col">Range</th><th scope="col">Returns to thrower</th><th scope="col">Pierces entities</th><th scope="col">Ricochets</th><th scope="col">Off-hand return behavior</th></tr></thead>
            <tbody>{throwingDiscComparison.map((weapon) => <tr key={weapon.weapon}><th scope="row">{weapon.weapon}</th><td>{weapon.range}</td><td>{weapon.returns}</td><td>{weapon.pierces}</td><td>{weapon.ricochets}</td><td>{weapon.offHand}</td></tr>)}</tbody>
          </table>
        </div>
        <p>A disc returns to the hand it was thrown from, including the off-hand. A Loyalty trident returns to inventory instead of restoring the off-hand slot. Damage, durability, and cooldown for the disc are <strong>Not announced</strong>, so a numeric combat ranking is not available.</p>
      </section>

      <section id="enchantments">
        <h2>Minecraft throwing disc enchantments</h2>
        <p><strong>Usable enchantments: Not announced.</strong> Mojang has not confirmed any enchantment or enchantment level for the throwing disc. Its returning and piercing mechanics do not confirm compatibility with the enchantments that share those effects on existing weapons.</p>
        <aside className="guide-callout" aria-labelledby="disc-speculation">
          <h3 id="disc-speculation">Possibly related enchantments (speculation)</h3>
          <p><strong>Speculation only.</strong> These are existing enchantments for other equipment. None is confirmed for the throwing disc.</p>
          <ul className="guide-checklist">{throwingDiscSpeculation.map(({ name, context }) => <li key={name}><strong>{name}:</strong> {context}</li>)}</ul>
        </aside>
        <p>Once the throwing disc appears in a snapshot, this site will add it to the calculator using the available game data. For now, use the calculator for existing weapons.</p>
        <GuideCta source="throwing_disc" />
        <p className="guide-warning">The calculator covers current Java {siteConfig.gameVersion} weapons only. Throwing disc enchantments and anvil costs are not available in it yet.</p>
      </section>

      <section id="disc-faq">
        <h2>Minecraft throwing disc FAQ</h2>
        <div className="faq-list guide-faq">{throwingDiscFaq.map(({ question, answer }) => <details key={question}><summary>{question}</summary><p>{answer}</p></details>)}</div>
      </section>

      <section className="guide-sources" aria-labelledby="disc-sources">
        <h2 id="disc-sources">Sources and announcement checks</h2>
        <p>Reviewed {formatIsoDate(reviewedAt)}. Sofia Dankis&apos;s Mojang article was published {formatIsoDate(announcementDate)}. The Minecraft Wiki records the planned feature and the release-window and edition-version labels; no snapshot or preview implementation was available at this review.</p>
        <ul>{sources.map(({ label, href }) => <li key={href}><a className="inline-link" href={href}>{label}</a></li>)}</ul>
      </section>
      <GuideLinks current="throwing-disc" />
    </article>
  );
}
