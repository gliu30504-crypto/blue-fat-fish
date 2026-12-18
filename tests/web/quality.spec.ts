import { AxeBuilder } from "@axe-core/playwright";
import { test, expect, action, element, make, ready } from "./tools.ts";

test("navigation, panels and live proof fit narrow phones, tablets and landscape", async ({ page }) => {
  await page.goto("/");
  for (const route of ["gallery", "make", "ai", "guide"]) {
    await page.locator('nav [data-page="' + route + '"]').click();
    await expect(page.locator('nav [data-page="' + route + '"]')).toHaveAttribute(
      "aria-current",
      "page",
    );
    if (route === "make") await ready(page);
    await page.evaluate(() => document.fonts.ready.then(() => true));
    for (const [width, height] of [
      [320, 655],
      [360, 820],
      [390, 844],
      [640, 360],
      [768, 1024],
      [920, 690],
      [1080, 768],
      [1440, 900],
    ]) {
      await page.setViewportSize({ width, height });
      const measure = await page.evaluate(() => {
        const nav = document.querySelector("nav")!;
        const rect = nav.getBoundingClientRect();
        const extra = document.documentElement.scrollWidth - innerWidth;
        return {
          extra,
          left: rect.left,
          right: innerWidth - rect.right,
          buttons: [...nav.children].map((link) => link.scrollWidth - link.clientWidth),
        };
      });
      expect(measure.extra, route + " screen " + width).toBeLessThanOrEqual(1);
      expect(Math.min(measure.left, measure.right)).toBeGreaterThanOrEqual(-1);
      expect(Math.max(...measure.buttons), route + " nav " + width).toBeLessThanOrEqual(1);
    }
  }
});

test("phone editor keeps 96 px preview on screen and produces a readable proof dialog", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await make(page);
  await element(page, "caption").fill("上班？\n我先溜了！");
  await page.locator('[data-key="style"][data-value="berry"]').click();
  await element(page, "caption").evaluate((el) => el.scrollIntoView({ block: "start" }));
  await expect(page.locator(".mobile-proof")).toBeVisible();
  await expect(element(page, "mini")).toHaveCSS("width", "96px");
  await action(page, "review").click();
  await expect(element(page, "save-proof")).toBeEnabled();
  await expect(page.locator(".checklist label")).toHaveCount(4);
  expect(
    await element(page, "popup").evaluate((d) => d.scrollWidth - d.clientWidth),
  ).toBeLessThanOrEqual(1);
  await page.keyboard.press("Escape");
  await action(page, "back-stage").click();
  await expect(element(page, "canvas")).toBeInViewport();
});

test("WCAG A and AA automated scan of all four routes, proof and resources", async ({ page }) => {
  test.setTimeout(120000);
  await page.goto("/");
  const failures: string[] = [];
  async function scan(route: string) {
    await page.evaluate(() => document.fonts.ready.then(() => true));
    const audit = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    for (const issue of audit.violations) {
      failures.push(
        [
          route,
          issue.id,
          ...issue.nodes
            .slice(0, 3)
            .map((n) => n.target.join(",") + " " + n.failureSummary?.slice(0, 200)),
        ].join(" • "),
      );
    }
  }
  for (const route of ["gallery", "make", "ai", "guide"]) {
    await page.locator('nav [data-page="' + route + '"]').click();
    await expect(page.locator('nav [data-page="' + route + '"]')).toHaveAttribute(
      "aria-current",
      "page",
    );
    if (route === "make") await ready(page);
    await scan(route);
    if (route === "make") {
      await action(page, "review").click();
      await expect(element(page, "save-proof")).toBeEnabled();
      await scan("proof");
      await page.keyboard.press("Escape");
    }
  }
  await element(page, "resources").click();
  await scan("resources");
  expect(failures).toEqual([]);
});
