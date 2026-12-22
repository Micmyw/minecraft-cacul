"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { analyticsPageLocation, analyticsPageReferrer, flushSocialLanding } from "@/lib/product-analytics";

const clarityProjectId = "y3tct90a9r";
const googleAnalyticsId = "G-9NRJ5W0EF6";
const productionHostname = "enchantmentcalculator.com";

type AnalyticsGlobals = Window & {
  dataLayer?: IArguments[];
  gtag?: (...args: unknown[]) => void;
  clarity?: ((...args: unknown[]) => void) & { q?: unknown[][] };
};

function isAnalyticsHostname(hostname: string): boolean {
  return hostname === productionHostname;
}

function loadAnalytics(pageContext: { page_location: string; page_referrer: string }) {
  const analyticsWindow = window as AnalyticsGlobals;

  if (!document.querySelector("#google-analytics-script")) {
    analyticsWindow.dataLayer ??= [];
    analyticsWindow.gtag ??= function gtag() {
      // The Google tag consumes command arguments objects. Plain arrays use a
      // different dataLayer protocol and silently drop gtag config and events.
      // eslint-disable-next-line prefer-rest-params
      analyticsWindow.dataLayer?.push(arguments);
    };
    analyticsWindow.gtag("js", new Date());
    analyticsWindow.gtag("set", pageContext);
    analyticsWindow.gtag("config", googleAnalyticsId, {
      ...pageContext,
      send_page_view: false,
    });

    const googleScript = document.createElement("script");
    googleScript.id = "google-analytics-script";
    googleScript.async = true;
    googleScript.src = `https://www.googletagmanager.com/gtag/js?id=${googleAnalyticsId}`;
    document.head.appendChild(googleScript);
  }

  if (!analyticsWindow.clarity) {
    const clarityQueue: unknown[][] = [];
    analyticsWindow.clarity = Object.assign(
      (...args: unknown[]) => {
        clarityQueue.push(args);
      },
      { q: clarityQueue },
    );
  }

  if (!document.querySelector("#microsoft-clarity-script")) {
    const clarityScript = document.createElement("script");
    clarityScript.id = "microsoft-clarity-script";
    clarityScript.async = true;
    clarityScript.src = `https://www.clarity.ms/tag/${clarityProjectId}`;
    document.head.appendChild(clarityScript);
  }
}

type AnalyticsControlProps = { hostname?: string };

export function SiteAnalytics({ hostname }: AnalyticsControlProps = {}) {
  const pathname = usePathname();
  const lastPageRef = useRef<string | null>(null);
  const resolvedHostname =
    hostname ?? (typeof window === "undefined" ? "" : window.location.hostname);
  const enabledHost = isAnalyticsHostname(resolvedHostname);

  useEffect(() => {
    if (!enabledHost) return;
    const location = analyticsPageLocation(pathname ?? window.location.pathname);
    if (lastPageRef.current === location) return;
    const pageContext = {
      page_location: location,
      page_referrer: lastPageRef.current ?? analyticsPageReferrer(document.referrer),
    };
    try {
      loadAnalytics(pageContext);
      const analyticsWindow = window as AnalyticsGlobals;
      analyticsWindow.gtag?.("set", pageContext);
      analyticsWindow.gtag?.("event", "page_view", pageContext);
      lastPageRef.current = location;
      flushSocialLanding(location);
    } catch { /* A blocked analytics service must not interrupt the calculator. */ }
  }, [enabledHost, pathname]);

  return null;
}
