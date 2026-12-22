import type { Metadata } from "next";
import Link from "next/link";
import { secondaryPageMetadata } from "@/lib/seo";

export const metadata: Metadata = secondaryPageMetadata(
  "Terms",
  "Terms for using the independent AnvilPilot enchantment planning tool.",
  "/terms",
);

export default function TermsPage() {
  return (
    <article className="prose-page page-width">
      <header className="legal-header">
        <span className="section-kicker">LEGAL / TERMS</span>
        <h1>Terms of Use</h1>
        <p className="legal-updated">Last updated December 22, 2026</p>
        <p className="page-lede">Use AnvilPilot as an informational planning aid.</p>
      </header>
      <h2>No guarantee of game outcomes</h2>
      <p>Game mechanics can change. Check that the selected edition and version match the world you are playing before spending items or levels.</p>
      <h2>Result quality</h2>
      <p>Exact Optimal means the solver checked all supported orders for your goal with up to eight books. With nine to 32 books, Best Found can miss a cheaper order. Enchanting table odds describe possible rolls. Your next roll can differ.</p>
      <h2>Challenges and scores</h2>
      <p>You can play and share custom challenges without posting a score. Choose <strong>Post my score</strong> to send a completed round for verification and allow a generated alias, rank and level total to appear on the leaderboard. The server checks the merges against the selected rules.</p>
      <p>Lower totals rank higher. Equal totals share a rank. Each puzzle keeps up to 100 entries for up to 90 days and shows the first ten plus your own retained entry. You can remove your score in the same browser. See <Link href="/privacy">Privacy</Link> for details on browser cookies and removal.</p>
      <h2>Acceptable use</h2>
      <p>You may use and share plans for ordinary personal or community gameplay. Do not attempt to interfere with the site, distribute malicious links, or misrepresent AnvilPilot as an official Minecraft service.</p>
      <h2>Availability</h2>
      <p>The site is provided as available without warranties. Features, supported versions, and these terms may change when the tool is updated.</p>
    </article>
  );
}
