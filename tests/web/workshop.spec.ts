import { createCanvas, loadImage } from "@napi-rs/canvas";
import { test, expect, download } from "./tools.ts";
import { header } from "../../src/art/raster.ts";

test.use({
  baseURL: "http://127.0.0.1:4177",
  viewport: { width: 390, height: 844 },
  hasTouch: true,
  locale: "en-US",
});

test.describe("Chinese browser", () => {
  test.use({ locale: "zh-TW" });
  test("link beats saved choice, saved choice beats browser, and routes survive switching", async ({
    page,
  }) => {
    await page.goto("/?from=chat#gallery");
    await expect(page.locator("html")).toHaveAttribute("lang", "zh-CN");
    await expect(page.locator("h1:visible")).toHaveText("表情库");
    await page.getByRole("link", { name: "English" }).tap();
    await expect(page).toHaveURL(/\?from=chat&lang=en#gallery$/);
    await expect(page.locator("h1:visible")).toHaveText("Gallery");
    await expect(page.locator('[data-lang="en"]')).toHaveAttribute("aria-current", "true");
    await page.goto("/");
    await expect(page.locator("#caption")).toHaveValue("Your tokens are mine!");
    await page.goto("/?lang=zh#draw");
    await expect(page.locator("#line")).toHaveValue("就吃了一点点");
    await page.goto("/?lang=unknown#make");
    await expect(page.locator("#caption")).toHaveValue("Your tokens are mine!");
    await page.locator('[data-lang="zh"]').tap();
    await expect(page.locator("#caption")).toHaveValue("你的额度归我了");
    await page.goto("/?lang=en#make");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
  });
});

test("English first visit, storage unavailable, and bilingual gallery search", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "localStorage", {
      get() {
        throw new Error("Storage disabled");
      },
    });
  });
  await page.goto("/");
  await expect(page).toHaveTitle(/Blue Fat Fish/);
  await page.locator("#saveDesign").tap();
  await expect(page.getByRole("status")).toContainText("can’t save favorites");
  await page.locator("nav a[href='#gallery']").tap();
  await expect(page.locator("#collection button")).toHaveCount(24);
  await page.getByRole("searchbox").fill("rice bowls");
  await expect(page.locator("#collection button")).toHaveText("Just a bite!");
  await page.locator('[data-lang="zh"]').tap();
  await expect(page.locator("#collection button")).toHaveText("就吃了一点点");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("lang", "zh-CN");
  await page.locator("#search").fill("偷吃");
  await page.locator('[data-lang="en"]').tap();
  await page.locator("#collection button").tap();
  await expect(page.locator("#popTitle")).toHaveText("Just a bite!");
  await page.getByRole("button", { name: "Edit caption" }).tap();
  await expect(page.locator("#caption")).toHaveValue("Just a bite!");
});

test("both languages fit phone and tablet widths on every workshop route", async ({ page }) => {
  for (const lang of ["en", "zh"]) {
    await page.goto("/?lang=" + lang);
    await expect(page.locator("#download")).toBeEnabled();
    await page.locator("#tune").tap();
    for (const section of ["make", "draw", "gallery", "favorites"]) {
      await page.locator('header a[href="#' + section + '"]:not(.logo)').tap();
      await expect(page.locator("#" + section)).toBeVisible();
      await page.evaluate(() => document.fonts.ready.then(() => true));
      for (const width of [320, 375, 390, 768, 1024]) {
        await page.setViewportSize({ width, height: 844 });
        const overflow = await page.evaluate(() => {
          const items = [
            ...document.querySelectorAll(
              "header a, .row, .stage, .settings, .buttons, .styles button, #refs button",
            ),
          ];
          return Math.max(
            document.documentElement.scrollWidth - innerWidth,
            ...items.map((el) => el.scrollWidth - el.clientWidth),
          );
        });
        expect(overflow, lang + " " + section + " " + width).toBeLessThanOrEqual(1);
      }
    }
  }
});

