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
import "./guide.css";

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
        <span className="section-kicker">THE DEEP FREEZE</span>
        <h1>Minecraft Packed Ice Bricks</h1>
        <p className="page-lede">Craft bricks, cut slabs and stairs, and know when you actually need Silk Touch.</p>
        <ul className="ice-versions" role="list" aria-label="Checked game versions">
          <li>Java {packedIceGuide.javaVersion}</li>
          <li>Bedrock {packedIceGuide.bedrockVersion}</li>
        </ul>
      </header>

      <section className="guide-callout ice-quick" aria-labelledby="ice-short-answer">
        <div>
          <h2 id="ice-short-answer">4 Packed Ice → 4 Packed Ice Bricks</h2>
          <p>Put 4 Packed Ice in a 2 × 2 square. Making stairs or slabs? Put the raw ice straight into a stonecutter instead.</p>
          <nav className="ice-shortcuts" aria-label="Recipe shortcuts">
            <a href="#recipes">Crafting table</a>
            <a href="#stonecutter">Stonecutter</a>
            <a href="#gathering">Silk Touch rules</a>
          </nav>
        </div>
        <div className="ice-recipe" aria-hidden="true">
          <div className="ice-recipe-grid">{[0, 1, 2, 3].map((cell) => <span key={cell}>Packed<br />Ice</span>)}</div>
          <ArrowRightIcon size={28} />
          <div className="ice-recipe-result"><strong>4</strong><span>Packed Ice<br />Bricks</span></div>
        </div>
      </section>

      <nav className="guide-contents" aria-label="On this page">
        <a href="#versions">Versions</a><a href="#pickaxe-plan">Pickaxe plan</a><a href="#ice-faq">FAQ</a>
      </nav>

      <section id="recipes" tabIndex={-1} aria-labelledby="ice-crafting-title">
        <h2 id="ice-crafting-title">Crafting table recipes</h2>
        <p>These shapes and quantities match in Java {packedIceGuide.javaVersion} and Bedrock {packedIceGuide.bedrockVersion}.</p>
        <ul className="ice-recipe-list" role="list" aria-label="Packed Ice crafting recipes">
          {packedIceRecipes.map((recipe) => (
            <li key={recipe.result}>
              <h3>{recipe.result}</h3>
              <p>{recipe.ingredients} <span aria-hidden="true">·</span> {recipe.pattern}</p>
              <p className="ice-yield">Makes <strong>{recipe.yield}</strong></p>
            </li>
          ))}
        </ul>
      </section>

      <section id="stonecutter" tabIndex={-1} aria-labelledby="ice-stonecutter-title">
        <h2 id="ice-stonecutter-title">Stonecutter yields</h2>
        <p>Add one raw Packed Ice or one already-crafted brick. You don&apos;t need to craft bricks first.</p>
        <table className="ice-yield-table">
          <caption>Outputs per stonecutter input</caption>
          <thead><tr><th scope="col">Output</th><th scope="col">1 Packed Ice</th><th scope="col">1 Packed Ice Brick</th></tr></thead>
          <tbody>{packedIceRecipes.map(({ result, cutter }) => <tr key={result}><th scope="row">{cutter.label}</th><td>{cutter.raw}</td><td>{cutter.brick ?? "Not available"}</td></tr>)}</tbody>
        </table>
        <p className="ice-tip"><strong>Making a stack of stairs?</strong> A stonecutter uses 64 Packed Ice for 64 stairs. Crafting the same stack takes 96 Packed Ice, turned into 96 bricks first.</p>
      </section>

      <section id="gathering" tabIndex={-1} aria-labelledby="ice-gathering-title">
        <h2 id="ice-gathering-title">When do you need Silk Touch?</h2>
        <p><strong>Java {packedIceGuide.javaVersion}:</strong> Raw Packed Ice and the bricks you make from it have different drop rules.</p>
        <div className="guide-comparison">
          <article><h3>Raw Packed Ice: use Silk Touch</h3><p>Bring a Silk Touch pickaxe. Without Silk Touch, the raw block won&apos;t drop. Fortune is not a substitute.</p></article>
          <article><h3>Finished bricks: use a pickaxe</h3><p>Bricks, slabs, stairs, walls, and Chiseled Packed Ice don&apos;t require Silk Touch. A double slab drops two slabs.</p></article>
        </div>
        <p><strong>Bedrock {packedIceGuide.bedrockVersion}:</strong> Mojang lists the pickaxe as the best tool for the brick family. We verified the recipes separately; the drop rules above are for Java.</p>
      </section>

      <section id="versions">
        <h2>Which versions have Packed Ice Bricks?</h2>
        <p>The Deep Freeze released on {formatIsoDate(packedIceGuide.releaseDate)}. These are the first stable versions with the block family.</p>
        <div className="guide-comparison">
          <article><h3>Java Edition {packedIceGuide.javaVersion}</h3><p>Crafting, stonecutting, and the raw-ice versus finished-brick drops were checked in the release client.</p><a href={sources.java}>Read the Java release notes</a></article>
          <article><h3>Bedrock Edition {packedIceGuide.bedrockVersion}</h3><p>Crafting and stonecutting were checked separately against Mojang&apos;s Bedrock recipe files.</p><a href={sources.bedrock}>Read the Bedrock release notes</a></article>
        </div>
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
        <p className="guide-warning">The calculator uses Java Edition {siteConfig.gameVersion} anvil rules. This is a preparation preset under that supported ruleset; it does not calculate Bedrock or certify Java 26.4 anvil costs.</p>
      </section>

      <section id="ice-faq">
        <h2>Packed Ice Bricks FAQ</h2>
        <div className="faq-list guide-faq">
          <details><summary>Why can&apos;t I find the recipe?</summary><p>Check your version first. You need Java 26.4 or Bedrock 26.70 for these blocks. Use Packed Ice, not regular Ice or Blue Ice.</p></details>
          <details><summary>Do Packed Ice Bricks melt?</summary><p>Mojang&apos;s Bedrock release notes say the bricks do not melt. Do not confuse them with regular Ice.</p></details>
          <details><summary>Does Fortune replace Silk Touch for gathering Packed Ice?</summary><p>No. In Java 26.4, the raw Packed Ice loot table requires Silk Touch. Fortune is not a substitute, and the two enchantments cannot coexist on a normal Survival pickaxe.</p></details>
          <details><summary>Do I have to craft bricks before using a stonecutter?</summary><p>No. In both checked versions, the stonecutter accepts raw Packed Ice for all five outputs. An existing brick can be cut into slabs, stairs, walls, or Chiseled Packed Ice.</p></details>
          <details><summary>Does the pickaxe button calculate a Bedrock plan?</summary><p>No. It opens the Java {siteConfig.gameVersion} calculator with a Silk Touch pickaxe selected. The content guide and calculator have separate version coverage.</p></details>
        </div>
      </section>

      <section className="guide-sources" aria-labelledby="ice-sources">
        <h2 id="ice-sources">Sources and version checks</h2>
        <p>Reviewed <time dateTime={reviewedAt}>{formatIsoDate(reviewedAt)}</time>. Recipes were checked against the official Java client and Bedrock 1.26.70.3 recipe data. The detailed drop checks are for Java only.</p>
        <ul>
          <li><a href={sources.java}>Mojang: Java {packedIceGuide.javaVersion}</a></li>
          <li><a href={sources.bedrock}>Mojang: Bedrock {packedIceGuide.bedrockVersion}</a></li>
          <li><a href={sources.javaData}>Mojang: official Java 26.4 client metadata</a></li>
          <li><a href={sources.bedrockData}>Mojang: Bedrock recipe data (1.26.70.3)</a></li>
          <li><a href={sources.ice}>Mojang: gathering Ice and Packed Ice</a></li>
        </ul>
      </section>
      <GuideLinks current="packed-ice" />
    </article>
  );
}
