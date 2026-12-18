import { test, expect, element, action, download, upload, text, review } from "./tools.ts";
import { readFileSync } from "node:fs";
import { unzipSync } from "fflate";
import { parseCatalog, type Library } from "../../src/art/catalog.ts";
import { header } from "../../src/art/raster.ts";
import { sha256 } from "../../src/cli/library.ts";

const dir = review ? "dist/review/" : "dist/public/";
const built: Library = JSON.parse(readFileSync(dir + "catalog.json", "utf8"));
const list = built.items;
const finished = list.filter((c) => c.sticker);

test("collection has real previews, favorites survive reload and individual downloads match disk", async ({
  page,
}) => {
  await page.goto("/");
  await expect(element(page, "edition")).toContainText(review ? "审阅" : "表情工房");
  await expect(page.locator("#grid article")).toHaveCount(list.length);
  if (review) {
    await expect(page.locator(".hero-copy p")).toContainText("审阅");
    await expect(page.locator(".hero-copy p")).not.toContainText("发给朋友");
  }
  expect(list.length).toBeGreaterThan(0);
  expect(
    await page.evaluate(async () => {
      const imgs = [...document.querySelectorAll<HTMLImageElement>("#grid img")];
      await Promise.all(
        imgs.map((i) => {
          i.loading = "eager";
          return i.decode();
        }),
      );
      return imgs.every((i) => i.naturalWidth > 0);
    }),
  ).toBe(true);
  await action(page, "fav").first().click();
  await page.reload();
  await expect(action(page, "fav").first()).toHaveAttribute("aria-pressed", "true");
  await element(page, "starred").click();
  await expect(page.locator("#grid article")).toHaveCount(1);
  await action(page, "detail").first().click();
  if (list[0].kind === "editable") await action(page, "raw").click();
  const raw = await download(page, action(page, "save-one"));
  expect(sha256(raw.bytes)).toBe(sha256(readFileSync(dir + list[0].raw)));
});

test("the three downloads are consistent and the whole art archive reimports", async ({ page }) => {
  test.setTimeout(160000);
  await page.goto("/");
  await element(page, "resources").click();
  if (finished.length) {
    const stickers = unzipSync((await download(page, page.locator("dialog [data-do=pack]"))).bytes);
    expect(Object.keys(stickers).filter((k) => k.endsWith(".png"))).toHaveLength(finished.length);
    for (const card of finished) {
      const data = stickers[card.id + ".png"];
      expect(sha256(data)).toBe(sha256(readFileSync(dir + card.sticker)));
      if (card.kind === "editable") expect(header(data).width).toBe(512);
    }
  }
  if (finished.length) {
    for (const id of ["overview", "chat-proof"]) {
      const sheet = await download(page, action(page, id));
      expect(sha256(sheet.bytes)).toBe(sha256(readFileSync(dir + id + ".png")));
    }
  }
  const kit = unzipSync((await download(page, action(page, "skill"))).bytes);
  const refs = JSON.parse(text(kit["blue-fat-fish/assets/references.json"]));
  expect(refs.edition).toBe(review ? "review" : "public");
  for (const r of refs.images)
    expect(header(kit["blue-fat-fish/" + r.file]).width).toBeLessThanOrEqual(800);
  const archive = await download(page, action(page, "all-art"));
  const art = unzipSync(archive.bytes);
  const manifest = parseCatalog(JSON.parse(text(art["catalog.json"])));
  expect(manifest).toHaveLength(list.length);
  await page.keyboard.press("Escape");
  await upload(page, page.locator(".import-trigger"), {
    name: "art.zip",
    mimeType: "application/zip",
    buffer: archive.bytes,
  });
  await expect(page.locator(".mine-stamp")).toHaveCount(list.length, { timeout: 90000 });
  await expect(page.locator("#grid article")).toHaveCount(list.length * 2);
  await expect(page.locator("#grid .caption-label").first()).toHaveText(list[0].title);
});
