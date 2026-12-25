import { expect, test } from "@playwright/test";

test("finds the stable ice recipes and uses the guide without horizontal scrolling", async ({ page }) => {
  if (test.info().project.name === "mobile-chromium") await page.setViewportSize({ width: 360, height: 640 });
  await page.goto("/minecraft-packed-ice-bricks");
  await expect(page.getByRole("heading", { name: "Minecraft Packed Ice Bricks" })).toBeVisible();
  const versions = page.getByRole("list", { name: "Checked game versions" });
  await expect(versions).toContainText("Java 26.4");
  await expect(versions).toContainText("Bedrock 26.70");

  const shortcuts = page.getByRole("navigation", { name: "Recipe shortcuts" });
  for (const label of ["Crafting table", "Stonecutter", "Silk Touch rules"]) {
    const target = shortcuts.getByRole("link", { name: label });
    await expect(target).toBeInViewport();
    const bounds = await target.boundingBox();
    expect(bounds?.height).toBeGreaterThanOrEqual(44);
  }

  const bricks = page.getByRole("button", { name: "Packed Ice Bricks", exact: true });
  await expect(bricks).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Packed Ice Brick Stairs" }).click();
  await page.getByRole("link", { name: "9 × 9 Christmas tree base" }).click();
  await expect(page.locator("#tree-base")).toBeInViewport();
  await page.getByRole("button", { name: "Calculate 81 bricks" }).click();
  await expect(bricks).toBeInViewport();
  await expect(bricks).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("spinbutton", { name: "Quantity" })).toHaveValue("81");
  const routes = page.locator('[data-guide-tool="ice-materials"] dd');
  await expect(routes).toContainText(["or 756 regular Ice", "or 729 regular Ice"]);
  await expect(page.getByText("(3 spare)")).toBeVisible();

  await shortcuts.getByRole("link", { name: "Stonecutter" }).click();
  await expect(page).toHaveURL(/#stonecutter$/);
  const stonecutter = page.getByRole("table", { name: "Outputs per stonecutter input" });
  await expect(stonecutter.getByRole("row", { name: "Slabs 2 2" })).toBeInViewport();
  await expect(stonecutter.getByRole("row", { name: "Bricks 1 Not available" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  const bounds = await stonecutter.boundingBox();
  expect(bounds).not.toBeNull();
  expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(await page.evaluate(() => window.innerWidth));

  const question = page.getByText("Do I have to craft bricks before using a stonecutter?", { exact: true });
  await question.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByText(/An existing brick can be cut into slabs/)).toBeVisible();
  await expect(page.getByRole("link", { name: "Load Silk Touch Pickaxe" })).toHaveAttribute("href", /#plan=v1\./);
  await expect(page.getByText("The calculator uses Java Edition 26.4.1 anvil rules.")).toBeVisible();
});
