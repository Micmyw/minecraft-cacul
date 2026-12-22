import { expect, test, type Locator, type Page } from "@playwright/test";

const SAVED_PLAN_KEY = "anvilpilot:planner:v2";
const SEO_ORIGIN = "https://enchantmentcalculator.com";
const NEW_GUIDE_PATHS = [
  "/minecraft-enchanting-table-calculator",
  "/minecraft-sword-enchantments",
  "/minecraft-boots-enchantments",
  "/minecraft-infinity-vs-mending",
  "/minecraft-anvil-challenge",
];
const browserErrors = new WeakMap<Page, string[]>();

function planHash(state: unknown): string {
  return `#plan=v1.${Buffer.from(JSON.stringify(state)).toString("base64url")}`;
}

function inventoryState({
  targetPriorWork = 0,
  bookPriorWork = 0,
  sacrificeCount = 1,
}: {
  targetPriorWork?: number;
  bookPriorWork?: number;
  sacrificeCount?: number;
} = {}) {
  return {
    schemaVersion: 1,
    plannerMode: "inventory",
    optimizeMode: "least-total-levels",
    target: {
      id: "target",
      kind: "target",
      itemId: "sword",
      enchantments: [],
      priorWork: targetPriorWork,
    },
    sacrifices: Array.from({ length: sacrificeCount }, (_, index) => ({
      id: `book-${index + 1}`,
      kind: "book",
      itemId: null,
      enchantments: [{ enchantmentId: "mending", level: 1 }],
      priorWork: bookPriorWork,
    })),
  };
}

async function addEnchantment(scope: Page | Locator, name: string) {
  const search = scope.getByLabel("Add enchantment");
  await search.fill(name);
  const result = scope.getByRole("option", {
    name: new RegExp(`^${name}\\s+Max level:`, "u"),
  });
  await expect(result).toBeEnabled();
  await result.click();
}

async function expectNoHorizontalOverflow(page: Page) {
  const widths = await page.evaluate(() => ({
    content: Math.max(document.body.scrollWidth, document.documentElement.scrollWidth),
    viewport: window.innerWidth,
  }));
  expect(widths.content).toBeLessThanOrEqual(widths.viewport);
}

test.beforeEach(async ({ page, context }) => {
  browserErrors.set(page, []);
  page.on("pageerror", (error) => browserErrors.get(page)?.push(`pageerror: ${error.message}`));
  page.on("console", (message) => {
    if (message.type() === "error") browserErrors.get(page)?.push(`console: ${message.text()}`);
  });
  await context.grantPermissions(["clipboard-read", "clipboard-write"], {
    origin: "http://127.0.0.1:3000",
  });
});

test.afterEach(async ({ page }) => {
  expect(browserErrors.get(page) ?? []).toEqual([]);
});

test("Quick Plan calculates, focuses results, and restores a share link", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Minecraft Enchantment Calculator");
  await expect(page.getByLabel("Java ruleset")).toHaveValue("26.4.1");
  await page.getByLabel("Target item").selectOption("sword");
  await addEnchantment(page, "Sharpness");
  await addEnchantment(page, "Mending");

  await page.getByRole("button", { name: "Calculate Anvil Order" }).click();
  await expect(page.getByRole("heading", { name: "Your anvil work order" })).toBeVisible();
  await expect(page.locator(".quality-badge", { hasText: "Exact Optimal" })).toBeVisible();
  await expect(page.getByText("Total Levels").locator("..").getByText("8", { exact: true })).toBeVisible();
  await expect(page.locator(".result-panel")).toBeFocused();
  await expect(page.getByText("Left prior work: 0").first()).toBeVisible();
  await expect(page.getByText("Right prior work: 0").first()).toBeVisible();
  await expect(page.getByText(/New prior work: [1-9]/u).first()).toBeVisible();
  await expect(page.locator('.step-card[aria-current="step"]')).toContainText("Step 1");
  await page.getByRole("checkbox", { name: "Mark step 1 complete" }).check();
  await expect(page.locator('.step-card[aria-current="step"]')).toContainText("From step 1");
  await expect(page.getByText("1 of 2 steps complete")).toBeVisible();

  await page.getByRole("button", { name: "Copy Steps" }).click();
  const copiedSteps = await page.evaluate(() => navigator.clipboard.readText());
  expect(copiedSteps).toContain("Left prior work: 0");
  expect(copiedSteps).toContain("Right prior work: 0");
  expect(copiedSteps).toContain("[From step 1]");
  expect(copiedSteps).toMatch(/New prior work: [1-9]/u);

  await page.getByRole("button", { name: "Copy Share Link" }).click();
  await expect.poll(() => page.evaluate(() => window.location.hash)).toMatch(/^#plan=v1\./u);
  const sharedUrl = page.url();
  await page.goto(sharedUrl);
  await expect(page.getByLabel("Java ruleset")).toHaveValue("26.4.1");
  await expect(page.getByLabel("Target item")).toHaveValue("sword");
  await expect(page.getByLabel("Sharpness level")).toHaveValue("5");
  await expect(
    page.locator(".selected-enchantments").getByText("Mending", { exact: true }),
  ).toBeVisible();
});

