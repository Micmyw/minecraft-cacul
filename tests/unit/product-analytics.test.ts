import { afterEach, describe, expect, it, vi } from "vitest";
import {
  bucketBookCount,
  analyticsPageLocation,
  analyticsPageReferrer,
  analyticsPresetIds,
  consumeGuideAttribution,
  controlledGuideAttribution,
  guideLinkHref,
  rememberGuideClick,
  trackGuideCtaClick,
  trackGuideInteraction,
  trackProductEvent,
  trackSharingEvent,
  trackSocialLanding,
  trackSocialShare,
  withoutGuideAttribution,
  type GuideSource,
  type GuideAction,
  type ProductAnalyticsParams,
  type SharingEventName,
  type SharingSource,
} from "@/lib/product-analytics";
import { loadoutPresets } from "@/content/loadout-presets";

const allowedParams: ProductAnalyticsParams = {
  planner_mode: "quick",
  optimization_mode: "least_total_levels",
  result_quality: "exact_optimal",
  result_status: "success",
  book_count_bucket: "4-6",
};

function stubAnalyticsWindow(options: {
  hostname?: string;
  gtag?: ReturnType<typeof vi.fn> | undefined;
  readStorage?: () => string | null;
} = {}) {
  const {
    hostname = "enchantmentcalculator.com",
    readStorage,
  } = options;
  const gtag = Object.hasOwn(options, "gtag") ? options.gtag : vi.fn();
  const getItem = vi.fn(readStorage ?? (() => null));
  vi.stubGlobal("window", {
    location: { hostname, pathname: "/", search: "?private=do-not-send", hash: "#plan=private-input" },
    localStorage: { getItem },
    gtag,
  });
  return { getItem, gtag };
}

afterEach(() => {
  consumeGuideAttribution("", "");
  vi.unstubAllGlobals();
});

describe("product analytics privacy boundary", () => {
  it("dispatches on production without reading consent from LocalStorage", () => {
    const { getItem, gtag } = stubAnalyticsWindow({
      readStorage: () => {
        throw new DOMException("Blocked", "SecurityError");
      },
    });
    expect(trackProductEvent("calculation_success", allowedParams)).toBe(true);
    expect(getItem).not.toHaveBeenCalled();
    expect(gtag).toHaveBeenCalledOnce();
  });

  it("does not dispatch on localhost or when gtag is unavailable", () => {
    const local = stubAnalyticsWindow({ hostname: "localhost" });
    expect(trackProductEvent("calculator_start", allowedParams)).toBe(false);
    expect(local.gtag).not.toHaveBeenCalled();

    stubAnalyticsWindow({ gtag: undefined });
    expect(trackProductEvent("calculator_start", allowedParams)).toBe(false);
  });

  it("sends one event with only the controlled parameter properties", () => {
    const { gtag } = stubAnalyticsWindow();
    const unsafeInput = {
      ...allowedParams,
      example_type: "maxed_sword",
      page_location: "https://enchantmentcalculator.com/?private=text#plan=secret",
      plan: { targetItemId: "sword" },
      user_input: "private text",
    } as ProductAnalyticsParams;

    expect(trackProductEvent("example_loaded", unsafeInput)).toBe(true);
    expect(gtag).toHaveBeenCalledTimes(1);
    expect(gtag).toHaveBeenCalledWith("event", "example_loaded", {
      planner_mode: "quick",
      optimization_mode: "least_total_levels",
      result_quality: "exact_optimal",
      result_status: "success",
      book_count_bucket: "4-6",
      example_type: "maxed_sword",
      page_location: "https://enchantmentcalculator.com/",
    });
  });

  it("rejects uncontrolled categorical values and discards invalid attribution", () => {
    const { gtag } = stubAnalyticsWindow();
    expect(trackProductEvent("calculation_success", {
      ...allowedParams, planner_mode: "private input",
    } as unknown as ProductAnalyticsParams)).toBe(false);
    expect(gtag).not.toHaveBeenCalled();
    expect(trackProductEvent("calculation_success", {
      ...allowedParams, guide_source: "private source", preset_id: "private preset",
    } as unknown as ProductAnalyticsParams)).toBe(true);
    expect(gtag).toHaveBeenCalledWith("event", "calculation_success", {
      ...allowedParams, page_location: "https://enchantmentcalculator.com/",
    });
  });

  it("does not let analytics failure interrupt a calculator action", () => {
    stubAnalyticsWindow({ gtag: vi.fn(() => { throw new Error("Blocked"); }) });
    expect(trackProductEvent("calculation_success", allowedParams)).toBe(false);
  });

  it("returns false without throwing when window is unavailable", () => {
    vi.stubGlobal("window", undefined);
    expect(() => trackProductEvent("calculator_start", allowedParams)).not.toThrow();
    expect(trackProductEvent("calculator_start", allowedParams)).toBe(false);
  });
});

