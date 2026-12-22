import { useCallback, useRef, useState } from "react";
import type { CatalogSnapshot, PlanStateV1, QuickPlanStateV1, SolveResult } from "@/domain/enchanting/types";
import { trackSharingEvent, trackSocialLanding, type GuideAttribution, type SharingSource } from "@/lib/product-analytics";
import { decodeBuild, encodeBuild } from "./build-link";
import { decodeRelay, isResharedRelay } from "./relay";

export type SharingView =
  | { kind: "card"; plan: PlanStateV1; result: Extract<SolveResult, { status: "success" }>; url: string; source: SharingSource; fromPreview?: boolean }
  | { kind: "challenge"; plan: QuickPlanStateV1; score?: number; source: SharingSource }
  | { kind: "build"; plan: PlanStateV1 }
  | { kind: "guide"; plan: PlanStateV1; attribution?: GuideAttribution }
  | { kind: "broken" };

export function buildUrl(plan: PlanStateV1): string {
  try {
    return window.location.origin + "/" + encodeBuild(plan);
  } catch {
    return "";
  }
}

export function useSharing() {
  const [active, setActive] = useState<{ key: number; view: SharingView }>();
  const sequence = useRef(0);
  const open = useCallback((view: SharingView) => {
    setActive({ key: ++sequence.current, view });
    if (view.kind === "card") trackSharingEvent("card_open", view.source);
    if (view.kind === "challenge") trackSharingEvent("challenge_open", view.source);
  }, []);

  const restoreSharing = useCallback((hash: string, catalog: CatalogSnapshot) => {
    if (hash.startsWith("#relay=")) {
      const relay = decodeRelay(hash, catalog);
      if (relay) {
        trackSocialLanding("challenge");
        trackSharingEvent("challenge_link_open", "challenge_link");
        if (isResharedRelay(hash)) trackSharingEvent("challenge_reshare_open", "challenge_link");
        open({ kind: "challenge", ...relay, source: "challenge_link" });
      } else open({ kind: "broken" });
      return true;
    }
    if (hash.startsWith("#build=")) {
      const plan = decodeBuild(hash, catalog);
      if (plan) {
        trackSocialLanding("build");
        trackSharingEvent("build_link_open", "build_link");
        open({ kind: "build", plan });
      } else open({ kind: "broken" });
      return true;
    }
    setActive(undefined);
    return false;
  }, [open]);

  const close = () => {
    setActive(undefined);
    const { pathname, search, hash } = window.location;
    if (hash.startsWith("#relay=") || hash.startsWith("#build=")) {
      window.history.replaceState(null, "", pathname + search);
    }
  };
  return { active, open, close, restoreSharing };
}
