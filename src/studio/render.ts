import { strToU8, zipSync } from "fflate";
import { compose, settings, type Settings } from "../art/compose.ts";
import { cleanFringe, inspectPixels, diagnose } from "../art/pixels.ts";
import { header, bounds, maxBytes } from "../art/raster.ts";
import type { Card } from "../art/catalog.ts";
import { idle, lib, chunkBlob, notify, save } from "./ui.ts";

export const canvas = (w: number, h = w) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
};
export function toBlob(c: HTMLCanvasElement, format = "image/png", q = 0.96) {
  return new Promise<Blob>((ok, no) =>
    c.toBlob((b) => (b ? ok(b) : no(Error("图片导出失败，请降低尺寸再试"))), format, q),
  );
}
export async function imageFrom(url: string) {
  const img = new Image();
  img.decoding = "async";
  img.src = url;
  await img.decode().catch(() => {
    throw Error("图像加载失败。请检查文件，离线使用请打开 offline.html");
  });
  bounds(img.naturalWidth, img.naturalHeight);
  return img;
}
export async function localUrl(file: Blob) {
  if (file.size > maxBytes) throw Error("单个文件不能超过 20 MiB");
  const data = new Uint8Array(await file.arrayBuffer());
  const meta = header(data);
  return URL.createObjectURL(chunkBlob(data, meta.mime));
}
export function paintOriginal(img: HTMLImageElement, max = 2048) {
  const w = img.naturalWidth,
    h = img.naturalHeight,
    k = Math.min(1, max / Math.max(w, h));
  const sheet = canvas(Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k)));
  const ctx = sheet.getContext("2d")!;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, 0, 0, sheet.width, sheet.height);
  return sheet;
}
export async function prepare(url: string, clean: boolean) {
  const img = await imageFrom(url);
  const sheet = paintOriginal(img);
  const ctx = sheet.getContext("2d", { willReadFrequently: true })!;
  const pixels = ctx.getImageData(0, 0, sheet.width, sheet.height);
  const report = inspectPixels(pixels);
  if (!report.box) throw Error("没有可见主体，请选择另一张图片");
  const removed = clean ? cleanFringe(pixels) : 0;
  if (removed) ctx.putImageData(pixels, 0, 0);
  const box = (removed ? inspectPixels(pixels).box : null) ?? report.box;
  return { sheet, box, report, removed };
}
export type Prepared = Awaited<ReturnType<typeof prepare>>;
let pending: Promise<unknown> | undefined;
export function fonts() {
  return (pending ??= Promise.all(
    ["200px BffRound", "200px BffPlay"].map((name) => document.fonts.load(name, "蓝色大肥鱼")),
  ));
}
export function paint(art: Prepared, config: Settings, out: HTMLCanvasElement) {
  const ctx = out.getContext("2d", { willReadFrequently: true })!;
  ctx.imageSmoothingQuality = "high";
  const { box, sheet } = art;
  return compose(ctx, out.width, box, config, (f) => {
    ctx.drawImage(sheet, box.x, box.y, box.width, box.height, f.x, f.y, f.width, f.height);
  });
}
export function inspect(out: HTMLCanvasElement) {
  const { width, height } = out;
  const data = out.getContext("2d")!.getImageData(0, 0, width, height);
  const stats = inspectPixels(data),
    qa = diagnose(stats, "sticker");
  return { stats, qa };
}
export async function cardCanvas(card: Card, raw = false) {
  if (card.sticker && !raw) return paintOriginal(await imageFrom(card.sticker), 8192);
  if (raw || card.kind !== "editable")
    return paintOriginal(await imageFrom(card.raw ?? card.image), 8192);
  const [art] = await Promise.all([prepare(card.image, card.design.clean), fonts()]);
  const out = canvas(512);
  paint(art, settings(card.design), out);
  return out;
}
export async function downloadCard(card: Card, raw = false) {
  const filename = card.id + (raw ? "-source" : "") + ".png";
  const link = raw ? card.raw : card.sticker;
  if (link && !link.startsWith("blob:")) {
    save(link, filename);
    return;
  }
  save(await toBlob(await cardCanvas(card, raw)), filename);
}
export async function copyPng(getBlob: () => Promise<Blob>) {
  if (!navigator.clipboard?.write || !window.ClipboardItem) {
    notify("当前浏览器不支持复制图片，请用下载按钮");
    return;
  }
  try {
    const contents = new ClipboardItem({ "image/png": getBlob() });
    await navigator.clipboard.write([contents]);
    notify("已复制 PNG，粘贴到聊天里试试");
  } catch {
    notify("浏览器没有允许复制，请下载 PNG");
  }
}
let busy = false;
export async function downloadMany(cards: Card[], raw: boolean, filename: string) {
  if (!cards.length) throw Error("先选择一张表情");
  if (busy) throw Error("正在准备上一个文件");
  busy = true;
  try {
    let size = 0;
    const bytes: Record<string, Uint8Array> = {};
    const credits = [
      "蓝色大肥鱼 · " + (raw ? "素材" : "表情包"),
      "仅供有权使用的范围，素材许可请逐项核对。",
    ];
    for (const [i, c] of cards.entries()) {
      notify("正在打包 " + (i + 1) + " / " + cards.length);
      const blob = await toBlob(await cardCanvas(c, raw));
      size += blob.size;
      if (size > 120 * 1024 * 1024) throw Error("文件过大，请分批导出");
      bytes[c.id + ".png"] = new Uint8Array(await blob.arrayBuffer());
      credits.push(c.id + " · " + (c.id.startsWith("local-") ? "本地导入" : c.title) + " · " + c.rights);
      await idle();
    }
    bytes["CREDITS.txt"] = strToU8(credits.join("\n") + "\n");
    save(chunkBlob(zipSync(bytes, { level: 0 })), filename);
    notify("压缩包已准备好");
  } finally {
    busy = false;
  }
}

export function downloadPack(which: "stickers" | "art") {
  const url = lib.downloads?.[which];
  if (url) {
    save(url, "blue-fat-fish-" + which + ".zip");
    return;
  }
  return downloadMany(
    lib.items.filter((c) => which === "art" || c.kind === "editable" || c.kind === "finished"),
    which === "art",
    "blue-fat-fish-" + which + ".zip",
  );
}
