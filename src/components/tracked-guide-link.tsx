"use client";

import Link from "next/link";
import type { AnchorHTMLAttributes } from "react";
import type { LoadoutPresetId } from "@/content/loadout-presets";
import {
  guideLinkHref,
  rememberGuideClick,
  trackGuideCtaClick,
  type GuideSource,
} from "@/lib/product-analytics";

type TrackedGuideLinkProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> & {
  href: string;
  source: GuideSource;
  presetId?: LoadoutPresetId;
};

/** A real, keyboard-accessible link even before client hydration. */
export function TrackedGuideLink({
  href, source, presetId, onClick, onAuxClick, ...props
}: TrackedGuideLinkProps) {
  return (
    <Link
      {...props}
      href={guideLinkHref(href, source, presetId)}
      onClick={(event) => {
        onClick?.(event);
        if (event.defaultPrevented) return;
        if (!event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey && props.target !== "_blank") {
          rememberGuideClick(source, presetId);
        }
        trackGuideCtaClick(source, presetId);
      }}
      onAuxClick={(event) => {
        onAuxClick?.(event);
        if (!event.defaultPrevented && event.button === 1) trackGuideCtaClick(source, presetId);
      }}
    />
  );
}
