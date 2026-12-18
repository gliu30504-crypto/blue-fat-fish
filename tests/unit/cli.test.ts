import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fixture, withChunk, sandbox } from "../support.ts";
import { loadCatalog, sha256 } from "../../src/cli/library.ts";
import { header } from "../../src/art/raster.ts";
import { decode } from "../../src/cli/imaging.ts";
import { createProduct } from "../../src/cli/product.ts";
import { artPlan } from "../../src/art/plan.ts";
import { settings } from "../../src/art/compose.ts";
import { proofSize } from "../../src/art/proof.ts";

const run = (...args: string[]) =>
  spawnSync(process.execPath, ["src/cli/fish.ts", ...args], {
    encoding: "utf8",
    env: { ...process.env, OPENAI_API_KEY: "" },
  });
function ok(...args: string[]) {
  const result = run(...args);
  assert.equal(result.status, 0, result.stderr);
  return JSON.parse(result.stdout);
}
function error(...args: string[]) {
  const result = run(...args);
  assert.equal(result.status, 1, result.stderr);
  return JSON.parse(result.stderr).error;
}

test("CLI prints JSON on invalid input, guards send, does not silently coerce options", () => {
  assert.match(error("list", "--unknown"), /unknown/i);
  assert.match(error("plan", "--mood", "missing"), /表情/);
  assert.match(error("list", "--send"), /send/);
  assert.match(error("create", "--send", "--in", "precious.png"), /底图/);
  assert.match(error("generate"), /参考图/);
  assert.match(error("plan", "too", "many"), /一个命令/);
  assert.ok(ok("list").length >= 16);
  const p = ok("plan", "--text", "我先溜了");
  assert.equal(p.mood, "rush");
  assert.equal(p.layout, "top");
  assert.equal(p.lettering, "arch");
  assert.equal(p.font, "play");
});

test("no writes without opt-in for paid operations and no duplicate references", (t) => {
  const dir = sandbox(t),
    ref = join(dir, "input.png");
  const png = fixture().toBuffer("image/png");
  writeFileSync(ref, png);
  for (const cmd of ["create", "generate"]) {
    const r = ok(cmd, "--ref", ref, "--mood", "sleep", "--out", join(dir, "result.png"));
    assert.equal(r.dryRun, true);
    assert.deepEqual(r.sha256, [sha256(png)]);
    assert.doesNotMatch(JSON.stringify(r), /input\.png/);
    assert.match(error(cmd, "--ref", ref, "--ref", ref), /重复/);
    assert.match(
      error(cmd, "--ref", ref, "--send", "--out", join(dir, "not-created.png")),
      /OPENAI_API_KEY/,
    );
  }
  assert.deepEqual(readdirSync(dir), ["input.png"]);
});

test("CLI render, check and JSON exit codes", (t) => {
  const dir = sandbox(t),
    ref = join(dir, "source.png"),
    out = join(dir, "result.png");
  writeFileSync(ref, fixture(670, 450).toBuffer("image/png"));
  const rendered = ok(
    "render",
    "--in",
    ref,
    "--text",
    "上班？\n我先溜了！",
    "--size",
    "240",
    "--out",
    out,
  );
  assert.equal(rendered.sha256, sha256(readFileSync(out)));
  assert.equal(rendered.layout.captions.length, 2);
  assert.equal(ok("check", "--in", out).width, 240);
  const original = run("check", "--in", ref);
  assert.equal(original.status, 2);
  assert.ok(!JSON.parse(original.stdout).passed);
  assert.ok(ok("check", "--drawing", "--in", ref).passed);
  assert.match(error("render", "--in", ref, "--text", "new", "--out", out), /已存在/);
  assert.match(error("render", "--in", ref, "--out", out + ".jpg"), /png/);
});

test("create from local drawing emits proof, review-only catalog and honest provenance", (t) => {
  const dir = sandbox(t),
    out = join(dir, "project"),
    a = join(dir, "a.png"),
    b = join(dir, "b.png");
  const img = withChunk(fixture().toBuffer("image/png"));
  writeFileSync(a, img);
  writeFileSync(b, withChunk(fixture(590, 550).toBuffer("image/png")));
  const args = [
    "create",
    "--mood",
    "deadpan",
    "--text",
    "已读",
    "--ref",
    a,
    "--in",
    b,
    "--size",
    "512",
    "--out",
    out,
  ];
  const res = ok(...args);
  assert.ok(res.technical.passed);
  const [first] = loadCatalog(out, "review");
  assert.equal(first.item.design.lettering, "straight");
  assert.equal(first.item.design.style, "ink");
  assert.equal(first.item.design.caption, "已读");
  assert.equal(first.item.rights.state, "review");
  assert.throws(() => loadCatalog(out, "public"));
  assert.ok(!readFileSync(first.path).includes("discard-me-on-export"));
  const stats = JSON.parse(readFileSync(join(out, "quality.json"), "utf8"));
  assert.equal(stats.visual.state, "not-reviewed");
  assert.equal(stats.mode, "local");
  assert.equal(stats.references[0], sha256(img));
  assert.equal(stats.stickerSHA256, sha256(readFileSync(join(out, "sticker.png"))));
  assert.equal(header(readFileSync(join(out, "proof.png"))).height, proofSize.height);
  assert.match(error(...args), /无法新建/);
});

test("a paid response is retained if local processing fails, and the same output blocks repeat billing", async (t) => {
  const input = fixture().toBuffer("image/png"),
    directory = join(sandbox(t), "fresh");
  let calls = 0;
  const plan = artPlan({ mood: "smug" });
  const job = {
    destination: directory,
    plan,
    settings: settings(),
    size: 512,
    reference: await decode(input),
    hashes: [sha256(input)],
    model: "mock",
    obtain: async () => {
      calls++;
      return Buffer.from("bad-local-input");
    },
  };
  await assert.rejects(() => createProduct({ ...job, size: -1 }), /边长/);
  assert.equal(calls, 0);
  assert.equal(existsSync(directory), false);
  await assert.rejects(() => createProduct(job), /response.png/);
  assert.equal(readFileSync(join(directory, "response.png"), "utf8"), "bad-local-input");
  await assert.rejects(() => createProduct(job), /无法新建/);
  assert.equal(calls, 1);
});
