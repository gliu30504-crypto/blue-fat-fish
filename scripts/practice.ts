import { createCanvas, loadImage } from "@napi-rs/canvas";
import { parseCatalog } from "../src/art/catalog.ts";
import { lessons } from "../src/studio/practice.ts";
import { render, decode } from "../src/cli/imaging.ts";
import { sha256 } from "../src/cli/library.ts";
import { pack, read } from "./files.ts";

/** A redistributable teaching project. The only artwork input is the UI mark
 * drawn in practice.ts. No file picker, catalog, review folder or AI service. */
export async function practiceArchive() {
  const entries: Record<string, string | Uint8Array> = {
    "README.txt": [
      "大肥鱼工房 · 小鱼练习包",
      "",
      "发给朋友 · stickers 里是已经排字的 512 px 透明 PNG。",
      "改台词 · 整个 ZIP 拖到工房首页，四张无字图和排字设置会一起恢复。",
      "改图形 · vectors 是可缩放的 SVG 源码，drawings 是 800 px 无字图。",
      "试 AI · 用 drawings 中的图作参考，勾选「使用自带角色」。",
      "例子 · 圆滚滚的小蓝鱼奋力甩尾，朝右上方冲出一个泡泡圈，两片小鳍贴身收紧，像在赶末班车。",
      "",
      "这些小鱼是工房图标，和蓝发女仆的角色图库分开。小鱼源文件按 MIT 许可使用，分享时请保留 LICENSE。",
      "",
    ].join("\n"),
    LICENSE: read("LICENSE"),
    "CREDITS.txt":
      "Blue Fat Fish contributors · MIT\n练习图标由项目源代码生成。排字使用随工房分发的两款 SIL OFL 字体。\n",
  };
  const items = [];
  for (const { id, image, title, alt, kind, source, mood, tags, design } of lessons) {
    const svg = decodeURIComponent(image.slice(image.indexOf(",") + 1));
    const picture = await loadImage(Buffer.from(svg));
    const sheet = createCanvas(800, 800);
    sheet.getContext("2d").drawImage(picture, 0, 0, 800, 800);
    const png = sheet.toBuffer("image/png");
    const sticker = render(await decode(png), design, 512);
    if (!sticker.quality.passed) throw Error("练习图排字失败 " + id);
    const file = id + ".png";
    entries["drawings/" + file] = png;
    entries["vectors/" + id + ".svg"] = svg;
    entries["stickers/" + file] = sticker.canvas.toBuffer("image/png");
    items.push({
      id,
      file,
      title,
      alt,
      kind,
      source,
      mood,
      tags,
      design,
      rights: {
        state: "cleared",
        license: "MIT",
        credit: "Blue Fat Fish contributors",
        basis: "由项目自绘的工房图标源码 src/studio/practice.ts 生成",
        sha256: sha256(png),
      },
    });
  }
  const catalog = { version: 1, items };
  parseCatalog(catalog);
  entries["catalog.json"] = JSON.stringify(catalog, null, 2) + "\n";
  return pack(entries);
}
