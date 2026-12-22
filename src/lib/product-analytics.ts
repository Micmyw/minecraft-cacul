import type { PlanStateV1, SolveResult } from "@/domain/enchanting/types";
import type { LoadoutPresetId } from "@/content/loadout-presets";
import type { SocialTarget } from "@/features/sharing/social-targets";

const sharingEvents = [
  "card_open", "card_download", "card_copy", "card_native",
  "help_copy", "build_link_open", "build_remix",
  "challenge_open", "challenge_start", "challenge_complete", "challenge_retry",
  "challenge_copy", "challenge_native", "challenge_link_open", "challenge_reshare", "challenge_reshare_open",
  "leaderboard_view", "leaderboard_post", "challenge_poster",
] as const;
const sharingSources = ["calculator", "build_link", "challenge_link", "challenge_hub"] as const;
export type SharingEventName = typeof sharingEvents[number];
export type SharingSource = typeof sharingSources[number];

// Keep this independent of platform URLs and labels in the sharing UI.
const socialKinds = ["build", "challenge", "table"] as const;
const socialPlatforms: readonly SocialTarget[] = [
  "discord", "whatsapp", "reddit", "x", "telegram", "facebook", "bluesky",
  "threads", "instagram", "tiktok", "messenger", "line", "weibo", "wechat",
];
const socialTargets = [...socialPlatforms, "system", "clipboard", "download"] as const;
const socialActions = [
  "open", "copy", "copy_link", "save_card", "save_story", "copy_image", "native", "native_image",
] as const;
type SocialShareParams = {
  share_kind: typeof socialKinds[number];
  share_target: typeof socialTargets[number];
  share_action: typeof socialActions[number];
};

export type ProductAnalyticsEventName =
  | "calculator_start"
  | "calculation_success"
  | "invalid_input"
  | "no_legal_plan"
  | "copy_steps"
  | "share_link"
  | "planner_mode_change"
  | "example_loaded"
  | "guide_cta_click"
  | "guide_interaction"
  | "social_share_action"
  | "social_share_landing"
  | SharingEventName;

export type GuideSource =
  | "prior_work"
  | "too_expensive"
  | "packed_ice"
  | "enchantments_reference"
  | "silk_touch_vs_fortune"
  | "pickaxe_enchantments"
  | "enchanting_table"
  | "sword_enchantments"
  | "boots_enchantments"
  | "infinity_vs_mending"
  | "anvil_challenge"
  | "throwing_disc";

const guideActions = ["select", "calculate", "step", "complete"] as const;
export type GuideAction = typeof guideActions[number];

export type GuideAttribution = Readonly<{
  guide_source: GuideSource;
  preset_id?: LoadoutPresetId;
}>;

export type AnalyticsPlannerMode = "quick" | "inventory";

export type AnalyticsOptimizationMode =
  | "least_total_levels"
  | "preserve_future_work";

export type AnalyticsResultQuality =
  | "exact_optimal"
  | "best_found"
  | "not_applicable";

export type AnalyticsResultStatus =
  | "not_calculated"
  | "success"
  | "invalid_input"
  | "no_legal_plan";

export type BookCountBucket = "0" | "1-3" | "4-6" | "7-8" | "9+";

export type ExampleType =
  | "maxed_sword"
  | "fortune_pickaxe"
  | "survival_boots";

export type ProductAnalyticsParams = {
  planner_mode: AnalyticsPlannerMode;
  optimization_mode: AnalyticsOptimizationMode;
  result_quality: AnalyticsResultQuality;
  result_status: AnalyticsResultStatus;
  book_count_bucket: BookCountBucket;
  example_type?: ExampleType;
  guide_source?: GuideSource;
  preset_id?: LoadoutPresetId;
};

type ProductAnalyticsWindow = Window & {
  gtag?: (...args: unknown[]) => void;
};

