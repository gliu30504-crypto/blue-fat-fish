import { parseArgs } from "node:util";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { ideas, ideaById } from "../art/ideas.ts";
import { artPlan } from "../art/plan.ts";
import { recipes, moods, isMood, suggestMood, typography } from "../art/recipes.ts";
import { type Face, type Theme, type Lettering, type Position, settings } from "../art/compose.ts";
import { diagnose } from "../art/pixels.ts";
import { type Kind } from "../art/catalog.ts";
import { decode, readArtwork, render } from "./imaging.ts";
import { ingest, sha256, writeNew } from "./library.ts";
import { createProduct, validateSize } from "./product.ts";
type Api = typeof import("./api.ts");

const help = (connected: boolean) => `蓝色大肥鱼 · 本地图像工具 (Node 22.18+)
node ${connected ? "src/cli/fish.ts" : "scripts/tool/fish.mjs"} <命令> [选项]

  list                                    查看可选表情
  ideas                                   查看四个自定义场景示例
  plan --idea fishbreak                    试用一张创作单
  plan --mood salute --text 收到             输出创作单与无字画面提示词
  render --in art.png --text 收到 --out sticker.png
  check --in sticker.png [--drawing]      检查边距与透明度，失败以非零状态退出
  import --from 原图 --out local/inbox [--kind finished|editable|example|reference]
  create --mood flat --ref ref.png --in drawing.png --out local/draft
${
  connected
    ? `  create --mood flat --ref ref.png --out local/draft [--send]
  generate --mood salute --ref ref.png --out art.png
           [--ref second.png] [--model ID] [--send]`
    : ""
}

创作选项    --scene "动作或道具"  --custom 以自带角色为准  --text "台词"
排字选项    --size 512  --layout top|bottom  --font round|play
           --style ocean|berry|plum|sun|coral|ink  --lettering bounce|arch|straight
           --type-scale 65..125  --art-scale 65..108  --keep-dust
create 输出工程目录、底图、成品、对照校样与检查记录。已有底图时传 --in 可全程离线。
不会覆盖文件。${connected ? "联网绘制缺省只打印计划，只有 --send 会向 OpenAI 传图并可能计费。" : "独立 Skill 中的命令行工具仅做本地处理。"}
除帮助外均输出一份 JSON。用 npm run -s fish -- <命令> 可隐藏 npm 日志。`;

function argumentsForCli() {
  return parseArgs({
    allowPositionals: true,
    strict: true,
    options: {
      help: { type: "boolean", short: "h" },
      in: { type: "string" },
      from: { type: "string" },
      out: { type: "string" },
      kind: { type: "string" },
      ref: { type: "string", multiple: true },
      scene: { type: "string" },
      custom: { type: "boolean" },
      text: { type: "string" },
      style: { type: "string" },
      layout: { type: "string" },
      font: { type: "string" },
      size: { type: "string" },
      lettering: { type: "string" },
      "keep-dust": { type: "boolean" },
      "type-scale": { type: "string" },
      "art-scale": { type: "string" },
      mood: { type: "string" },
      idea: { type: "string" },
      model: { type: "string" },
      send: { type: "boolean" },
      drawing: { type: "boolean" },
    },
  });
}
const write = (data: unknown) => console.log(JSON.stringify(data, null, 2));
const required = (s: string | undefined, key: string) => {
  if (!s) throw Error("缺少 --" + key);
  return s;
};
function output(v: ReturnType<typeof argumentsForCli>["values"]) {
  const path = required(v.out, "out");
  if (!/\.png$/i.test(path)) throw Error("输出文件应以 .png 结尾");
  if (existsSync(path)) throw Error("输出已存在，请换一个文件名");
  return path;
}

