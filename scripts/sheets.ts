import { join } from "node:path";
import { createCanvas, loadImage } from "@napi-rs/canvas";
import { registerFonts } from "../src/cli/imaging.ts";
import type { Card, Edition } from "../src/art/catalog.ts";
import { store } from "./files.ts";

export async function makeSheets(folder: string, items: Card[], edition: Edition) {
  const choices = items.filter((c) => c.sticker);
  if (!choices.length) return;
  registerFonts();
  const count = choices.length,
    columns = count <= 24 ? 4 : count <= 48 ? 6 : 8;
  const size = 320,
    rows = Math.ceil(count / columns);
  const width = columns * size + 48,
    height = rows * size + 156;
  const sheet = createCanvas(width, height),
    ctx = sheet.getContext("2d");
  ctx.fillStyle = "#f3f7ff";
  ctx.fillRect(0, 0, width, height);
  ctx.font = "46px BffRound";
  ctx.fillStyle = "#1b326f";
  ctx.fillText("蓝色大肥鱼", 40, 76);
  ctx.fillStyle = "#3759da";
  ctx.fillText("表情包", 278, 76);
  ctx.textAlign = "right";
  ctx.font = "26px BffRound";
  ctx.fillStyle = "#344d81";
  const label =
    edition === "review"
      ? "私下审阅"
      : choices.every((c) => c.source === "study")
        ? "AI 试作"
        : "作品总览";
  ctx.fillText(label + "   /   " + count + " 张", width - 40, 72);
  ctx.imageSmoothingQuality = "high";
  const across = Math.max(4, Math.min(10, Math.ceil(Math.sqrt(count * 4))));
  const lines = Math.ceil(count / across),
    section = lines * 112;
  const proof = createCanvas(112 * across, section * 2),
    tiny = proof.getContext("2d");
  tiny.fillStyle = "#f0f3fc";
  tiny.fillRect(0, 0, proof.width, section);
  tiny.fillStyle = "#1f243a";
  tiny.fillRect(0, section, proof.width, section);
  tiny.imageSmoothingQuality = "high";
  for (const [i, c] of choices.entries()) {
    const img = await loadImage(join(folder, c.sticker!));
    const x = 24 + (i % columns) * size,
      y = 110 + Math.floor(i / columns) * size;
    ctx.fillStyle = "white";
    ctx.beginPath();
    ctx.roundRect(x + 7, y + 7, size - 14, size - 14, 22);
    ctx.fill();
    const s = (size - 30) / Math.max(img.width, img.height),
      w = s * img.width,
      h = s * img.height;
    ctx.drawImage(img, x + (size - w) / 2, y + (size - h) / 2, w, h);
    const k = 96 / Math.max(img.width, img.height),
      tx = (i % across) * 112 + (112 - img.width * k) / 2;
    const ty = Math.floor(i / across) * 112 + (112 - img.height * k) / 2;
    for (const offset of [0, section])
      tiny.drawImage(img, tx, ty + offset, img.width * k, img.height * k);
  }
  ctx.fillStyle = "#3b5280";
  ctx.font = "17px BffRound";
  const study = choices.some((c) => c.source === "study");
  ctx.fillText(
    (study ? "含 AI 创作   ·   " : "") + "按每张图片的许可使用   /   BLUE FAT FISH",
    width - 40,
    height - 15,
  );
  store(join(folder, "overview.png"), sheet.toBuffer("image/png"));
  store(join(folder, "chat-proof.png"), proof.toBuffer("image/png"));
}