const productionHostname = "enchantmentcalculator.com";
const productionOrigin = `https://${productionHostname}`;
const guidePaths: Record<GuideSource, string> = {
  prior_work: "/minecraft-prior-work-penalty",
  too_expensive: "/minecraft-anvil-too-expensive",
  packed_ice: "/minecraft-packed-ice-bricks",
  enchantments_reference: "/minecraft-enchantments",
  silk_touch_vs_fortune: "/minecraft-silk-touch-vs-fortune",
  pickaxe_enchantments: "/minecraft-pickaxe-enchantments",
  enchanting_table: "/minecraft-enchanting-table-calculator",
  sword_enchantments: "/minecraft-sword-enchantments",
  boots_enchantments: "/minecraft-boots-enchantments",
  infinity_vs_mending: "/minecraft-infinity-vs-mending",
  anvil_challenge: "/minecraft-anvil-challenge",
  throwing_disc: "/minecraft-throwing-disc",
};
const analyticsPaths = new Set([
  "/", "/about", "/privacy", "/terms", "/disclaimer", "/licenses",
  ...Object.values(guidePaths),
]);
export const analyticsPresetIds: readonly LoadoutPresetId[] = Object.freeze([
  "maxed_sword", "fortune_pickaxe", "silk_touch_pickaxe", "survival_boots",
  "infinity_bow", "mending_bow", "channeling_trident", "riptide_trident",
  "multishot_crossbow", "density_mace",
]);
const presetIds = new Set<string>(analyticsPresetIds);
const exampleTypes = new Set<ExampleType>([
  "maxed_sword",
  "fortune_pickaxe",
  "survival_boots",
]);

let pendingGuideClick: GuideAttribution | undefined;

export function controlledGuideAttribution(
  source: unknown,
  presetId?: unknown,
): GuideAttribution | undefined {
  if (typeof source !== "string" || !Object.hasOwn(guidePaths, source)) return;
  if (presetId !== undefined && (typeof presetId !== "string" || !presetIds.has(presetId))) return;
  return {
    guide_source: source as GuideSource,
    ...(presetId === undefined ? {} : { preset_id: presetId as LoadoutPresetId }),
  };
}

/** Never pass the browser's query or private plan fragment to GA4. */
export function analyticsPageLocation(pathname?: string): string {
  const path = pathname ?? (typeof window === "undefined" ? "/" : window.location.pathname);
  return `${productionOrigin}${analyticsPaths.has(path) ? path : "/"}`;
}

export function analyticsPageReferrer(referrer: string): string {
  try {
    const url = new URL(referrer);
    if (url.protocol !== "https:" && url.protocol !== "http:") return "";
    return url.origin === productionOrigin ? analyticsPageLocation(url.pathname) : url.origin;
  } catch {
    return "";
  }
}

export function guideLinkHref(href: string, source: GuideSource, presetId?: LoadoutPresetId): string {
  const attribution = controlledGuideAttribution(source, presetId);
  if (!attribution) return href;
  try {
    const url = new URL(href, productionOrigin);
    if (url.origin !== productionOrigin || url.pathname !== "/") return href;
    const search = withoutGuideAttribution(url.search);
    url.search = `${search}${search ? "&" : "?"}guide_source=${attribution.guide_source}${attribution.preset_id ? `&preset_id=${attribution.preset_id}` : ""}`;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return href;
  }
}

export function rememberGuideClick(source: GuideSource, presetId?: LoadoutPresetId): void {
  pendingGuideClick = controlledGuideAttribution(source, presetId);
}

/** One navigation only; no cookie, browser storage, event queue, or backfill. */
export function consumeGuideAttribution(
  search: string,
  referrer: string,
): GuideAttribution | undefined {
  const pending = pendingGuideClick;
  pendingGuideClick = undefined;
  const query = new URLSearchParams(search);
  if (query.getAll("guide_source").length !== 1 || query.getAll("preset_id").length > 1) return;
  const attribution = controlledGuideAttribution(
    query.get("guide_source"), query.has("preset_id") ? query.get("preset_id") : undefined,
  );
  if (!attribution) return;
  if (pending?.guide_source === attribution.guide_source && pending.preset_id === attribution.preset_id) {
    return attribution;
  }
  try {
    const referringUrl = new URL(referrer);
    if (referringUrl.origin === productionOrigin && referringUrl.pathname === guidePaths[attribution.guide_source]) {
      return attribution;
    }
  } catch { /* Empty or external share referrers do not establish guide provenance. */ }
}

export function withoutGuideAttribution(search: string): string {
  return withoutQueryKeys(search, ["guide_source", "preset_id"]);
}

