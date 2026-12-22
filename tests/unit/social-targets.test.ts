import { describe, expect, it } from "vitest";
import { defaultTableInput } from "@/domain/table";
import { getExamplePlan } from "@/features/planner/example-plans";
import { encodeBuild } from "@/features/sharing/build-link";
import { encodeRelay, type Move } from "@/features/sharing/relay";
import { prepareSocialPost, socialLink, type SocialPost, type SocialTarget } from "@/features/sharing/social-targets";
import { tableSetupHash } from "@/features/table/table-link";
import { siteConfig } from "@/lib/site-config";

const pickaxe = getExamplePlan("fortune_pickaxe").state;
const moves: Move[] = [[0, 2], [3, 4], [0, 3], [0, 1]];
const home = siteConfig.url + "/";
const table = home + "minecraft-enchanting-table-calculator";
const build: SocialPost = {
  kind: "build",
  title: "Minecraft + Fortune III & Mending",
  text: "Fortune III + Mending\nFour books & a pickaxe ⛏️",
  shortText: "时运 III + 经验修补 ⛏️",
  url: home + encodeBuild(pickaxe),
};
const posts: SocialPost[] = [
  build,
  ...[false, true].map(reshared => ({
    kind: "challenge" as const, title: "Anvil challenge", text: "Can you match 23 levels?",
    shortText: "Match 23 levels?", url: home + encodeRelay(pickaxe, moves, reshared),
  })),
  {
    kind: "table", title: "Enchanting table", text: "Pickaxe & 15 shelves\nFortune III · 19.4%",
    shortText: "Fortune III · 19.4%", url: table + tableSetupHash({ ...defaultTableInput, shownLevel: 30 }),
  },
];

const editors = {
  whatsapp: "https://wa.me/",
  reddit: "https://www.reddit.com/submit",
  x: "https://x.com/intent/tweet",
  telegram: "https://t.me/share/url",
  facebook: "https://www.facebook.com/sharer/sharer.php",
  bluesky: "https://bsky.app/intent/compose",
  threads: "https://www.threads.com/intent/post",
  line: "https://line.me/R/share",
  weibo: "https://service.weibo.com/share/share.php",
  discord: null, instagram: null, tiktok: null, messenger: null, wechat: null,
} satisfies Record<SocialTarget, string | null>;
const targets = Object.keys(editors) as SocialTarget[];

