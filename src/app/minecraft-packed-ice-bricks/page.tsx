import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRightIcon, ToolIcon } from "@/components/icons";
import { GuideLinks } from "@/components/guide-links";
import { TrackedGuideLink } from "@/components/tracked-guide-link";
import { loadoutPresets } from "@/content/loadout-presets";
import { packedIceGuide, packedIceRecipes } from "@/content/packed-ice-guide";
import { enchantmentById } from "@/data/java/catalog";
import { formatIsoDate } from "@/lib/date-format";
import { absoluteUrl, secondaryPageMetadata } from "@/lib/seo";
import { encodePlanState } from "@/lib/share-state";
import { siteConfig } from "@/lib/site-config";

const { title, description, pathname, reviewedAt, sources } = packedIceGuide;
const imageUrl = `${pathname}/opengraph-image`;

export const metadata: Metadata = {
  ...secondaryPageMetadata(title, description, pathname, true),
  title: { absolute: title },
  openGraph: {
    type: "article",
    title,
    description,
    url: pathname,
    siteName: siteConfig.name,
    modifiedTime: reviewedAt,
    images: [{ url: imageUrl, width: 1200, height: 630, alt: "Packed Ice Bricks recipes and gathering guide" }],
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    images: [{ url: imageUrl, alt: "Packed Ice Bricks recipes and gathering guide" }],
  },
};

const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Article",
      "@id": `${absoluteUrl(pathname)}#article`,
      headline: title,
      description,
      dateModified: reviewedAt,
      mainEntityOfPage: absoluteUrl(pathname),
      image: absoluteUrl(imageUrl),
      author: { "@type": "Organization", name: siteConfig.name, url: siteConfig.url },
      citation: Object.values(sources),
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: siteConfig.url },
        { "@type": "ListItem", position: 2, name: "Packed Ice Bricks", item: absoluteUrl(pathname) },
      ],
    },
  ],
};

