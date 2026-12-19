import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, lstatSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { loadCatalog, project, sha256 } from "../src/cli/library.ts";
import { pathOf, read } from "./files.ts";

const approved = loadCatalog(pathOf("artwork"), "public");
const pictures = new Set(approved.map((x) => "artwork/drawings/" + x.item.file));
const workshop = JSON.parse(read("workshop/approved.json")) as Record<string, string>;
for (const [name, digest] of Object.entries(workshop)) {
  assert.equal(sha256(readFileSync(pathOf(name))), digest, name);
  pictures.add(name);
}
execFileSync(process.execPath, [pathOf("workshop/verify.mjs")], { stdio: "inherit" });
const relativeFiles = execFileSync("git", ["ls-files", "-z"], { cwd: project, encoding: "utf8" })
  .split("\0")
  .filter(Boolean);
const tracked = new Set(relativeFiles);
const rejects: string[] = [];
for (const name of relativeFiles) {
  if (
    /(^|\/)(?:local|private|test-results|playwright-report|out|dist|node_modules|coverage)(?:\/|$)/i.test(
      name,
    ) ||
    /(^|\/)(?:\.env(?:\..*)?|\.npmrc|\.netrc|id_rsa|credentials.*)$|\.(?:crt|key|pem|bundle|zip|7z|pfx|tar|gz|db|sqlite|log)$/i.test(
      name,
    )
  ) {
    rejects.push(name);
    continue;
  }
  const path = pathOf(name);
  if (!existsSync(path) || !lstatSync(path).isFile()) {
    rejects.push(name);
    continue;
  }
  if (
    /\.(?:png|jpe?g|webp|svg|avif|gif|mp4|m4v|mp3|psd|xcf|heic|mov)$/i.test(name) &&
    !pictures.has(name) &&
    !["docs/preview.png", "docs/editor.png"].includes(name)
  )
    rejects.push(name);
  if (name.startsWith("artwork/") && !pictures.has(name) && name !== "artwork/catalog.json")
    rejects.push(name);
  if (name.endsWith(".md")) {
    for (const [, link] of read(name).matchAll(/\[[^\]]*\]\(([^) ]+)\)/g)) {
      if (/^https?:\/\//.test(link) || link.startsWith("#")) continue;
      const local = decodeURIComponent(link.split("#")[0].split("?")[0]);
      const target = resolve(dirname(path), local);
      if (!existsSync(target)) rejects.push(name + " → " + link);
    }
  }
}
for (const p of pictures) if (!tracked.has(p)) rejects.push("缺少已核对的源文件 " + p);
assert.deepEqual(rejects, [], "检查以下跟踪路径、图像和链接");
assert.equal(
  sha256(readFileSync(pathOf("studio.html"))),
  sha256(readFileSync(pathOf("dist/public/offline.html"))),
  "仓库离线版与新的公开构建不一致。请执行 npm run studio 后检查变更。",
);
console.log(
  JSON.stringify({
    tracked: relativeFiles.length,
    approvedArtwork: approved.length,
    standaloneMatches: true,
  }),
);
