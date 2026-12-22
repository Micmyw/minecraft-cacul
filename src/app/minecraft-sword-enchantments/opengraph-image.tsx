import { ImageResponse } from "next/og";
import { GearCard } from "@/features/gear-guides/gear-card";

export const alt = "Seven-book Sharpness and Smite sword builds for 49 levels";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function GearImage() {
  return new ImageResponse(<GearCard item="sword" />, size);
}