describe("sharing analytics privacy boundary", () => {
  it.each<[SharingEventName, SharingSource]>([
    ["card_open", "calculator"],
    ["card_download", "calculator"],
    ["card_copy", "calculator"],
    ["card_native", "calculator"],
    ["help_copy", "calculator"],
    ["build_link_open", "build_link"],
    ["build_remix", "build_link"],
    ["challenge_open", "build_link"],
    ["challenge_start", "calculator"],
    ["challenge_complete", "challenge_link"],
    ["challenge_retry", "challenge_link"],
    ["challenge_copy", "calculator"],
    ["challenge_native", "challenge_link"],
    ["challenge_link_open", "challenge_link"],
    ["challenge_reshare", "challenge_link"],
    ["challenge_reshare_open", "challenge_link"],
    ["leaderboard_view", "challenge_hub"],
    ["leaderboard_post", "challenge_hub"],
    ["challenge_poster", "challenge_hub"],
  ])("limits %s to the entry source and canonical page", (event, source) => {
    const { gtag, getItem } = stubAnalyticsWindow();
    window.location.hash = source === "challenge_link" ? "#relay=private-moves" : "#build=secret";
    expect(trackSharingEvent(event, source)).toBe(true);
    expect(gtag).toHaveBeenCalledExactlyOnceWith("event", event, {
      share_source: source,
      page_location: "https://enchantmentcalculator.com/",
    });
    expect(getItem).not.toHaveBeenCalled();
  });

  it("rejects runtime payloads, including events reserved for other dispatchers", () => {
    const { gtag } = stubAnalyticsWindow();
    for (const name of ["#relay=private", "share_link", "guide_cta_click", "guide_interaction", "social_share_action", "social_share_landing", "toString", null]) {
      expect(trackSharingEvent(name as SharingEventName, "calculator")).toBe(false);
    }
    for (const source of ["#build=private", "constructor", { name: "secret", score: 23 }, undefined]) {
      expect(trackSharingEvent("card_copy", source as SharingSource)).toBe(false);
    }
    expect(gtag).not.toHaveBeenCalled();
  });

  it("uses the same production, missing gtag and failure guards as calculator events", () => {
    vi.stubGlobal("window", undefined);
    expect(trackSharingEvent("card_open", "calculator")).toBe(false);
    for (const hostname of ["localhost", "enchantmentcalculator.com.invalid"]) {
      const { gtag } = stubAnalyticsWindow({ hostname });
      expect(trackSharingEvent("challenge_start", "calculator")).toBe(false);
      expect(gtag).not.toHaveBeenCalled();
    }
    stubAnalyticsWindow({ gtag: undefined });
    expect(trackSharingEvent("build_link_open", "build_link")).toBe(false);
    stubAnalyticsWindow({ gtag: vi.fn(() => { throw new Error("Blocked"); }) });
    expect(trackSharingEvent("challenge_copy", "calculator")).toBe(false);
    const ready = stubAnalyticsWindow();
    expect(ready.gtag).not.toHaveBeenCalled();
  });
});

