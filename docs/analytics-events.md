# Product analytics events

AnvilPilot's production-only GA4 events measure calculator use, shared builds, and anvil challenges using fixed categories. A plan, its inputs, its result steps, query parameters, and encoded URL fragments are excluded from our event payloads.

## Event catalog

| Event | When it fires |
| --- | --- |
| `guide_cta_click` | An explicit click or keyboard activation on a tracked guide calculator link, including a preset link. A middle-click is also counted. Only controlled `guide_source` and optional `preset_id` are attached, plus the sanitized page address. |
| `guide_interaction` | An interactive guide registers a selection, calculation, intermediate step or completion. The event includes only `guide_source`, `guide_action` and the canonical page address. Repeat changes can register multiple events. |
| `calculator_start` | Once per planner mode per page view, after the first meaningful draft action, homepage example load, explicit plan adoption or Calculate action on a guide-attributed draft. Page load, hydration, preview, LocalStorage restoration and share-link restoration alone do not fire it. |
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
| `card_download` | The browser is asked to download the landscape build card PNG. Actual file storage is unknown. |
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
| `challenge_poster` | A download of the score card with a scannable invitation is initiated. This is separate from sharing it or a friend opening it. |
| `challenge_native` | The native share request for a challenge resolves. |
| `challenge_reshare` | After completing an incoming challenge, the player successfully copies the next invitation or the native share request resolves. Counted once per completed round, even if both methods succeed. |
| `challenge_reshare_open` | A valid invitation generated after playing an incoming challenge is opened. This is a subset of `challenge_link_open`. The fixed `v1r` marker carries no player ID, invitation ID or chain length. |
| `leaderboard_view` | The board receives its first successful response since mounting. A refresh of the same board does not count again. |
| `leaderboard_post` | A successful score submission returns a personal entry on the board. A verified run outside the retained 100 entries does not count. No name, score or rank goes into this event. |

Rejected share requests, including reported cancellations, do not count. A copy confirms clipboard access. Manually copying selected text bypasses these events. Native sharing confirms only that the browser resolved the request. Neither confirms delivery or a recipient opening the link.

### Social sharing

`trackSocialShare()` emits `social_share_action` with exactly four application parameters. These are `share_kind`, `share_target`, `share_action` and the canonical `page_location`. The dispatcher rejects unknown values in any category. A target describes the selected control. A clipboard copy or system share cannot identify the app that ultimately receives the content.

| `share_action` | What it measures |
| --- | --- |
| `open` | The player asked to open a platform editor. The popup can be blocked and the draft can be abandoned. |
| `copy`, `copy_link`, `copy_image` | The clipboard accepted a prepared message, a link alone or an image. A failed copy or manual selection does not qualify. |
| `save_card`, `save_story` | The browser received a download request for a card or vertical story image. Completion and upload are unknown. |
| `native`, `native_image` | The system share request resolved for text and a link or for an image. A rejected or cancelled request does not qualify. |

Keep these counts separate from the earlier events. For example, one successful copy can produce both `card_copy` and `social_share_action`. Adding them inflates activity. No outgoing action proves publication, delivery or a new visitor.

### Opening a platform-specific link

Links prepared for a chosen social platform carry a short `via` marker, for example `?via=x#…`. Generic link copies and text sent to the device share sheet omit it. An image prepared for Instagram or TikTok keeps that platform’s marker in its QR code, including when handed off to the device share sheet. A successful build, challenge or enchanting table setup decode can call `trackSocialLanding()`. With exactly one recognized social platform in `via`, it emits `social_share_landing` with only `share_kind`, `share_target` and canonical `page_location`. Device actions, malformed shares, duplicate markers and unrelated query fields cannot establish a landing.

The page removes an accepted marker from the active history entry when browser permissions allow, preserving the history state, other query fields and fragment. This avoids counting a normal reload again as a marked landing. The general build and challenge open events still fire. Keep a marked landing separate from those totals because it describes the same visit. The tracker sends the allowlisted category alone for the target. It never passes the query string, a click identifier such as `fbclid`, or any of the shared contents to GA4.

