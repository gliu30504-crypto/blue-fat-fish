import { test, expect, action, element, download, ready, text, upload, imageFile } from "./tools.ts";
import { readFileSync } from "node:fs";
import { sha256 } from "../../src/cli/library.ts";
import { unzipSync } from "fflate";
import { header } from "../../src/art/raster.ts";

test("the clean edition starts with four practice marks, with no private artwork", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".practice .tiles a")).toHaveCount(4);
  const library = await element(page, "library").textContent();
  expect(JSON.parse(library!).items).toHaveLength(0);
  await expect(page.locator("#starred")).toBeHidden();
  await page.locator(".practice .tiles a").nth(2).click();
  await ready(page);
  await expect(element(page, "caption")).toHaveValue("哼！");
  const product = await download(page, action(page, "export"));
  expect(header(product.bytes).width).toBe(512);
  await page.locator("#resources").click();
  const skill = unzipSync((await download(page, action(page, "skill"))).bytes);
  expect(skill["blue-fat-fish/SKILL.md"]).toBeTruthy();
  expect(Object.keys(skill).filter((k) => k.endsWith(".png"))).toHaveLength(0);
});

test("a fresh AI page never invents references", async ({ page }) => {
  await page.goto("/#ai");
  await expect(page.locator("#references .pick")).toHaveCount(0);
  await expect(action(page, "save-brief")).toBeDisabled();
  await expect(action(page, "get-ref")).toBeDisabled();
  await expect(action(page, "copy-prompt")).toBeEnabled();
  await expect(element(page, "refnote")).toContainText("导入");
});

test("a starter ZIP ships four editable sources, vectors and finished PNGs, and reopens offline", async ({
  page,
}) => {
  await page.goto("/offline.html");
  const kit = await download(page, action(page, "practice-kit"));
  expect(kit.name).toBe("blue-fat-fish-practice.zip");
  expect(sha256(kit.bytes)).toBe(sha256(readFileSync("dist/public/blue-fat-fish-practice.zip")));
  const files = unzipSync(kit.bytes);
  expect(text(files["LICENSE"])).toContain("MIT License");
  const catalog = JSON.parse(text(files["catalog.json"]));
  expect(catalog.items).toHaveLength(4);
  for (const c of catalog.items) {
    expect(header(files["stickers/" + c.file]).width).toBe(512);
    expect(header(files["drawings/" + c.file]).width).toBe(800);
    expect(text(files["vectors/" + c.id + ".svg"])).toMatch(/^<svg /);
    expect(sha256(files["drawings/" + c.file])).toBe(c.rights.sha256);
  }
  await upload(page, action(page, "import").first(), {
    name: kit.name,
    mimeType: "application/zip",
    buffer: kit.bytes,
  });
  await expect(page.locator("#grid article")).toHaveCount(4);
  await page.locator("#grid [href^='#make/']").last().click();
  await ready(page);
  await expect(element(page, "caption")).toHaveValue("再睡会");
});

test("exercise mode is opt-in, references the icon and restores the previous plan on replacement", async ({
  page,
}) => {
  await page.goto("/offline.html#ai");
  const original = await element(page, "line").inputValue();
  await action(page, "try-ai").click();
  await expect(element(page, "line")).toHaveValue("马上就到！");
  await expect(element(page, "custom-character")).toBeChecked();
  await expect(element(page, "prompt")).toHaveValue(/泡泡圈/);
  await expect(element(page, "prompt")).not.toHaveValue(/女仆|行李箱|马上就到/);
  const data = unzipSync((await download(page, action(page, "save-brief"))).bytes);
  expect(JSON.parse(text(data["plan.json"]))).toMatchObject({
    portrait: "custom",
    mood: "rush",
    references: 2,
  });
  expect(header(data["reference-1.png"]).width).toBe(800);
  expect(header(data["reference-2.png"]).width).toBe(800);
  await upload(page, action(page, "import-ref").first(), imageFile("my-drawing.png", 620));
  await expect(element(page, "line")).toHaveValue(original);
  await expect(element(page, "custom-character")).not.toBeChecked();
  await expect(element(page, "prompt")).not.toHaveValue(/泡泡圈|圆滚滚的小蓝鱼/);
  await expect(element(page, "refnote")).toContainText("本地图 5");
  const mine = unzipSync((await download(page, action(page, "save-brief"))).bytes);
  expect(header(mine["reference-1.png"]).width).toBe(620);
  expect(mine["reference-2.png"]).toBeUndefined();
});

test("one tap loads the demo gallery and the original page returns after removal", async ({ page }) => {
  await page.goto("/");
  await action(page, "try-gallery").click();
  await expect(page.locator("#grid article")).toHaveCount(4);
  await action(page, "detail").first().click();
  await action(page, "ai-one").click();
  await expect(element(page, "custom-character")).toBeChecked();
  await expect(element(page, "prompt")).not.toHaveValue(/女仆/);
  await page.locator('nav [data-page="gallery"]').click();
  await action(page, "remove-local").click();
  await action(page, "confirm-remove").click();
  await expect(action(page, "try-gallery")).toBeVisible();
  await page.locator('nav [data-page="ai"]').click();
  await expect(action(page, "try-ai")).toBeVisible();
  await expect(element(page, "custom-character")).not.toBeChecked();
  await expect(element(page, "prompt")).not.toHaveValue(/圆滚滚的小蓝鱼/);
});
