# Product analytics events

AnvilPilot's production-only GA4 events measure calculator use, shared builds, and anvil challenges using fixed categories. A plan, its inputs, its result steps, query parameters, and encoded URL fragments are excluded from our event payloads.

## Event catalog

| Event | When it fires |
| --- | --- |
| `guide_cta_click` | An explicit click or keyboard activation on a tracked guide calculator link, including a preset link. A middle-click is also counted. Only controlled `guide_source` and optional `preset_id` are attached, plus the sanitized page address. |
| `calculator_start` | Once per planner mode per page view, after the first meaningful draft action, homepage example load, or an explicit Calculate action on a guide-attributed draft. Page load, hydration, LocalStorage restoration, and share-link restoration alone do not fire it. |
| `calculation_success` | Once after a Calculate action returns `success`. |
| `invalid_input` | Once after a Calculate action returns `invalid-input`; it never accompanies `calculation_success`. |
| `no_legal_plan` | Once after a Calculate action returns `no-legal-plan`. |
| `copy_steps` | After result steps have been copied successfully. |
| `share_link` | After Copy Share Link successfully copies the existing `#plan=` URL. |
| `planner_mode_change` | An explicit switch between Quick and Inventory. Hydration and share restoration do not fire it. |
| `example_loaded` | An explicit homepage example-button click. It includes `example_type` and may cause the first Quick `calculator_start`. Reference-page and guide presets use `guide_cta_click` instead. |

### Builds and challenges

| Event | When it fires |
| --- | --- |
| `card_open` | The player opens the build card. |
| `card_download` | The browser is asked to download the generated PNG. Actual file storage is unknown. |
| `card_copy` | The browser successfully copies the build message and link. |
| `card_native` | The native share request for the build resolves. |
| `help_copy` | Ask for help successfully copies the blocked build's message and link. |
| `build_link_open` | A validated `#build=` link opens a preview and starts automatic calculation. This alone does not fire `calculator_start`. The link can come from a card or help request. |
| `build_remix` | The recipient explicitly adopts the shared build in the planner. |
| `challenge_open` | The player opens a new challenge, including a valid invitation. |
| `challenge_link_open` | A validated `#relay=` invitation opens the challenge. |
| `challenge_start` | First successful merge in a round. Undo and redoing that merge count once. |
| `challenge_complete` | The player finishes all legal merges, once per round. |
| `challenge_retry` | The player starts a fresh attempt. The first successful merge can fire a new `challenge_start`. |
| `challenge_copy` | Copying a challenge invitation succeeds. |
| `challenge_native` | The native share request for a challenge resolves. |
| `challenge_reshare` | After completing an incoming challenge, the player successfully copies the next invitation or the native share request resolves. Counted once per completed round, even if both methods succeed. |
| `challenge_reshare_open` | A valid invitation generated after playing an incoming challenge is opened. This is a subset of `challenge_link_open`. The fixed `v1r` marker carries no player ID, invitation ID or chain length. |

Rejected share requests, including reported cancellations, do not count. A copy confirms clipboard access. Manually copying selected text bypasses these events. Native sharing confirms only that the browser resolved the request. Neither confirms delivery or a recipient opening the link.

## Allowed parameters

The dispatcher rebuilds parameters from this fixed allowlist. It rejects invalid required categories and discards extra runtime properties. Calculator events use the first five fields. Guide clicks use only source and optional preset. A valid guide attribution is also attached to subsequent calculator events for that draft. Build and challenge events send only `share_source` and `page_location`.

| Parameter | Values | Meaning |
| --- | --- | --- |
| `planner_mode` | `quick`, `inventory` | Active planner when the action occurred. |
| `optimization_mode` | `least_total_levels`, `preserve_future_work` | Selected objective. |
| `result_quality` | `exact_optimal`, `best_found`, `not_applicable` | Solver quality, or `not_applicable` before/for invalid input. |
| `result_status` | `not_calculated`, `success`, `invalid_input`, `no_legal_plan` | Result state at the time of the action. |
| `book_count_bucket` | `0`, `1-3`, `4-6`, `7-8`, `9+` | Coarse count of Quick books or Inventory sacrifices. |
| `example_type` | `maxed_sword`, `fortune_pickaxe`, `survival_boots` | Only on a valid `example_loaded` event. |
| `guide_source` | `prior_work`, `too_expensive`, `packed_ice`, `enchantments_reference`, `silk_touch_vs_fortune`, `pickaxe_enchantments`, `throwing_disc` | Controlled editorial source. |
| `preset_id` | `maxed_sword`, `fortune_pickaxe`, `silk_touch_pickaxe`, `survival_boots`, `infinity_bow`, `mending_bow`, `channeling_trident`, `riptide_trident`, `multishot_crossbow`, `density_mace` | Optional controlled ready-made build, never an arbitrary item or enchantment value. |
| `share_source` | `calculator`, `build_link`, `challenge_link` | Where the build or challenge interaction began. It does not identify the sender or the social platform. |
| `page_location` | Production origin plus one known canonical site path | Explicitly overrides GA4's current-location default. Never includes a query or fragment. Unknown paths fall back to the homepage. |

