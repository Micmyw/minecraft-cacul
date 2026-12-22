import type { Metadata } from "next";
import { absoluteUrl, secondaryPageMetadata } from "@/lib/seo";
import { siteConfig } from "@/lib/site-config";

export const throwingDiscGuide = {
  id: "throwing_disc",
  pathname: "/minecraft-throwing-disc",
  title: "Minecraft Throwing Disc – Recipe, Release Date & Enchantments",
  description:
    "See the Minecraft throwing disc recipe shown by Mojang, all five tiers and how ricochets work. Check the 2027 release window and what’s known about enchantments.",
  reviewedAt: "2026-12-22",
  announcementDate: "2026-11-14",
  tldr: "Mojang showed four iron ingots around an empty center to make one throwing disc. The weapon returns like a boomerang and can bounce off hard surfaces.",
  socialCard: {
    kicker: "FIRST DROP OF 2027",
    title: "Throwing Disc",
    subtitle: "Iron recipe, five material tiers & returning throws",
    status: "Revealed by Mojang · Unreleased",
  },
  sources: [
    { label: "Mojang’s TwitchCon announcement", href: "https://www.minecraft.net/en-us/article/twitchcon-gamedrop-features" },
    { label: "Minecraft Wiki’s Throwing Disc article", href: "https://minecraft.wiki/w/Throwing_Disc" },
    { label: "Minecraft Wiki’s First Drop 2027 article", href: "https://minecraft.wiki/w/First_Drop_2027" },
  ],
} as const;

export const throwingDiscMechanics = [
  { label: "Boomerang flight", text: "The disc comes back to the thrower. Its initial range is short to medium." },
  { label: "Ricochets", text: "A bounce off hard surfaces sends the disc farther and faster." },
  { label: "Piercing", text: "The same throw can pass through multiple entities in its path." },
  { label: "Decorated pots", text: "A disc can break decorated pots. Keep your storage out of the line of fire." },
  { label: "Gravity", text: "Its flight is unaffected by gravity, so there’s no arrow-like drop to compensate for." },
  { label: "Either hand", text: "A disc launched from the off-hand returns to that hand." },
] as const;

export const throwingDiscTiers = [
  { material: "Copper", obtaining: "Crafting · Exact layout unverified" },
  { material: "Iron", obtaining: "Crafting · Mojang showed 4 ingots for 1 disc" },
  { material: "Gold", obtaining: "Crafting · Exact layout unverified" },
  { material: "Diamond", obtaining: "Crafting · Exact layout unverified" },
  { material: "Netherite", obtaining: "Smithing · Diamond Throwing Disc + Netherite Ingot + Netherite Upgrade template, according to the Wiki" },
] as const;

export const throwingDiscComparison = [
  {
    weapon: "Throwing Disc", range: "Short to medium, farther after a bounce",
    returns: "Built in", pierces: "Yes", ricochets: "Yes", offHand: "Returns to the off-hand when thrown from it",
  },
  {
    weapon: "Trident (Loyalty)", range: "Ranged arc",
    returns: "With Loyalty", pierces: "No", ricochets: "No", offHand: "Returns to inventory",
  },
  {
    weapon: "Crossbow (Piercing)", range: "Ranged arrow",
    returns: "No", pierces: "With Piercing", ricochets: "No", offHand: "Weapon stays held",
  },
  {
    weapon: "Bow", range: "Ranged arrow",
    returns: "No", pierces: "No", ricochets: "No", offHand: "Weapon stays held",
  },
] as const;

export const throwingDiscFaq = [
  {
    question: "When is the throwing disc coming out in Minecraft?",
    answer: "Mojang announced it for the first game drop of 2027. The exact release date is still unknown.",
  },
  {
    question: "Is the throwing disc already in Java snapshots or Bedrock previews?",
    answer: "As of December 22, 2026, we couldn’t verify a public Java snapshot with the disc. It was also absent from the Bedrock 27.0.22 Preview item registry.",
  },
  {
    question: "What is the iron throwing disc recipe?",
    answer: "Mojang showed one iron ingot in the middle of each edge of a crafting table. Leave the center and corners empty. The preview shows one disc as the result. The recipe can change before release.",
  },
  {
    question: "Throwing disc vs trident — which one returns?",
    answer: "The announced disc returns on its own. A thrown trident needs Loyalty to return. A disc thrown from the off-hand comes back to that hand, while a Loyalty trident returns to inventory.",
  },
  {
    question: "Which Minecraft throwing disc enchantments are confirmed?",
    answer: "Mojang has yet to confirm any. The disc’s natural return and piercing effects don’t establish that it can take Loyalty or Piercing books.",
  },
  {
    question: "Can Bedrock players use the throwing disc in the off-hand?",
    answer: "Mojang announced throws from either hand. The Off-hand Parity experiment in Bedrock 26.70 changes what you can hold. It doesn’t add the throwing disc.",
  },
  {
    question: "How much damage does the throwing disc do?",
    answer: "Mojang has yet to publish damage, durability, cooldown or charge time for any tier. A damage ranking would be guesswork.",
  },
] as const;

export function throwingDiscMetadata(): Metadata {
  const { title, description, pathname, reviewedAt } = throwingDiscGuide;
  const image = { url: `${pathname}/opengraph-image`, width: 1200, height: 630, alt: title };
  return {
    ...secondaryPageMetadata(title, description, pathname, true),
    title: { absolute: title },
    openGraph: {
      type: "article", title, description, url: pathname,
      siteName: siteConfig.name, modifiedTime: reviewedAt, images: [image],
    },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

export function throwingDiscStructuredData() {
  const { title, description, pathname, reviewedAt, sources } = throwingDiscGuide;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Article", "@id": `${absoluteUrl(pathname)}#article`,
        headline: title, description, dateModified: reviewedAt,
        mainEntityOfPage: absoluteUrl(pathname), image: absoluteUrl(`${pathname}/opengraph-image`),
        author: { "@type": "Organization", name: siteConfig.name, url: siteConfig.url },
        citation: sources.map(({ href }) => href),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: siteConfig.url },
          { "@type": "ListItem", position: 2, name: "Throwing Disc", item: absoluteUrl(pathname) },
        ],
      },
      {
        "@type": "FAQPage",
        mainEntity: throwingDiscFaq.map(({ question, answer }) => ({
          "@type": "Question", name: question,
          acceptedAnswer: { "@type": "Answer", text: answer },
        })),
      },
    ],
  };
}
