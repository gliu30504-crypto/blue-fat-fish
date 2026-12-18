import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { strToU8, zipSync, unzipSync } from "fflate";
import { crc32, parseZip } from "../../src/studio/archive.ts";
import { makeFixtureCatalog, sandbox } from "../support.ts";
import { pack } from "../../scripts/files.ts";
import { makeAssets } from "../../scripts/assets.ts";
import { parseCatalog } from "../../src/art/catalog.ts";
import { header } from "../../src/art/raster.ts";
import { sha256 } from "../../src/cli/library.ts";

test("deterministic packing, stable paths and the standard CRC-32 vector", () => {
  assert.equal(crc32(strToU8("123456789")), 0xcbf43926);
  assert.deepEqual(pack({ "b.png": "two", "a.png": "one" }), pack({ "a.png": "one", "b.png": "two" }));
  assert.throws(() => pack({ "../escape": "no" }));
  assert.throws(() => pack({ "/absolute": "no" }));
});

test("bounded browser ZIP reader supports stored and deflated, nested Unicode names", async () => {
  const files = {
    "素材/抱抱.png": strToU8("Repeat".repeat(1200)),
    "catalog.json": strToU8("{}"),
    ".hidden.png": strToU8("skip"),
    "__MACOSX/skip.png": strToU8("skip"),
    "README.txt": strToU8("notes"),
  };
  for (const level of [0, 6] as const) {
    const bytes = zipSync(files, { level });
    const result = await parseZip(bytes);
    assert.deepEqual(
      result.map((r) => r.name),
      ["素材/抱抱.png", "catalog.json"],
    );
    assert.deepEqual(result[0].data, files["素材/抱抱.png"]);
    await assert.rejects(() => parseZip(bytes, 2000), /过大/);
  }
});

test("invalid paths, excessive counts and damaged archives fail closed", async () => {
  for (const name of ["../item.png", "x/../item.png", "C:/item.png", "dir\\item.png", "/item.png"]) {
    const zip = zipSync({ [name]: strToU8("x") });
    await assert.rejects(() => parseZip(zip), /路径/);
  }
  const bytes = pack({ "x.png": "some bytes" });
  const damaged = bytes.slice();
  damaged[35] ^= 1;
  await assert.rejects(() => parseZip(damaged), /损坏/);
  const count = Object.fromEntries(Array.from({ length: 65 }, (_, i) => ["n" + i + ".png", "content"]));
  await assert.rejects(() => parseZip(pack(count)), /64/);
  for (const n of [0, 1, 22, 35, bytes.length - 1])
    await assert.rejects(() => parseZip(bytes.slice(0, n)), /完整/);
});

test("packaged assets, hashes, source settings and metadata survive a clean round trip", async (t) => {
  const dir = sandbox(t),
    out = join(dir, "stage");
  const { file, drawing } = makeFixtureCatalog(dir);
  const { data, single } = await makeAssets(dir, out, "public");
  assert.equal(data.edition, "public");
  assert.ok(!single.downloads);
  assert.ok(!single.items[0].raw);
  assert.match(single.items[0].image, /^data:image\/webp;base64,/);
  const get = (name: string) => readFileSync(join(out, name));
  const source = get(data.items[0].raw!);
  assert.ok(drawing.includes("discard-me-on-export"));
  assert.ok(!source.includes("discard-me-on-export"));
  assert.deepEqual(readFileSync(file), drawing);
  assert.equal(header(source).width, 640);
  assert.equal(header(get("stickers/alpha.png")).width, 512);
  const zip = unzipSync(get("art.zip"));
  const text = (n: string) => new TextDecoder().decode(zip[n]);
  const [item] = parseCatalog(JSON.parse(text("catalog.json")));
  assert.equal(item.rights.state, "cleared");
  assert.equal(item.rights.sha256, sha256(source));
  assert.match(text("CREDITS.txt"), /CC0/);
  assert.equal(sha256(zip["drawings/alpha.png"]), sha256(source));
  assert.equal((await parseZip(get("art.zip"))).length, 2);
  assert.equal((await parseZip(get("stickers.zip"))).length, 1);
  const evidence = JSON.parse(get("quality.json").toString());
  assert.equal(evidence.items[0].stickerSHA256, sha256(get("stickers/alpha.png")));
  assert.ok(evidence.items[0].quality.passed);
});

test("finished originals, examples and references are never silently captioned", async (t) => {
  const dir = sandbox(t),
    out = join(dir, "stage");
  const { item, write } = makeFixtureCatalog(dir);
  write(
    ["finished", "reference", "example"].map((kind) => ({
      ...item,
      kind,
      id: kind,
      design: { caption: "" },
    })),
  );
  const { data } = await makeAssets(dir, out, "review");
  const stickers = unzipSync(readFileSync(join(out, "stickers.zip")));
  assert.deepEqual(Object.keys(stickers).sort(), ["CREDITS.txt", "finished.png"]);
  assert.equal(header(stickers["finished.png"]).width, 640);
  assert.equal(data.items.filter((c) => c.sticker).length, 1);
  assert.deepEqual(
    readFileSync(join(out, "source", "finished.png")),
    Buffer.from(stickers["finished.png"]),
  );
});
