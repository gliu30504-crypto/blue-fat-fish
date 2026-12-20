import { defineConfig } from "@playwright/test";
import { existsSync, readFileSync } from "node:fs";

const review = process.env.FISH_REVIEW === "1";
const populated = review || JSON.parse(readFileSync("artwork/catalog.json", "utf8")).items.length > 0;
const port = review ? 4176 : 4175;
const engines = ["chromium", "firefox", "webkit"] as const;
const requested = process.env.FISH_BROWSERS || "chromium";
const browsers = engines.filter((name) => requested.split(",").includes(name));
if (!browsers.length) throw Error("FISH_BROWSERS should list chromium, firefox or webkit");
const locations: Partial<Record<(typeof engines)[number], string | undefined>> = {
  chromium:
    process.env.FISH_CHROMIUM_PATH ??
    (existsSync("/usr/bin/chromium") ? "/usr/bin/chromium" : undefined),
  firefox: process.env.FISH_FIREFOX_PATH,
  webkit: process.env.FISH_WEBKIT_PATH,
};
const baseURL = "http://127.0.0.1:" + port;
export default defineConfig({
  testDir: "./tests/web",
  testIgnore: review
    ? ["**/public.spec.ts", "**/workshop.spec.ts"]
    : populated
      ? "**/public.spec.ts"
      : "**/review.spec.ts",
  timeout: 65000,
  expect: { timeout: 12000 },
  forbidOnly: true,
  retries: 0,
  workers: 2,
  reporter: "list",
  use: {
    baseURL,
    viewport: { width: 1280, height: 920 },
    screenshot: "only-on-failure",
    trace: "off",
    acceptDownloads: true,
  },
  projects: browsers.map((name) => {
    const executablePath = locations[name];
    return { name, use: { browserName: name, launchOptions: executablePath ? { executablePath } : {} } };
  }),
  webServer: [
    {
      command: "node scripts/preview.ts --port " + port + (review ? " --review" : ""),
      url: baseURL,
      reuseExistingServer: false,
    },
    ...(review
      ? []
      : [
          {
            command: "npm run build && node workshop/preview.mjs --port 4177",
            url: "http://127.0.0.1:4177",
            reuseExistingServer: false,
          },
        ]),
  ],
});
