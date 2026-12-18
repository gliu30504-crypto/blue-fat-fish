import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createCanvas, type Canvas } from "@napi-rs/canvas";
import { parseCatalog, licenseText, type Edition, type Card, type Library } from "../src/art/catalog.ts";
import { decode, render, readArtwork } from "../src/cli/imaging.ts";
import { loadCatalog, sha256 } from "../src/cli/library.ts";
import { makeSheets } from "./sheets.ts";
import { store, pack, read } from "./files.ts";

type SetFiles = Record<string, string | Uint8Array>;
const webp = (canvas: Canvas, quality: number) => canvas.toBuffer("image/webp", quality);
const asUrl = (bytes: Uint8Array, mime: string) =>
  "data:" + mime + ";base64," + Buffer.from(bytes).toString("base64");
export const asData = (file: string, mime: string) => asUrl(readFileSync(file), mime);

function fit(src: Canvas, max: number) {
  const k = Math.min(1, max / Math.max(src.width, src.height));
  if (k === 1) return src;
  const out = createCanvas(
    Math.max(1, Math.round(src.width * k)),
    Math.max(1, Math.round(src.height * k)),
  );
  const ctx = out.getContext("2d");
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(src, 0, 0, out.width, out.height);
  return out;
}

export async function makeAssets(folder: string, out: string, edition: Edition) {
  const entries = loadCatalog(folder, edition);
  const notices = [
    "Blue Fat Fish · " + (edition === "review" ? "私人审阅版" : "公开构建"),
    edition === "review"
      ? "本包内试作和待审素材仅供私下查看与测试。未取得授权前，请勿公开发布、转售或对外再分发。"
      : "请逐项遵守下列素材许可。代码的 MIT 许可不覆盖绘画和字体。",
    "客户端导入的图片和输入的文字保留在当前浏览器。向其他 AI 服务交付参考图时，请自行确认使用范围。",
  ];
  const stickers: SetFiles = {},
    originals: SetFiles = {};
  const items: Card[] = [],
    offline: Card[] = [];
  const evidence: unknown[] = [];
  const releaseManifest = [];
  let total = 0;
  for (const { item, path, digest } of entries) {
    const { id, title, alt, kind, source, mood, tags, design } = item;
    const raw = readArtwork(path);
    if (sha256(raw) !== digest) throw Error("构建期间素材发生变化");
    total += raw.length;
    if (total > 512 * 1024 * 1024) throw Error("素材总计超过 512 MiB，请拆分为多包");
    const drawing = await decode(raw, design.clean && kind === "editable");
    // Re-encode each asset to remove metadata before it enters any downloadable build.
    // The raw files remain untouched in the private source folder.
    const normalized = drawing.sheet.toBuffer("image/png");
    const image = webp(fit(drawing.sheet, 1120), 96);
    const isSticker = ["finished", "editable"].includes(kind);
    const sticker = kind === "editable" ? render(drawing, design, 512) : null;
    if (sticker && !sticker.quality.passed)
      throw Error(id + " 预检失败 · " + sticker.quality.errors.join("，"));
    const final = sticker?.canvas ?? drawing.sheet;
    const preview = webp(fit(final, 384), 90);
    const ready = kind === "editable" ? final.toBuffer("image/png") : normalized;
    const credit = licenseText(item);
    notices.push(id + " • " + title + " · " + credit);
    store(join(out, "assets", id + ".webp"), image);
    store(join(out, "previews", id + ".webp"), preview);
    store(join(out, "source", id + ".png"), normalized);
    if (isSticker) {
      store(join(out, "stickers", id + ".png"), ready);
      stickers[id + ".png"] = ready;
    }
    originals["drawings/" + id + ".png"] = normalized;
    const safe = {
      id,
      title,
      alt,
      kind,
      source,
      mood,
      tags,
      design,
      rights: credit,
      sourceWidth: drawing.sheet.width,
      sourceHeight: drawing.sheet.height,
    };
    const entry: Card = {
      ...safe,
      preview: "previews/" + id + ".webp",
      image: "assets/" + id + ".webp",
      raw: "source/" + id + ".png",
      ...(isSticker ? { sticker: "stickers/" + id + ".png" } : {}),
    };
    items.push(entry);
    offline.push({ ...safe, preview: asUrl(preview, "image/webp"), image: asUrl(image, "image/webp") });
    releaseManifest.push({
      ...item,
      file: id + ".png",
      rights:
        item.rights.state === "cleared"
          ? {
              ...item.rights,
              sha256: sha256(normalized),
              basis: "Normalized PNG from approved source " + digest,
            }
          : item.rights,
    });
    evidence.push({
      id,
      source: source,
      kind,
      normalizedSHA256: sha256(normalized),
      stickerSHA256: isSticker ? sha256(ready) : null,
      input: drawing.source,
      removed: drawing.removed,
      layout: sticker?.layout,
      output: sticker?.report,
      quality: sticker?.quality,
    });
  }
  const rights = notices.join("\n\n") + "\n";
  store(join(out, "CREDITS.txt"), rights);
  if (items.length) {
    const manifest = { version: 1, items: releaseManifest };
    parseCatalog(manifest);
    originals["catalog.json"] = JSON.stringify(manifest, null, 2) + "\n";
    originals["CREDITS.txt"] = rights;
    originals["README.txt"] =
      "解压后可通过 npm run build -- --review 路径 重新导入。为保护隐私，下载版是去元数据的 PNG。\n";
    store(join(out, "art.zip"), pack(originals));
  }
  const count = Object.keys(stickers).length;
  if (count) {
    stickers["CREDITS.txt"] = rights;
    store(join(out, "stickers.zip"), pack(stickers));
    await makeSheets(out, items, edition);
  }
  const legal =
    rights +
    "\n" +
    read("LICENSE") +
    "\n" +
    read("vendor/fflate-LICENSE.txt") +
    "\n" +
    read("vendor/bff-round/OFL.txt") +
    "\n" +
    read("vendor/zcool-kuaile/OFL.txt");
  const data: Library = {
    version: 1,
    edition,
    items,
    notices: legal,
    downloads: {
      stickers: count ? "stickers.zip" : "",
      art: items.length ? "art.zip" : "",
      skill: "blue-fat-fish-skill.zip",
    },
  };
  const single: Library = { version: 1, edition, items: offline, notices: legal };
  store(join(out, "catalog.json"), JSON.stringify(data, null, 2) + "\n");
  store(
    join(out, "quality.json"),
    JSON.stringify({ version: 1, edition, items: evidence }, null, 2) + "\n",
  );
  return { data, single };
}
