# AnvilPilot

AnvilPilot is a browser-only Minecraft Java Edition 26.3 enchantment-order
calculator. It plans enchanted-book combinations, compares them with the input
order, and labels exhaustive results separately from deterministic heuristic
results. There is no API, account, database, or runtime data download.

## Requirements

- Node.js 24.x
- pnpm 11.5.2 (the version pinned by `packageManager`)

## Run locally

```bash
pnpm install --frozen-lockfile
pnpm dev
```

Open <http://localhost:3000>. A production build can be run with:

```bash
pnpm build
pnpm start
```

## Test and verify

Install the Chromium browser used by Playwright once on a new machine:

```bash
pnpm exec playwright install chromium
```

Then run the same checks used by CI:

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm test:e2e
pnpm build:cloudflare
```

`pnpm test` runs the Vitest unit and integration suites. `pnpm test:e2e` runs
the Playwright suite in desktop Chromium and a Pixel 7 mobile profile.

## Data and solver provenance

- Default ruleset: Minecraft Java Edition 26.3 release
- Also supported: Java 26.2, retained for legacy links and saved drafts
- Default catalog verified: 2026-10-21
- Algorithm reference: `iamcal/enchant-order`
- Pinned upstream commit: `380c9f8639e48c6b1a668b68b6f3228753fe00fe`
- Upstream MIT license: `licenses/iamcal-enchant-order-MIT.txt`
- Attribution and modification scope: `THIRD_PARTY_NOTICES.md`

Plans with up to eight sacrifice books use the exhaustive exact solver. Plans
with nine through 32 sacrifice books use the deterministic bounded heuristic.
V1 accepts one target item and enchanted books; equipment sacrifices, repairs,
renaming, durability merging, Bedrock, mods, datapacks, and snapshots are out
of scope.

The workbench's **Java ruleset** selector identifies the active version. New
shared plans encode that version explicitly. Existing `v1` links and stored
drafts without a version are restored as Java 26.2; new plans start at 26.3.
Unknown editions or versions are rejected at validation and Worker boundaries.
The two supported releases share verified anvil costs and compatibility, while
their catalog provenance stays versioned. The official-file comparison also
checks recursively referenced item tags and normalized anvil bytecode; it is
not an in-game play test.

## SEO validation release scope

The calculator and guide release includes:

- production-only calculator funnel events, documented in
  [`docs/analytics-events.md`](docs/analytics-events.md);
- three solver-verified Quick Plan examples: Maxed Sword, Fortune Pickaxe, and
  Survival Boots;
- a local, keyboard-operable enchantment search control with no third-party UI
  dependency or remote search;
- substantive mechanic guides, mining comparisons, and pickaxe builds backed
  by checked game data and solver-verified worked examples;
- desktop Chromium, Pixel 7, 320px overflow, guide SEO, versioned sharing,
  and sitemap coverage.

The eight-book Exact Optimal / nine-or-more Best Found boundary, homepage
title and H1, and existing visual design remain. Guides load existing presets
into the real calculator; preset URLs are not separate indexable pages.

## Packed Ice guide and October 2026 review

`/minecraft-packed-ice-bricks` covers the Java 26.4 Snapshot 5 recipes and
Bedrock Preview 26.70.21 announcement, with an existing Silk Touch pickaxe
preset link. The guide has its own social card, source references, edition
boundaries, and a sitemap entry. Its preparation CTA uses the default Java
26.3 ruleset; it does not certify snapshot or Bedrock anvil behavior.

`/minecraft-silk-touch-vs-fortune` covers mining drops and tool choice, while
`/minecraft-pickaxe-enchantments` covers two compatible four-enchantment builds
and a costed anvil order. Each has source references, its own social image,
metadata and structured data, and controlled source/preset attribution.

The [October 21 upgrade review](docs/audits/2026-10-21-site-upgrade-review.md)
records the current Java 26.3 release, the comparison of official client data,
the corrected grindstone explanation, and per-page social metadata fixes.
Local verification and production publication are recorded separately there.

The follow-up implementation and its final verification are recorded in
[`docs/audits/2026-10-21-site-upgrade-completion.md`](docs/audits/2026-10-21-site-upgrade-completion.md).
GA4 property receipt, private Search Console query evidence, Git publication,
and production deployment require their own evidence; local checks do not
establish those stages.

## Deployment

### Vercel

The app is designed for a standard Vercel Next.js deployment. Its canonical
production origin is fixed at `https://enchantmentcalculator.com`. The public
contact address defaults to `contact@enchantmentcalculator.com`. To override it,
set the following value before the production build:

```text
NEXT_PUBLIC_CONTACT_EMAIL=another@example.com
```

### Cloudflare Workers

Cloudflare deployment uses OpenNext and does not replace the standard Next.js
build used by local development, CI, or Vercel. To build and preview the Worker
locally:

```bash
pnpm build:cloudflare
pnpm preview:cloudflare
```

For a Git-connected Cloudflare Workers project, use these dashboard values:

```text
Build command: pnpm run build:cloudflare
Deploy command: pnpm exec opennextjs-cloudflare deploy
```

Set the Node version before deploying. You can also override the default public
contact address:

```text
NODE_VERSION=24
NEXT_PUBLIC_CONTACT_EMAIL=another@example.com
```

For command-line deployment after `wrangler login`, run
`pnpm deploy:cloudflare`. Use `pnpm upload:cloudflare` when you want to create a
Worker version without immediately deploying it.

OpenNext's local build tooling is not fully compatible with native Windows.
Run the Cloudflare-specific commands in WSL/Linux, or let the repository's
Linux GitHub Actions workflow and Cloudflare build system run them. Regular
`pnpm dev`, `pnpm build`, and `pnpm start` continue to work on Windows.
