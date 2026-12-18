import { zipSync, strToU8 } from "fflate";
import { type Card, type CatalogItem } from "../art/catalog.ts";
import { hasChanges, workingItem } from "../art/workspace.ts";
import { lessons } from "./practice.ts";
import { drafts, local, isSticker } from "./state.ts";
import { notify, lib, save, chunkBlob, idle } from "./ui.ts";
import { cardCanvas, toBlob, canvas, paint, prepare, fonts } from "./render.ts";
import { batchBytes, batchLimit } from "./archive.ts";
import { maxBytes } from "../art/raster.ts";

/** Keep packaged cards immutable. Only modified designs and local files belong to the user. */
export function works() {
  return [
    ...local,
    ...(lib.items.length ? lib.items : lessons).filter((c) => hasChanges(c, drafts.get(c.id))),
  ];
}
let busy = false;
export async function exportWorks(mode: "project" | "stickers", cards: Card[] = works()) {
  const project = mode === "project";
  const list = project ? cards : cards.filter(isSticker);
  if (!list.length) throw Error(project ? "请先导入或改一张表情" : "请先添加可用的表情");
  if (list.length > batchLimit) throw Error("一次最多 64 张，请减少数量，或从编辑器保存单张工程");
  if (busy) throw Error("正在准备上一个文件");
  const jobs = list.map((card, i) => ({ card, item: workingItem(card, i, drafts.get(card.id)) }));
  const entries: Record<string, Uint8Array> = {};
  const manifest: CatalogItem[] = [];
  const credits = [
    "Blue Fat Fish · 个人工作副本",
    "许可随原图而定。此包保留排版与插画，未取得许可的图片不能公开分发。",
    "每张图片已在浏览器重新编码，原文件名、元数据和本地路径不会写入 PNG。",
  ];
  let total = 0;
  busy = true;
  try {
    for (const [i, { card, item }] of jobs.entries()) {
      notify("正在保存 " + (i + 1) + " / " + jobs.length);
      let output: HTMLCanvasElement;
      if (!project && item.kind === "editable") {
        const [art] = await Promise.all([prepare(card.image, item.design.clean), fonts()]);
        output = canvas(512);
        paint(art, item.design, output);
      } else output = await cardCanvas(card, true);
      const blob = await toBlob(output);
      if (blob.size > maxBytes) throw Error("有图片转为 PNG 后超过 20 MiB，请缩小后再试");
      total += blob.size;
      if (total >= batchBytes) throw Error("工程过大，请先保存单张或分批导入");
      entries[(project ? "drawings/" : "") + item.file] = new Uint8Array(await blob.arrayBuffer());
      manifest.push(item);
      credits.push(item.id + " · " + item.title + " · " + card.rights);
      await idle();
    }
    if (project) {
      entries["catalog.json"] = strToU8(JSON.stringify({ version: 1, items: manifest }, null, 2) + "\n");
      entries["README.txt"] = strToU8(
        "把整个 ZIP 拖进表情库可恢复底图和排字。也可解压后执行 npm run build -- --review 路径。\n图片是浏览器工作副本，请另存原始文件。素材仍须逐项核实授权。\n",
      );
    }
    entries["CREDITS.txt"] = strToU8(credits.join("\n") + "\n");
    const bytes = zipSync(entries, { level: 0 });
    if (bytes.length > batchBytes) throw Error("超过 96 MiB，请先保存单张或分批导入");
    save(chunkBlob(bytes), project ? "blue-fat-fish-project.zip" : "my-stickers.zip");
    notify(project ? "工程已导出，下次将 ZIP 拖进表情库即可" : "已打包当前排字的成品");
  } finally {
    busy = false;
  }
}