// Filtering the original entries avoids rewriting unrelated encoded values.
function withoutQueryKeys(search: string, keys: readonly string[]): string {
  const remaining = search.replace(/^\?/, "").split("&").filter((entry) => {
    const key = new URLSearchParams(entry).keys().next().value;
    return !key || !keys.includes(key);
  }).join("&");
  return remaining ? `?${remaining}` : "";
}

export type ProductResultEventName = Extract<
  ProductAnalyticsEventName,
  "calculation_success" | "invalid_input" | "no_legal_plan"
>;

export function bucketBookCount(count: number): BookCountBucket {
  if (count < 1) return "0";
  if (count <= 3) return "1-3";
  if (count <= 6) return "4-6";
  if (count <= 8) return "7-8";
  return "9+";
}

export function createProductAnalyticsParams(
  state: PlanStateV1,
  result: SolveResult | null = null,
  attribution?: GuideAttribution,
): ProductAnalyticsParams {
  const resultQuality: AnalyticsResultQuality =
    result?.status === "success" || result?.status === "no-legal-plan"
      ? result.quality === "exact-optimal"
        ? "exact_optimal"
        : "best_found"
      : "not_applicable";
  const resultStatus: AnalyticsResultStatus =
    result === null
      ? "not_calculated"
      : result.status === "invalid-input"
        ? "invalid_input"
        : result.status === "no-legal-plan"
          ? "no_legal_plan"
          : "success";

  return {
    planner_mode: state.plannerMode,
    optimization_mode:
      state.optimizeMode === "least-total-levels"
        ? "least_total_levels"
        : "preserve_future_work",
    result_quality: resultQuality,
    result_status: resultStatus,
    book_count_bucket: bucketBookCount(
      state.plannerMode === "quick"
        ? state.enchantments.length
        : state.sacrifices.length,
    ),
    ...controlledGuideAttribution(attribution?.guide_source, attribution?.preset_id),
  };
}

export function productResultEventName(result: SolveResult): ProductResultEventName {
  if (result.status === "success") return "calculation_success";
  if (result.status === "no-legal-plan") return "no_legal_plan";
  return "invalid_input";
}

export function isMeaningfulDraftAction(
  previous: PlanStateV1,
  next: PlanStateV1,
): boolean {
  if (previous.plannerMode !== next.plannerMode) return false;
  if (previous.plannerMode === "quick" && next.plannerMode === "quick") {
    return (
      (previous.targetItemId !== next.targetItemId && next.targetItemId !== "") ||
      next.enchantments.length > previous.enchantments.length
    );
  }
  if (previous.plannerMode !== "inventory" || next.plannerMode !== "inventory") {
    return false;
  }
  if (
    (previous.target.itemId !== next.target.itemId && next.target.itemId !== null) ||
    previous.target.priorWork !== next.target.priorWork ||
    next.sacrifices.length > previous.sacrifices.length
  ) {
    return true;
  }

  const previousEnchantments = [previous.target, ...previous.sacrifices].reduce(
    (count, ingredient) => count + ingredient.enchantments.length,
    0,
  );
  const nextEnchantments = [next.target, ...next.sacrifices].reduce(
    (count, ingredient) => count + ingredient.enchantments.length,
    0,
  );
  if (nextEnchantments > previousEnchantments) return true;

  const previousPriorWork = new Map(
    previous.sacrifices.map((ingredient) => [ingredient.id, ingredient.priorWork]),
  );
  return next.sacrifices.some(
    (ingredient) => previousPriorWork.get(ingredient.id) !== ingredient.priorWork,
  );
}

export function trackProductEvent(
  name: Exclude<ProductAnalyticsEventName,
    "guide_cta_click" | "guide_interaction" | "social_share_action" | "social_share_landing" | SharingEventName>,
  params: ProductAnalyticsParams,
): boolean {
  if (
    !["calculator_start", "calculation_success", "invalid_input", "no_legal_plan", "copy_steps", "share_link", "planner_mode_change", "example_loaded"].includes(name) ||
    !["quick", "inventory"].includes(params.planner_mode) ||
    !["least_total_levels", "preserve_future_work"].includes(params.optimization_mode) ||
    !["exact_optimal", "best_found", "not_applicable"].includes(params.result_quality) ||
    !["not_calculated", "success", "invalid_input", "no_legal_plan"].includes(params.result_status) ||
    !["0", "1-3", "4-6", "7-8", "9+"].includes(params.book_count_bucket)
  ) return false;
  const controlledParams: ProductAnalyticsParams = {
    planner_mode: params.planner_mode,
    optimization_mode: params.optimization_mode,
    result_quality: params.result_quality,
    result_status: params.result_status,
    book_count_bucket: params.book_count_bucket,
    ...controlledGuideAttribution(params.guide_source, params.preset_id),
  };
  if (name === "example_loaded" && params.example_type && exampleTypes.has(params.example_type)) {
    controlledParams.example_type = params.example_type;
  }

  return dispatchProductEvent(name, controlledParams);
}

