import { ImageResponse } from "next/og";
import { MiningCard } from "@/features/mining/mining-card";

export const alt = "Silk Touch vs Fortune in Minecraft with drops from 20 blocks";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function SilkTouchVsFortuneImage() {
  return new ImageResponse(<MiningCard guide="drops" />, size);
}