## Allowed parameters

The dispatcher rebuilds parameters from this fixed allowlist. It rejects invalid required categories and discards extra runtime properties. Calculator events use the first five fields. Guide clicks use only source and optional preset. A valid guide attribution is also attached to subsequent calculator events for that draft. Existing build and challenge events keep their two parameters, `share_source` and `page_location`.

| Parameter | Values | Meaning |
| --- | --- | --- |
| `planner_mode` | `quick`, `inventory` | Active planner when the action occurred. |
| `optimization_mode` | `least_total_levels`, `preserve_future_work` | Selected objective. |
| `result_quality` | `exact_optimal`, `best_found`, `not_applicable` | Solver quality, or `not_applicable` before/for invalid input. |
| `result_status` | `not_calculated`, `success`, `invalid_input`, `no_legal_plan` | Result state at the time of the action. |
| `book_count_bucket` | `0`, `1-3`, `4-6`, `7-8`, `9+` | Coarse count of Quick books or Inventory sacrifices. |
| `example_type` | `maxed_sword`, `fortune_pickaxe`, `survival_boots` | Only on a valid `example_loaded` event. |
| `guide_source` | `prior_work`, `too_expensive`, `packed_ice`, `enchantments_reference`, `silk_touch_vs_fortune`, `pickaxe_enchantments`, `throwing_disc`, `enchanting_table`, `sword_enchantments`, `boots_enchantments`, `infinity_vs_mending`, `anvil_challenge` | Controlled editorial source. |
| `guide_action` | `select`, `calculate`, `step`, `complete` | Only for `guide_interaction`. Each guide defines the relevant steps in its own workflow. |
| `preset_id` | `maxed_sword`, `fortune_pickaxe`, `silk_touch_pickaxe`, `survival_boots`, `infinity_bow`, `mending_bow`, `channeling_trident`, `riptide_trident`, `multishot_crossbow`, `density_mace` | Optional controlled ready-made build, never an arbitrary item or enchantment value. |
| `share_source` | `calculator`, `build_link`, `challenge_link`, `challenge_hub` | Where the build or challenge interaction began. It does not identify the sender or the social platform. |
| `share_kind` | `build`, `challenge`, `table` | Content category for outgoing actions and marked arrivals. |
| `share_target` | `discord`, `whatsapp`, `reddit`, `x`, `telegram`, `facebook`, `bluesky`, `threads`, `instagram`, `tiktok`, `messenger`, `line`, `weibo`, `wechat`, `system`, `clipboard`, `download` | The chosen platform or device action. |
| `share_action` | `open`, `copy`, `copy_link`, `save_card`, `save_story`, `copy_image`, `native`, `native_image` | The outgoing interaction, as defined above. |
| `page_location` | Production origin plus one known canonical site path | Explicitly overrides GA4's current-location default. Never includes a query or fragment. Unknown paths fall back to the homepage. |

## Guide attribution and share links

`TrackedGuideLink` retains a real, accessible anchor and a usable calculator URL before hydration. Its API is `href`, `source`, optional `presetId`, children, and normal anchor attributes. It appends only the controlled `guide_source` and optional `preset_id` query fields. The existing query and `#calculator`, `#quick`, `#inventory` or `#plan=…` fragment remain usable.

The calculator accepts attribution only from a matching in-memory internal click or the matching same-origin guide referrer. Unknown identifiers, duplicate markers, and external/copied provenance are ignored. A claimed preset must match the restored plan's target and enchantment levels before it can attribute that plan. These checks provide bounded editorial attribution, not a signed proof of user origin.

The calculator strips the reserved query fields on arrival. Attribution stays in memory for the current draft and never enters LocalStorage, cookies, encoded plans or copied share links. Switching tabs keeps each draft's source separate. Editing a plan or copying it with **Edit as Inventory Plan** retains its entry source. Loading a homepage example, starting over or restoring another plan clears the replaced draft's attribution.

