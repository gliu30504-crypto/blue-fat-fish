import { readFileSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { createCanvas, GlobalFonts, loadImage, type Canvas } from "@napi-rs/canvas";
import { glyphWarning } from "../art/glyphs.ts";
import { compose, type Settings } from "../art/compose.ts";
import { cleanFringe, inspectPixels, diagnose, type Area } from "../art/pixels.ts";
import { bounds, header, maxBytes } from "../art/raster.ts";

const root = new URL("../../", import.meta.url);
let ready = false;
export function registerFonts() {
  if (ready) return;
  for (const [name, path] of [
    ["BffRound", "bff-round/BffRound.woff2"],
    ["BffPlay", "zcool-kuaile/ZCOOLKuaiLe-Regular.ttf"],
  ]) {
    if (!GlobalFonts.registerFromPath(fileURLToPath(new URL("vendor/" + path, root)), name))
      throw Error("无法加载随包字体 " + name);
  }
  ready = true;
}

export function readArtwork(file: string) {
  const info = statSync(file);
  if (!info.isFile() || info.size > maxBytes) throw Error("请选择小于等于 20 MiB 的本地图片文件");
  const bytes = readFileSync(file);
  header(bytes);
  return bytes;
}

export function inspectCanvas(canvas: Canvas) {
  return inspectPixels(canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height));
}
export async function decode(bytes: Uint8Array, clean = false) {
  const meta = header(bytes);
  const img = await loadImage(Buffer.from(bytes));
  bounds(img.width, img.height);
  const sheet = createCanvas(img.width, img.height),
    ctx = sheet.getContext("2d");
  ctx.drawImage(img, 0, 0);
  const raster = ctx.getImageData(0, 0, img.width, img.height);
  const source = inspectPixels(raster);
  if (!source.box) throw Error("参考图完全透明或主体太淡");
  const removed = clean ? cleanFringe(raster) : 0;
  if (removed) ctx.putImageData(raster, 0, 0);
  const box = (removed ? inspectPixels(raster).box : null) ?? source.box;
  return { sheet, source, removed, box, meta };
}
export type Drawing = Awaited<ReturnType<typeof decode>>;

export function render(drawing: Drawing, config: Settings, size: number) {
  registerFonts();
  if (!Number.isInteger(size) || size < 64 || size > 2048)
    throw Error("导出边长须为 64 至 2048 间的整数");
  const out = createCanvas(size, size),
    ctx = out.getContext("2d");
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  const { box, sheet } = drawing;
  const layout = compose(ctx, size, box, config, (frame: Area) => {
    ctx.drawImage(
      sheet,
      box.x,
      box.y,
      box.width,
      box.height,
      frame.x,
      frame.y,
      frame.width,
      frame.height,
    );
  });
  const report = inspectCanvas(out),
    quality = diagnose(report, "sticker");
  const warning = glyphWarning(config.caption);
  if (warning) quality.notes.push(warning);
  if (layout.captions.length && layout.estimatedAt96 < 10)
    quality.notes.push("缩到 96 px 后字号小于 10 px，建议精简台词");
  return { canvas: out, layout, report, quality };
}
