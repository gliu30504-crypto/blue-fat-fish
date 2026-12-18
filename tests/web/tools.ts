import { test as base, expect, type Page, type Locator } from "@playwright/test";
import { readFileSync } from "node:fs";
import { fixture, withChunk } from "../support.ts";

export { expect };
export const review = process.env.FISH_REVIEW === "1";

export const test = base.extend<{ browserHealth: void }>({
  browserHealth: [
    async ({ page, baseURL }, use) => {
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message.slice(0, 240)));
      page.on("request", (req) => {
        if (/^https?:/.test(req.url()) && new URL(req.url()).origin !== baseURL)
          errors.push("unexpected remote request");
      });
      await use();
      expect(errors).toEqual([]);
    },
    { auto: true },
  ],
});
export const action = (page: Page, id: string) => page.locator('[data-do="' + id + '"]');
export const element = (page: Page, key: string) => page.locator("#" + key);
export const imageFile = (name = "private-name.png", dimension = 640, color = "#334e9d") => ({
  name,
  mimeType: "image/png",
  buffer: withChunk(fixture(dimension, dimension, color).toBuffer("image/png")),
});
export async function upload(
  page: Page,
  trigger: Locator,
  files: Parameters<import("@playwright/test").FileChooser["setFiles"]>[0],
) {
  const [chooser] = await Promise.all([page.waitForEvent("filechooser"), trigger.click()]);
  await chooser.setFiles(files);
}
export async function download(page: Page, trigger: Locator) {
  const [f] = await Promise.all([page.waitForEvent("download"), trigger.click()]);
  const fullPath = await f.path();
  expect(await f.failure()).toBeNull();
  return { name: f.suggestedFilename(), bytes: readFileSync(fullPath) };
}
export async function ready(page: Page) {
  await expect(action(page, "export")).toBeEnabled();
  await expect(element(page, "loading")).toBeHidden();
  await page.evaluate(() => document.fonts.ready.then(() => true));
}
export async function make(page: Page) {
  await page.goto("/#make");
  await ready(page);
}
export const firstImport = (page: Page) => action(page, "import").first();
export const text = (bytes: Uint8Array) => new TextDecoder().decode(bytes);
