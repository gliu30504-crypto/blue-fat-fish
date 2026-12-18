import {
  test,
  expect,
  action,
  element,
  imageFile,
  firstImport,
  upload,
  download,
  text,
} from "./tools.ts";
import { unzipSync, zipSync } from "fflate";
import { header } from "../../src/art/raster.ts";
import { parseCatalog } from "../../src/art/catalog.ts";

test("bulk import, label work types, search and export originals without covering existing text", async ({
  page,
}) => {
  await page.goto("/");
  const batch = Array.from({ length: 28 }, (_, i) => imageFile("personal-" + i + ".png", 96 + i));
  const bytes = zipSync(Object.fromEntries(batch.map((f) => ["folder/" + f.name, f.buffer])), {
    level: 6,
  });
  await upload(page, firstImport(page), {
    name: "images.zip",
    mimeType: "application/zip",
    buffer: Buffer.from(bytes),
  });
  await expect(page.locator(".local-notice")).toContainText("28 张");
  await expect(page.locator(".mine-stamp")).toHaveCount(28);
  await action(page, "detail").first().click();
  await action(page, "metadata").click();
  await page.locator("[name=title]").fill("周一又来了");
  await page.locator("[name=alt]").fill("带有原台词的一张表情");
  await page.locator("[name=kind]").selectOption("finished");
  await page.locator("[name=mood]").selectOption("flat");
  await page.locator("[name=tags]").fill("打工人，假期");
  await page.locator("#metadata [type=submit]").click();
  await element(page, "search").fill("周一 打工人");
  await expect(page.locator("#grid article")).toHaveCount(1);
  await expect(page.locator("#grid a")).toHaveCount(0);
  const file = await download(page, action(page, "save").first());
  expect(header(file.bytes).width).toBe(96);
  const project = await download(page, page.locator(".local-notice button").first());
  const contents = unzipSync(project.bytes);
  const items = parseCatalog(JSON.parse(text(contents["catalog.json"])));
  expect(items).toHaveLength(28);
  expect(items[0]).toMatchObject({
    kind: "finished",
    title: "周一又来了",
    mood: "flat",
    tags: ["打工人", "假期"],
  });
  expect(project.bytes.includes("personal-")).toBe(false);
  expect(project.bytes.includes("discard-me")).toBe(false);
  await action(page, "remove-local").click();
  await page.locator("#popup .close").click();
  await expect(element(page, "search")).toHaveValue("周一 打工人");
  await element(page, "clear").click();
  await expect(page.locator(".mine-stamp")).toHaveCount(28);
  await action(page, "remove-local").click();
  await action(page, "confirm-remove").click();
  await expect(page.locator(".mine-stamp")).toHaveCount(0);
});

test("broken imports leave the previous selection intact, including non-image masquerades", async ({
  page,
}) => {
  await page.goto("/");
  await upload(page, firstImport(page), imageFile());
  await expect(page.locator(".mine-stamp")).toHaveCount(1);
  const invalid = {
    name: "bad.png",
    mimeType: "image/png",
    buffer: Buffer.from("<svg onload='throw 1' width='50'></svg>"),
  };
  await upload(page, page.locator(".import-trigger"), [imageFile(), invalid]);
  await expect(element(page, "toast")).toContainText("静态");
  await expect(page.locator(".mine-stamp")).toHaveCount(1);
  const corrupt = { name: "bad.zip", mimeType: "application/zip", buffer: Buffer.from("PK bad") };
  await upload(page, page.locator(".import-trigger"), corrupt);
  await expect(element(page, "toast")).toContainText("ZIP");
  await expect(page.locator(".mine-stamp")).toHaveCount(1);
});

test("keyboard shortcut, detail traversal, favorites, pack results and recovery", async ({ page }) => {
  await page.goto("/");
  await upload(page, firstImport(page), [imageFile("one.png"), imageFile("two.png", 512)]);
  await expect(page.locator(".mine-stamp")).toHaveCount(2);
  await page.keyboard.press("/");
  await expect(element(page, "search")).toBeFocused();
  await element(page, "search").fill("本地图");
  await expect(element(page, "match-count")).toHaveText("2 张");
  await action(page, "detail").first().click();
  await expect(element(page, "dialog-title")).toHaveText("本地图 1");
  await page.keyboard.press("ArrowRight");
  await expect(element(page, "dialog-title")).toHaveText("本地图 2");
  await page.locator("dialog .fav").click();
  await action(page, "switch-bg").click();
  await expect(page.locator(".zoom")).toHaveClass(/dark/);
  await page.keyboard.press("Escape");
  await expect(element(page, "popup")).not.toBeVisible();
  await element(page, "starred").click();
  await expect(element(page, "match-count")).toHaveText("1 张");
  const zip = unzipSync((await download(page, element(page, "result-pack"))).bytes);
  expect(Object.keys(zip).filter((k) => k.endsWith(".png"))).toHaveLength(1);
  await action(page, "fav").first().click();
  await expect(element(page, "grid")).toContainText("还没有收藏");
  await action(page, "reset").click();
  await expect(page.locator(".mine-stamp")).toHaveCount(2);
});

test("paste-like characters in filenames and metadata are rendered literally, never interpreted", async ({
  page,
}) => {
  await page.goto("/");
  await upload(page, firstImport(page), imageFile("<img onerror=bad>.png"));
  await expect(page.locator(".mine-stamp")).toHaveCount(1);
  await action(page, "detail").first().click();
  await action(page, "metadata").click();
  const title = '</script><em id="not-element">鱼</em>';
  await page.locator("[name=title]").fill(title);
  await page.locator("#metadata [type=submit]").click();
  await expect(page.locator(".caption-label").first()).toHaveText(title);
  await expect(page.locator("#not-element")).toHaveCount(0);
  await action(page, "detail").first().click();
  await expect(element(page, "dialog-title")).toHaveText(title);
  await expect(page.locator("#not-element")).toHaveCount(0);
});

test("file picker stays connected and accepts the same selection on repeated visits", async ({
  page,
}) => {
  await page.goto("/");
  const source = imageFile("one.png", 344);
  for (let n = 1; n <= 3; n++) {
    await upload(page, firstImport(page), source);
    await expect(page.locator(".mine-stamp")).toHaveCount(n);
    expect(
      await element(page, "file-picker").evaluate(
        (e) => e.isConnected && (e as HTMLInputElement).files?.length === 0,
      ),
    ).toBe(true);
  }
  await page.locator('nav [data-page="ai"]').click();
  await upload(page, action(page, "import-ref").first(), source);
  await expect(element(page, "refnote")).toContainText("本地图 4");
  await upload(page, action(page, "import-result"), source);
  await expect(page).toHaveURL(/#make\/local-5/);
  await expect(element(page, "file-picker")).toHaveValue("");
});
