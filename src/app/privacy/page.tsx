import type { Metadata } from "next";
import { secondaryPageMetadata } from "@/lib/seo";
import { siteConfig } from "@/lib/site-config";

export const metadata: Metadata = secondaryPageMetadata(
  "Privacy",
  "How AnvilPilot stores calculator inputs and uses privacy-conscious analytics.",
  "/privacy",
);

export default function PrivacyPage() {
  return (
    <article className="prose-page page-width">
      <header className="legal-header">
        <span className="section-kicker">LEGAL / PRIVACY</span>
        <h1>Privacy</h1>
        <p className="legal-updated">Last updated: December 12, 2026</p>
        <p className="page-lede">AnvilPilot performs its calculations in your browser and does not require an account.</p>
      </header>
      <h2>Information stored on your device</h2>
      <p>The site uses LocalStorage to remember your latest plan, planner mode, and optimization mode. Clear Saved Plan removes that saved browser entry.</p>
      <h2>Share links</h2>
      <p>A share link encodes calculator inputs in the URL hash. Challenge links also include the moves needed to verify a score. The hash is not sent as part of normal HTTP requests, but anyone with the full URL can read it. A custom build name appears on the image and in the post text only.</p>
      <h2>Analytics</h2>
      <p>On the production site, we use Google Analytics 4 and Microsoft Clarity automatically to understand site traffic, diagnose usability problems, and improve the calculator.</p>
      <p>These services may process pages visited, referral information, approximate location, browser and device details, and interaction data using cookies or similar browser storage. Microsoft Clarity may provide heatmaps and session replays.</p>
      <p>The calculator interface is masked for Microsoft Clarity recordings. Enchantment calculations still run in your browser, and the site does not send a solver plan to an application server. Google and Microsoft process analytics data under their own privacy terms.</p>
      <p>Our calculator events use fixed categories for planner mode, optimization, result status and quality, and a broad book-count range. Guide buttons may also identify one of our named guides and ready-made presets. We measure actions such as opening a shared build, playing a challenge and copying an invitation, along with the type of link used to start. We do not put your item list, enchantments, book contents, prior-work values, scores, moves, result steps, free text, or encoded share plan in those events.</p>
      <p>Guide attribution lasts only within the current open calculator flow. We remove its link markers on arrival and leave it out of saved plans and copied share links. Our Google Analytics page addresses use a fixed list of site paths and exclude query parameters and URL hashes.</p>
      <h2>Analytics cookies and browser controls</h2>
      <p>AnvilPilot does not provide an in-site analytics consent or Cookie settings control. You can limit analytics through browser privacy settings, content blockers, or by clearing cookies and site data.</p>
      <ul>
        <li><code>_ga</code> and <code>_ga_*</code>: Google Analytics measurement.</li>
        <li><code>_clck</code> and <code>_clsk</code>: Microsoft Clarity session and replay continuity.</li>
      </ul>
      <p>We do not use advertising cookies or sell personal information.</p>
      <h2>Personal information</h2>
      <p>AnvilPilot does not require user accounts and does not maintain an application database. Keep personal information out of build names, ingredient IDs and shared posts.</p>
      <h2>Contact</h2>
      {siteConfig.contactEmail ? <p>Privacy questions can be sent to <a href={`mailto:${siteConfig.contactEmail}`}>{siteConfig.contactEmail}</a>.</p> : <p>A public contact address will be added before production launch.</p>}
    </article>
  );
}