## Guide attribution and share links

`TrackedGuideLink` retains a real, accessible anchor and a usable calculator URL before hydration. Its API is `href`, `source`, optional `presetId`, children, and normal anchor attributes. It appends only the controlled `guide_source` and optional `preset_id` query fields; the existing query and `#calculator` or `#plan=…` fragment remain usable.

The calculator accepts attribution only from a matching in-memory internal click or the matching same-origin guide referrer. Unknown identifiers, duplicate markers, and external/copied provenance are ignored. A claimed preset must match the restored plan's target and enchantment levels before it can attribute that plan. These checks provide bounded editorial attribution, not a signed proof of user origin.

On arrival, the calculator removes only the reserved query fields. Attribution stays in memory for the current draft; it is never placed in LocalStorage, cookies, encoded plans, or copied share links. Switching planner modes does not transfer a source to the other draft. Loading a homepage example, starting over, or restoring another plan clears the replaced draft's attribution. Edits to an attributed draft retain its entry source. A guide visit alone does not count as calculator use; a meaningful edit or explicit Calculate action does.

Copy Share Link keeps all unrelated query fields and the current encoded plan, including its Java ruleset, while excluding attribution markers. Valid legacy links restore Java 26.2; new plans default to Java 26.3. The Java ruleset selector keeps inputs, invalidates results, and removes a stale plan hash when the version changes.

## Dispatch and pageviews

`trackProductEvent()`, `trackGuideCtaClick()` and `trackSharingEvent()` send nothing unless the exact browser hostname is `enchantmentcalculator.com` and `window.gtag` is available. Analytics failures do not interrupt navigation, calculation, or sharing. Localhost and server rendering are suppressed. The event helpers do not queue, persist or backfill missed calls.

The production GA4 loader sets `send_page_view: false`, supplies a sanitized `page_location` default, and sends one manual `page_view` for each canonical pathname change through `usePathname`. It does not observe query or hash changes, so changing a private plan alone does not produce an application pageview. Initial referral URLs are reduced to a known canonical internal path or an external origin; query and fragment are removed. Subsequent pageviews use the previous canonical path as `page_referrer`. Each product event also overrides `page_location` explicitly.

**Confirmed remote setting during local implementation, October 21, 2026:** read-only inspection found Enhanced Measurement enabled and **Web data stream → Enhanced measurement → Page views → Page changes based on browser history events** checked for the matching measurement ID. No remote setting was changed at that stage. Private report extracts are kept locally and are not part of the public repository.

Because the application sends manual route pageviews, this history-pageview checkbox must be turned off in coordination with publication to prevent duplicate vendor-generated pageviews. The private property setting is distinct from `send_page_view: false` in source. Until that coordinated change and receipt verification, do not claim that production has no duplicate automatic pageviews.

GA4 and Microsoft Clarity load automatically on the production hostname. There is no in-site consent or Cookie settings control. Calculator DOM is masked for Clarity. The GA4 payload and page-address guarantees above describe application calls; Clarity's vendor-side URL collection/masking was not verified and remains unknown.

## Privacy exclusions

Our product events never include:

- target item or enchantment IDs, names, levels, or compatibility selections;
- a plan, encoded hash, book contents, input order, or ingredient IDs;
- prior-work values, per-step or total costs, warnings, or result steps;
- copied text, share URLs, raw URL/query/hash contents, or LocalStorage contents;
- custom equipment names, generated images, challenge moves, scores or invitation IDs;
- free text or arbitrary caller-supplied properties.

The named preset IDs are fixed editorial categories. They are not constructed from the user's plan.

## Local verification and private acceptance

`tests/unit/product-analytics.test.ts`, `tests/unit/site-analytics.test.tsx`, `tests/integration/sharing-flow.test.tsx`, `tests/integration/tracked-guide-link.test.tsx`, and `tests/integration/planner-ui.test.tsx` check the queue shape and mocked events. They cover controlled fields, hostname suppression, failure and cancellation, retry deduplication, draft safety, attribution, route sanitization and legacy links. They do not send synthetic events to the real property.

