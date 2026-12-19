import assert from "node:assert/strict";
import { unzipSync } from "fflate";
import { pathOf, tree } from "./files.ts";
import { loadCatalog, sha256 } from "../src/cli/library.ts";
import { header } from "../src/art/raster.ts";
import { parseCatalog, type Library, type Edition } from "../src/art/catalog.ts";
import { diagnose } from "../src/art/pixels.ts";
import { decode } from "../src/cli/imaging.ts";
import { skillSources } from "./skill.ts";
import { lessons } from "../src/studio/practice.ts";

const read = (bytes: Uint8Array) => new TextDecoder().decode(bytes);
const decodeJson = (bytes: Uint8Array) => JSON.parse(read(bytes));
const keys = (o: object) => Object.keys(o).sort();
const artworkNames = (files: object) => keys(files).filter((k) => /\.(png|jpg|webp|jpeg)$/i.test(k));

/** Verify the exact shipped bytes, including both archives. Do not infer legal
 * permission from the image itself. A maintainer must review the written record. */
export async function audit(
  edition: Edition,
  source = pathOf(edition === "review" ? "local" : "artwork"),
) {
  const disk = tree(pathOf("dist", edition));
  const lib = decodeJson(disk["catalog.json"]) as Library;
  const report = decodeJson(disk["quality.json"]);
  const sourceItems = loadCatalog(source, edition);
  const count = sourceItems.length;
  assert.equal(lib.edition, edition);
  assert.equal(report.edition, edition);
  assert.equal(lib.items.length, count);
  assert.equal(report.items.length, count);
  const expected = [
    ".nojekyll",
    "index.html",
    "offline.html",
    "CREDITS.txt",
    "catalog.json",
    "quality.json",
    "blue-fat-fish-skill.zip",
  ];
  const exercise = edition === "public" && count === 0;
  const kitName = "blue-fat-fish-practice.zip";
  if (exercise) {
    expected.push(kitName);
    const kit = unzipSync(disk[kitName]);
    const manifest = parseCatalog(decodeJson(kit["catalog.json"]));
    assert.deepEqual(
      manifest.map((c) => c.id),
      lessons.map((c) => c.id),
    );
    const files = ["README.txt", "LICENSE", "catalog.json", "CREDITS.txt"];
    for (const [index, item] of manifest.entries()) {
      const vector = "vectors/" + item.id + ".svg";
      const raw = "drawings/" + item.file;
      const ready = "stickers/" + item.file;
      files.push(vector, raw, ready);
      const uri = lessons[index].image;
      assert.equal(read(kit[vector]), decodeURIComponent(uri.slice(uri.indexOf(",") + 1)));
      assert.equal(item.source, "independent");
      assert.equal(item.rights.state, "cleared");
      assert.equal(item.rights.license, "MIT");
      assert.equal(item.rights.sha256, sha256(kit[raw]));
      assert.equal(header(kit[raw]).width, 800);
      const { source } = await decode(kit[ready]);
      assert.equal(source.width, 512);
      assert.ok(diagnose(source, "sticker").passed);
    }
    assert.deepEqual(keys(kit), files.sort());
  }
  const ready = lib.items.filter((i) => i.kind === "finished" || i.kind === "editable");
  const art = count ? unzipSync(disk["art.zip"]) : {};
  const finished = ready.length ? unzipSync(disk["stickers.zip"]) : {};
  const manifest = count ? parseCatalog(decodeJson(art["catalog.json"])) : [];
  if (count) {
    expected.push("art.zip");
    assert.equal(manifest.length, count);
    assert.deepEqual(
      keys(art),
      [
        "CREDITS.txt",
        "README.txt",
        "catalog.json",
        ...lib.items.map((v) => "drawings/" + v.id + ".png"),
      ].sort(),
    );
  }
  if (ready.length) {
    expected.push("stickers.zip", "overview.png", "chat-proof.png");
    assert.deepEqual(keys(finished), ["CREDITS.txt", ...ready.map((i) => i.id + ".png")].sort());
    for (const file of ["overview.png", "chat-proof.png"])
      assert.equal(header(disk[file]).format, "png");
  }
  for (const [i, c] of lib.items.entries()) {
    const evidence = report.items[i];
    assert.equal(c.id, sourceItems[i].item.id);
    assert.equal(c.id, evidence.id);
    assert.equal(c.id, manifest[i].id);
    assert.equal(c.image, "assets/" + c.id + ".webp");
    assert.equal(c.preview, "previews/" + c.id + ".webp");
    assert.equal(c.raw, "source/" + c.id + ".png");
    expected.push(c.image, c.preview, c.raw);
    for (const asset of [c.image, c.preview]) assert.equal(header(disk[asset]).format, "webp");
    const rawHash = sha256(disk[c.raw]);
    assert.equal(rawHash, evidence.normalizedSHA256);
    assert.equal(rawHash, sha256(art["drawings/" + c.id + ".png"]));
    assert.equal(header(disk[c.raw]).width, c.sourceWidth);
    const { rights } = manifest[i];
    if (edition === "public") {
      assert.equal(rights.state, "cleared");
      assert.equal(rights.sha256, rawHash);
    }
    if (c.kind === "editable" || c.kind === "finished") {
      assert.equal(c.sticker, "stickers/" + c.id + ".png");
      expected.push(c.sticker);
      const image = disk[c.sticker];
      assert.equal(sha256(image), evidence.stickerSHA256);
      assert.equal(sha256(image), sha256(finished[c.id + ".png"]));
      if (c.kind === "editable") {
        const { source: actual } = await decode(image);
        assert.equal(actual.width, 512);
        assert.ok(diagnose(actual, "sticker").passed, c.id + " 技术检查失败");
        assert.ok(evidence.quality.passed);
      } else assert.equal(rawHash, sha256(image));
    } else assert.equal(c.sticker, undefined);
  }
  assert.deepEqual(keys(disk), expected.sort(), "构建目录存在未登记文件或缺少内容");
  for (const name of ["index.html", "offline.html"]) {
    const html = read(disk[name]);
    assert.ok(html.includes("connect-src 'none'"));
    assert.doesNotMatch(html, /api\.openai\.com|OPENAI_API_KEY|@@(?:STYLES|APP|LIBRARY)@@/);
    const embedded = html.match(/<script type="application\/json" id="library">([\s\S]*?)<\/script>/);
    assert.ok(embedded);
    const page = JSON.parse(embedded[1]) as Library;
    assert.equal(page.edition, edition);
    if (exercise) {
      assert.ok(page.practice);
      assert.equal(sha256(Buffer.from(page.practice, "base64")), sha256(disk[kitName]));
    } else assert.equal(page.practice, undefined);
    assert.deepEqual(
      page.items.map((i) => i.id),
      lib.items.map((i) => i.id),
    );
    if (name === "offline.html") {
      assert.equal(page.downloads, undefined);
      for (const item of page.items) assert.match(item.image, /^data:image\/webp;base64,/);
    }
  }
  const addon = unzipSync(disk["blue-fat-fish-skill.zip"]);
  for (const f of [
    ...skillSources,
    "NOTICE.txt",
    "LICENSE",
    "studio.html",
    "scripts/tool/fish.mjs",
    "package-lock.json",
    "package.json",
  ])
    assert.ok(addon["blue-fat-fish/" + f].length > 0, f);
  const refs = decodeJson(addon["blue-fat-fish/assets/references.json"]);
  assert.equal(refs.edition, edition);
  assert.ok(refs.images.length <= 3);
  assert.deepEqual(
    artworkNames(addon),
    [
      ...refs.images.map((r: { file: string }) => "blue-fat-fish/" + r.file),
      ...skillSources.filter((f) => f.endsWith(".webp")).map((f) => "blue-fat-fish/" + f),
    ].sort(),
  );
  if (!count) assert.equal(refs.images.length, 0);
  assert.doesNotMatch(
    read(addon["blue-fat-fish/scripts/tool/fish.mjs"]),
    /api\.openai\.com|OPENAI_API_KEY|\bfetch\(/,
  );
  return {
    edition,
    items: count,
    stickers: ready.length,
    references: refs.images.length,
    files: keys(disk).length,
  };
}