`#inventory` opens Inventory Plan with the existing materials intact. A guide's `#plan=` link opens directly when the destination draft is empty or identical. A different draft with materials triggers a preview, even with referrer information disabled. The calculator removes the pending fragment so reloading cannot overwrite that draft. **Keep my draft** preserves it. **Use this plan** adopts the incoming source and the player can restore the previous plan and its source before editing. Guide previews and adoptions never count as `build_link_open` or `build_remix`. The independent preview calculation does not fire a result event. A normal shared `#plan=` link without a guide marker still loads its inputs directly.

Copy Share Link keeps all unrelated query fields and the current encoded plan, including its Java ruleset, while excluding attribution markers. Unversioned legacy links restore Java 26.2. Existing links keep their supported versions and new plans default to Java 26.4.1. The Java ruleset selector keeps inputs, invalidates results, and removes a stale plan hash when the version changes.

## Dispatch and pageviews

`trackProductEvent()`, `trackGuideCtaClick()`, `trackGuideInteraction()`, `trackSharingEvent()`, `trackSocialShare()` and `trackSocialLanding()` send nothing unless the exact browser hostname is `enchantmentcalculator.com` and `window.gtag` is available. Analytics failures do not interrupt navigation, calculation, or sharing. Localhost and server rendering are suppressed. The event helpers do not queue, persist or backfill missed calls.

The production GA4 loader sets `send_page_view: false`, supplies a sanitized `page_location` default, and sends one manual `page_view` for each canonical pathname change through `usePathname`. It does not observe query or hash changes, so changing a private plan alone does not produce an application pageview. Initial referral URLs are reduced to a known canonical internal path or an external origin; query and fragment are removed. Subsequent pageviews use the previous canonical path as `page_referrer`. Each product event also overrides `page_location` explicitly.

**Confirmed remote setting during local implementation, October 21, 2026:** read-only inspection found Enhanced Measurement enabled and **Web data stream → Enhanced measurement → Page views → Page changes based on browser history events** checked for the matching measurement ID. No remote setting was changed at that stage. Private report extracts are kept locally and are not part of the public repository.

Because the application sends manual route pageviews, this history-pageview checkbox must be turned off in coordination with publication to prevent duplicate vendor-generated pageviews. The private property setting is distinct from `send_page_view: false` in source. Until that coordinated change and receipt verification, do not claim that production has no duplicate automatic pageviews.

GA4 and Microsoft Clarity load automatically on the production hostname. There is no in-site consent or Cookie settings control. Calculator DOM is masked for Clarity. The GA4 payload and page-address guarantees above describe application calls; Clarity's vendor-side URL collection/masking was not verified and remains unknown.

### Automatic outbound and download events

Google’s Enhanced Measurement documentation lists a separate `link_url` field on outbound `click` and `file_download` events. Sanitizing `page_location` does not sanitize that field. A platform editor URL can put the full invitation and message inside its own query string. Even an encoded fragment can be visible there.

On December 22, 2026, a read-only check of the public Google tag for the site's measurement ID found outbound click, download and history listeners enabled in `__ogt_auto_events`. Outbound and download event handlers included parameters. This check inspected the delivered script. It did not verify receipt by the property or change its settings.

Use a button that opens the editor with `noopener,noreferrer` during the player’s click. Keep editor URLs out of anchors, data attributes and analytics. Avoid third-party widgets or prefetching. Use local files for downloads and omit custom names from filenames. When testing the real Google tag, intercept collection traffic and external editor requests before transmission. Inspect automatic events as well as the application event for raw and encoded links, names, moves, image data and setup parameters.

**December 22, 2026 local browser check.** An isolated Chromium page loaded the public tag with the site's page context settings. It exercised a button with a stubbed editor window, a local Blob download, marker cleanup and both social event types. Intercepted collection payloads contained none of the test message, query, image or fragment markers. As a positive control, an ordinary outbound anchor containing a prefilled message produced an automatic `click` with the message marker in `link_url`. The test blocked collection and platform requests. It used a synthetic page and did not check the deployed app, Clarity or GA4 receipt.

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

