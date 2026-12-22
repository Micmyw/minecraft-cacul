import { readFile } from "node:fs/promises";
import { expect, test, type Locator, type Page } from "@playwright/test";

const pickaxe = "pickaxe-efficiency5-fortune3-unbreaking3-mending1";
type ShareWindow = typeof window & { shareIntents: string[] };

test.beforeEach(async ({ baseURL, context, page, isMobile }) => {
  const origin = new URL(baseURL!).origin;
  await context.grantPermissions(["clipboard-read", "clipboard-write"], { origin });
  // Capture the exact composer URL without opening a platform or sending a post.
  // Also block external requests if a button ever changes to direct navigation.
  await context.route(url => /^https?:$/u.test(url.protocol) && url.origin !== origin, route => route.abort());
  await page.addInitScript(() => {
    const intents: string[] = [];
    (window as ShareWindow).shareIntents = intents;
    window.open = url => {
      intents.push(String(url));
      return null;
    };
  });
  if (isMobile) await page.setViewportSize({ width: 320, height: 670 });
});

const intents = (page: Page) => page.evaluate(() => (window as ShareWindow).shareIntents);
const clipboard = (page: Page) => page.evaluate(() => navigator.clipboard.readText());

async function expectFits(dialog: Locator) {
  const overflow = await dialog.evaluate(el => Math.max(
    el.scrollWidth - el.clientWidth,
    document.documentElement.scrollWidth - window.innerWidth,
    document.body.scrollWidth - window.innerWidth,
  ));
  expect(overflow).toBeLessThanOrEqual(0);
}

test("Fortune Pickaxe keeps the plain link, tags WhatsApp and saves an Instagram story", async ({ page }, testInfo) => {
  await page.goto("/?keep=private");
  const origin = new URL(page.url()).origin;
  await page.getByRole("button", { name: "Fortune Pickaxe", exact: true }).click();
  const version = await page.getByLabel("Java ruleset").inputValue();
  const hash = `#build=v1-${version}-ql-${pickaxe}-n4`;
  await page.getByRole("button", { name: "Calculate Anvil Order" }).click();
  await page.getByRole("button", { name: "Share build card" }).click();
  const dialog = page.getByRole("dialog");
  const button = (name: string | RegExp) => dialog.getByRole("button", { name, exact: true });
  await dialog.getByLabel("Build name").fill("Quartz & Ember #1");
  await button("Copy link").click();
  await expect.poll(() => clipboard(page)).toBe(origin + "/" + hash);
  await expectFits(dialog);

  await button("WhatsApp").click();
  await expect.poll(() => intents(page)).toHaveLength(1);
  const whatsapp = new URL((await intents(page))[0]);
  expect(whatsapp.origin + whatsapp.pathname).toBe("https://wa.me/");
  expect(whatsapp.hash).toBe("");
  expect([...whatsapp.searchParams.keys()]).toEqual(["text"]);
  const post = whatsapp.searchParams.get("text")!;
  expect(post).toContain("Quartz & Ember #1");
  expect(post.split("\n").at(-1)).toBe(origin + "/?via=whatsapp" + hash);
  expect(post).not.toContain("private");

  await button(/More/u).click();
  await expect(button("Instagram")).toBeVisible();
  await expectFits(dialog);
  await button("Instagram").click();
  await expect(button(/Save story/u)).toBeEnabled();
  await expectFits(dialog);
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    button(/Save story/u).click(),
  ]);
  expect(download.suggestedFilename()).toMatch(/-story\.png$/u);
  const file = testInfo.outputPath("pickaxe-story.png");
  await download.saveAs(file);
  const png = await readFile(file);
  expect(png.subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1080, 1920]);
  expect(await intents(page)).toHaveLength(1);
});

