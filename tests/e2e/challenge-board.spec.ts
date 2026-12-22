import { expect, test, type Page } from "@playwright/test";

const base = "http://127.0.0.1:3000";
const arena = "/minecraft-anvil-challenge";
const api = "/api/challenge-board";
async function merge(page: Page, name: string) {
  const play = page.locator("[data-challenge]");
  await play.getByRole("button", { name, exact: true }).click();
  await play.getByRole("button", { name: /^Merge ·/ }).click();
}

test("a posted order can be beaten in another browser and passed along without sharing a player ID", async ({
  page, browser, context, isMobile,
}, testInfo) => {
  const tool = isMobile ? "silk_touch_pickaxe" : "fortune_pickaxe";
  const special = isMobile ? "Silk Touch I" : "Fortune III";
  const first = isMobile ? 25 : 27;
  const best = isMobile ? 21 : 23;
  await context.grantPermissions(["clipboard-read", "clipboard-write"], {origin:base});
  await page.goto(arena + "#" + tool);
  await expect(page.locator("[data-challenge]")).toContainText(special);
  const board = page.locator("#leaderboard");
  await expect(board).toContainText("Local preview");
  await expect(context.cookies()).resolves.not.toContainEqual(expect.objectContaining({ name: "anvil-local" }));
  for (const name of ["Efficiency V", special, "Unbreaking III", "Mending I"]) await merge(page, name);
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name:"Save QR card" }).click();
  const card = await download;
  expect(card.suggestedFilename()).toBe("anvilpilot-pickaxe-challenge.png");
  await card.saveAs(testInfo.outputPath("challenge.png"));
  const saved = page.waitForRequest(req => req.url().endsWith(api) && req.postDataJSON().action === "submit");
  await board.getByText("Post my score").click();
  const payload = (await saved).postDataJSON();
  expect(Object.keys(payload).sort()).toEqual(["action","key","relay"]);
  await expect(board).toContainText("Verified.");
  await expect(board.locator("li[data-mine=true]")).toContainText(first + " lv");
  const cookie = (await context.cookies()).find(c => c.name === "anvil-local")!;
  expect(cookie.httpOnly).toBe(true);
  await page.getByRole("button", {name:"Copy challenge"}).click();
  await expect(page.getByText("Score and challenge link copied.")).toBeVisible();
  const link = (await page.evaluate(() => navigator.clipboard.readText())).trim().split("\n").at(-1)!;
  expect(link).toBe(base + "/" + payload.relay);
  expect(link).not.toContain(cookie.value);
  const friend = await browser.newContext({ permissions:["clipboard-read", "clipboard-write"], viewport:{width:360,height:740} });
  try {
    const other = await friend.newPage();
    await other.goto(link);
    await expect(other.getByText(/Friend’s score/)).toContainText(first + " levels");
    await merge(other, special);
    const click = (name: string) => other.locator("[data-challenge]").getByRole("button", {name,exact:true}).click();
    await click("Merge books");
    await click("Unbreaking III");
    await click("Mending I");
    await click("Merge · 2 levels");
    await merge(other, "Mending I + Unbreaking III");
    await merge(other, "Efficiency V");
    const theirs = other.locator("#leaderboard");
    await expect(theirs).toContainText(first + " lv");
    await expect(theirs.locator("[data-mine=true]")).toHaveCount(0);
    await theirs.getByText("Post my score").click();
    await expect(theirs).toContainText("#1 · " + best + " levels");
    await click("Copy challenge");
    await expect(other.getByText("Score and challenge link copied.")).toBeVisible();
    expect(await other.evaluate(() => navigator.clipboard.readText())).toContain("#relay=v1r-");
    await board.getByRole("button", {name:"Refresh scores"}).click();
    await expect(board).toContainText("#2 · " + first + " levels");
    await theirs.getByText("Remove my score").click();
    await theirs.getByText("Confirm removal").click();
    await expect(theirs).toContainText("Your score has been removed.");
  } finally {
    await friend.close();
  }
  await page.reload();
  await expect(board).toContainText("#1 · " + first + " levels");
  await board.getByText("Remove my score").click();
  await board.getByText("Confirm removal").click();
  await expect(board).toContainText("First place is open");
});

test("the server computes the score itself and rejects invalid runs, board switches and foreign origins", async ({ request, isMobile }) => {
  const version = isMobile ? "26.2" : "26.3";
  const { createHash } = await import("node:crypto");
  const key = createHash("sha256").update(version + "|pickaxe|efficiency5|mending1").digest("hex");
  const relay = "#relay=v1-" + version + "-pickaxe-mending1-efficiency5-0102";
  const data = { action:"submit", key, relay, score:0, levels:-20, alias:"fake" };
  const send = (body: object, origin = base) => request.post(api, { data:body, headers:{origin} });
  expect((await send(data, "https://example.invalid")).status()).toBe(403);
  expect((await send({...data, key:"a".repeat(64)})).status()).toBe(400);
  expect((await send({...data, relay:relay.slice(0,-1)+"1"})).status()).toBe(400);
  expect((await send({...data, relay:"x".repeat(2048)})).status()).toBe(400);
  const response = await send(data);
  expect(response.ok()).toBeTruthy();
  expect(response.headers()["cache-control"]).toContain("no-store");
  const entry = (await response.json()).personal;
  expect(entry.levels).toBe(8);
  expect(entry.alias).not.toBe("fake");
  expect(entry.player).toBeUndefined();
  await send({action:"remove", key});
});
