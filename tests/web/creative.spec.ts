import { expect, test, element, action, upload, imageFile, ready, download, text } from "./tools.ts";
import { unzipSync } from "fflate";
import { header } from "../../src/art/raster.ts";

test("custom recipe to asset handoff, no hidden sample references, then caption and compare", async ({
  page,
}) => {
  await page.goto("/#ai");
  const refs = [imageFile("customer-private-name.png", 650), imageFile("other-name.png", 540)];
  await upload(page, action(page, "import-ref").first(), refs);
  await expect(element(page, "refnote")).toContainText("本地图 1、本地图 2");
  await expect(page.locator("#references button[aria-pressed=true]")).toHaveCount(2);
  await element(page, "line").fill("我先溜了！");
  await action(page, "infer").click();
  await expect(page.locator("[data-value=rush]")).toHaveAttribute("aria-pressed", "true");
  await element(page, "scene").fill("抱着一条巨大的法棍滑行");
  await element(page, "custom-character").check();
  await expect(element(page, "prompt")).toHaveValue(/抱着一条巨大的法棍滑行/);
  await expect(element(page, "prompt")).not.toHaveValue(/女仆|行李箱|我先溜了！/);
  const file = await download(page, action(page, "save-brief"));
  const entries = unzipSync(file.bytes);
  expect(Object.keys(entries).sort()).toEqual([
    "CREDITS.txt",
    "README.txt",
    "plan.json",
    "prompt.txt",
    "reference-1.png",
    "reference-2.png",
  ]);
  expect(header(entries["reference-1.png"]).width).toBe(650);
  expect(header(entries["reference-2.png"]).width).toBe(540);
  expect(text(entries["prompt.txt"])).not.toContain("我先溜了！");
  expect(JSON.parse(text(entries["plan.json"]))).toMatchObject({
    caption: "我先溜了！",
    mood: "rush",
    portrait: "custom",
    references: 2,
    layout: "top",
  });
  expect(file.bytes.includes("private-name")).toBe(false);
  expect(file.bytes.includes("discard-me")).toBe(false);
  await upload(page, action(page, "import-result"), imageFile("new.png", 610));
  await expect(page).toHaveURL(/#make\/local-/);
  await ready(page);
  await expect(element(page, "caption")).toHaveValue("我先溜了！");
  await expect(page.locator("[data-value=top]")).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("[data-value=arch]")).toHaveAttribute("aria-pressed", "true");
  await action(page, "review").click();
  await expect(element(page, "compare-with")).toHaveValue("local-1");
  await expect(element(page, "save-proof")).toBeEnabled();
});

test("reference order and role assignment are explicit; invalid dialogue blocks export", async ({
  page,
}) => {
  await page.goto("/#ai");
  await upload(page, action(page, "import-ref").first(), [
    imageFile(),
    imageFile("b.png", 538),
    imageFile("c.png", 555),
  ]);
  await expect(element(page, "prompt")).toHaveValue(/图 3 只参考/);
  const first = page.locator("#references [data-id=local-1]");
  await first.click();
  await expect(element(page, "prompt")).not.toHaveValue(/图 3 只参考/);
  await first.click();
  await expect(element(page, "refnote")).toContainText("本地图 2、本地图 3、本地图 1");
  await element(page, "line").fill("太".repeat(19));
  await expect(action(page, "save-brief")).toBeDisabled();
  await expect(element(page, "ai-warning")).toContainText("18");
  await element(page, "line").fill("啊");
  await expect(action(page, "save-brief")).toBeEnabled();
  const photo = await download(page, action(page, "get-ref"));
  expect(header(photo.bytes).width).toBe(538);
});

test("scene examples can be edited and never replace manual references", async ({ page }) => {
  await page.goto("/#ai");
  await upload(page, action(page, "import-ref").first(), imageFile("example.png", 600));
  await expect(element(page, "refnote")).toContainText("本地图 1");
  await page.locator(".scene-examples summary").click();
  await page.locator("[data-do=idea][data-id=fishbreak]").click();
  await expect(element(page, "line")).toHaveValue("摸鱼中");
  await expect(element(page, "scene")).toHaveValue(/戳出一个浅窝/);
  await expect(element(page, "prompt")).toHaveValue(/小鱼翻白眼/);
  await expect(page.locator("#references [aria-pressed=true]")).toHaveCount(1);
  await expect(element(page, "refnote")).toHaveText("已按顺序选择 本地图 1");
  await element(page, "scene").fill("改为举着小风车");
  await expect(element(page, "prompt")).not.toHaveValue(/小鱼翻白眼/);
});
