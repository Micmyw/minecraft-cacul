import { DEFAULT_GAME_VERSION } from "@/data/java/versions";

const canonicalSiteUrl = "https://enchantmentcalculator.com";

export const siteConfig = {
  name: "AnvilPilot",
  productName: "Minecraft Enchantment Calculator",
  url: canonicalSiteUrl,
  contactEmail: process.env.NEXT_PUBLIC_CONTACT_EMAIL || "contact@enchantmentcalculator.com",
  productVersion: "1.0.0",
  edition: "Java Edition",
  gameVersion: DEFAULT_GAME_VERSION,
} as const;
