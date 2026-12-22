import type { Metadata } from "next";
import { secondaryPageMetadata } from "@/lib/seo";
import { siteConfig } from "@/lib/site-config";

export const metadata: Metadata = secondaryPageMetadata(
  "Privacy",
  "How AnvilPilot saves drafts, handles shared links, verifies challenge scores and measures use.",
  "/privacy",
);

export default function PrivacyPage() {
  return (
    <article className="prose-page page-width">
      <header className="legal-header">
        <span className="section-kicker">LEGAL / PRIVACY</span>
        <h1>Privacy</h1>
        <p className="legal-updated">Last updated December 22, 2026</p>
        <p className="page-lede">Your plans and challenge moves are calculated in your browser. Posting a challenge score is optional. You can use AnvilPilot without an account.</p>
      </header>
      <h2>Information stored on your device</h2>
      <p>Browser storage remembers your Quick and Inventory drafts, including their Java versions and optimization settings. <strong>Clear Saved Plan</strong> removes both saved drafts from this browser. The current inputs stay open and editing them can save a new draft.</p>
      <h2>Share links</h2>
      <p>Shared plans, builds and enchanting table setups include your inputs after the <code>#</code> in the link. A challenge invitation also includes the moves needed to replay the score. Browsers leave this part out of the page request, but anyone with the full link can read it. A scannable code can carry the same link.</p>
      <p>A custom build name appears on the image and in the post text only. Keep personal information out of names and posts. Removing a score or clearing a saved plan leaves copies of links, images and messages with anyone you shared them with.</p>
      <h2>Sharing to other apps</h2>
      <p>Our sharing controls do not load social media scripts. When you choose a button that opens a platform’s editor, such as X or WhatsApp, that platform can receive the prefilled text and full share link as soon as the editor opens, even if you cancel. Its privacy terms apply.</p>
      <p>Copying text, a link or an image puts it on your clipboard. Saving a card starts a download. Neither action posts anything. You choose where to paste or upload it. If you use your device’s share menu, your device handles the content and passes it to the app you select.</p>
      <p>Links prepared for a specific platform include a short label such as <code>via=x</code>. Generic copies and system shares of text omit it. A QR code on a platform-specific story keeps the label when you share the image. When a valid shared setup opens, we can count the type of content and that label. We then remove the recognized label from the address bar where possible. A link can be forwarded, so its label cannot tell us which app someone actually used or who sent it.</p>
      <h2>Optional challenge leaderboard</h2>
      <p>Viewing the board sends a challenge identifier based on the Java version, item and books. Only <strong>Post my score</strong> sends the challenge setup and your full move sequence to our server. The server replays the moves to calculate the score. The leaderboard stores the level total, time posted and a player identifier specific to that puzzle. It discards the moves after checking them.</p>
      <p>Each puzzle keeps up to 100 best entries, one per browser identifier. Other players can see the first ten entries with a generated alias, rank and level total. You can also see your own retained result outside the top ten. A better score replaces your previous one. Each retained result expires 90 days after posting and may drop off sooner.</p>
      <p>When you post a retained score, we set a random browser identifier in the <code>__Host-anvil</code> cookie for 90 days. It uses Secure, HttpOnly and SameSite Strict. We use it to find your entry and let you remove it. We also use IP addresses to limit repeated submissions and removals.</p>
      <p><strong>To delete a score</strong>, open the same challenge in the browser you used to post. On its board, choose <strong>Remove my score</strong> and then <strong>Confirm removal</strong>. Do this before clearing cookies. Clearing cookies alone leaves the score on the board and can prevent you from removing it.</p>
      <h2>Analytics</h2>
      <p>On the production site, we use Google Analytics 4 and Microsoft Clarity automatically to understand site traffic, diagnose usability problems, and improve the calculator.</p>
      <p>These services may process pages visited, referral information, approximate location, browser and device details, and interaction data using cookies or similar browser storage. Microsoft Clarity may provide heatmaps and session replays.</p>
      <p>We mark the calculator interface for masking in Microsoft Clarity recordings. Google and Microsoft process analytics data under their own privacy terms.</p>
      <p>Our calculator events use fixed categories for planner mode, optimization, result quality and status, and a broad book-count range. We also measure interactions with guides and named presets, shared builds, challenge invitations and the leaderboard. For example, we can count score posts without including the scores.</p>
      <p>For sharing, we record the type of content, the button you chose and the action, such as opening a draft or copying a link. We cannot tell from these actions whether you sent a message or who received it.</p>
      <p>Our events exclude player identifiers, item lists, enchantments, book contents, prior-work values, moves, scores, result steps, free text and encoded plans. We keep guide attribution in memory during the current calculator visit and remove its markers from saved plans and copied links. The page addresses we send to Google Analytics contain only known site paths, without queries or fragments.</p>
      <h2>Analytics cookies and browser controls</h2>
      <p>AnvilPilot does not provide an in-site analytics consent or Cookie settings control. You can limit analytics through browser privacy settings, content blockers, or by clearing cookies and site data.</p>
      <ul>
        <li>Google Analytics uses <code>_ga</code> and <code>_ga_*</code> for measurement.</li>
        <li>Microsoft Clarity uses <code>_clck</code> and <code>_clsk</code> to connect sessions and replays.</li>
      </ul>
      <p>We do not use advertising cookies or sell personal information.</p>
      <h2>Contact</h2>
      <p>Send privacy questions to {siteConfig.contactEmail}.</p>
    </article>
  );
}
