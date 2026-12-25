import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRightIcon } from "@/components/icons";
import { GuideLinks } from "@/components/guide-links";
import { GuideShot } from "@/components/guide-shot";
import { TrackedGuideLink } from "@/components/tracked-guide-link";
import { loadoutPresets } from "@/content/loadout-presets";
import { iceIngredients, packedIceGuide, packedIceRecipes, regularIceSlots } from "@/content/packed-ice-guide";
import { enchantmentById } from "@/data/java/catalog";
import { IcePlanner } from "@/features/recipes/ice-planner";
import { CraftingGrid, RecipeArt } from "@/features/recipes/recipe-art";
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
    <article className="guide-page field-guide packed-ice-guide page-width">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replaceAll("<", "\\u003c") }} />
      <nav className="guide-breadcrumbs" aria-label="Breadcrumb">
        <Link href="/">Home</Link><span aria-hidden="true">/</span><span aria-current="page">Packed Ice Bricks</span>
      </nav>
      <header className="guide-header">
        <div className="ice-stack" aria-hidden="true">
          <RecipeArt piece="ice" /><RecipeArt piece="bricks" /><RecipeArt piece="stairs" /><RecipeArt piece="chiseled" />
        </div>
        <span className="section-kicker">THE DEEP FREEZE</span>
        <h1>Minecraft Packed Ice Bricks</h1>
        <p className="page-lede">Place <strong>4 Packed Ice</strong> in a 2 × 2 square to make <strong>4 Packed Ice Bricks</strong>. Starting with regular Ice? Fill a 3 × 3 crafting grid with <strong>9 Ice</strong> to make <strong>1 Packed Ice</strong>.</p>
        <ul className="ice-versions" role="list" aria-label="Checked game versions">
          <li>Java {packedIceGuide.javaVersion}</li>
          <li>Bedrock {packedIceGuide.bedrockVersion}</li>
        </ul>
        <nav className="ice-shortcuts" aria-label="Recipe shortcuts">
          <a href="#recipes">Crafting table</a>
          <a href="#stonecutter">Stonecutter</a>
          <a href="#gathering">Silk Touch rules</a>
        </nav>
      </header>

      <section id="materials" aria-labelledby="ice-materials-title">
        <h2 id="ice-materials-title">Packed Ice calculator</h2>
        <p>Try the <a className="inline-link" href="#tree-base">9 × 9 Christmas tree base</a> or enter a quantity. Each stack holds 64 blocks. The calculator rounds each recipe up to full batches.</p>
        <IcePlanner />
      </section>

      <nav className="guide-contents" aria-label="On this page">
        <a href="#versions">Versions</a><a href="#pickaxe-plan">Pickaxe plan</a><a href="#ice-faq">FAQ</a>
      </nav>

      <section id="recipes" tabIndex={-1} aria-labelledby="ice-crafting-title">
        <h2 id="ice-crafting-title">How to make ice bricks in Minecraft</h2>
        <p>Four bricks take 36 regular Ice. You can skip the first recipe by mining Packed Ice with a <a href="#pickaxe-plan">Silk Touch pickaxe</a>. The 2 × 2 brick recipe fits in your inventory.</p>
        <ul className="ice-recipe-list" role="list" aria-label="Packed Ice crafting recipes">
          <li>
            <CraftingGrid slots={regularIceSlots} input="regular" output="ice" count={1} />
            <div>
              <h3>Packed Ice</h3>
              <p>{regularIceSlots.length} regular Ice <span aria-hidden="true">·</span> 3 × 3 square</p>
              <p className="ice-yield">Makes <strong>1</strong></p>
            </div>
          </li>
          {packedIceRecipes.map((recipe) => (
            <li key={recipe.id}>
              <CraftingGrid slots={recipe.slots} input={recipe.input} output={recipe.id} count={recipe.yield} />
              <div>
                <h3>{recipe.result}</h3>
                <p>{recipe.slots.length} {iceIngredients[recipe.input]} <span aria-hidden="true">·</span> {recipe.pattern}</p>
                <p className="ice-yield">Makes <strong>{recipe.yield}</strong></p>
              </div>
            </li>
          ))}
        </ul>
        <p className="ice-tip">A stack of 64 Packed Ice Bricks takes 64 Packed Ice or 576 regular Ice. If you only need a few bricks, a stonecutter lets you make one at a time.</p>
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
        <p>In Java {packedIceGuide.javaVersion} and 26.4.1, check which block you’re about to mine.</p>
        <div className="guide-comparison">
          <article><RecipeArt piece="ice" /><h3>Gathering raw Packed Ice</h3><p>Bring a Silk Touch pickaxe to collect Ice or Packed Ice. The temporary ice made by <Link href="/minecraft-boots-enchantments#depth-strider-vs-frost-walker">Frost Walker boots</Link> drops nothing, even with Silk Touch.</p><Link href="/minecraft-silk-touch-vs-fortune">Compare Silk Touch and Fortune</Link></article>
          <article><RecipeArt piece="bricks" /><h3>Moving a finished build</h3><p>Use a pickaxe for bricks, slabs, stairs, walls and Chiseled Packed Ice. Silk Touch is optional. A double slab drops two slabs.</p><Link href="/minecraft-pickaxe-enchantments">Choose pickaxe enchantments</Link></article>
        </div>
        <p>Mojang also recommends a pickaxe for the brick family in Bedrock {packedIceGuide.bedrockVersion}. The drop rules above were checked in Java only.</p>
      </section>

      <div id="pickaxe-plan">
        <GuideShot shot="silk-result" reverse>
          <h2>Prepare a Silk Touch pickaxe</h2>
          <p>Load a fresh pickaxe with four books. If you’ve already used an anvil on your gear, switch to Inventory Plan and enter its prior work.</p>
          <ul className="ice-books">{preset.state.enchantments.map(({ enchantmentId, level }) => <li key={enchantmentId}>{enchantmentById.get(enchantmentId)?.name} {romanLevels[level]}</li>)}</ul>
          <TrackedGuideLink href={planUrl} source="packed_ice" presetId="silk_touch_pickaxe">Load Silk Touch Pickaxe <ArrowRightIcon size={18} /></TrackedGuideLink>
          <p className="guide-verification">The calculator uses Java Edition {siteConfig.gameVersion} anvil rules. Bedrock costs may differ.</p>
        </GuideShot>
      </div>

      <section id="versions">
        <h2>Which versions have Packed Ice Bricks?</h2>
        <p>The Deep Freeze added these blocks on {formatIsoDate(packedIceGuide.releaseDate)}. Java Edition {packedIceGuide.javaVersion} and Bedrock Edition {packedIceGuide.bedrockVersion} were the first stable releases with the full brick family.</p>
      </section>

      <section id="ice-faq">
        <h2>Packed Ice Bricks FAQ</h2>
        <div className="faq-list guide-faq">
          <details><summary>Why can&apos;t I find the recipe?</summary><p>Check your version first. You need Java 26.4 or Bedrock 26.70 or later. Only Packed Ice works in the brick recipe. If you have regular Ice, craft it into Packed Ice first. Blue Ice won’t work.</p></details>
          <details><summary>Do Packed Ice Bricks melt?</summary><p>Mojang&apos;s Bedrock release notes say the bricks do not melt. Do not confuse them with regular Ice.</p></details>
          <details><summary>Does Fortune replace Silk Touch for gathering Packed Ice?</summary><p>No. In Java 26.4, the raw Packed Ice loot table requires Silk Touch. Fortune is not a substitute, and the two enchantments cannot coexist on a normal Survival pickaxe.</p></details>
          <details><summary>Do I have to craft bricks before using a stonecutter?</summary><p>No. In both checked versions, the stonecutter accepts raw Packed Ice for all five outputs. An existing brick can be cut into slabs, stairs, walls, or Chiseled Packed Ice.</p></details>
          <details><summary>Does the pickaxe button calculate a Bedrock plan?</summary><p>No. It opens the Java {siteConfig.gameVersion} calculator with a Silk Touch pickaxe selected. The content guide and calculator have separate version coverage.</p></details>
        </div>
      </section>

      <section className="guide-sources" aria-labelledby="ice-sources">
        <h2 id="ice-sources">Sources and version checks</h2>
        <p>Reviewed <time dateTime={reviewedAt}>{formatIsoDate(reviewedAt)}</time>. We checked Mojang’s Deep Freeze release notes, the recipes and loot tables in the Java 26.4 and 26.4.1 clients, and the Bedrock 1.26.70.3 recipe files.</p>
      </section>
      <GuideLinks current="packed-ice" />
    </article>
  );
}
