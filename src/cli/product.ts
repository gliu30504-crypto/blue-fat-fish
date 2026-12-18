import { mkdirSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { createCanvas, type Canvas } from "@napi-rs/canvas";
import { recipes } from "../art/recipes.ts";
import { parseCatalog } from "../art/catalog.ts";
import { proofSheet, proofSize } from "../art/proof.ts";
import type { Settings } from "../art/compose.ts";
import type { Plan } from "../art/plan.ts";
import { diagnose, type Area } from "../art/pixels.ts";
import { decode, render, registerFonts, type Drawing } from "./imaging.ts";
import { sha256, writeNew } from "./library.ts";

export function proof(reference: Canvas, art: Canvas, product: Canvas) {
  registerFonts();
  const page = createCanvas(proofSize.width, proofSize.height),
    ctx = page.getContext("2d");
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  const panel = (source: Canvas) => ({
    width: source.width,
    height: source.height,
    paint: ({ x, y, width, height }: Area) => ctx.drawImage(source, x, y, width, height),
  });
  proofSheet(ctx, panel(reference), panel(art), panel(product));
  return page.toBuffer("image/png");
}

type Job = {
  destination: string;
  plan: Plan;
  settings: Settings;
  size: number;
  reference: Drawing;
  hashes: string[];
  model?: string;
  obtain: () => Promise<Uint8Array>;
};

export function validateSize(size: number) {
  if (!Number.isInteger(size) || size < 64 || size > 2048)
    throw Error("导出边长须为 64 至 2048 间的整数");
  return size;
}

export async function createProduct(job: Job) {
  const { destination: dir, plan, settings: config, reference, model, hashes } = job;
  validateSize(job.size);
  if (!hashes.length || hashes.length !== plan.references) throw Error("缺少参考图记录");
  // Reserve the destination and verify write access before a potentially billable request.
  mkdirSync(dirname(dir), { recursive: true });
  try {
    mkdirSync(dir, { mode: 0o700 });
  } catch {
    throw Error("无法新建工程，请检查目录权限或改用不存在的目录");
  }
  let retained = false;
  try {
    writeNew(join(dir, ".gitignore"), "*\n");
    const data = (name: string, value: unknown) =>
      writeNew(join(dir, name), JSON.stringify(value, null, 2) + "\n");
    data("plan.json", plan);
    writeNew(join(dir, "prompt.txt"), plan.prompt + "\n");
    const bytes = await job.obtain();
    if (model) {
      // Preserve the paid response before any local rendering or metadata cleanup.
      writeNew(join(dir, "response.png"), bytes);
      retained = true;
    }
    const unedited = await decode(bytes);
    const art = config.clean ? await decode(bytes, true) : unedited;
    const original = unedited.sheet.toBuffer("image/png");
    const id = "drawing-" + sha256(original).slice(0, 12);
    const title = plan.caption.replace(/\n/g, " ") || recipes[plan.mood].name;
    const items = parseCatalog({
      version: 1,
      items: [
        {
          id,
          file: id + ".png",
          title,
          kind: "editable",
          mood: plan.mood,
          source: model ? "independent" : "archive",
          alt: ("创作意图 · " + (plan.scene || recipes[plan.mood].pose)).slice(0, 200),
          tags: [recipes[plan.mood].name],
          rights: { state: "review" },
          design: config,
        },
      ],
    });
    writeNew(join(dir, "drawings", items[0].file), original);
    data("catalog.json", { version: 1, items });
    const product = render(art, config, job.size);
    if (!product.quality.passed) throw Error(product.quality.errors.join("，"));
    const png = product.canvas.toBuffer("image/png");
    writeNew(join(dir, "sticker.png"), png);
    const sheet = proof(reference.sheet, art.sheet, product.canvas);
    writeNew(join(dir, "proof.png"), sheet);
    const report = {
      version: 1,
      mode: model ? "api" : "local",
      model: model ?? null,
      references: hashes,
      sourceSHA256: sha256(bytes),
      drawingSHA256: sha256(original),
      stickerSHA256: sha256(png),
      proofSHA256: sha256(sheet),
      source: art.source,
      sourceCheck: diagnose(art.source),
      cleanedPixels: art.removed,
      layout: product.layout,
      output: product.report,
      technical: product.quality,
      visual: { state: "not-reviewed", checklist: plan.review },
    };
    data("quality.json", report);
    writeNew(
      join(dir, "README.txt"),
      [
        "蓝色大肥鱼 · 个人工程",
        "sticker.png 是排字成品。drawings/ 内是经重新编码的底图。",
        "proof.png 含首张参考，请只在获准范围内使用。先打开校样并按 quality.json 逐项肉眼复核。",
        "plan.json 和 prompt.txt 是创作意图，本地处理时并不证明原图由此生成。",
        "从工房项目根目录执行 npm run build -- --review 工程目录 可以继续编辑。",
        "该工程未经分发授权核实，保留在私人目录。",
      ].join("\n") + "\n",
    );
    return {
      output: dir,
      sticker: "sticker.png",
      proof: "proof.png",
      drawing: "drawings/" + items[0].file,
      sha256: report.stickerSHA256,
      technical: report.technical,
      visual: report.visual.state,
    };
  } catch (error) {
    if (retained)
      throw Error(
        "绘图服务已返回结果，原始 PNG 已保留在工程的 response.png。请先检查文件，不要重复付费。" +
          (error instanceof Error ? error.message : "本地排版失败"),
      );
    rmSync(dir, { recursive: true, force: true });
    throw error;
  }
}