test("a build card downloads as PNG and opens a read-only order before adopting it", async ({ page }) => {
  await page.goto("/?keep=private");
  await page.getByRole("button", { name: "Fortune Pickaxe" }).click();
  await page.getByRole("button", { name: "Calculate Anvil Order" }).click();
  await page.getByRole("button", { name: "Share build card" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Build name").fill("Midnight");
  await expect(dialog.locator("canvas")).toHaveAccessibleName(/Midnight.*Pickaxe.*23 levels/);
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    dialog.getByRole("button", { name: "Download PNG" }).click(),
  ]);
  expect(download.suggestedFilename()).toBe("anvilpilot-pickaxe.png");
  expect(await download.failure()).toBeNull();
  await dialog.getByRole("button", { name: "Copy post" }).click();
  await expect(dialog.getByRole("status")).toHaveText(/copied/);
  const post = await page.evaluate(() => navigator.clipboard.readText());
  expect(post).toContain("Midnight");
  const url = post.trim().split("\n").at(-1)!;
  expect(url).toMatch(/^http:\/\/127\.0\.0\.1:3000\/#build=v1-/);
  expect(url).not.toMatch(/Midnight|private/);
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await page.getByRole("button", { name: "Maxed Sword" }).click();
  await page.goto(url);
  await expect(dialog.getByText("23 levels", { exact: true })).toBeVisible();
  await expect(dialog.locator("li")).toHaveCount(4);
  await expect(page.locator("#quick-target")).toHaveValue("sword");
  await dialog.getByRole("button", { name: "Use this build" }).click();
  await expect(page.locator("#quick-target")).toHaveValue("pickaxe");
  await expect(page.getByText("0 of 4 steps complete")).toBeVisible();
  await page.getByRole("button", { name: "Restore previous plan" }).click();
  await expect(page.locator("#quick-target")).toHaveValue("sword");
});

test("a four-book challenge passes a verified new score to the next player", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Anvil challenge", exact: true }).click();
  const dialog = page.getByRole("dialog");
  const press = (name: string | RegExp) => dialog.getByRole("button", { name, exact: true }).click();
  const merge = async (name: string) => {
    await press(name);
    await press(/^Merge ·/u);
  };
  const invitation = async () => {
    await press("Copy challenge");
    await expect(dialog.getByText("Score and challenge link copied.")).toBeVisible();
    return (await page.evaluate(() => navigator.clipboard.readText())).trim().split("\n").at(-1)!;
  };
  for (const name of ["Efficiency V", "Fortune III", "Unbreaking III", "Mending I"]) await merge(name);
  const first = await invitation();
  expect(first).toContain("#relay=v1-");
  await page.goto(first);
  await expect(dialog.getByText(/Friend’s score/)).toContainText("27 levels");
  await expect(dialog.getByText(/Best order/)).toHaveCount(0);
  await merge("Efficiency V");
  await press("Undo");
  await merge("Fortune III");
  await press("Merge books");
  await press("Mending I");
  await press("Unbreaking III");
  await press("Swap slots");
  await press("Merge · 2 levels");
  await merge("Mending I + Unbreaking III");
  await merge("Efficiency V");
  await expect(dialog.getByText(/Perfect order/)).toBeVisible();
  const next = await invitation();
  expect(next).toContain("#relay=v1r-");
  await page.setViewportSize({ width: 320, height: 670 });
  await page.goto(next);
  await expect(dialog.getByText(/Friend’s score/)).toContainText("23 levels");
  expect(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  await page.goto("/#relay=v1r-damaged");
  await expect(dialog.getByRole("alert")).toContainText("damaged");
  await press("Close");
  await expect(page.locator("#quick-target")).toHaveValue("");
});

test("all verified examples load their complete draft and calculate successfully", async ({ page }) => {
  const examples = [
    {
      label: "Maxed Sword",
      target: "sword",
      enchantments: [
        "Sharpness",
        "Looting",
        "Sweeping Edge",
        "Knockback",
        "Fire Aspect",
        "Unbreaking",
        "Mending",
      ],
    },
    {
      label: "Fortune Pickaxe",
      target: "pickaxe",
      enchantments: ["Efficiency", "Fortune", "Unbreaking", "Mending"],
    },
    {
      label: "Survival Boots",
      target: "boots",
      enchantments: [
        "Protection",
        "Feather Falling",
        "Depth Strider",
        "Soul Speed",
        "Thorns",
        "Unbreaking",
        "Mending",
      ],
    },
  ] as const;

  await page.goto("/");
  for (const example of examples) {
    await page.getByRole("button", { name: example.label, exact: true }).click();
    await expect(page.getByLabel("Target item")).toHaveValue(example.target);
    const selected = page.locator(".selected-enchantments");
    for (const enchantment of example.enchantments) {
      await expect(selected.getByText(enchantment, { exact: true })).toBeVisible();
    }

    await page.getByRole("button", { name: "Calculate Anvil Order" }).click();
    await expect(page.getByRole("heading", { name: "Your anvil work order" })).toBeVisible();
    await expect(page.locator(".quality-badge", { hasText: "Exact Optimal" })).toBeVisible();
  }
});

test("search adds an enchantment with keyboard input and exposes incompatibility", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Target item").selectOption("pickaxe");

  const search = page.getByLabel("Add enchantment");
  await search.fill("forTUNE");
  const fortune = page.getByRole("option", { name: /^Fortune\s+Max level:/u });
  await expect(fortune).toBeVisible();
  await fortune.focus();
  await page.keyboard.press("Enter");
  await expect(page.locator(".selected-enchantments").getByText("Fortune", { exact: true })).toBeVisible();

  await search.fill("silk touch");
  await expect(page.getByRole("option", { name: /Silk Touch.*Incompatible/u })).toBeDisabled();
  await page.keyboard.press("Escape");
  await expect(search).toHaveValue("");
  await expect(page.getByLabel("Available enchantments")).toBeHidden();
});