async function main(api?: Api) {
  const { values: v, positionals } = argumentsForCli();
  const [cmd, ...extra] = positionals;
  if (v.help || !cmd) {
    console.log(help(!!api));
    return;
  }
  if (!api && (v.send || cmd === "generate" || (cmd === "create" && !v.in)))
    throw Error("本地版请用 --in 传入底图，不支持联网绘制");
  if (extra.length) throw Error("请只指定一个命令，多字台词请加引号");
  if (v.send && !["generate", "create"].includes(cmd))
    throw Error("只有 generate 和 create 可使用 --send");
  if (v.send && v.in) throw Error("已有底图时无需发送，请去掉 --send");
  if (cmd === "ideas") return write(ideas);
  if (cmd === "list") return write(moods.map((id) => ({ id, ...recipes[id] })));
  if (cmd === "import") {
    return write(
      await ingest(required(v.from, "from"), required(v.out, "out"), (v.kind ?? "finished") as Kind),
    );
  }
  if (cmd === "check") {
    const bytes = readArtwork(required(v.in, "in"));
    const { source } = await decode(bytes);
    const advice = diagnose(source, v.drawing ? "drawing" : "sticker");
    if (!advice.passed) process.exitCode = 2;
    return write({ sha256: sha256(bytes), ...source, ...advice });
  }
  const idea = ideaById(v.idea);
  const mood = v.mood ?? idea?.mood ?? suggestMood(v.text ?? "") ?? "salute";
  if (!isMood(mood)) throw Error("表情无效，请运行 list 查看 id");
  const preset = typography(mood);
  const design = () =>
    settings({
      caption: v.text ?? idea?.line ?? (v.mood || cmd === "create" ? recipes[mood].line : ""),
      style: (v.style ?? preset.style) as Theme,
      layout: (v.layout ?? preset.layout) as Position,
      font: (v.font ?? preset.font) as Face,
      lettering: (v.lettering ?? preset.lettering) as Lettering,
      typeScale: Number(v["type-scale"] ?? preset.typeScale),
      artScale: Number(v["art-scale"] ?? 100),
      clean: !v["keep-dust"],
    });
  if (cmd === "render") {
    const path = output(v);
    const s = design();
    const d = await decode(readArtwork(required(v.in, "in")), s.clean);
    const result = render(d, s, Number(v.size ?? 512));
    const png = result.canvas.toBuffer("image/png");
    if (!result.quality.passed) throw Error(result.quality.errors.join("，"));
    writeNew(path, png);
    return write({
      output: path,
      sha256: sha256(png),
      settings: s,
      removedPixels: d.removed,
      sourceNotes: diagnose(d.source).notes,
      layout: result.layout,
      checks: result.quality,
    });
  }
  if (cmd === "plan" || cmd === "generate" || cmd === "create") {
    const refs = v.ref ?? [];
    const plan = artPlan({
      mood,
      caption: v.text ?? idea?.line ?? recipes[mood].line,
      scene: v.scene ?? idea?.scene ?? "",
      portrait: v.custom ? "custom" : "blue",
      references: refs.length || idea?.roles.length || 1,
    });
    if (cmd === "plan") return write(plan);
    if (!refs.length) throw Error("请传入至少一张参考图 --ref");
    const model = v.model ?? api?.modelDefault ?? "";
    if (cmd === "generate" && v.in) throw Error("已有底图请用 create 或 render");
    if (!v.in) api?.validateModel(model);
    const files = refs.map((file) => readArtwork(file));
    const digests = files.map(sha256);
    if (new Set(digests).size !== digests.length) throw Error("请移除重复的参考图");
    const reference = await decode(files[0]);
    for (const b of files.slice(1)) await decode(b);
    const config = cmd === "create" ? design() : undefined;
    const size = cmd === "create" ? validateSize(Number(v.size ?? 512)) : undefined;
    const ask = () => api!.sendOnce({ plan, model, references: files, send: !!v.send });
    if (!v.send && !v.in)
      return write({
        dryRun: true,
        model,
        endpoint: api!.endpoint,
        plan,
        settings: config,
        size,
        sha256: digests,
        notice: "本次未联网。确认参考图允许上传且接受费用后，可加 --send 执行一次。",
      });
    if (cmd === "create" && config && size) {
      const input = v.in;
      const result = await createProduct({
        destination: resolve(required(v.out, "out")),
        plan,
        settings: config,
        size,
        reference,
        hashes: digests,
        ...(input ? { obtain: async () => readArtwork(input) } : { obtain: ask, model }),
      });
      return write({ ...result, output: v.out });
    }
    const path = output(v);
    if (refs.some((f) => resolve(f) === resolve(path))) throw Error("参考图不能作为输出");
    const png = await ask();
    const drawing = await decode(png);
    writeNew(path, png);
    return write({
      output: path,
      model,
      sha256: sha256(png),
      plan,
      stats: drawing.source,
      notes: diagnose(drawing.source),
    });
  }
  throw Error("未知命令，请用 --help 查看帮助");
}
export function run(api?: Api) {
  return main(api).catch((e) => {
    console.error(JSON.stringify({ error: e instanceof Error ? e.message : "操作未完成" }));
    process.exitCode = 1;
  });
}