test("Discord copies the original challenge and X passes the next player's improved score", async ({ page }) => {
  await page.goto("/");
  const origin = new URL(page.url()).origin;
  const version = await page.getByLabel("Java ruleset").inputValue();
  await page.getByRole("button", { name: "Anvil challenge", exact: true }).click();
  const dialog = page.getByRole("dialog");
  const press = (name: string | RegExp) => dialog.getByRole("button", { name, exact: true }).click();
  const merge = async (name: string) => {
    await press(name);
    await press(/^Merge ·/u);
  };
  for (const name of ["Efficiency V", "Fortune III", "Unbreaking III", "Mending I"]) await merge(name);
  await press("Discord");
  const first = `${origin}/?via=discord#relay=v1-${version}-${pickaxe}-01020304`;
  await expect.poll(() => clipboard(page)).toContain(first);
  const invitation = await clipboard(page);
  expect(invitation).toContain("27 levels");
  expect(invitation.split("\n").at(-1)).toBe(first);
  expect(await intents(page)).toEqual([]);
  await expectFits(dialog);

  await page.goto(first);
  await expect(dialog.getByText(/Friend’s score/u)).toContainText("27 levels");
  await merge("Fortune III");
  await press("Merge books");
  await press("Unbreaking III");
  await press("Mending I");
  await press("Merge · 2 levels");
  await merge("Mending I + Unbreaking III");
  await merge("Efficiency V");
  await expect(dialog.getByText(/Perfect order/u)).toBeVisible();
  await press("X");
  await expect.poll(() => intents(page)).toHaveLength(1);
  const x = new URL((await intents(page))[0]);
  expect(x.origin + x.pathname).toBe("https://x.com/intent/tweet");
  expect(x.hash).toBe("");
  expect(x.searchParams.get("text")).toContain("23 levels");
  const next = x.searchParams.get("url")!;
  expect(next).toBe(`${origin}/?via=x#relay=v1r-${version}-${pickaxe}-02340301`);
  await page.goto(next);
  await expect(dialog.getByText(/Friend’s score/u)).toContainText("23 levels");
  await expectFits(dialog);
});

test("a table story and a pasted caption lead back to the same enchanting odds", async ({ page }, testInfo) => {
  const path = "/minecraft-enchanting-table-calculator";
  const hash = "#item=sword&material=iron&shelves=9&slot=2&level=8";
  await page.goto(path + "?ref=private" + hash);
  const origin = new URL(page.url()).origin;
  await expect(page.getByRole("heading", { name: "Iron Sword odds" })).toBeVisible();
  await page.getByRole("button", { name: "Share setup" }).click();
  const dialog = page.getByRole("dialog");
  const press = (name: string) => dialog.getByRole("button", { name, exact: true }).click();
  await press("More platforms");
  await press("TikTok");
  await press("Enlarge story");
  await expectFits(dialog);
  await press("Shrink story");
  const download = page.waitForEvent("download");
  await press("Save story");
  const image = await download;
  expect(image.suggestedFilename()).toBe("anvilpilot-sword-odds-story.png");
  await image.saveAs(testInfo.outputPath("odds-story.png"));
  await press("Copy caption");
  await expect(dialog.getByRole("status")).toContainText("TikTok");
  const caption = await clipboard(page);
  expect(caption).toContain("Iron Sword · 9 bookshelves · Middle slot · level 8");
  expect(caption).not.toContain("private");
  const link = caption.split("\n").at(-1)!;
  expect(link).toBe(origin + path + "?via=tiktok" + hash);
  expect(await intents(page)).toHaveLength(0);
  await page.goto(link);
  await expect(page.getByRole("heading", { name: "Iron Sword odds" })).toBeVisible();
  await expect(page.getByLabel("Level shown in game")).toHaveValue("8");
  await expect(page).toHaveURL(origin + path + hash);
});

test("sharing an image hands off only the selected file and handles native cancellation", async ({ page }) => {
  await page.addInitScript(() => {
    const attempts: { keys: string[]; name: string; type: string; size: number }[] = [];
    Object.defineProperties(navigator, {
      canShare: { value: ({ files }: ShareData) => files?.[0].type === "image/png" },
      share: { value: async (data: ShareData) => {
        const file = data.files![0];
        attempts.push({ keys: Object.keys(data), name: file.name, type: file.type, size: file.size });
        if (attempts.length === 1) throw new DOMException("Cancelled", "AbortError");
        document.body.dataset.attempts = JSON.stringify(attempts);
      } },
    });
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Fortune Pickaxe", exact: true }).click();
  await page.getByRole("button", { name: "Calculate Anvil Order" }).click();
  await page.getByRole("button", { name: "Share build card" }).click();
  const dialog = page.getByRole("dialog");
  const send = dialog.getByRole("button", { name: "Share image" });
  await send.click();
  await expect(send).toBeEnabled();
  await expect(dialog.getByRole("status", { includeHidden: true })).toBeEmpty();
  await dialog.getByRole("button", { name: "Story 9:16" }).click();
  await send.click();
  await expect(dialog.getByRole("status")).toHaveText("Opened the image share sheet.");
  const attempts = JSON.parse((await page.locator("body").getAttribute("data-attempts"))!);
  expect(attempts).toEqual(["anvilpilot-pickaxe.png", "anvilpilot-pickaxe-story.png"].map(name => ({
    keys: ["files"], type: "image/png", name, size: expect.any(Number),
  })));
  expect(attempts[0].size).toBeGreaterThan(10_000);
  expect(attempts[1].size).toBeGreaterThan(10_000);
});
