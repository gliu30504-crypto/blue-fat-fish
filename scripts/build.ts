import { build } from "esbuild";
import { parseArgs } from "node:util";
import { join, resolve } from "node:path";
import { mkdirSync, rmSync } from "node:fs";
import { makeAssets, asData } from "./assets.ts";
import { pathOf, store, read, replaceBuild } from "./files.ts";
import { makeSkill } from "./skill.ts";
import { practiceArchive } from "./practice.ts";
import type { Library } from "../src/art/catalog.ts";

const { values, positionals } = parseArgs({
  options: { review: { type: "boolean" } },
  allowPositionals: true,
});
if (positionals.length > 1 || (positionals.length && !values.review))
  throw Error("自带目录仅用于审阅模式，请使用 npm run build -- --review 路径");
const edition = values.review ? "review" : "public";
const target = pathOf("dist", edition),
  staging = target + ".stage-" + process.pid;
const folder = values.review ? resolve(positionals[0] ?? pathOf("local")) : pathOf("artwork");
const bundle = await build({
  entryPoints: [pathOf("src/studio/main.ts")],
  platform: "browser",
  format: "iife",
  bundle: true,
  write: false,
  legalComments: "inline",
  minify: true,
  target: ["es2022"],
  charset: "utf8",
});
const js = bundle.outputFiles[0].text.replace(/<\/script/gi, "<\\/script");
const html = read("src/studio/index.html"),
  style = read("src/studio/style.css");
const css = style
  .replaceAll("FONT_ROUND", asData(pathOf("vendor/bff-round/BffRound.woff2"), "font/woff2"))
  .replaceAll("FONT_PLAY", asData(pathOf("vendor/zcool-kuaile/ZCOOLKuaiLe-Regular.ttf"), "font/ttf"));
function page(library: Library) {
  // One-pass replacements ensure user text never expands template placeholders.
  const parts: Record<string, string> = {
    STYLES: css,
    LIBRARY: JSON.stringify(library)
      .replace(/</g, "\\u003c")
      .replace(/\u2028/g, "\\u2028")
      .replace(/\u2029/g, "\\u2029"),
    APP: js,
  };
  return html.replace(/@@(STYLES|LIBRARY|APP)@@/g, (_, key) => parts[key]);
}
mkdirSync(staging, { recursive: true });
try {
  const { data, single } = await makeAssets(folder, staging, edition);
  if (edition === "public" && !data.items.length) {
    const archive = await practiceArchive();
    store(join(staging, "blue-fat-fish-practice.zip"), archive);
    data.practice = single.practice = Buffer.from(archive).toString("base64");
  }
  store(join(staging, "index.html"), page(data));
  store(join(staging, "offline.html"), page(single));
  await makeSkill(staging, data, page({ ...single, items: [] }));
  store(join(staging, ".nojekyll"), "");
  replaceBuild(staging, target);
  console.log(JSON.stringify({ edition, items: data.items.length, folder: "dist/" + edition }));
} finally {
  rmSync(staging, { recursive: true, force: true });
}