test("Inventory Plan accepts a mixed book and warns about discarded enchantments", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("tab", { name: "Inventory Plan" }).click();
  await page.getByLabel("Target item").selectOption("sword");
  await expect(
    page.getByText(
      "Sacrifice books must be mutually compatible unless the target item already determines which conflicting enchantment is kept.",
    ),
  ).toBeVisible();
  await page.getByRole("button", { name: "+ Add enchanted book" }).click();

  const book = page.getByRole("group", { name: "Book 1 enchantments" });
  await addEnchantment(book, "Mending");
  await addEnchantment(book, "Power");
  await page.locator("#book-1-prior-work").fill("3");
  await page.getByRole("button", { name: "Calculate Anvil Order" }).click();

  await expect(page.getByRole("heading", { name: "Your anvil work order" })).toBeVisible();
  await expect(page.getByText("Total Levels").locator("..").getByText("9", { exact: true })).toBeVisible();
  await expect(page.locator(".anvil-slot").getByText("Book 1", { exact: true })).toBeVisible();
  await expect(page.getByText(/Power V was not applicable to Sword and was discarded/u)).toBeVisible();
});

test("Quick and Inventory keep independent drafts across tab switches", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Target item").selectOption("sword");
  await addEnchantment(page, "Sharpness");

  await page.getByRole("tab", { name: "Inventory Plan" }).click();
  await page.getByLabel("Target item").selectOption("pickaxe");
  await page.getByRole("button", { name: "+ Add enchanted book" }).click();
  await addEnchantment(
    page.getByRole("group", { name: "Book 1 enchantments" }),
    "Mending",
  );
  await page.locator("#book-1-prior-work").fill("2");

  await page.getByRole("tab", { name: "Quick Plan" }).click();
  await expect(page.getByLabel("Target item")).toHaveValue("sword");
  await expect(page.getByLabel("Sharpness level")).toHaveValue("5");

  await page.getByRole("tab", { name: "Inventory Plan" }).click();
  await expect(page.getByLabel("Target item")).toHaveValue("pickaxe");
  await expect(page.locator("#book-1-prior-work")).toHaveValue("2");
  await expect(
    page.locator(".selected-enchantments").getByText("Mending", { exact: true }),
  ).toBeVisible();
});

