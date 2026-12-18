import {
  expect,
  test,
  element,
  action,
  upload,
  imageFile,
  ready,
  make,
  download,
  text,
  firstImport,
} from "./tools.ts";
import { unzipSync } from "fflate";
import { header } from "../../src/art/raster.ts";
import { decode } from "../../src/cli/imaging.ts";
import { diagnose } from "../../src/art/pixels.ts";
import { parseCatalog } from "../../src/art/catalog.ts";
import { proofSize } from "../../src/art/proof.ts";

test("editor validates grapheme limits, undo, safe glyph fallback and true transparent output", async ({
  page,
}) => {
  await make(page);
  const caption = element(page, "caption");
  const original = await caption.inputValue();
  await caption.fill("鱼".repeat(19));
  await expect(caption).toHaveAttribute("aria-invalid", "true");
  await expect(action(page, "export")).toBeDisabled();
  await caption.fill("你\n我\n它");
  await expect(element(page, "caption-hint")).toContainText("最多两行");
  await caption.fill("🐟泡泡");
  await expect(element(page, "preflight")).toContainText("字体");
  await expect(element(page, "count")).toHaveText("3 / 18");
  await caption.fill("上班？\n我先溜了！");
  await page.locator('[data-key="font"][data-value="play"]').click();
  await page.locator('[data-key="layout"][data-value="top"]').click();
  await page.locator('[data-key="style"][data-value="berry"]').click();
  await action(page, "chat").click();
  await expect(element(page, "canvas")).toHaveCSS("width", "96px");
  await page.locator("[data-do=bg][data-value=dark]").click();
  await expect(element(page, "stage")).toHaveClass(/dark/);
  for (const side of [240, 512, 1024]) {
    await page.locator('[data-do=size][data-value="' + side + '"]').click();
    const file = await download(page, action(page, "export"));
    const { source } = await decode(file.bytes);
    expect(source.width).toBe(side);
    expect(source.height).toBe(side);
    expect(diagnose(source, "sticker").passed).toBe(true);
  }
  await action(page, "restore").click();
  await expect(caption).toHaveValue(original);
});

test("portable ZIP restores choices, typed lines, highlights and clean working bytes", async ({
  page,
}) => {
  await make(page);
  await upload(page, firstImport(page), imageFile("private-file-name.png"));
  await expect(page).toHaveURL(/#make\/local-/);
  await ready(page);
  const line = "上班？\n我先溜了！";
  await element(page, "caption").fill(line);
  await page.locator("[data-key=style][data-value=berry]").click();
  await page.locator("[data-key=layout][data-value=top]").click();
  await page.locator("[data-key=lettering][data-value=arch]").click();
  await page.locator("details.advanced summary").click();
  await element(page, "artScale").fill("95");
  const file = await download(page, action(page, "one-project"));
  const zipped = unzipSync(file.bytes);
  expect(file.name).toBe("blue-fat-fish-project.zip");
  expect(file.bytes.includes("private-file-name")).toBe(false);
  expect(file.bytes.includes("discard-me-on-export")).toBe(false);
  const [item] = parseCatalog(JSON.parse(text(zipped["catalog.json"])));
  expect(item.design).toMatchObject({
    caption: line,
    style: "berry",
    layout: "top",
    lettering: "arch",
    artScale: 95,
  });
  expect(item.rights.state).toBe("review");
  await page.goto("/#gallery");
  await page.reload();
  await upload(page, firstImport(page), {
    name: "project.zip",
    mimeType: "application/zip",
    buffer: file.bytes,
  });
  await expect(page.locator(".local-notice")).toBeVisible();
  await page.locator('a[href^="#make/local-"]').first().click();
  await ready(page);
  await expect(element(page, "caption")).toHaveValue(line);
  await expect(element(page, "artScale")).toHaveValue("95");
  await expect(page.locator('[data-value="berry"]')).toHaveAttribute("aria-pressed", "true");
  await action(page, "review").click();
  await expect(element(page, "measure")).toContainText("最窄留白");
  await expect(element(page, "light-96")).toHaveAttribute("width", "96");
  await element(page, "review-bg").click();
  await expect(page.locator(".compare-row")).toHaveClass(/deep/);
  const proof = await download(page, element(page, "save-proof"));
  expect(header(proof.bytes)).toMatchObject(proofSize);
});

test("offline.html can run without further HTTP requests, including its fonts and export", async ({
  page,
  context,
}) => {
  let requests = 0;
  page.on("request", (req) => {
    if (/^https?:/.test(req.url())) requests++;
  });
  await page.goto("/offline.html#make");
  await ready(page);
  expect(requests).toBe(1);
  await context.setOffline(true);
  await element(page, "caption").fill("离线可用");
  const file = await download(page, action(page, "export"));
  expect(header(file.bytes).width).toBe(512);
  await page.locator("nav [data-page=ai]").click();
  await expect(element(page, "prompt")).toHaveValue(/无字/);
  await page.locator("nav [data-page=guide]").click();
  await expect(page.locator("main h1")).toContainText("怎么用");
  await element(page, "license").click();
  await expect(page.locator(".legal pre")).toContainText("SIL OPEN FONT LICENSE");
  expect(requests).toBe(1);
});
