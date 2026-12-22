import Link from "next/link";
import { GuideShot } from "@/components/guide-shot";
import { Trophy } from "@/components/icons/trophy";
import { TrackedGuideLink } from "@/components/tracked-guide-link";
import { Arena } from "@/features/sharing/arena";
import { secondaryPageMetadata } from "@/lib/seo";
import { DEFAULT_GAME_VERSION } from "@/data/java/versions";

const meta = secondaryPageMetadata(
  "Minecraft Anvil Challenge & Leaderboard",
  "Can you finish a Fortune pickaxe for fewer than 27 levels? Play six Java anvil puzzles, compare scores and pass the same books to a friend.",
  "/minecraft-anvil-challenge", true,
);
export const metadata = {
  ...meta,
  openGraph: { ...meta.openGraph, images: ["/images/guides/challenge.png"] },
  twitter: { ...meta.twitter, images: ["/images/guides/challenge.png"] },
};

export default function ChallengePage() {
  return (
    <article className="page-width guide-page field-guide arena-guide">
      <header className="guide-header">
        <span className="section-kicker">JAVA {DEFAULT_GAME_VERSION} · SURVIVAL</span>
        <h1>Minecraft Anvil <span>Challenge</span></h1>
        <div className="arena-prize"><Trophy /></div>
        <p className="page-lede">Pick a build. Spend as few levels as possible, then pass your score to a friend.</p>
      </header>
      <Arena />
      <GuideShot shot="relay" reverse />
      <section>
        <h2>How the leaderboard works</h2>
        <div className="faq-list guide-faq">
          <details open><summary>What makes two runs comparable?</summary><p>The item, Java version and set of books must match. Each merge must cost under 40 levels. You can change the order or pair two books before using them on the item. Your score is the sum of all the merges.</p></details>
          <details><summary>Can I make my own challenge?</summary><p>Choose two to eight compatible books in <TrackedGuideLink href="/#quick" source="anvil_challenge">Quick Plan</TrackedGuideLink> and press Anvil challenge. Finish one run, then pick a platform, copy the invitation or save a story with a QR code. Custom sets get their own leaderboard.</p></details>
          <details><summary>How are scores verified?</summary><p>When you post, the server replays the moves and calculates the score. A tie shares a rank. This is a friendly puzzle, so players can use planning tools and try again.</p></details>
          <details><summary>How long does a score stay?</summary><p>Each puzzle keeps up to 100 browser bests for up to 90 days, with the first 10 and your rank visible. At the cutoff, earlier ties stay. Use the same browser to remove your score. Clearing the cookie disconnects you from your entry. <Link href="/privacy">Read about score privacy</Link>.</p></details>
        </div>
      </section>
    </article>
  );
}
