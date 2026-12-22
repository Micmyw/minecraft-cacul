import { siteConfig } from "@/lib/site-config";

export type ShareKind = "build" | "challenge" | "table";
export type SocialPost = {
  kind: ShareKind;
  title: string;
  text: string;
  shortText: string;
  url: string;
};
const targets = [
  "discord", "whatsapp", "reddit", "x", "telegram", "facebook", "bluesky",
  "threads", "instagram", "tiktok", "messenger", "line", "weibo", "wechat",
] as const;
export type SocialTarget = typeof targets[number];

type PreparedPost = { href: string | null; message: string; title: string };
const defaultTitles = {
  build: "Minecraft anvil build",
  challenge: "Minecraft anvil challenge",
  table: "Minecraft enchanting table odds",
} satisfies Record<ShareKind, string>;

// The caller supplies a link from buildUrl, encodeRelay or tableSetupHash.
// Never forward a raw address bar URL, tracking parameters or arbitrary hosts.
function taggedLink(url: string, target: SocialTarget): { kind: ShareKind; url: string } | undefined {
  if (!targets.includes(target)) return;
  let link: URL;
  try {
    link = new URL(url);
  } catch {
    return;
  }
  const local = link.hostname === "localhost" || link.hostname === "127.0.0.1";
  if (local ? !["http:", "https:"].includes(link.protocol) : link.origin !== siteConfig.url) return;
  if (url !== link.origin + link.pathname + link.hash) return;

  let kind: ShareKind;
  if (link.pathname === "/" && /^#build=v1-[a-z0-9._-]+$/u.test(link.hash)) {
    kind = "build";
  } else if (link.pathname === "/" && /^#relay=v1r?-[a-z0-9._-]+$/u.test(link.hash)) {
    kind = "challenge";
  } else if (link.pathname === "/minecraft-enchanting-table-calculator" &&
      /^#item=[a-z_]+(?:&material=[a-z_]+&shelves=(?:\d|1[0-5])&slot=[123](?:&level=(?:[1-9]|[12]\d|30))?)?$/u.test(link.hash)) {
    kind = "table";
  } else {
    return;
  }
  link.searchParams.set("via", target);
  return { kind, url: link.href };
}

/** Destination for a platform-specific poster. Empty if the input is invalid. */
export function socialLink(url: string, target: SocialTarget): string {
  return taggedLink(url, target)?.url ?? "";
}

function graphemes(text: string) {
  return typeof Intl.Segmenter === "function"
    ? Array.from(new Intl.Segmenter().segment(text)).length
    : Array.from(text).length;
}

// X counts recognized URLs as 23, CJK characters as two and most Latin
// characters as one. Counting joined emoji individually errs on the safe side.
function xLength(text: string, url: string) {
  let length = 1 + (url.startsWith(siteConfig.url + "/") ? 23 : url.length);
  for (const char of text.normalize("NFC")) {
    const code = char.codePointAt(0)!;
    length += code <= 0x10ff || (code >= 0x2000 && code <= 0x200d) ||
      (code >= 0x2010 && code <= 0x201f) || (code >= 0x2032 && code <= 0x2037) ? 1 : 2;
  }
  return length;
}

// Use a conservative budget for an encoded URL crossing browsers and app
// handlers. Never truncate the state fragment or send it through a shortener.
function intent(endpoint: string, params: Record<string, string>) {
  const query = new URLSearchParams(params).toString().replaceAll("+", "%20");
  const href = endpoint + "?" + query;
  return href.length <= 2_000 ? href : null;
}

/** Pure preparation only. An empty message means the supplied URL was unsafe.
 * A nonempty message with a null href is ready for local copy and paste. */
export function prepareSocialPost(post: SocialPost, target: SocialTarget): PreparedPost {
  const link = taggedLink(post.url, target);
  if (!link || link.kind !== post.kind) return { href: null, message: "", title: "" };
  const { url } = link;
  // A user may include the link in a draft. Keep one canonical, unescaped
  // copy at the end and never treat another URL as part of the caption.
  function caption(value: string) {
    const text = value.replaceAll(url, "").replaceAll(post.url, "").trim();
    return /(?:https?:\/\/|www\.)/iu.test(text) ? "" : text;
  }
  const title = caption(post.title).replace(/\s+/gu, " ") || defaultTitles[post.kind];
  const full = caption(post.text) || caption(post.shortText) || title;
  const short = caption(post.shortText) || full;
  const text = target === "x" || target === "bluesky" || target === "weibo" ? short : full;
  const message = text + "\n" + url;
  const result: PreparedPost = { title, message, href: null };
  if (url.length > 1_800) return result;

  switch (target) {
    case "whatsapp":
      result.href = intent("https://wa.me/", { text: message });
      break;
    case "reddit":
      if (title.length <= 300) result.href = intent("https://www.reddit.com/submit", { url, title });
      break;
    case "x":
      if (xLength(text, url) <= 280) result.href = intent("https://x.com/intent/tweet", { text, url });
      break;
    case "telegram":
      result.href = intent("https://t.me/share/url", { url, text });
      break;
    case "facebook":
      // The sharer accepts a link. Facebook leaves the caption to the user.
      result.href = intent("https://www.facebook.com/sharer/sharer.php", { u: url });
      break;
    case "bluesky":
      if (message.length <= 3_000 && graphemes(message) <= 300) {
        result.href = intent("https://bsky.app/intent/compose", { text: message });
      }
      break;
    case "threads":
      if (message.length <= 500) result.href = intent("https://www.threads.com/intent/post", { url, text });
      break;
    case "line":
      result.href = intent("https://line.me/R/share", { text: message });
      break;
    case "weibo":
      if (message.replace(/[^\x00-\x7f]/gu, "xx").length <= 280) {
        result.href = intent("https://service.weibo.com/share/share.php", { url, title: text });
      }
      break;
    case "discord":
    case "instagram":
    case "tiktok":
    case "messenger":
    case "wechat":
      // No unauthenticated web composer for arbitrary links.
      break;
  }
  return result;
}