test("loading an example preserves the Inventory draft", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("tab", { name: "Inventory Plan" }).click();
  await page.getByLabel("Target item").selectOption("pickaxe");
  await page.getByRole("button", { name: "+ Add enchanted book" }).click();
  await addEnchantment(
    page.getByRole("group", { name: "Book 1 enchantments" }),
    "Mending",
  );
  await page.locator("#book-1-prior-work").fill("2");

  await page.getByRole("tab", { name: "Quick Plan" }).click();
  await page.getByRole("button", { name: "Maxed Sword", exact: true }).click();
  await expect(page.getByLabel("Target item")).toHaveValue("sword");

  await page.getByRole("tab", { name: "Inventory Plan" }).click();
  await expect(page.getByLabel("Target item")).toHaveValue("pickaxe");
  await expect(page.locator("#book-1-prior-work")).toHaveValue("2");
  await expect(
    page.locator(".selected-enchantments").getByText("Mending", { exact: true }),
  ).toBeVisible();
});

test("a Quick share link replaces only Quick while preserving saved Inventory", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Target item").selectOption("sword");
  await addEnchantment(page, "Sharpness");

  await page.getByRole("tab", { name: "Inventory Plan" }).click();
  await page.getByLabel("Target item").selectOption("pickaxe");
  await page.getByRole("button", { name: "+ Add enchanted book" }).click();
  await addEnchantment(
    page.getByRole("group", { name: "Book 1 enchantments" }),
    "Mending",
  );
  await page.locator("#book-1-prior-work").fill("2");

  await expect
    .poll(() => page.evaluate((key) => localStorage.getItem(key), SAVED_PLAN_KEY))
    .toContain('"pickaxe"');

  const sharedQuick = {
    schemaVersion: 1,
    plannerMode: "quick",
    optimizeMode: "preserve-future-work",
    targetItemId: "bow",
    enchantments: [{ enchantmentId: "power", level: 5 }],
  };
  await page.goto(`/${planHash(sharedQuick)}`);
  await expect(page.getByLabel("Target item")).toHaveValue("bow");

  await page.getByRole("tab", { name: "Inventory Plan" }).click();
  await expect(page.getByLabel("Target item")).toHaveValue("pickaxe");
  await expect(page.locator("#book-1-prior-work")).toHaveValue("2");

  await page.reload();
  await page.getByRole("tab", { name: "Inventory Plan" }).click();
  await expect(page.getByLabel("Target item")).toHaveValue("pickaxe");
  await expect(page.locator("#book-1-prior-work")).toHaveValue("2");
});

test("validation and Too Expensive diagnostics are visible", async ({ page }) => {
  const conflict = {
    schemaVersion: 1,
    plannerMode: "quick",
    optimizeMode: "least-total-levels",
    targetItemId: "pickaxe",
    enchantments: [
      { enchantmentId: "fortune", level: 3 },
      { enchantmentId: "silk_touch", level: 1 },
    ],
  };
  await page.goto(`/${planHash(conflict)}`);
  await expect(page.locator(".inline-alert")).toContainText(
    "Fortune and Silk Touch cannot be used together",
  );
  await expect(page.getByLabel("Target item")).toHaveValue("");

  await page.goto(`/${planHash(inventoryState({ targetPriorWork: 5, bookPriorWork: 3 }))}`);
  await page.getByRole("button", { name: "Calculate Anvil Order" }).click();
  await expect(page.getByRole("heading", { name: "No Survival-legal plan exists" })).toBeVisible();
  await expect(
    page.locator(".result-panel").getByText("Too Expensive", { exact: true }),
  ).toBeVisible();
  await expect(page.getByText("40 levels", { exact: true })).toBeVisible();
  await expect(page.locator(".result-panel").getByRole("checkbox")).toHaveCount(0);
});