test("editing, chat preview, favorites and transparent PNG downloads on a phone", async ({ page }) => {
  await page.goto("/?lang=en#make");
  const caption = page.locator("#caption");
  await expect(page.locator("#poses button")).toHaveCount(10);
  await page.locator('[data-id="typing"]').tap();
  await page.locator("#shuffle").tap();
  await expect(caption).toHaveValue("I'm awake!");
  await page.locator('[data-lang="zh"]').tap();
  await expect(caption).toHaveValue("我没睡");
  await caption.fill("Coffee first!\nThen code.");
  await page.locator('[data-style="red"]').tap();
  await page.locator("#small").tap();
  await page.locator('[data-lang="en"]').tap();
  await expect(caption).toHaveValue("Coffee first!\nThen code.");
  await expect(page.locator("#art")).toHaveCSS("width", "96px");
  await expect(page.locator("#art")).toHaveAccessibleName(/Asleep at the keyboard.*Coffee first!/);
  // Check what reaches the screen. A white backdrop could hide a correctly sized canvas.
  const preview = await loadImage(await page.locator("#art").screenshot());
  const chat = createCanvas(96, 96).getContext("2d");
  chat.drawImage(preview, 0, 0, 96, 96);
  const screen = chat.getImageData(0, 0, 96, 96).data;
  let colored = 0;
  for (let i = 0; i < screen.length; i += 4) if (screen[i] < 200) colored++;
  expect(colored).toBeGreaterThan(500);
  await expect(page.locator('[data-style="red"]')).toHaveAttribute("aria-pressed", "true");
  await page.locator("#small").tap();
  await page.locator("#zoom").tap();
  await expect(page.locator("#content img")).toBeVisible();
  await page.locator("#close").tap();
  await page.locator("#saveDesign").tap();
  await page.locator(".faves").tap();
  await page.locator('[data-lang="zh"]').tap();
  await page.locator("#saved button").tap();
  await expect(caption).toHaveValue("Coffee first!\nThen code.");
  await page.locator('.backdrops [data-bg="dark"]').tap();
  for (const size of [240, 512, 1024, 1254]) {
    if (size === 512) await page.locator('[data-lang="en"]').tap();
    await page.locator("#resolution").selectOption(String(size));
    await expect(page.locator("#download")).toBeEnabled();
    const file = await download(page, page.locator("#download"));
    expect(header(file.bytes)).toMatchObject({ width: size, height: size, format: "png" });
    const ctx = createCanvas(size, size).getContext("2d");
    ctx.drawImage(await loadImage(file.bytes), 0, 0);
    const pixels = ctx.getImageData(0, 0, size, size).data;
    let visible = 0;
    for (let i = 3; i < pixels.length; i += 4) if (pixels[i] > 127) visible++;
    expect(visible).toBeGreaterThan(size * size * 0.1);
    expect(visible).toBeLessThan(size * size * 0.95);
    expect(pixels[3]).toBe(0);
    await expect(page.locator("#content p")).toContainText(size + " × " + size);
    await page.locator("#close").tap();
  }
  await page.locator("#clear").tap();
  await page.locator('[data-lang="zh"]').tap();
  await expect(caption).toHaveValue("");
  await expect(page.locator("#art")).toHaveAccessibleName(/无字表情/);
});

test("new pose keeps typed directions and produces English instructions with or without a caption", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", { value: undefined });
  });
  await page.goto("/?lang=en#draw");
  await expect(page.locator("#refs span")).toHaveText(["Character", "Style", "Pose"]);
  await page.locator("#ideas").tap();
  await expect(page.locator("#line")).toHaveValue("Still typing…");
  await page.locator("#action").fill("She balances three cups on her head.");
  await page.locator("#line").fill("Steady!");
  await page.locator('[data-lang="zh"]').tap();
  await expect(page.locator("#line")).toHaveValue("Steady!");
  await page.locator('[data-lang="en"]').tap();
  await expect(page.locator("#action")).toHaveValue("She balances three cups on her head.");
  const sheet = await download(page, page.locator("#getSheet"));
  expect(header(sheet.bytes)).toMatchObject({ format: "png", width: 1920, height: 1360 });
  for (const withText of [true, false]) {
    if (!withText) await page.locator("#line").fill("");
    await page.locator("#toChat").tap();
    await page.getByRole("button", { name: /Copy prompt/ }).tap();
    const prompt = await page.locator("#content textarea").inputValue();
    expect(prompt).toContain("$blue-fat-fish");
    expect(prompt).toContain("She balances three cups on her head.");
    expect(prompt).toContain(withText ? "Steady!" : "No text or speech bubbles.");
    expect(prompt).not.toMatch(/\p{Script=Han}/u);
    await page.locator("#close").tap();
  }
});

test("bottom captions leave room for letters below the baseline", async ({ page }) => {
  await page.goto("/?lang=en#make");
  for (const [pose, line] of [
    ["roadside_whale", "I quit"],
    ["token_robbery", "Cough it up!"],
  ]) {
    await page.locator('[data-id="' + pose + '"]').tap();
    await page.locator("#caption").fill(line);
    await expect(page.locator("#download")).toBeEnabled();
    const clearEdge = await page.locator("canvas#art").evaluate((node) => {
      const canvas = node as HTMLCanvasElement;
      const { width, height } = canvas;
      const edge = canvas.getContext("2d")!.getImageData(0, height - 2, width, 2);
      return edge.data.every((value, index) => index % 4 !== 3 || value < 120);
    });
    expect(clearEdge, line).toBe(true);
  }
});
