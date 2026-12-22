import { ImageResponse } from "next/og";
import { MiningCard } from "@/features/mining/mining-card";

export const alt = "Best Minecraft Pickaxe Enchantments with two four-step anvil orders";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function PickaxeEnchantmentsImage() {
  return new ImageResponse(<MiningCard guide="builds" />, size);
}