export default function PackedIceBricksPage() {
  const preset = loadoutPresets.find(({ id }) => id === "silk_touch_pickaxe");
  if (!preset) throw new Error("The Packed Ice guide requires the Silk Touch pickaxe preset.");
  const planUrl = `/#plan=${encodePlanState(preset.state)}`;
  const romanLevels = ["", "I", "II", "III", "IV", "V"];

  return (
    <article className="guide-page packed-ice-guide page-width">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replaceAll("<", "\\u003c") }} />
      <nav className="guide-breadcrumbs" aria-label="Breadcrumb">
        <Link href="/">Home</Link><span aria-hidden="true">/</span><span aria-current="page">Packed Ice Bricks</span>
      </nav>
      <header className="guide-header">
        <span className="guide-header-icon" aria-hidden="true"><ToolIcon size={46} /></span>
        <span className="section-kicker">PREVIEW FIELD GUIDE</span>
        <h1>Minecraft Packed Ice Bricks</h1>
        <p className="page-lede">Build with the new blue ice block family, check the recipe for your version, and prepare the pickaxe you need to gather its raw materials.</p>
        <p className="guide-verification">Reviewed <time dateTime={reviewedAt}>{formatIsoDate(reviewedAt)}</time> · Java snapshot and Bedrock preview content</p>
      </header>

      <nav className="guide-contents" aria-label="On this page">
        <a href="#versions">Versions</a><a href="#recipes">Recipes</a><a href="#gathering">Gathering ice</a><a href="#pickaxe-plan">Pickaxe plan</a><a href="#ice-faq">FAQ</a>
      </nav>

      <section className="guide-callout" aria-labelledby="ice-short-answer">
        <h2 id="ice-short-answer">The quick recipe</h2>
        <p>In Java {packedIceGuide.javaVersion}, place <strong>4 Packed Ice in a 2 × 2 square to make 4 Packed Ice Bricks</strong>. A stonecutter converts 1 Packed Ice into 1 brick, stair, wall, or chiseled block, or 2 slabs.</p>
        <p>Bring Silk Touch to collect the raw Packed Ice. The new brick family has different drop rules from its raw material.</p>
        <div className="ice-recipe" aria-label="Four Packed Ice in a two by two square produce four Packed Ice Bricks">
          <div className="ice-recipe-grid" aria-hidden="true">{[0, 1, 2, 3].map((cell) => <span key={cell}>Packed<br />Ice</span>)}</div>
          <ArrowRightIcon size={28} aria-hidden="true" />
          <div className="ice-recipe-result"><strong>4</strong><span>Packed Ice<br />Bricks</span></div>
        </div>
      </section>

      <section id="versions">
        <h2>Which Minecraft version has Packed Ice Bricks?</h2>
        <p>Both test releases arrived on {formatIsoDate(packedIceGuide.releaseDate)}. Their version numbers refer to different editions.</p>
        <div className="guide-comparison">
          <article><h3>Java Edition</h3><p><strong>{packedIceGuide.javaVersion}</strong> adds the brick family. The recipe counts below are checked against this snapshot&apos;s game data.</p><a href={sources.java}>Read the Java snapshot notes</a></article>
          <article><h3>Bedrock Edition</h3><p><strong>Preview / Beta {packedIceGuide.bedrockVersion}</strong> introduces the same block family. The official notes confirm that it does not melt and that a pickaxe is the best tool.</p><a href={sources.bedrock}>Read the Bedrock preview notes</a></article>
        </div>
        <p className="guide-warning">These are test-version features, not part of Java 26.3 stable. The Java recipe counts on this page are not a separate verification of Bedrock recipes. Check your in-game recipe book when playing a different build.</p>
        <p>Use the official Minecraft Launcher&apos;s snapshot installations for Java. For Bedrock, follow the Preview or Android beta instructions linked in the official notes. Test a copy of your world before opening it in an experimental build.</p>
      </section>

      <section id="recipes">
        <h2>Crafting recipes and stonecutter yields</h2>
        <p>The family includes bricks, slabs, stairs, walls, and Chiseled Packed Ice. Here are the crafting-table recipes in Java {packedIceGuide.javaVersion}.</p>
        <div className="guide-table-scroll" role="region" aria-label="Scrollable Packed Ice crafting recipes" tabIndex={0}>
          <table aria-label="Packed Ice crafting recipes">
            <thead><tr><th scope="col">Result</th><th scope="col">Ingredients</th><th scope="col">Arrangement</th><th scope="col">Output</th></tr></thead>
            <tbody>{packedIceRecipes.map((recipe) => <tr key={recipe.result}><th scope="row">{recipe.result}</th><td>{recipe.ingredients}</td><td>{recipe.pattern}</td><td>{recipe.yield}</td></tr>)}</tbody>
          </table>
        </div>
        <h3>Save material when making stairs</h3>
        <p>A stonecutter accepts Packed Ice directly. It also accepts Packed Ice Bricks for the slab, stair, wall, and chiseled variants. Each input makes one of your chosen variant, or two slabs.</p>
        <p>For example, <strong>64 stairs cost 64 Packed Ice through a stonecutter</strong>. Crafting those stairs at a table takes 96 bricks, made from 96 Packed Ice. The stonecutter saves 32 Packed Ice for that build.</p>
        <p>Brick blocks are already 1:1 at the crafting table. The stonecutter&apos;s advantage there is making an exact quantity without crafting a batch of four.</p>
      </section>

      <section id="gathering">
        <h2>Do you need Silk Touch to collect them?</h2>
        <div className="guide-comparison">
          <article><h3>Raw Packed Ice: yes</h3><p>Collect it with Silk Touch. Breaking it without the required enchantment does not drop the raw block. Naturally generated Packed Ice is a source of building material, including in Ice Spikes biomes.</p></article>
          <article><h3>Crafted bricks: different rules</h3><p>Use a pickaxe for the new brick family. In the verified Java snapshot, its brick, stair, wall, slab, and chiseled loot tables do not require Silk Touch. Do not apply the raw-ice rule to finished bricks.</p></article>
        </div>
        <ol className="guide-checklist numbered">
          <li>Prepare a Silk Touch pickaxe before collecting raw Packed Ice.</li>
          <li>Gather the raw blocks and decide how many stairs, slabs, walls, or bricks the build needs.</li>
          <li>Use a stonecutter for stairs to avoid the crafting table&apos;s extra material cost.</li>
          <li>Keep the gathering pickaxe separate from a Fortune build: Silk Touch and Fortune conflict.</li>
        </ol>
        <p>Silk Touch is the gathering requirement. Efficiency, Unbreaking, and Mending are optional conveniences for a longer mining trip.</p>
      </section>

      <section id="pickaxe-plan">
        <h2>Prepare a Silk Touch pickaxe</h2>
        <p>This existing AnvilPilot preset combines the four enchantments below. Load it, adjust the books you own, then calculate the order before spending levels.</p>
        <ul className="guide-checklist">{preset.state.enchantments.map(({ enchantmentId, level }) => <li key={enchantmentId}>{enchantmentById.get(enchantmentId)?.name} {romanLevels[level]}</li>)}</ul>
        <aside className="guide-cta">
          <span className="guide-cta-icon" aria-hidden="true"><ToolIcon size={38} /></span>
          <div><span className="section-kicker">READY TO LOAD</span><h3>Silk Touch Pickaxe</h3><p>Starts with a fresh pickaxe and fresh books. Use Inventory Plan if your items have already been worked.</p></div>
          <TrackedGuideLink href={planUrl} source="packed_ice" presetId="silk_touch_pickaxe">Load Silk Touch Pickaxe <ArrowRightIcon size={18} /></TrackedGuideLink>
        </aside>
        <p className="guide-warning">The calculator uses Java Edition {siteConfig.gameVersion} anvil rules. This is a preparation preset under that supported ruleset; it does not certify Bedrock or snapshot anvil costs.</p>
      </section>

      <section id="ice-faq">
        <h2>Packed Ice Bricks FAQ</h2>
        <div className="faq-list guide-faq">
          <details><summary>Why can&apos;t I find the recipe?</summary><p>Check your edition and build first. This guide covers Java 26.4 Snapshot 5 and the announcement for Bedrock Preview 26.70.21. An older stable build does not gain the blocks merely by placing Packed Ice in a crafting grid.</p></details>
          <details><summary>Do Packed Ice Bricks melt?</summary><p>The Bedrock Preview 26.70.21 notes explicitly describe the new bricks as non-melting decorative blocks. Do not confuse them with ordinary Ice, which has different behavior.</p></details>
          <details><summary>Does Fortune replace Silk Touch for gathering Packed Ice?</summary><p>No. The verified raw Packed Ice loot table requires Silk Touch. Fortune is not a substitute, and the two enchantments cannot coexist on a normal Survival pickaxe.</p></details>
          <details><summary>Do I have to craft bricks before using a stonecutter?</summary><p>No. Java 26.4 Snapshot 5 accepts Packed Ice directly for all five outputs. Packed Ice Bricks can also be cut into slabs, stairs, walls, or Chiseled Packed Ice.</p></details>
          <details><summary>Does the pickaxe button calculate a Bedrock plan?</summary><p>No. It opens the Java {siteConfig.gameVersion} calculator with a Silk Touch pickaxe selected. The content guide and calculator have separate version coverage.</p></details>
        </div>
      </section>

      <section className="guide-sources" aria-labelledby="ice-sources">
        <h2 id="ice-sources">Sources and version checks</h2>
        <p>Reviewed {formatIsoDate(reviewedAt)}. Recipe quantities and the raw-ice versus brick drop distinction were checked in the official Java snapshot data; Bedrock availability and non-melting behavior are attributed to its preview notes.</p>
        <ul>
          <li><a href={sources.java}>Mojang: Java {packedIceGuide.javaVersion}</a></li>
          <li><a href={sources.bedrock}>Mojang: Bedrock Preview {packedIceGuide.bedrockVersion}</a></li>
          <li><a href={sources.javaData}>Mojang: official Java snapshot download metadata</a></li>
          <li><a href={sources.ice}>Mojang: gathering Ice and Packed Ice</a></li>
        </ul>
      </section>
      <GuideLinks current="packed-ice" />
    </article>
  );
}