describe("social share actions", () => {
  it.each<Parameters<typeof trackSocialShare>>([
    ["build", "discord", "copy"],
    ["challenge", "whatsapp", "open"],
    ["table", "reddit", "open"],
    ["build", "x", "open"],
    ["challenge", "telegram", "open"],
    ["table", "facebook", "open"],
    ["build", "bluesky", "open"],
    ["challenge", "threads", "open"],
    ["build", "instagram", "save_story"],
    ["challenge", "tiktok", "save_story"],
    ["table", "messenger", "copy_link"],
    ["build", "line", "open"],
    ["challenge", "weibo", "open"],
    ["table", "wechat", "copy"],
    ["build", "system", "native_image"],
    ["challenge", "system", "native"],
    ["build", "clipboard", "copy_image"],
    ["challenge", "clipboard", "copy_link"],
    ["table", "download", "save_card"],
  ])("limits %s / %s / %s to categories and a canonical path", (kind, target, action) => {
    const { gtag, getItem } = stubAnalyticsWindow();
    const path = kind === "table" ? "/minecraft-enchanting-table-calculator"
      : kind === "challenge" ? "/minecraft-anvil-challenge" : "/";
    window.location.pathname = path;
    window.location.hash = kind === "challenge" ? "#relay=private-moves" : "#build=SecretMine";
    expect(trackSocialShare(kind, target, action)).toBe(true);
    expect(gtag).toHaveBeenCalledExactlyOnceWith("event", "social_share_action", {
      share_kind: kind, share_target: target, share_action: action,
      page_location: "https://enchantmentcalculator.com" + path,
    });
    expect(getItem).not.toHaveBeenCalled();
  });

  it("rejects unrecognized values in every position without string coercion or fallback events", () => {
    const { gtag } = stubAnalyticsWindow();
    type Args = Parameters<typeof trackSocialShare>;
    for (const value of [
      undefined, null, "", 42, "constructor", "X", "sent", "private?text=SecretMine#build=secret",
      ["x"], { share_target: "x", link_url: "#relay=secret" }, { toString: () => "x" },
    ]) {
      expect(trackSocialShare(value as Args[0], "x", "open")).toBe(false);
      expect(trackSocialShare("build", value as Args[1], "open")).toBe(false);
      expect(trackSocialShare("build", "x", value as Args[2])).toBe(false);
    }
    expect(trackProductEvent("social_share_action" as Parameters<typeof trackProductEvent>[0], allowedParams)).toBe(false);
    expect(gtag).not.toHaveBeenCalled();
  });

  it("keeps sharing available without analytics and never queues failed actions", () => {
    const send = () => trackSocialShare("challenge", "system", "native");
    vi.stubGlobal("window", undefined);
    expect(send()).toBe(false);
    for (const hostname of ["localhost", "enchantmentcalculator.com.invalid"]) {
      const { gtag } = stubAnalyticsWindow({ hostname });
      expect(send()).toBe(false);
      expect(gtag).not.toHaveBeenCalled();
    }
    stubAnalyticsWindow({ gtag: undefined });
    expect(send()).toBe(false);
    stubAnalyticsWindow({ gtag: vi.fn(() => { throw new Error("Blocked"); }) });
    expect(send()).toBe(false);
    const ready = stubAnalyticsWindow();
    expect(ready.gtag).not.toHaveBeenCalled();
  });
});

describe("social share landings", () => {
  it.each([
    "discord", "whatsapp", "reddit", "x", "telegram", "facebook", "bluesky",
    "threads", "instagram", "tiktok", "messenger", "line", "weibo", "wechat",
  ])("records only the %s marker and consumes it without rewriting the rest of the setup", target => {
    const { getItem, gtag } = stubAnalyticsWindow();
    const pathname = "/minecraft-enchanting-table-calculator";
    const hash = "#item=pickaxe&material=diamond&shelves=15&slot=3";
    Object.assign(window.location, {
      pathname, hash, search: `?keep=a%20b&via=${target}&fbclid=secret%2Bvalue`,
    });
    const state = { draft: "private" };
    const replaceState = vi.fn();
    Object.assign(window, { history: { state, replaceState } });
    expect(trackSocialLanding("table")).toBe(true);
    expect(replaceState).toHaveBeenCalledExactlyOnceWith(state, "", pathname + "?keep=a%20b&fbclid=secret%2Bvalue" + hash);
    expect(gtag).toHaveBeenCalledExactlyOnceWith("event", "social_share_landing", {
      share_kind: "table", share_target: target, page_location: "https://enchantmentcalculator.com" + pathname,
    });
    expect(getItem).not.toHaveBeenCalled();
  });

  it.each([
    "", "?fbclid=secret", "?via", "?via=", "?via=system", "?via=clipboard", "?via=download",
    "?via=constructor", "?via=X", "?via=x+private", "?via=x&via=x", "?via=discord&%76ia=x",
    "?via=%23relay%3Dsecret", "?source=x&guide_source=pickaxe_enchantments",
  ])("ignores missing, conflicting or non-platform markers in %s", search => {
    const { gtag } = stubAnalyticsWindow();
    window.location.search = search;
    const replaceState = vi.fn();
    Object.assign(window, { history: { replaceState } });
    expect(trackSocialLanding("challenge")).toBe(false);
    expect(replaceState).not.toHaveBeenCalled();
    expect(gtag).not.toHaveBeenCalled();
  });

  it("rejects other event types and isolates history and analytics failures", () => {
    vi.stubGlobal("window", undefined);
    expect(trackSocialLanding("build")).toBe(false);
    const { gtag } = stubAnalyticsWindow();
    window.location.search = "?via=x";
    expect(trackSocialLanding("secret" as "build")).toBe(false);
    expect(trackProductEvent("social_share_landing" as Parameters<typeof trackProductEvent>[0], allowedParams)).toBe(false);
    expect(gtag).not.toHaveBeenCalled();
    Object.assign(window, { history: { replaceState() { throw new DOMException("Denied", "SecurityError"); } } });
    expect(trackSocialLanding("build")).toBe(true);
    expect(gtag).toHaveBeenCalledTimes(1);
    for (const options of [{ hostname: "localhost" }, { gtag: undefined }]) {
      const blocked = stubAnalyticsWindow(options);
      window.location.search = "?via=x";
      expect(trackSocialLanding("build")).toBe(false);
      if (blocked.gtag) expect(blocked.gtag).not.toHaveBeenCalled();
    }
  });
});

