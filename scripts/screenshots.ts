import { chromium } from "@playwright/test";
import { createServer } from "node:http";
import { existsSync, readFileSync } from "node:fs";
import { once } from "node:events";
import { audit } from "./audit.ts";
import { pathOf } from "./files.ts";

// Always capture the audited, shippable page in a fresh context. No review switch.
const verified = await audit("public");
const html = readFileSync(pathOf("dist/public/offline.html"));
const server = createServer((req, res) => {
  if (req.url !== "/") {
    res.writeHead(404);
    res.end();
    return;
  }
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.end(html);
});
server.listen(0, "127.0.0.1");
await once(server, "listening");
try {
  const address = server.address();
  if (!address || typeof address === "string") throw Error("临时端口不可用");
  const executablePath =
    process.env.FISH_CHROMIUM_PATH ??
    (existsSync("/usr/bin/chromium") ? "/usr/bin/chromium" : undefined);
  const browser = await chromium.launch(executablePath ? { executablePath } : {});
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, locale: "zh-CN" });
    await page.goto("http://127.0.0.1:" + address.port + "/");
    await page.evaluate(() => document.fonts.ready.then(() => true));
    if (!verified.items)
      await page.waitForFunction(() => {
        const c = document.querySelector<HTMLCanvasElement>(".practice canvas:last-of-type");
        const last = Array.from(document.querySelectorAll<HTMLCanvasElement>(".practice canvas")).pop();
        return (
          !!c &&
          !!last &&
          last
            .getContext("2d")!
            .getImageData(0, 0, 512, 512)
            .data.some((v) => v > 0)
        );
      });
    else
      await page.evaluate(() =>
        Promise.all(
          Array.from(document.images)
            .slice(0, 5)
            .map((img) => img.decode()),
        ),
      );
    await page.screenshot({ path: pathOf("docs/preview.png"), animations: "disabled" });
    await page.setViewportSize({ width: 1280, height: 1000 });
    await page.locator("nav [data-page=make]").click();
    if ((await page.locator("#caption").count()) || !verified.items) {
      await page.locator("[data-do=export]:enabled").waitFor();
      await page.locator("#caption").fill("马上就来！");
      await page.screenshot({ path: pathOf("docs/editor.png"), animations: "disabled" });
    }
  } finally {
    await browser.close();
  }
} finally {
  server.close();
}
