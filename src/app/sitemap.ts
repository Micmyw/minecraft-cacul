import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/seo";
import { siteConfig } from "@/lib/site-config";
import { packedIceGuide } from "@/content/packed-ice-guide";
import { miningGuides } from "@/content/mining-guides";
import { throwingDiscGuide } from "@/content/throwing-disc-guide";

const updatedLastModified = new Date("2026-12-22T00:00:00.000Z");
const guideRevision = new Date("2026-12-25T00:00:00.000Z");

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: siteConfig.url.replace(/\/$/u, ""),
      lastModified: updatedLastModified,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: absoluteUrl("/about"),
      lastModified: updatedLastModified,
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: absoluteUrl("/minecraft-prior-work-penalty"),
      lastModified: guideRevision,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: absoluteUrl("/minecraft-anvil-too-expensive"),
      lastModified: guideRevision,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: absoluteUrl("/minecraft-enchantments"),
      lastModified: guideRevision,
      changeFrequency: "monthly",
      priority: 0.9,
    },
    {
      url: absoluteUrl(packedIceGuide.pathname),
      lastModified: new Date(`${packedIceGuide.reviewedAt}T00:00:00.000Z`),
      changeFrequency: "monthly",
      priority: 0.7,
    },
    ...miningGuides.map((guide) => ({
      url: absoluteUrl(guide.pathname),
      lastModified: new Date(`${guide.reviewedAt}T00:00:00.000Z`),
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
    {
      url: absoluteUrl(throwingDiscGuide.pathname),
      lastModified: new Date(`${throwingDiscGuide.reviewedAt}T00:00:00.000Z`),
      changeFrequency: "monthly",
      priority: 0.8,
    },
    ...[
      "/minecraft-enchanting-table-calculator",
      "/minecraft-sword-enchantments",
      "/minecraft-boots-enchantments",
      "/minecraft-infinity-vs-mending",
      "/minecraft-anvil-challenge",
    ].map(pathname => ({
      url: absoluteUrl(pathname),
      lastModified: updatedLastModified,
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
  ];
}