test("LocalStorage restoration and Clear Saved Plan are deterministic", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Target item").selectOption("sword");
  await addEnchantment(page, "Mending");
  await expect.poll(() => page.evaluate((key) => localStorage.getItem(key), SAVED_PLAN_KEY)).toContain('"sword"');

  await page.reload();
  await expect(page.getByLabel("Target item")).toHaveValue("sword");
  await expect(page.getByRole("button", { name: /^Mending / })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Clear Saved Plan" }).click();
  await expect(page.getByRole("status")).toContainText("Saved plan cleared");
  await expect.poll(() => page.evaluate((key) => localStorage.getItem(key), SAVED_PLAN_KEY)).toBeNull();

  await page.reload();
  await expect(page.getByLabel("Target item")).toHaveValue("");
});

test("a long Worker search can be cancelled without losing inputs", async ({ page }) => {
  await page.goto(`/${planHash(inventoryState({ sacrificeCount: 32 }))}`);
  await expect(page.getByText("32 / 32 materials")).toBeVisible();
  await page.getByRole("button", { name: "Calculate Anvil Order" }).click();
  await page.getByRole("button", { name: "Cancel calculation" }).click();
  await expect(
    page.getByText("Calculation cancelled. Your inputs are unchanged.", { exact: true }),
  ).toBeVisible();
  await expect(page.getByLabel("Target item")).toHaveValue("sword");
});

test("layout, controls, and planner tabs work with keyboard input", async ({ page }) => {
  await page.goto("/");
  const viewportWidth = await page.evaluate(() => window.innerWidth);
  const layout = await page.locator(".result-panel").evaluate((element) => ({
    position: getComputedStyle(element).position,
    bodyWidth: document.body.scrollWidth,
    viewportWidth: window.innerWidth,
  }));
  expect(layout.bodyWidth).toBeLessThanOrEqual(layout.viewportWidth);
  expect(layout.position).toBe(viewportWidth > 900 ? "sticky" : "static");

  const quickTarget = page.getByLabel("Target item");
  expect((await quickTarget.boundingBox())?.height).toBeGreaterThanOrEqual(44);
  const inventoryTab = page.getByRole("tab", { name: "Inventory Plan" });
  await inventoryTab.focus();
  await page.keyboard.press("Enter");
  await expect(inventoryTab).toHaveAttribute("aria-selected", "true");
  await expect(page.getByLabel("Prior-work count").first()).toBeVisible();
});

test("guide pages expose their SEO contract, worked content, and calculator CTA", async ({ page }) => {
  const guides = [
    {
      path: "/minecraft-prior-work-penalty",
      h1: "Minecraft Prior Work Penalty",
    },
    {
      path: "/minecraft-anvil-too-expensive",
      h1: "Minecraft Anvil Too Expensive",
    },
  ] as const;

  for (const guide of guides) {
    const response = await page.goto(guide.path);
    expect(response?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1, name: guide.h1 })).toBeVisible();
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      `${SEO_ORIGIN}${guide.path}`,
    );
    if (guide.path === "/minecraft-prior-work-penalty") {
      await expect(page.getByRole("table", { name: "Prior-work penalty values" })).toBeVisible();
    } else {
      await expect(
        page.getByRole("heading", {
          level: 2,
          name: "Survival Boots with seven fresh books",
        }),
      ).toBeVisible();
    }
    const cta = page.getByRole("link", { name: "Open the Minecraft Enchantment Calculator" });
    const href = new URL((await cta.getAttribute("href"))!, SEO_ORIGIN);
    expect(href.hash).toBe("#calculator");
    expect(href.searchParams.get("guide_source")).toBe(guide.path.endsWith("penalty") ? "prior_work" : "too_expensive");
    await cta.click();
    await expect(page).toHaveURL(/\/#calculator$/u);
    await expect(page.locator("#calculator")).toBeVisible();
  }
});

test("the enchantment reference filters data and loads a verified build", async ({ page }) => {
  const response = await page.goto("/minecraft-enchantments");
  expect(response?.status()).toBe(200);
  await expect(
    page.getByRole("heading", { level: 1, name: "Minecraft Enchantments Reference" }),
  ).toBeVisible();
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    `${SEO_ORIGIN}/minecraft-enchantments`,
  );

  await page.getByRole("combobox", { name: "Filter by item" }).selectOption("bow");
  await expect(page.getByTestId("enchantment-ledger").getByRole("heading", { name: "Power" })).toBeVisible();
  await expect(page.getByTestId("enchantment-ledger").getByRole("heading", { name: "Density" })).toHaveCount(0);

  await page.getByRole("link", { name: "Load Maxed Sword in calculator" }).click();
  await expect(page).toHaveURL(/#plan=v1\./u);
  await expect(page.getByLabel("Target item")).toHaveValue("sword");
  await expect(page.getByLabel("Sharpness level")).toHaveValue("5");
});

