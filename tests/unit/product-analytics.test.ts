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
  trackProductEvent,
  trackSharingEvent,
  withoutGuideAttribution,
  type GuideSource,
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
    for (const name of ["#relay=private", "share_link", "guide_cta_click", "toString", null]) {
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

describe("controlled guide attribution", () => {
  it("covers exactly all ten editorial presets", () => {
    expect([...analyticsPresetIds].sort()).toEqual(loadoutPresets.map(({ id }) => id).sort());
  });

  it.each<GuideSource>([
    "prior_work", "too_expensive", "packed_ice", "enchantments_reference",
    "silk_touch_vs_fortune", "pickaxe_enchantments", "throwing_disc",
  ])("dispatches only the source and optional preset for %s", (source) => {
    const { gtag } = stubAnalyticsWindow();
    expect(trackGuideCtaClick(source, "silk_touch_pickaxe")).toBe(true);
    expect(gtag).toHaveBeenCalledWith("event", "guide_cta_click", {
      guide_source: source, preset_id: "silk_touch_pickaxe",
      page_location: "https://enchantmentcalculator.com/",
    });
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
    expect(local.gtag).not.toHaveBeenCalled();
    stubAnalyticsWindow({ gtag: undefined });
    expect(trackGuideCtaClick("packed_ice", "silk_touch_pickaxe")).toBe(false);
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
