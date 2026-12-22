import type { Metadata } from "next";
import Link from "next/link";
import { dataMetadata } from "@/data/java/catalog";
import { formatIsoDate } from "@/lib/date-format";
import { absoluteUrl, secondaryPageMetadata } from "@/lib/seo";
import { siteConfig } from "@/lib/site-config";

export type GearGuide = {
  title: string;
  description: string;
  path: string;
  label: string;
};

export function gearMetadata({ title, description, path }: GearGuide): Metadata {
  const defaults = secondaryPageMetadata(title, description, path, true);
  const images = [{ url: `${path}/opengraph-image`, width: 1200, height: 630, alt: title }];
  return {
    ...defaults,
    title: { absolute: title },
    openGraph: { ...defaults.openGraph, type: "article", modifiedTime: dataMetadata.verifiedAt, images },
    twitter: { ...defaults.twitter, images },
  };
}

export function GuideTrail({ guide }: { guide: GearGuide }) {
  const schema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Article",
        headline: guide.title,
        description: guide.description,
        mainEntityOfPage: absoluteUrl(guide.path),
        dateModified: dataMetadata.verifiedAt,
        image: absoluteUrl(`${guide.path}/opengraph-image`),
        author: { "@type": "Organization", name: siteConfig.name, url: siteConfig.url },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: siteConfig.name, item: absoluteUrl("/") },
          { "@type": "ListItem", position: 2, name: "Enchantments", item: absoluteUrl("/minecraft-enchantments") },
          { "@type": "ListItem", position: 3, name: guide.label, item: absoluteUrl(guide.path) },
        ],
      },
    ],
  };
  return (
    <nav className="guide-breadcrumbs" aria-label="Breadcrumb">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replaceAll("<", "\\u003c") }} />
      <Link href="/">Home</Link><span aria-hidden="true">/</span>
      <Link href="/minecraft-enchantments">Enchantments</Link><span aria-hidden="true">/</span>
      <span aria-current="page">{guide.label}</span>
    </nav>
  );
}

export function RulesNote() {
  return (
    <p className="guide-verification">
      Checked <time dateTime={dataMetadata.verifiedAt}>{formatIsoDate(dataMetadata.verifiedAt)}</time> against
      Mojang’s Java {dataMetadata.gameVersion} enchantment data. AnvilPilot minimizes total level charges
      for the books shown. Every step fits the Survival limit of 39 levels. Repairs and renaming are excluded.
    </p>
  );
}
