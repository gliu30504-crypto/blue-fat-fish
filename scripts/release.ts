import { parseArgs } from "node:util";
import { join } from "node:path";
import { mkdirSync, rmSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { pack, pathOf, read, replaceBuild, store, tree } from "./files.ts";
import { audit } from "./audit.ts";
import { sha256 } from "../src/cli/library.ts";

const { values } = parseArgs({ options: { studio: { type: "boolean" } } });
// Build from the public manifest every time. Never accept arbitrary output paths or --review.
execFileSync(process.execPath, [pathOf("scripts/build.ts")], { stdio: "inherit" });
const report = await audit("public");
const disk = tree(pathOf("dist/public"));
const site = pack(disk);
const files: Record<string, Uint8Array> = {
  "blue-fat-fish.html": disk["offline.html"],
  "blue-fat-fish-skill.zip": disk["blue-fat-fish-skill.zip"],
  "blue-fat-fish-site.zip": site,
  "CREDITS.txt": disk["CREDITS.txt"],
};
for (const f of [
  "stickers.zip",
  "art.zip",
  "overview.png",
  "chat-proof.png",
  "blue-fat-fish-practice.zip",
])
  if (disk[f]) files[f] = disk[f];
if (values.studio) store(pathOf("studio.html"), files["blue-fat-fish.html"]);
const checks =
  Object.keys(files)
    .sort()
    .map((name) => sha256(files[name]) + "  " + name)
    .join("\n") + "\n";
const target = pathOf("dist/packages"),
  next = target + ".stage-" + process.pid;
mkdirSync(next, { recursive: true });
try {
  for (const [name, bytes] of Object.entries(files)) store(join(next, name), bytes);
  store(join(next, "SHA256SUMS.txt"), checks);
  replaceBuild(next, target);
  console.log(
    JSON.stringify({
      ...report,
      version: JSON.parse(read("package.json")).version,
      folder: "dist/packages",
      published: false,
    }),
  );
} finally {
  rmSync(next, { recursive: true, force: true });
}
