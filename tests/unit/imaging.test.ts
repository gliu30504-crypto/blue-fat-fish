import { test } from "node:test";
import assert from "node:assert/strict";
import { createCanvas } from "@napi-rs/canvas";
import { header, maxBytes, bounds } from "../../src/art/raster.ts";
import { diagnose, cleanFringe, inspectPixels } from "../../src/art/pixels.ts";
import { decode, render, inspectCanvas } from "../../src/cli/imaging.ts";
import { settings, themeNames, sizes } from "../../src/art/compose.ts";
import { fixture, withChunk } from "../support.ts";
import { recipes, moods } from "../../src/art/recipes.ts";

test("sniff supported raster dimensions from bytes, including subarrays", async () => {
  const c = fixture(629, 517);
  for (const [bytes, type] of [
    [c.toBuffer("image/png"), "png"],
    [c.toBuffer("image/jpeg", 90), "jpeg"],
    [c.toBuffer("image/webp", 90), "webp"],
  ] as const) {
    const padded = Buffer.concat([Buffer.alloc(41), bytes]);
    const part = padded.subarray(41);
    assert.deepEqual(header(part), { width: 629, height: 517, format: type, mime: "image/" + type });
    assert.equal((await decode(part)).sheet.width, 629);
  }
});

test("animated, empty, overlarge and disguised files never enter raster processing", async () => {
  const valid = fixture().toBuffer("image/png");
  const blank = createCanvas(512, 512).toBuffer("image/png");
  await assert.rejects(() => decode(blank), /透明/);
  assert.throws(() => header(withChunk(valid, "acTL", "00000000")), /动图/);
  const animated = Buffer.alloc(34);
  animated.write("RIFF");
  animated.write("WEBPVP8X", 8);
  animated[20] = 2;
  assert.throws(() => header(animated), /动图/);
  for (const invalid of [
    valid.subarray(0, 25),
    new Uint8Array(16),
    Buffer.from("<svg width='59' height='24'></svg>"),
    new Uint8Array(maxBytes + 1),
  ])
    assert.throws(() => header(invalid));
  assert.throws(() => bounds(8193, 20));
  assert.throws(() => bounds(1, 0));
  assert.throws(() => bounds(4097, 4096));
  assert.throws(() => bounds(NaN, 0));
  bounds(4096, 4096);
});

test("measures alpha coverage, palette, margins and contact with edges", () => {
  const img = fixture(100);
  const r = inspectCanvas(img);
  assert.deepEqual(r.box, { x: 15, y: 18, width: 70, height: 64 });
  assert.equal(r.margin, 15);
  assert.equal(r.coverage, 0.448);
  assert.equal(r.clear, 0.552);
  assert.equal(r.colors[0], "#334e9d");
  assert.ok(r.blueShare > 0.85);
  assert.ok(diagnose(r, "sticker").passed);
  const ctx = img.getContext("2d");
  ctx.fillRect(0, 0, 100, 100);
  const filled = inspectCanvas(img);
  assert.equal(filled.edgePixels, 396);
  assert.ok(!diagnose(filled, "sticker").passed);
  assert.match(diagnose(filled, "drawing").notes.join(""), /底色/);
  assert.ok(!diagnose(inspectCanvas(fixture(128, 160)), "sticker").passed);
});

test("fringe cleanup removes isolated dust while keeping meaningful accents and antialiasing", () => {
  const sheet = createCanvas(200, 200),
    ctx = sheet.getContext("2d");
  ctx.fillStyle = "#334e9d";
  ctx.fillRect(50, 50, 100, 100);
  ctx.fillRect(1, 1, 1, 1);
  ctx.fillRect(174, 171, 5, 5);
  ctx.fillStyle = "#334e9d22";
  ctx.fillRect(0, 181, 1, 1);
  ctx.fillRect(49, 49, 1, 1);
  const copy = ctx.getImageData(0, 0, 200, 200);
  assert.equal(cleanFringe(copy), 2);
  assert.equal(copy.data[(49 * 200 + 49) * 4 + 3], 34);
  assert.equal(copy.data[(171 * 200 + 174) * 4 + 3], 255);
  assert.equal(cleanFringe(copy), 0);
  assert.equal(inspectPixels(copy).margin, 21);
  assert.equal(inspectCanvas(sheet).margin, 1);
  const tiny = { width: 1, height: 1, data: new Uint8ClampedArray([0, 0, 0, 255]) };
  assert.equal(cleanFringe(tiny), 0);
});

test("all reactions, export sizes, typefaces and placements fit the physical canvas", async () => {
  const image = await decode(fixture(679, 516).toBuffer("image/png"));
  for (const [i, id] of moods.entries()) {
    const cfg = settings({
      caption: recipes[id].line,
      style: recipes[id].style,
      layout: i % 2 ? "top" : "bottom",
      font: i % 3 ? "play" : "round",
      lettering: (["arch", "straight", "bounce"] as const)[i % 3],
    });
    const size = sizes[i % sizes.length];
    const result = render(image, cfg, size);
    assert.equal(result.canvas.width, size);
    assert.deepEqual(result.layout.captions, [cfg.caption]);
    assert.ok(result.quality.passed, id + JSON.stringify(result.report));
    assert.ok(result.report.margin >= size * 0.02);
    assert.equal(result.report.edgePixels, 0);
    assert.ok(result.layout.estimatedAt96 >= 12);
    const roundTrip = await decode(result.canvas.toBuffer("image/png"));
    assert.deepEqual(roundTrip.source.box, result.report.box);
  }
});

test("stress long captions, tiny punctuation, mixed scripts, extreme aspect ratios and sizes", async () => {
  const lines = [
    "啊？！",
    "拿捏了~",
    "OK 了",
    "我先溜了\n大家再见",
    "我".repeat(18),
    "（好）！！！",
    "i",
    "鱼！🐟",
    "收",
    "",
  ];
  for (const [w, h] of [
    [960, 140],
    [124, 860],
    [400, 400],
  ]) {
    const image = await decode(fixture(w, h).toBuffer("image/png"));
    for (const [i, caption] of lines.entries()) {
      const s = settings({
        caption,
        layout: i % 2 ? "top" : "bottom",
        style: themeNames[i % themeNames.length],
        font: i % 2 ? "round" : "play",
        artScale: 108,
        typeScale: 125,
        lettering: i % 3 === 0 ? "arch" : "bounce",
      });
      const result = render(image, s, 240);
      assert.ok(result.quality.passed, caption + " " + w + " " + JSON.stringify(result.report));
      const box = result.layout.art;
      assert.ok(
        box.x >= 29.99 && box.y >= 29.99 && box.x + box.width <= 994.01 && box.y + box.height <= 994.01,
      );
      assert.equal(result.layout.captions.join(""), caption.replace("\n", ""));
      assert.equal(result.layout.fontSize === 0, caption === "");
    }
    for (const n of [1, NaN, 2050, 250.1]) assert.throws(() => render(image, settings(), n));
  }
});