describe("controlled guide attribution", () => {
  it("covers exactly all ten editorial presets", () => {
    expect([...analyticsPresetIds].sort()).toEqual(loadoutPresets.map(({ id }) => id).sort());
  });

  it.each<GuideSource>([
    "prior_work", "too_expensive", "packed_ice", "enchantments_reference",
    "silk_touch_vs_fortune", "pickaxe_enchantments", "throwing_disc",
    "enchanting_table", "sword_enchantments", "boots_enchantments", "infinity_vs_mending", "anvil_challenge",
  ])("dispatches only the source and optional preset for %s", (source) => {
    const { gtag } = stubAnalyticsWindow();
    expect(trackGuideCtaClick(source, "silk_touch_pickaxe")).toBe(true);
    expect(gtag).toHaveBeenCalledWith("event", "guide_cta_click", {
      guide_source: source, preset_id: "silk_touch_pickaxe",
      page_location: "https://enchantmentcalculator.com/",
    });
  });

  it.each<[GuideSource, string]>([
    ["enchanting_table", "/minecraft-enchanting-table-calculator"],
    ["sword_enchantments", "/minecraft-sword-enchantments"],
    ["boots_enchantments", "/minecraft-boots-enchantments"],
    ["infinity_vs_mending", "/minecraft-infinity-vs-mending"],
    ["anvil_challenge", "/minecraft-anvil-challenge"],
  ])("sanitizes %s interactions and recognizes the corresponding referrer", (source, pathname) => {
    const { gtag, getItem } = stubAnalyticsWindow();
    window.location.pathname = pathname;
    const page = "https://enchantmentcalculator.com" + pathname;
    const query = new URL(guideLinkHref("/#inventory", source), page).search;
    expect(consumeGuideAttribution(query, page + "?secret=private#draft")).toEqual({ guide_source: source });
    const actions = ["select", "calculate", "step", "complete"] as const;
    actions.forEach(action => expect(trackGuideInteraction(source, action)).toBe(true));
    expect(gtag?.mock.calls).toEqual(actions.map(action => [
      "event", "guide_interaction", { guide_source: source, guide_action: action, page_location: page },
    ]));
    expect(getItem).not.toHaveBeenCalled();
  });

  it("discards unrecognized interactions and does not report private input as a source", () => {
    const { gtag } = stubAnalyticsWindow();
    for (const unsafe of ["secret", "constructor", null, { guide_source: "private" }]) {
      expect(trackGuideInteraction("enchanting_table", unsafe as GuideAction)).toBe(false);
      expect(trackGuideInteraction(unsafe as GuideSource, "select")).toBe(false);
    }
    expect(gtag).not.toHaveBeenCalled();
  });

  it("rejects unknown sources, presets, duplicate markers, and external copied provenance", () => {
    expect(controlledGuideAttribution("user text", "silk_touch_pickaxe")).toBeUndefined();
    expect(controlledGuideAttribution("packed_ice", "private inventory")).toBeUndefined();
    expect(consumeGuideAttribution("?guide_source=packed_ice&preset_id=silk_touch_pickaxe", "https://external.example/share")).toBeUndefined();
    expect(consumeGuideAttribution("?guide_source=packed_ice&guide_source=prior_work", "https://enchantmentcalculator.com/minecraft-packed-ice-bricks")).toBeUndefined();
    expect(consumeGuideAttribution("?guide_source=packed_ice", "https://enchantmentcalculator.com.evil.test/minecraft-packed-ice-bricks")).toBeUndefined();
  });

  it("uses a matching internal guide referrer or a single in-memory click", () => {
    const search = "?guide_source=packed_ice&preset_id=silk_touch_pickaxe";
    const attribution = { guide_source: "packed_ice", preset_id: "silk_touch_pickaxe" };
    expect(consumeGuideAttribution(search, "https://enchantmentcalculator.com/minecraft-packed-ice-bricks?ignored=private")).toEqual(attribution);
    rememberGuideClick("packed_ice", "silk_touch_pickaxe");
    expect(consumeGuideAttribution(search, "")).toEqual(attribution);
    expect(consumeGuideAttribution(search, "")).toBeUndefined();
  });

  it("preserves real calculator anchors, existing queries, and private plan hashes", () => {
    const href = guideLinkHref("/?keep=present#plan=v1.private-input", "packed_ice", "silk_touch_pickaxe");
    const url = new URL(href, "https://enchantmentcalculator.com");
    expect(url.pathname).toBe("/");
    expect(url.hash).toBe("#plan=v1.private-input");
    expect(url.searchParams.get("keep")).toBe("present");
    expect(url.searchParams.get("guide_source")).toBe("packed_ice");
    expect(url.searchParams.get("preset_id")).toBe("silk_touch_pickaxe");
    expect(guideLinkHref("/#calculator", "prior_work")).toBe("/?guide_source=prior_work#calculator");
    expect(guideLinkHref("/#inventory", "prior_work")).toBe("/?guide_source=prior_work#inventory");
    expect(withoutGuideAttribution(url.search)).toBe("?keep=present");
    expect(guideLinkHref("https://external.example/#plan=private", "packed_ice")).toBe("https://external.example/#plan=private");
  });

  it("keeps GA4 locations limited to canonical paths with no query or fragment", () => {
    expect(analyticsPageLocation("/minecraft-packed-ice-bricks")).toBe("https://enchantmentcalculator.com/minecraft-packed-ice-bricks");
    expect(analyticsPageLocation("/private-user-input")).toBe("https://enchantmentcalculator.com/");
    expect(analyticsPageReferrer("https://enchantmentcalculator.com/minecraft-enchantments?private=data#plan=secret")).toBe("https://enchantmentcalculator.com/minecraft-enchantments");
    expect(analyticsPageReferrer("https://search.example/private?input=secret#plan=secret")).toBe("https://search.example");
  });

  it("does not queue guide events for a missing gtag or localhost", () => {
    const local = stubAnalyticsWindow({ hostname: "localhost" });
    expect(trackGuideCtaClick("packed_ice", "silk_touch_pickaxe")).toBe(false);
    expect(trackGuideInteraction("enchanting_table", "calculate")).toBe(false);
    expect(local.gtag).not.toHaveBeenCalled();
    stubAnalyticsWindow({ gtag: undefined });
    expect(trackGuideCtaClick("packed_ice", "silk_touch_pickaxe")).toBe(false);
    expect(trackGuideInteraction("enchanting_table", "select")).toBe(false);
    const ready = stubAnalyticsWindow();
    expect(ready.gtag).not.toHaveBeenCalled();
  });
});

describe("book count bucketing", () => {
  it.each([
    [-1, "0"],
    [0, "0"],
    [1, "1-3"],
    [3, "1-3"],
    [4, "4-6"],
    [6, "4-6"],
    [7, "7-8"],
    [8, "7-8"],
    [9, "9+"],
    [32, "9+"],
  ] as const)("maps %i books to %s", (count, expected) => {
    expect(bucketBookCount(count)).toBe(expected);
  });
});
