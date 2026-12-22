import { expect, test } from "@playwright/test";

const SEO_ORIGIN = "https://enchantmentcalculator.com";
const state = {
  schemaVersion: 1,
  plannerMode: "quick",
  optimizeMode: "least-total-levels",
  targetItemId: "pickaxe",
  enchantments: [{ enchantmentId: "mending", level: 1 }],
};

function planHash(value: unknown) {
  return `#plan=v1.${Buffer.from(JSON.stringify(value)).toString("base64url")}`;
}

test("legacy links retain 26.2 and an intentional version change survives sharing", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"], { origin: "http://127.0.0.1:3000" });
  await page.goto(`/?campaign=kept${planHash(state)}`);
  await expect(page.getByLabel("Java ruleset")).toHaveValue("26.2");
  await expect(page.getByLabel("Target item")).toHaveValue("pickaxe");
  await page.getByRole("button", { name: "Calculate Anvil Order" }).click();
  await expect(page.locator(".quality-badge", { hasText: "Exact Optimal" })).toBeVisible();
  await page.getByLabel("Java ruleset").selectOption("26.3");
  await expect(page.getByRole("heading", { name: "Your anvil work order" })).toHaveCount(0);
  await expect(page.getByLabel("Target item")).toHaveValue("pickaxe");
  await page.getByRole("button", { name: "Calculate Anvil Order" }).click();
  await expect(page.getByRole("heading", { name: "Your anvil work order" })).toBeVisible();
  await page.getByRole("button", { name: "Copy Share Link" }).click();
  const shared = await page.evaluate(() => navigator.clipboard.readText());
  expect(new URL(shared).searchParams.get("campaign")).toBe("kept");
  const payload = JSON.parse(Buffer.from(new URL(shared).hash.slice("#plan=v1.".length), "base64url").toString());
  expect(payload.gameVersion).toBe("26.3");
  await page.goto(shared);
  await expect(page.getByLabel("Java ruleset")).toHaveValue("26.3");
  await expect(page.getByLabel("Target item")).toHaveValue("pickaxe");
});

test("unsupported versions fail closed without replacing the default draft", async ({ page }) => {
  await page.goto(`/${planHash({ ...state, gameVersion: "26.4.2" })}`);
  await expect(page.locator(".inline-alert")).toContainText(/version|supported/i);
  await expect(page.getByLabel("Java ruleset")).toHaveValue("26.4.1");
  await expect(page.getByLabel("Target item")).toHaveValue("");
});

test("mining guides publish distinct SEO, images and usable preset calculations", async ({ page, request }, testInfo) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const guides = [
    { path: "/minecraft-silk-touch-vs-fortune", preset: "Silk Touch Pickaxe", enchantment: "Silk Touch", total: "21" },
    { path: "/minecraft-pickaxe-enchantments", preset: "Fortune Pickaxe", enchantment: "Fortune", total: "23" },
  ];
  for (const [index, guide] of guides.entries()) {
    await page.goto(guide.path);
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", `${SEO_ORIGIN}${guide.path}`);
    await expect(page.locator('meta[property="og:url"]')).toHaveAttribute("content", `${SEO_ORIGIN}${guide.path}`);
    await expect(page.locator('meta[property="og:type"]')).toHaveAttribute("content", "article");
    const graph = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent())!)["@graph"];
    expect(graph.find((entry: Record<string, unknown>) => entry["@type"] === "Article").mainEntityOfPage).toBe(`${SEO_ORIGIN}${guide.path}`);
    const social = new URL((await page.locator('meta[property="og:image"]').getAttribute("content"))!);
    expect(social.pathname).toContain(`${guide.path}/opengraph-image`);
    const image = await request.get(`${social.pathname}${social.search}`);
    expect(image.ok()).toBe(true);
    const bytes = await image.body();
    expect(bytes.readUInt32BE(16)).toBe(1200);
    expect(bytes.readUInt32BE(20)).toBe(630);
    await page.screenshot({ path: testInfo.outputPath(`${guide.path.slice(1)}.png`), fullPage: true });
    await page.getByRole("link", { name: new RegExp(`Load ${guide.preset}`, "i") }).first().click();
    if (index > 0) {
      const preview = page.getByRole("dialog", { name: "Preview guide plan" });
      await expect(preview).toBeVisible();
      await expect(preview.getByRole("button", { name: "Keep my draft" })).toBeVisible();
      await expect(page.locator(".selected-enchantments")
        .getByText(guides[index - 1].enchantment, { exact: true })).toBeVisible();
      await preview.getByRole("button", { name: "Use this plan" }).click();
      await expect(preview).toHaveCount(0);
      await expect(page.getByRole("button", { name: "Restore previous plan" })).toBeVisible();
    }
    await expect(page.getByLabel("Java ruleset")).toHaveValue("26.4.1");
    await expect(page.getByLabel("Target item")).toHaveValue("pickaxe");
    await expect(page.locator(".selected-enchantments").getByText(guide.enchantment, { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Calculate Anvil Order" }).click();
    await expect(page.locator(".quality-badge", { hasText: "Exact Optimal" })).toBeVisible();
    await expect(page.getByText("Total Levels").locator("..").getByText(guide.total, { exact: true })).toBeVisible();
    expect(new URL(page.url()).searchParams.has("guide_source")).toBe(false);
  }
  expect(errors).toEqual([]);
});
