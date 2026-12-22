import { expect, test } from "@playwright/test";

test("direct enchanting eligibility follows the target and a shared table setup survives reopening", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"], { origin: "http://127.0.0.1:3000" });
  await page.goto("/minecraft-enchantments");
  const item = page.getByLabel("Filter by item");
  const ledger = page.getByTestId("enchantment-ledger");
  const thorns = ledger.getByRole("heading", { name: "Thorns" });
  await page.locator('button[data-gear="boots"]').click();
  await expect(thorns).toBeVisible();
  await page.getByLabel("Filter by availability").selectOption("table");
  await expect(thorns).toHaveCount(0);
  await expect(ledger.getByRole("heading", {name:"Feather Falling"})).toBeVisible();
  await item.selectOption("chestplate");
  await expect(thorns).toBeVisible();
  await item.selectOption("axe");
  await expect(ledger.getByRole("heading", { name:"Sharpness" })).toHaveCount(0);
  await page.getByRole("link", { name:"Check enchanting table odds" }).click();
  await expect(page.locator("#table-odds h2")).toContainText("Axe odds");
  await page.getByRole("button", { name:"Reset table" }).click();
  await expect(page.getByRole("row", {name:/Fortune III/})).toContainText("19.4%");
  const shelves = page.locator("#table-shelves");
  await shelves.press("ArrowLeft");
  await page.getByRole("button", { name:/Middle slot/ }).click();
  await page.getByRole("button", { name:"Copy setup link" }).click();
  await expect(page.getByRole("button", {name:"Link copied"})).toBeVisible();
  const share = await page.evaluate(() => navigator.clipboard.readText());
  expect(new URL(share).origin).toBe(new URL(page.url()).origin);
  expect(share).toContain("#item=pickaxe&material=diamond&shelves=14&slot=2");
  await page.goto("/");
  await page.goto(share);
  await expect(shelves).toHaveValue("14");
  await expect(page.getByRole("button", { name:/Middle slot/ })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", {name:"Reset table"}).click();
  await page.getByLabel("What you got").selectOption({ label:"Fortune III" });
  await page.getByLabel("Add a book").selectOption("mending");
  await page.getByRole("link", {name:"Open inventory plan"}).click();
  await expect(page.locator("#inventory-target")).toHaveValue("pickaxe");
  await expect(page.locator(".target-card .selected-enchantments")).toContainText("Fortune");
  await expect(page.locator(".ingredient-list")).toContainText("Mending");
  await page.getByRole("button", {name:"Calculate Anvil Order"}).click();
  await expect(page.locator(".result-metrics dd").first()).toHaveText("2");
});

test("a phone can open both mining builds in the first screen and zoom a real guide image", async ({ page }) => {
  await page.setViewportSize({ width:390, height:844 });
  await page.goto("/minecraft-pickaxe-enchantments");
  for (const name of ["Load Fortune Pickaxe", "Load Silk Touch Pickaxe"]) {
    await expect(page.getByRole("link", {name})).toBeInViewport({ratio:1});
  }
  await page.locator("#anvil-order").getByRole("checkbox").first().check();
  await expect(page.locator("#anvil-order")).toContainText("17 levels left");
  const trigger = page.getByRole("button", {name:/Enlarge screenshot of Fortune/});
  await trigger.click();
  const modal = page.getByRole("dialog");
  await expect(modal.getByRole("img")).toBeVisible();
  await expect(modal.getByRole("button", {name:/Close/})).toBeInViewport();
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
  await expect(page.locator("#anvil-order")).toContainText("17 levels left");
});
