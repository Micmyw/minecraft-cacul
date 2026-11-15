import type { Metadata } from "next";
import { absoluteUrl, secondaryPageMetadata } from "@/lib/seo";
import { siteConfig } from "@/lib/site-config";

export const throwingDiscGuide = {
  id: "throwing_disc",
  pathname: "/minecraft-throwing-disc",
  title: "Minecraft Throwing Disc: How It Works, Tiers & Enchantments (2027 Drop)",
  description:
    "Learn about the throwing disc Minecraft is getting, from Mojang's announcement to its five material tiers. Stats and enchantments are not announced yet.",
  reviewedAt: "2026-11-16",
  announcementDate: "2026-11-14",
  tldr: "Minecraft's upcoming throwing disc returns like a boomerang. Mojang announced five material tiers for the first 2027 drop. Stats, recipe quantities, and enchantments are Not announced.",
  socialCard: {
    kicker: "ANNOUNCED WEAPON GUIDE",
    title: "Throwing Disc",
    subtitle: "Boomerang throws, material tiers & off-hand return",
    status: "Stats & enchantments: Not announced",
  },
  sources: [
    { label: "Mojang: TwitchCon reveals the first game drop features of 2027", href: "https://www.minecraft.net/en-us/article/twitchcon-gamedrop-features" },
    { label: "Minecraft Wiki: Throwing Disc", href: "https://minecraft.wiki/w/Throwing_Disc" },
    { label: "Minecraft Wiki: First Drop 2027", href: "https://minecraft.wiki/w/First_Drop_2027" },
  ],
} as const;

export const throwingDiscMechanics = [
  { label: "Boomerang flight", text: "Throw it and it returns to the thrower. Its range is short to medium; Mojang says it does not travel very far." },
  { label: "Ricochets", text: "It bounces off hard surfaces, then travels farther and faster." },
  { label: "Piercing", text: "It pierces multiple entities in its path." },
  { label: "Decorated pots", text: "It can break decorated pots." },
  { label: "Gravity", text: "Its flight is unaffected by gravity." },
  { label: "Either hand", text: "Throw it from the main hand or the off-hand. An off-hand throw returns to the off-hand, unlike a Loyalty trident." },
] as const;

export const throwingDiscTiers = [
  { material: "Copper", obtaining: "Crafting (copper tier)" },
  { material: "Iron", obtaining: "Crafting (iron tier)" },
  { material: "Gold", obtaining: "Crafting (gold tier)" },
  { material: "Diamond", obtaining: "Crafting (diamond tier)" },
  { material: "Netherite", obtaining: "Smithing: Diamond Throwing Disc + Netherite Ingot + Netherite Upgrade template" },
].map((tier) => ({
  ...tier,
  quantities: "Not announced",
  damage: "Not announced",
  durability: "Not announced",
  cooldown: "Not announced",
}));

export const throwingDiscComparison = [
  {
    weapon: "Throwing Disc", range: "Short to medium; farther after ricochets",
    returns: "Yes, as part of its announced behavior", pierces: "Yes, multiple entities",
    ricochets: "Yes, off hard surfaces", offHand: "Returns to the off-hand when thrown from it",
  },
  {
    weapon: "Trident (Loyalty)", range: "Ranged throw in an arc",
    returns: "Yes, with Loyalty", pierces: "No",
    ricochets: "No", offHand: "Returns to inventory; does not restore the off-hand slot",
  },
  {
    weapon: "Crossbow (Piercing)", range: "Ranged arrow shot",
    returns: "No", pierces: "Yes, arrows with Piercing",
    ricochets: "No", offHand: "Not applicable; fires a projectile while the weapon stays held",
  },
  {
    weapon: "Bow", range: "Ranged arrow shot",
    returns: "No", pierces: "No",
    ricochets: "No", offHand: "Not applicable; fires a projectile while the weapon stays held",
  },
] as const;

export const throwingDiscSpeculation = [
  { name: "Loyalty", context: "An existing trident enchantment associated with returning throws." },
  { name: "Piercing", context: "An existing crossbow enchantment associated with arrows passing through entities." },
  { name: "Unbreaking", context: "An existing enchantment used to conserve durability on compatible equipment." },
  { name: "Mending", context: "An existing enchantment used to repair compatible equipment with experience." },
] as const;

export const throwingDiscFaq = [
  {
    question: "When is the throwing disc coming out in Minecraft?",
    answer: "It is announced for the first game drop of 2027. The Minecraft Wiki lists Q1 2027, Java Edition 27.1, and Bedrock Edition 27.10. Mojang has not announced a specific release date.",
  },
  {
    question: "Is the throwing disc already in Java snapshots or Bedrock previews?",
    answer: "No. As of November 16, 2026, the throwing disc is a planned feature and has not appeared in any Java snapshot or Bedrock preview.",
  },
  {
    question: "What is the throwing disc recipe, and how do you craft it?",
    answer: "Copper, iron, gold, and diamond throwing discs are craftable tiers. Crafting ingredient quantities and output yields: Not announced. The netherite tier uses smithing: Diamond Throwing Disc + Netherite Ingot + Netherite Upgrade template.",
  },
  {
    question: "Throwing disc vs trident: what is different?",
    answer: "The throwing disc returns as part of its announced behavior, pierces entities, and ricochets off hard surfaces. A trident needs Loyalty to return. A disc thrown from the off-hand returns to that hand; a Loyalty trident returns to inventory instead.",
  },
  {
    question: "What Minecraft throwing disc enchantments can it have?",
    answer: "Usable enchantments: Not announced. Loyalty, Piercing, Unbreaking, and Mending are mentioned here only as possibly related existing enchantments, clearly labeled as speculation. None is confirmed for the throwing disc.",
  },
  {
    question: "Can Bedrock use the throwing disc in the off-hand?",
    answer: "Yes, that is announced for the upcoming drop. The throwing disc can be thrown from either hand and returns to the off-hand when thrown from it. The same update brings full off-hand support for any item to Bedrock Edition, beyond its current limited allowlist. It is not available in a Bedrock preview yet as of November 16, 2026.",
  },
  {
    question: "What is the throwing disc damage?",
    answer: "Damage: Not announced. Durability: Not announced. Cooldown: Not announced. Charge time: Not announced. Mojang has not published these stats for any material tier.",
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
