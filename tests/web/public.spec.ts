import { test, expect, action, element, download, ready } from "./tools.ts";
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
