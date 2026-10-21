# AnvilPilot site upgrade implementation plan

**Goal:** Finish the upgrades identified in `docs/audits/2026-10-21-site-upgrade-review.md`, including verified Java 26.3 support, compatible saved plans, controlled guide attribution, and useful mining guides.

**Architecture:** Keep the current calculator, Worker solver, visual design, and existing local changes. Introduce a version-aware catalog boundary backed by official evidence; keep analytics attribution separate from private plan contents and use existing presets for editorial calls to action.

**Tech Stack:** Next.js 16.3.1, React 19, TypeScript, Vitest, Playwright, Web Workers.

**Spec:** `docs/audits/2026-10-21-site-upgrade-review.md`.

## Constraints and review focus

- Preserve all existing dirty work. This task authorizes local implementation and verification; no push, deployment, or messages to others.
- Read the installed Next.js guides before changing application code. Keep current visual language and version boundaries for Bedrock and snapshots.
- Verify Mojang checksums and recursively referenced item tags before claiming catalog compatibility. Do not claim in-game verification.
- Default new plans to Java 26.3; preserve valid legacy links and saved drafts and reject unknown versions across the Worker boundary.
- Retain the mixed-book behavior and 39/40 Survival boundary. Keep exact and heuristic result labels truthful.
- Analytics may send only controlled source/preset identifiers. No raw URL/hash, inventory, enchantments, user inputs, or persistent attribution.
- No invented GSC/GA4 results, search volumes, release statuses, or update dates.

## Implementation

- [x] **Version support:** Own `src/data`, `src/domain/enchanting`, `src/workers`, `src/lib/share-state.ts`, `src/lib/site-config.ts`, relevant version/core tests, and reproducible evidence scripts. Verify 26.3 sources, add a catalog boundary and version validation, preserve legacy serialization, and run core regression checks.
- [x] **Attribution:** Own `src/lib/product-analytics.ts`, `src/components/guide-cta.tsx`, a tracked guide-link component, `src/features/reference/loadout-library.tsx`, `src/features/planner/calculator-shell.tsx`, analytics tests/docs and privacy disclosure. Implement bounded guide/preset click and calculator attribution with hostname gating and no plan leakage.
- [x] **Content and integration:** Own page copy, two substantial mining intent guides, their metadata/social cards, homepage/footer/related links, sitemap, and integration/browser coverage. Use checked official data and sources; update every active version claim coherently.
- [x] **Verification:** Run lint, TypeScript, the affected and full unit/integration suite for the version boundary, production build and desktop/mobile browser tests. Inspect screenshots and real preset-to-calculation/share flows. Record results and all remaining private-service or publication boundaries in a new completion report.
- [x] **Cleanup:** Track any task-owned long-running process root and descendants, stop them, and verify exit before final handoff.