test("the open-source license is available without runtime filesystem access", async ({ page }) => {
  const response = await page.goto("/licenses");
  expect(response?.status()).toBe(200);
  await expect(page.getByRole("heading", { name: "Open Source Licenses" })).toBeVisible();
  await expect(page.getByText(/Copyright \(c\) 2021 Cal Henderson/i)).toBeVisible();
});

test("throwing disc announcement status fits in the first desktop screen", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/minecraft-throwing-disc");
  await expect(page.locator(".page-lede")).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole("complementary", { name: "Throwing disc announcement status" })).toBeInViewport({ ratio: 1 });
});

test("homepage and guide pages have no horizontal overflow at 320px", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/");
  await page.getByRole("button", { name: "Maxed Sword" }).click();
  await page.getByRole("button", { name: "Review 7 books" }).click();
  await page.getByRole("button", { name: "Calculate Anvil Order" }).click();
  await expect(page.getByText("0 of 7 steps complete")).toBeVisible();
  await expectNoHorizontalOverflow(page);
  await page.getByRole("button", { name: "Edit as Inventory Plan" }).click();
  await expect(page.getByText("7 / 32 materials")).toBeVisible();
  await expectNoHorizontalOverflow(page);
  for (const path of [
    "/",
    "/minecraft-prior-work-penalty",
    "/minecraft-anvil-too-expensive",
    "/minecraft-packed-ice-bricks",
    "/minecraft-enchantments",
    "/minecraft-silk-touch-vs-fortune",
    "/minecraft-pickaxe-enchantments",
    "/minecraft-throwing-disc",
    ...NEW_GUIDE_PATHS,
  ]) {
    const response = await page.goto(path);
    expect(response?.status(), path).toBe(200);
    await expectNoHorizontalOverflow(page);
  }
});

test("server HTML, canonical metadata, sitemap, and legal robots match the SEO contract", async ({ page, request }) => {
  const response = await request.get("/");
  const html = await response.text();
  expect(html.indexOf("Minecraft Enchantment Calculator")).toBeLessThan(html.indexOf("Build your anvil plan"));
  expect(html.indexOf("Build your anvil plan")).toBeLessThan(html.indexOf("Why Enchantment Order Matters"));
  expect(html).toContain('"@type":"WebApplication"');

  await page.goto("/#plan=v1.damaged");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", SEO_ORIGIN);
  await expect(page.locator(".inline-alert")).toContainText("damaged or incomplete");

  const sitemap = await (await request.get("/sitemap.xml")).text();
  const sitemapUrls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/gu)].map(
    (match) => match[1],
  );
  expect(sitemapUrls).toEqual([
    SEO_ORIGIN,
    `${SEO_ORIGIN}/about`,
    `${SEO_ORIGIN}/minecraft-prior-work-penalty`,
    `${SEO_ORIGIN}/minecraft-anvil-too-expensive`,
    `${SEO_ORIGIN}/minecraft-enchantments`,
    `${SEO_ORIGIN}/minecraft-packed-ice-bricks`,
    `${SEO_ORIGIN}/minecraft-silk-touch-vs-fortune`,
    `${SEO_ORIGIN}/minecraft-pickaxe-enchantments`,
    `${SEO_ORIGIN}/minecraft-throwing-disc`,
    ...NEW_GUIDE_PATHS.map(path => `${SEO_ORIGIN}${path}`),
  ]);
  for (const noindexPath of ["privacy", "terms", "disclaimer", "licenses"]) {
    expect(sitemap).not.toContain(`<loc>${SEO_ORIGIN}/${noindexPath}</loc>`);
  }

  const robots = await (await request.get("/robots.txt")).text();
  expect(robots).toContain(`Host: ${SEO_ORIGIN}`);
  expect(robots).toContain(`Sitemap: ${SEO_ORIGIN}/sitemap.xml`);

  await page.goto("/privacy");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex, follow/u);
  await page.goto("/about");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /index, follow/u);
});