**December 12, 2026 local check.** In isolated Chromium, the Google tag did not generate collection requests for the previous plain-array command queue. With the standard arguments-object queue it generated requests. We then served the compiled app locally under an intercepted production hostname with all outbound collection blocked. The test path opened a relayed challenge, completed it, copied an invitation, adopted a shared build and copied a custom-named card. The tag generated each of the 13 expected page and product events once on its Analytics endpoint. The intercepted payloads had the canonical page address and excluded the test query, hash, custom name, book IDs and moves. The test did not exercise Clarity or confirm receipt by GA4.

Treat release of the queue fix as a measurement break. Verify production receipt and start a fresh baseline before comparing sharing rates. A rise in total events across the release could be a tracking change.

New `guide_cta_click` / attributed calculation receipt in GA4 DebugView: **NOT_RUN** before deployment. The private property was inspected read-only; event receipt, custom-dimension registration, and funnel configuration remain separate checks. Inspection does not prove receipt of unpublished local code.

After an authorized release:

1. Open GA4 property `G-9NRJ5W0EF6` and coordinate the history-pageview setting above.
2. Use a temporary Google Analytics Debugger session and open the production site.
3. Open a tracked guide, click a preset, calculate, and successfully copy steps or a share link. Confirm guide click → calculator start → result → copy events and their controlled source/preset fields.
4. Check another preset from the reference library and a homepage example. Only the homepage example emits `example_loaded`.
5. Inspect a restored external share and a localhost session. Restoration alone does not emit a start; external attribution is ignored and localhost product events are suppressed.
6. Open a card, download a PNG and copy a build. Open the copied link in another session, preview it and adopt it. Check that a help request produces `help_copy`, and a normal preset or `#plan=` link produces no `build_link_open`.
7. Finish a challenge and copy the invitation. Open it in another session, undo and redo the first merge, finish, then copy twice. Expect one start, one completion, two copy actions and one reshare in the receiving round. Repeat with a cancelled native share and a malformed link to check that neither records a successful action.
8. Inspect all product events and pageviews for query/hash/plan leakage and route duplicates. Disable the temporary debugger afterward. Keep permanent `debug_mode` out of source.

A DebugView receipt proves collection for that test session. It does not prove a report or dashboard has been configured.

## Evaluating sharing with GA4 event names

After release and DebugView verification, use **Explore → Funnel exploration**. Create separate closed funnels with indirectly followed steps using the built-in **Event name** field. No custom dimensions are needed. Use complete reporting days and the same observation window when comparing cohorts. Include the number of users at each step alongside any percentages.

| Question | Ordered user steps |
| --- | --- |
| Do successful planners share? | `calculation_success` → `card_open` → either `card_copy` or `card_native`. Inspect `card_download` separately. |
| Do blocked players ask for help? | `no_legal_plan` → `help_copy`. |
| Do visitors reuse shared builds? | `build_link_open` → `build_remix`. |
| Do challenge players invite others? | `challenge_open` → `challenge_start` → `challenge_complete` → either `challenge_copy` or `challenge_native`. |
| Do incoming players pass the challenge along? | `challenge_link_open` → `challenge_start` → `challenge_complete` → `challenge_reshare`. |

The main relay measure is the last funnel's final-step users divided by its first-step users. Compare adjacent steps to distinguish players who never start, abandon play or finish without an outgoing action. If the denominator is zero, mark the rate unavailable. Use event counts separately for repeat actions such as retries. A copy and a reshare can describe one action, so adding them overcounts invitations.

Check users with `challenge_reshare_open` separately to see whether invitations from a second or later round are being opened. Keep this out of the sender funnel because the next player normally has a separate session. A self-open, a refresh or a manually edited marker can count here. GA4 can associate steps from different attempts. No invitation or person identifier is attached by the app, so these reports cannot establish exact referral chains, new users attributable to a sender, or a viral coefficient. Blocked or missing analytics can also undercount activity. Production collection and uptake remain unverified until measured.

## Custom dimensions and funnel exploration

In **Admin → Data display → Custom definitions**, register event-scoped dimensions for `planner_mode`, `optimization_mode`, `result_quality`, `result_status`, `book_count_bucket`, `example_type`, `guide_source`, and `preset_id`. For optional sharing breakdowns, register `share_source`. Keep event parameter spelling exact and allow normal processing time before using them in explorations. `page_location` is a built-in GA4 field.

An editorial funnel can use these steps:

1. `guide_cta_click`.
2. `calculator_start`.
3. Any of `calculation_success`, `invalid_input`, or `no_legal_plan`.
4. `copy_steps` or `share_link`.

Break down by `guide_source` and `preset_id` to inspect entry intent, and by planner/result categories to inspect completion. Use `session_start` or a canonical `page_view` as the first step for a wider site funnel. This repository documents manual setup and does not claim a remote dashboard was created.
