import Link from "next/link";
import { ArrowRightIcon } from "@/components/icons";
import { GearPixel } from "@/components/icons/gear-pixel";
import styles from "./context-guide.module.css";

const guides = {
  sword: ["sword-enchantments", "Compare sword enchantments"],
  pickaxe: ["pickaxe-enchantments", "See both pickaxe builds"],
  mining: ["silk-touch-vs-fortune", "Silk Touch or Fortune?"],
  bow: ["infinity-vs-mending", "Infinity or Mending?"],
  boots: ["boots-enchantments", "Compare boot enchantments"],
  blocked: ["anvil-too-expensive", "What to change when a step costs 40+ levels"],
} as const;

export function ContextGuide({ topic }: { topic: string }) {
  if (!Object.hasOwn(guides, topic)) return null;
  const [path, label] = guides[topic as keyof typeof guides];
  return (
    <Link className={styles.link} href={`/minecraft-${path}`}>
      <GearPixel itemId="book" size={21} />
      <span>{label}</span>
      <ArrowRightIcon size={15} />
    </Link>
  );
}
