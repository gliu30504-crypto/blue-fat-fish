import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, readFileSync, symlinkSync, unlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { filterCards, parseCatalog, validId, type Card, licenseText } from "../../src/art/catalog.ts";
import { workingItem, hasChanges } from "../../src/art/workspace.ts";
import { loadCatalog, ingest, sha256, writeNew } from "../../src/cli/library.ts";
import { example, fixture, makeFixtureCatalog, sandbox } from "../support.ts";
import { settings } from "../../src/art/compose.ts";

const makeCard = (): Card => ({
  ...example(),
  image: "data:",
  preview: "data:",
  sourceWidth: 640,
  sourceHeight: 640,
  rights: "review",
});

test("catalog accepts only known fields and immutable, unique ids", () => {
  const one = example();
  const parse = (...items: unknown[]) => parseCatalog({ version: 1, items });
  const parsed = parse({ ...one, privateNote: "remove me" })[0];
  assert.deepEqual(parsed, one);
  assert.doesNotMatch(JSON.stringify(parsed), /privateNote/);
  assert.throws(() => parse(one, one));
  assert.throws(() => parseCatalog({ version: 2, items: [] }));
  assert.throws(() => parse(...Array(129).fill(one)));
  for (const id of [
    "local-1",
    "..",
    "con",
    "com2",
    "lpt4",
    "x/b",
    "bad\nname",
    "1x",
    "X",
    "x".repeat(56),
    "",
  ])
    assert.equal(validId(id), false, id);
  for (const bad of [
    { file: "../key.png" },
    { file: "a.svg" },
    { file: "nul.png" },
    { mood: "??" },
    { kind: "constructor" },
    { source: "remote" },
    { title: "" },
    { title: "line\nbreak" },
    { alt: "\u202e" },
    { tags: [null] },
    { design: { oops: true } },
    { design: { caption: 5 } },
    { kind: "finished" },
    { rights: null },
    { rights: { state: "cleared", license: "any" } },
  ])
    assert.throws(() => parse({ ...one, ...bad }), JSON.stringify(bad));
  const longTitle = parse({
    ...one,
    title: "这是一个完整名称，描述很长的无字归档底图，应该保留",
    design: { caption: "" },
  })[0];
  assert.equal(longTitle.design.caption, "");
});

test("search unifies fullwidth, labels, multiple terms, favourites and sources", () => {
  const card = makeCard(),
    extra: Card = {
      ...card,
      id: "extra",
      mood: "unsorted",
      kind: "reference",
      title: "未整理",
      design: settings(),
    };
  const all = [card, extra];
  const filter = (q: string, f = "全部") => filterCards(all, q, f, new Set([extra.id])).map((c) => c.id);
  assert.deepEqual(filter("ｒｏｇｅｒ   任务"), ["alpha"]);
  assert.deepEqual(filter(""), ["alpha", "extra"]);
  assert.deepEqual(filter("日常"), ["alpha"]);
  assert.deepEqual(filter("", "未分类"), ["extra"]);
  assert.deepEqual(filter("", "素材"), ["extra"]);
  assert.deepEqual(filter("", "收藏"), ["extra"]);
  assert.deepEqual(filter("无关词"), []);
});

test("a portable work package preserves edits but clears permissions, URLs and personal paths", () => {
  const card = makeCard();
  card.image = "blob:local-filename";
  card.rights = "private";
  assert.equal(hasChanges(card, undefined), false);
  const draft = settings({
    caption: "二行\n台词",
    font: "play",
    lettering: "arch",
    style: "sun",
    typeScale: 78,
  });
  const item = workingItem(card, 3, draft);
  assert.deepEqual(item.design, draft);
  assert.equal(item.title, "二行 台词");
  assert.deepEqual(item.rights, { state: "review" });
  assert.equal(item.file, "work-004.png");
  assert.doesNotMatch(JSON.stringify(item), /local-filename|private/);
  assert.throws(() => workingItem(card, 128));
});

test("public builds require rights tied to file bytes, with no bypass through links", (t) => {
  const dir = sandbox(t),
    { item, write, file } = makeFixtureCatalog(dir);
  assert.equal(loadCatalog(dir, "public").length, 1);
  assert.equal(licenseText(item), "Test fixture · CC0-1.0");
  write([example()]);
  assert.throws(() => loadCatalog(dir, "public"), /待审/);
  assert.equal(loadCatalog(dir, "review")[0].item.rights.state, "review");
  write([item]);
  writeFileSync(file, fixture(510).toBuffer("image/png"));
  assert.throws(() => loadCatalog(dir, "public"), /不符/);
  assert.throws(() => loadCatalog(dir, "review"), /不符/);
  unlinkSync(file);
  symlinkSync(join(dir, "catalog.json"), file);
  assert.throws(() => loadCatalog(dir, "review"), /常规文件/);
});

test("import copies without names or overwrites, deduplicates byte-identical files", async (t) => {
  const dir = sandbox(t),
    source = join(dir, "in"),
    out = join(dir, "out");
  mkdirSync(source);
  const original = fixture().toBuffer("image/png");
  writeFileSync(join(source, "private-a.png"), original);
  writeFileSync(join(source, "private-b.png"), original);
  writeFileSync(join(source, "private-c.jpg"), fixture().toBuffer("image/jpeg", 80));
  writeFileSync(join(source, ".not-for-export.png"), "ignored");
  const result = await ingest(source, out);
  assert.deepEqual(result.duplicates, [2]);
  assert.equal(result.items, 2);
  const text = readFileSync(join(out, "catalog.json"), "utf8");
  assert.doesNotMatch(text, /private-|file:/);
  const [one] = loadCatalog(out, "review");
  assert.equal(one.item.kind, "finished");
  assert.equal(one.item.mood, "unsorted");
  assert.equal(one.item.rights.state, "review");
  assert.equal(one.digest, sha256(original));
  await assert.rejects(() => ingest(source, out), /存在/);
  assert.throws(() => writeNew(one.path, "oops"));
  assert.deepEqual(readFileSync(one.path), original);
  assert.deepEqual(readFileSync(join(source, "private-a.png")), original);
});

test("invalid import rolls back the whole batch", async (t) => {
  const dir = sandbox(t);
  const source = join(dir, "set"),
    folder = join(dir, "pack");
  mkdirSync(source);
  writeFileSync(join(source, "one.png"), fixture().toBuffer("image/png"));
  writeFileSync(join(source, "two.png"), "invalid");
  await assert.rejects(() => ingest(source, folder, "editable"));
  assert.equal(existsSync(folder), false);
  assert.equal(existsSync(folder + ".stage-" + process.pid), false);
});
