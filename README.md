# AnvilPilot

AnvilPilot plans Minecraft Java Edition 26.4.1 anvil orders, calculates
enchanting table odds and lets players share builds and anvil challenges.
The calculators and challenge gameplay run in the browser. The optional
scoreboard uses a server route and per-puzzle storage. No account is required.

## Requirements

- Node.js 24.x
- pnpm 11.5.2 (the version pinned by `packageManager`)

## Run locally

```bash
pnpm install --frozen-lockfile
pnpm dev
```

Open `localhost:3000` in a browser. To run a production build locally, use

```bash
pnpm build
pnpm start
```

## Test and verify

Install the Chromium browser used by Playwright once on a new machine.

```bash
pnpm exec playwright install chromium
```

Then run the project checks.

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

| Reference | Value |
| --- | --- |
| Default ruleset | Minecraft Java Edition 26.4.1 |
| Other supported Java releases | 26.2, 26.3, 26.4 |
| Default catalog verification | 2026-12-22 |
| Algorithm reference | `iamcal/enchant-order` |
| Pinned upstream commit | `380c9f8639e48c6b1a668b68b6f3228753fe00fe` |
| Upstream MIT license | `licenses/iamcal-enchant-order-MIT.txt` |
| Attribution and modification scope | `THIRD_PARTY_NOTICES.md` |

Plans with up to eight sacrifice books use the exhaustive exact solver. Plans
with nine through 32 sacrifice books use the deterministic bounded heuristic.
V1 accepts one target item and enchanted books. Equipment sacrifices, repairs,
renaming, durability merging, Bedrock, mods, datapacks, and snapshots are out
of scope.

The workbench's **Java ruleset** selector identifies the active version. New
shared plans encode that version explicitly. Existing `v1` links and stored
drafts without a version are restored as Java 26.2.
Unknown editions or versions are rejected at validation and Worker boundaries.
The four releases share the enchantment costs and compatibility data used by
this planner. The [official client comparison](docs/research/2026-12-22-java-26.4-support.json)
records catalog checks, recursively referenced tags and changes in anvil
bytecode. In-game behavior was not tested in that comparison.

## Guides and sharing

- The enchanting table calculator estimates outcomes from item, material,
  bookshelves, offer slot and optional displayed level. Players can carry an
  actual roll and a compatible book into Inventory Plan.
- The enchantment catalog, gear guides and anvil checks connect players to
  Quick Plan presets or existing Inventory drafts. The Packed Ice calculator
  covers recipes from Java 26.4 and Bedrock 26.70. Anvil calculations use Java.
- A tracked guide link with `#plan=` previews a proposed replacement when
  the destination has a different draft. Players can keep their draft or
  adopt the plan and undo before editing. `#quick` and `#inventory` select
  the corresponding tab with its existing materials.
- A regular `#plan=` share restores inputs directly. A `#build=` link opens a
  preview. Build card names remain in the image and post text. A `#relay=`
  invitation replays a finished challenge. Quick Plan supports custom
  challenges with two to eight compatible books.
- Social sharing opens a platform composer only on a user action. Discord,
  Messenger and WeChat offer a copyable post. Instagram and TikTok prepare
  a 1080 × 1920 story and a caption. Players can also download or share
  images locally. A platform-specific link can carry a fixed `via` label
  before its fragment. No user or invitation identifier is attached.
- The [analytics event catalog](docs/analytics-events.md) covers guide actions,
  calculator attribution, sharing and challenge metrics. Dashboard setup,
  receipt in GA4, search performance and production releases each need
  separate verification.

## Optional challenge leaderboard

`POST /api/challenge-board` supports reading, submitting and removing
scores. Each board is identified by the Java version, target item and sorted
book set. Viewing a board sends a puzzle key. Only **Post my score** submits
the encoded setup and moves. The route replays them to verify a completed
round and calculates the level total. The board retains a puzzle-specific
player identifier, level total and posting time. It does not store moves.

The production `__Host-anvil` cookie holds a random browser identifier
with Secure, HttpOnly, SameSite Strict and a 90-day lifetime. The board
keeps one personal best per identifier, up to 100 entries per puzzle.
Lower totals rank higher and equal totals share a rank. Players see ten
entries with generated aliases plus their own retained result. An entry
expires 90 days after posting, can drop off sooner, and can be removed from
the same browser while it still has the cookie.

Local Next.js serves temporary in-memory boards on localhost. The production
Worker uses the `ANVIL_BOARDS` Durable Object binding and the `SCORE_LIMIT`
rate limiter declared in `wrangler.jsonc`. A deployment without those
bindings cannot serve production standings. Planning, gameplay and invitation
links work independently of score posting.

Run `node scripts/check-challenge-worker.mjs` to exercise SQLite persistence,
score replacement and removal with the bundled local Worker runtime.
Run `node scripts/capture-guide-screens.mjs` against a production build
listening on 127.0.0.1 port 3000 to reproduce the 16 UI captures. The script
uses isolated browser contexts, writes only guide images and dimensions,
and never posts scores. Rebuild after updating the assets.

## Deployment

### Vercel

The calculators can run as a standard Next.js deployment. Shared leaderboard
storage requires the Cloudflare Worker described below. The canonical
production origin is fixed at `https://enchantmentcalculator.com`. The public
contact address defaults to `contact@enchantmentcalculator.com`. To override it,
set the following value before the production build.

```text
NEXT_PUBLIC_CONTACT_EMAIL=another@example.com
```

### Cloudflare Workers

Cloudflare deployment uses OpenNext. The entry point in `worker.mjs` exports
the OpenNext Worker and the `AnvilBoard` Durable Object. Build and preview
the Worker locally with these commands.

```bash
pnpm build:cloudflare
pnpm preview:cloudflare
```

For a Git-connected Cloudflare Workers project, use these dashboard values.

```text
Build command: pnpm run build:cloudflare
Deploy command: pnpm exec opennextjs-cloudflare deploy
```

Set the Node version before deploying. You can also override the default public
contact address.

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