export function trackGuideCtaClick(source: GuideSource, presetId?: LoadoutPresetId): boolean {
  const attribution = controlledGuideAttribution(source, presetId);
  return attribution ? dispatchProductEvent("guide_cta_click", attribution) : false;
}

/** Only record the type of interaction, never a player's choice or input. */
export function trackGuideInteraction(source: GuideSource, action: GuideAction): boolean {
  const attribution = controlledGuideAttribution(source);
  if (!attribution || !guideActions.includes(action)) return false;
  return dispatchProductEvent("guide_interaction", {
    guide_source: attribution.guide_source,
    guide_action: action,
  });
}

/** Keep shared builds, custom names, scores and move sequences out of analytics. */
export function trackSharingEvent(name: SharingEventName, source: SharingSource): boolean {
  if (!sharingEvents.includes(name) || !sharingSources.includes(source)) return false;
  return dispatchProductEvent(name, { share_source: source });
}

/** A share action cannot confirm publication, delivery or recipient engagement. */
export function trackSocialShare(
  kind: SocialShareParams["share_kind"],
  target: SocialShareParams["share_target"],
  action: SocialShareParams["share_action"],
): boolean {
  if (!socialKinds.includes(kind) || !socialTargets.includes(target) || !socialActions.includes(action)) return false;
  return dispatchProductEvent("social_share_action", {
    share_kind: kind,
    share_target: target,
    share_action: action,
  });
}

// A shared setup can restore before SiteAnalytics mounts. Hold only the
// validated labels and canonical page in memory until the first page view.
type SocialLanding = { share_kind: SocialShareParams["share_kind"]; share_target: SocialTarget };
let pendingLanding: { page: string; params: SocialLanding } | undefined;

export function flushSocialLanding(page: string): void {
  const pending = pendingLanding;
  pendingLanding = undefined;
  if (pending?.page === page && page === analyticsPageLocation()) {
    dispatchProductEvent("social_share_landing", pending.params);
  }
}

/** Call after decoding a valid shared build, invitation or table setup. The
 * marker describes the link when generated, not the visitor's actual origin. */
export function trackSocialLanding(kind: SocialShareParams["share_kind"]): boolean {
  if (typeof window === "undefined" || !socialKinds.includes(kind)) return false;
  const { pathname, search, hash } = window.location;
  const markers = new URLSearchParams(search).getAll("via");
  if (markers.length !== 1) return false;
  const target = socialPlatforms.find(platform => platform === markers[0]);
  if (!target) return false;
  try {
    const clean = withoutQueryKeys(search, ["via"]);
    window.history.replaceState(window.history.state, "", pathname + clean + hash);
  } catch { /* Restricted history access must not block a shared plan. */ }
  const params = { share_kind: kind, share_target: target };
  if (window.location.hostname === productionHostname && typeof (window as ProductAnalyticsWindow).gtag !== "function") {
    pendingLanding = { page: analyticsPageLocation(), params };
    return false;
  }
  return dispatchProductEvent("social_share_landing", params);
}

function dispatchProductEvent(
  name: ProductAnalyticsEventName,
  params: ProductAnalyticsParams | GuideAttribution | { guide_source: GuideSource; guide_action: GuideAction }
    | { share_source: SharingSource } | SocialShareParams
    | SocialLanding,
): boolean {
  if (typeof window === "undefined" || window.location.hostname !== productionHostname) return false;
  const analyticsWindow = window as ProductAnalyticsWindow;
  if (typeof analyticsWindow.gtag !== "function") return false;
  try {
    analyticsWindow.gtag("event", name, { ...params, page_location: analyticsPageLocation() });
    return true;
  } catch {
    return false;
  }
}
