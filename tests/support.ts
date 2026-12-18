import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { TestContext } from "node:test";
import { createCanvas } from "@napi-rs/canvas";
import { project, sha256 } from "../src/cli/library.ts";
import { crc32 } from "../src/studio/archive.ts";
import { settings } from "../src/art/compose.ts";
import type { CatalogItem } from "../src/art/catalog.ts";

export function sandbox(t: TestContext) {
  const base = join(project, "out", "test");
  mkdirSync(base, { recursive: true });
  const folder = mkdtempSync(join(base, "case-"));
  t.after(() => rmSync(folder, { recursive: true, force: true }));
  return folder;
}

/** Disposable geometry, deliberately unlike the character. No real artwork, accounts or keys. */
export function fixture(w = 640, h = w, color = "#334e9d") {
  const c = createCanvas(w, h),
    ctx = c.getContext("2d");
  ctx.fillStyle = color;
  ctx.fillRect(Math.floor(0.15 * w), Math.floor(0.18 * h), Math.floor(0.7 * w), Math.floor(0.64 * h));
  ctx.fillStyle = "#e2ebff";
  ctx.fillRect(0.4 * w, 0.4 * h, 0.2 * w, 0.12 * h);
  return c;
}

export function withChunk(png: Buffer, type = "tEXt", data = "Example\x00discard-me-on-export") {
  const add = Buffer.alloc(12 + Buffer.byteLength(data));
  add.writeUInt32BE(add.length - 12);
  add.write(type, 4, 4, "ascii");
  add.write(data, 8);
  add.writeUInt32BE(crc32(add.subarray(4, add.length - 4)), add.length - 4);
  return Buffer.concat([png.subarray(0, 33), add, png.subarray(33)]);
}

export function example(bytes?: Uint8Array): CatalogItem {
  return {
    id: "alpha",
    file: "alpha.png",
    title: "收到啦！",
    kind: "editable",
    mood: "salute",
    tags: ["任务", "测试"],
    alt: "深蓝色方框中间有一块小方块",
    source: "independent",
    design: settings({ caption: "收到啦！" }),
    rights: bytes
      ? {
          state: "cleared",
          license: "CC0-1.0",
          credit: "Test fixture",
          basis: "generated geometry",
          sha256: sha256(bytes),
        }
      : { state: "review" },
  };
}

export function makeFixtureCatalog(folder: string) {
  const drawing = withChunk(fixture().toBuffer("image/png"));
  const item = example(drawing);
  const file = join(folder, "drawings", item.file);
  mkdirSync(join(folder, "drawings"), { recursive: true });
  writeFileSync(file, drawing);
  const write = (items: unknown[]) =>
    writeFileSync(join(folder, "catalog.json"), JSON.stringify({ version: 1, items }));
  write([item]);
  return { file, item, drawing, write };
}