describe("social post preparation", () => {
  it.each(targets)("keeps one complete setup link for %s in copy text and editor parameters", target => {
    for (const post of posts) {
      const { href, message, title } = prepareSocialPost(post, target);
      const url = post.url.replace("#", `?via=${target}#`);
      expect(socialLink(post.url, target)).toBe(url);
      const caption = ["x", "bluesky", "weibo"].includes(target) ? post.shortText : post.text;
      expect(message).toBe(caption + "\n" + url);
      expect(title).toBe(post.title);
      if (!editors[target]) {
        expect(href).toBeNull();
        continue;
      }
      const editor = new URL(href!);
      expect(editor.origin + editor.pathname).toBe(editors[target]);
      expect(editor.hash).toBe("");
      const params = Object.fromEntries(editor.searchParams);
      if (target === "facebook") expect(params).toEqual({ u: url });
      else if (target === "reddit") expect(params).toEqual({ url, title });
      else if (target === "weibo") expect(params).toEqual({ url, title: caption });
      else if (["whatsapp", "line", "bluesky"].includes(target)) expect(params).toEqual({ text: message });
      else expect(params).toEqual({ url, text: caption });
    }
  });

  it("keeps the original URL intact on supported development origins", () => {
    for (const origin of ["http://localhost:3000", "http://127.0.0.1:8080", "https://localhost"]) {
      const url = origin + "/" + encodeBuild(pickaxe);
      const post = prepareSocialPost({ ...build, url }, "telegram");
      const expected = origin + "/?via=telegram" + encodeBuild(pickaxe);
      expect(new URL(post.href!).searchParams.get("url")).toBe(expected);
      expect(post.message).toContain(expected);
    }
  });

  it("never carries over another platform, unknown targets or the page's search parameters", () => {
    for (const post of posts) {
      const raw = post.url;
      const instagram = socialLink(raw, "instagram");
      const tiktok = socialLink(raw, "tiktok");
      expect(instagram).toBe(raw.replace("#", "?via=instagram#"));
      expect(tiktok).toBe(raw.replace("#", "?via=tiktok#"));
      expect(socialLink(instagram, "tiktok")).toBe("");
      expect(prepareSocialPost({ ...post, url: instagram }, "x").message).toBe("");
      expect(post.url).toBe(raw);
      expect(new URL(raw).search).toBe("");
      for (const untrusted of ["", "system", "X", "x&private=yes", "constructor"]) {
        const target = untrusted as SocialTarget;
        expect(socialLink(raw, target)).toBe("");
        expect(prepareSocialPost(post, target)).toEqual({ href: null, message: "", title: "" });
      }
    }
  });

  it("rejects foreign origins, credentials, other schemes, tracking data and wrong share kinds", () => {
    const hash = encodeBuild(pickaxe);
    const hostname = new URL(home).hostname;
    const rejected = [
      "", "/" + hash, "//" + hostname + "/" + hash, "http://" + hostname + "/" + hash,
      "https://" + hostname + ".invalid/" + hash, "https://" + hostname + ":8443/" + hash,
      "https://other.invalid@" + hostname + "/" + hash, "https://" + hostname + "@other.invalid/" + hash,
      "https://localhost.invalid/" + hash, "https://127.0.0.2/" + hash, "ftp://localhost/" + hash,
      "javascript:void(0)", "data:text/plain," + hash, "blob:" + home + hash,
      home + "?campaign=private" + hash, home + hash + "&notes=private", home + "other" + hash,
      home + "#plan=v1.any", home + hash + "\n",
    ];
    for (const url of rejected) {
      expect(socialLink(url, "whatsapp")).toBe("");
      expect(prepareSocialPost({ ...build, url }, "whatsapp"), url).toEqual({ href: null, message: "", title: "" });
    }
    for (const url of [posts[1].url, posts[3].url]) {
      expect(prepareSocialPost({ ...build, url }, "whatsapp").message).toBe("");
    }
    expect(prepareSocialPost({ ...posts[3], url: posts[3].url + "&extra=1" }, "x").message).toBe("");
  });

  it("keeps a single link even when a draft already includes it", () => {
    const repeated = { ...build, text: build.text + "\n" + build.url };
    expect(prepareSocialPost(repeated, "discord").message).toBe(build.text + "\n" + socialLink(build.url, "discord"));
    const other = { ...build, text: "https://other.invalid/", title: "https://other.invalid/" };
    expect(prepareSocialPost(other, "telegram").message).toBe(build.shortText + "\n" + socialLink(build.url, "telegram"));
    expect(prepareSocialPost(other, "reddit").title).toBe("Minecraft anvil build");
  });

  it("uses a single-line Reddit title and avoids silent trimming above 300 characters", () => {
    const title = "Minecraft\n  pickaxe & books";
    const normal = prepareSocialPost({ ...build, title }, "reddit");
    expect(new URL(normal.href!).searchParams.get("title")).toBe("Minecraft pickaxe & books");
    expect(prepareSocialPost({ ...build, title: "a".repeat(300) }, "reddit").href).not.toBeNull();
    expect(prepareSocialPost({ ...build, title: "a".repeat(301) }, "reddit").href).toBeNull();
  });

  it("budgets 23 for the X link, one separator and weighted characters", () => {
    for (const shortText of ["a".repeat(256), "镐".repeat(128), "🎮".repeat(128)]) {
      expect(prepareSocialPost({ ...build, shortText }, "x").href).not.toBeNull();
      const long = prepareSocialPost({ ...build, shortText: shortText + "a" }, "x");
      expect(long.href).toBeNull();
      expect(long.message).toBe(shortText + "a\n" + socialLink(build.url, "x"));
    }
  });

  it("counts the complete Bluesky URL, newline and graphemes without splitting emoji", () => {
    const shortText = "a".repeat(300 - socialLink(build.url, "bluesky").length - 2) + "👩‍💻";
    expect(prepareSocialPost({ ...build, shortText }, "bluesky").href).not.toBeNull();
    expect(prepareSocialPost({ ...build, shortText: shortText + "!" }, "bluesky").href).toBeNull();
  });

  it("falls back to an uncut message for long links and oversized encoded intents", () => {
    const url = home + "#build=v1-" + "a".repeat(1_800);
    for (const target of targets) {
      const post = prepareSocialPost({ ...build, url }, target);
      expect(post.href).toBeNull();
      expect(post.message.endsWith("\n" + socialLink(url, target))).toBe(true);
    }
    const text = "镐".repeat(240);
    const encoded = prepareSocialPost({ ...build, text }, "whatsapp");
    expect(encoded.href).toBeNull();
    expect(encoded.message).toBe(text + "\n" + socialLink(build.url, "whatsapp"));
    expect(prepareSocialPost({ ...build, text: "a".repeat(500) }, "threads").href).toBeNull();
    expect(prepareSocialPost({ ...build, shortText: text }, "weibo").href).toBeNull();
  });
});
