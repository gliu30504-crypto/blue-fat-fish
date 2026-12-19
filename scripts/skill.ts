import { readFileSync, lstatSync } from "node:fs";
import { build } from "esbuild";
import { join } from "node:path";
import { createCanvas, loadImage } from "@napi-rs/canvas";
import { sourceNames, type Library } from "../src/art/catalog.ts";
import { pack, pathOf, read, store } from "./files.ts";

const skillRoot = ".agents/skills/blue-fat-fish";
export const skillSources = [
  "SKILL.md",
  "agents/openai.yaml",
  "assets/README.md",
  "assets/just_eat_rice.webp",
  "assets/more_tokens_please.webp",
  "assets/glm_price_trick.webp",
  "assets/cry_first.webp",
  "assets/cosmic_taunt_smug.webp",
  "assets/roadside_whale.webp",
  "assets/whale_van_squad.webp",
  "references/direction.md",
  "references/review.md",
  "scripts/plan.mjs",
  "scripts/ideas.ts",
  "scripts/plan.ts",
  "scripts/recipes.ts",
];

function safeFile(path: string) {
  const file = pathOf(path);
  if (!lstatSync(file).isFile()) throw Error("Skill 只接受常规文件");
  return readFileSync(file);
}

/** Include the offline commands as source plus a minimal, pinned npm lock.
 * No native binaries, API client or checked-out node_modules enter the Skill. */
async function portable() {
  const output = await build({
    entryPoints: [pathOf("src/cli/offline.ts")],
    format: "esm",
    platform: "node",
    absWorkingDir: pathOf("."),
    packages: "external",
    write: false,
    bundle: true,
    target: "node22",
    charset: "utf8",
  });
  const code = output.outputFiles[0].text;
  if (/api\.openai\.com|OPENAI_API_KEY|\bfetch\(/.test(code)) throw Error("离线命令行意外包含联网模块");
  const main = JSON.parse(read("package.json"));
  const { version, engines, license } = main;
  const minimal = {
    name: "blue-fat-fish-skill",
    version,
    license,
    engines,
    dependencies: { "@napi-rs/canvas": main.dependencies["@napi-rs/canvas"] },
  };
  const upstream = JSON.parse(read("package-lock.json"));
  const packages = Object.fromEntries(
    Object.entries(upstream.packages).filter(([k]) => k.startsWith("node_modules/@napi-rs/canvas")),
  );
  const lock = {
    name: minimal.name,
    version,
    lockfileVersion: 3,
    requires: true,
    packages: { "": minimal, ...packages },
  };
  return {
    "scripts/tool/fish.mjs": code,
    "package.json":
      JSON.stringify(
        { ...minimal, private: true, type: "module", scripts: { fish: "node scripts/tool/fish.mjs" } },
        null,
        2,
      ) + "\n",
    "package-lock.json": JSON.stringify(lock, null, 2) + "\n",
  };
}

export async function makeSkill(root: string, library: Library, studio: string) {
  const files: Record<string, string | Uint8Array> = await portable();
  for (const path of skillSources) files[path] = safeFile(join(skillRoot, path));
  for (const path of [
    "bff-round/BffRound.woff2",
    "bff-round/OFL.txt",
    "zcool-kuaile/ZCOOLKuaiLe-Regular.ttf",
    "zcool-kuaile/OFL.txt",
    "fflate-LICENSE.txt",
    "README.md",
  ])
    files["vendor/" + path] = safeFile("vendor/" + path);
  const refs = [];
  const seen = new Set<string>();
  // A provided archive takes precedence over inferred character studies.
  const candidates = library.items.filter(
    (item) => item.kind === "reference" || item.kind === "editable",
  );
  const pool = candidates.some((c) => c.source !== "study")
    ? candidates.filter((c) => c.source !== "study")
    : candidates;
  const rank = (id: string) => (({ roger: 7, hold: 6, rush: 5 }) as Record<string, number>)[id] ?? 0;
  for (const c of [...pool].sort((a, b) => rank(b.id) - rank(a.id))) {
    if (seen.has(c.id)) continue;
    const b = readFileSync(join(root, c.raw!));
    const img = await loadImage(b);
    const k = Math.min(1, 800 / Math.max(img.width, img.height));
    const resized = createCanvas(
      Math.max(1, Math.round(img.width * k)),
      Math.max(1, Math.round(img.height * k)),
    );
    const ctx = resized.getContext("2d");
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, 0, 0, resized.width, resized.height);
    const path: string = "assets/0" + (refs.length + 1) + "-" + c.id + ".png";
    files[path] = resized.toBuffer("image/png");
    refs.push({
      file: path,
      label: sourceNames[c.source],
      caption: c.title,
      description: c.alt,
      rights: c.rights,
    });
    seen.add(c.id);
    if (refs.length === 3) break;
  }
  files["assets/references.json"] =
    JSON.stringify({ edition: library.edition, images: refs }, null, 2) + "\n";
  files["LICENSE"] = read("LICENSE");
  files["studio.html"] = studio;
  files["NOTICE.txt"] = library.notices;
  const delivered = Object.fromEntries(Object.entries(files).map(([k, v]) => ["blue-fat-fish/" + k, v]));
  store(join(root, "blue-fat-fish-skill.zip"), pack(delivered));
}