`tests/unit/product-analytics.test.ts`, `tests/unit/site-analytics.test.tsx`, `tests/integration/sharing-flow.test.tsx`, `tests/integration/social-landings.test.tsx`, `tests/integration/tracked-guide-link.test.tsx`, and `tests/integration/planner-ui.test.tsx` check the queue shape and mocked events. They cover controlled fields, hostname suppression, failure and cancellation, retry deduplication, draft safety, attribution, route sanitization and legacy links. They do not send synthetic events to the real property.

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
| Do finishers save scannable cards? | `challenge_complete` → `challenge_poster`. Measure downloads independently of successful copies or shares. |
| Do finishers opt into public ranking? | `challenge_complete` → `leaderboard_post`. Check `leaderboard_view` separately since it can occur before a run or after completion. |
| Do incoming players pass the challenge along? | `challenge_link_open` → `challenge_start` → `challenge_complete` → `challenge_reshare`. |

The main relay measure is the last funnel's final-step users divided by its first-step users. Compare adjacent steps to distinguish players who never start, abandon play or finish without an outgoing action. If the denominator is zero, mark the rate unavailable. Use event counts separately for repeat actions such as retries. A copy and a reshare can describe one action, so adding them overcounts invitations.

Check users with `challenge_reshare_open` separately to see whether invitations from a second or later round are being opened. Keep this out of the sender funnel because the next player normally has a separate session. A self-open, a refresh or a manually edited marker can count here. GA4 can associate steps from different attempts. No invitation or person identifier is attached by the app, so these reports cannot establish exact referral chains, new users attributable to a sender, or a viral coefficient. Blocked or missing analytics can also undercount activity. Production collection and uptake remain unverified until measured.

Compare `social_share_action` with `social_share_landing` by content category and selected platform over complete reporting days. Keep separate counts for general `build_link_open`, `challenge_link_open` and `challenge_reshare_open` events. A decoded link gives stronger evidence of use than an outgoing click. A marked link can be edited, forwarded elsewhere or reopened by its creator, and a platform can strip its marker. A landing therefore identifies the label on the opened link. It cannot establish the actual referring platform, publication, delivery or a unique visitor. Report marked opens separately from outgoing user funnels.

## Pre-release observations from December 22, 2026

GA4 from November 24 through December 21 showed five challenge completions by one user and one invitation copy. The visible report contained no challenge opens from invitations or later-round invitations. A missing row is inconclusive with this sample. Guide calls to action recorded 15 clicks by 12 users, all on the pickaxe page. Tracking changed on December 12, so this period is context only.

Search Console for November 23 through December 20 showed 5,975 impressions and 26 clicks overall. The pickaxe page received 1,759 impressions and four clicks. Silk Touch vs Fortune received 1,470 impressions without a click. The throwing disc URL was unknown at inspection time.

For the next comparison, start with the first full reporting day after release. Record the number of distinct challenge openers, finishers, leaderboard posters, invitation openers and later-round invitation openers. Check incoming completion and reshare rates separately from the total number of plays. Compare search clicks, impressions and position by page and device over complete 28-day periods. Verify index coverage independently of sitemap inclusion.

## Custom dimensions and funnel exploration

In **Admin → Data display → Custom definitions**, register event-scoped dimensions for `planner_mode`, `optimization_mode`, `result_quality`, `result_status`, `book_count_bucket`, `example_type`, `guide_source`, `guide_action` and `preset_id`. For sharing breakdowns, register `share_source`, `share_kind`, `share_target` and `share_action`. Keep event parameter spelling exact and allow normal processing time before using them in explorations. `page_location` is a built-in GA4 field.

An editorial funnel can use these steps:

1. `guide_cta_click`.
2. `calculator_start`.
3. Any of `calculation_success`, `invalid_input`, or `no_legal_plan`.
4. `copy_steps` or `share_link`.

Break down by `guide_source` and `preset_id` to inspect entry intent, and by planner/result categories to inspect completion. Use `session_start` or a canonical `page_view` as the first step for a wider site funnel. On interactive guides, compare users who register a `guide_interaction` with visitors to that page. A player can finish a recipe or compare two builds without visiting the calculator. Count those outcomes separately from calculator use. This repository documents manual setup and does not claim a remote dashboard was created.
