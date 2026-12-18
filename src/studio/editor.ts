import { settings, themeNames, themes, sizes, type Settings } from "../art/compose.ts";
import { glyphWarning } from "../art/glyphs.ts";
import { cleanCaption, splitText } from "../art/plan.ts";
import { diagnose } from "../art/pixels.ts";
import { get, all, main, icon, esc, save, notify, warn } from "./ui.ts";
import { lessons } from "./practice.ts";
import { exportWorks } from "./project.ts";
import { openReview } from "./review.ts";
import { drafts, editable, isLocal } from "./state.ts";
import { canvas, fonts, paint, prepare, toBlob, copyPng, inspect, type Prepared } from "./render.ts";
import type { Card } from "../art/catalog.ts";

const choices: Record<string, Record<string, string>> = {
  font: { round: "圆体", play: "快乐体" },
  layout: { bottom: "下方", top: "上方" },
  lettering: { bounce: "跳字", arch: "微弧", straight: "齐排" },
};
const suggestions = [
  "好耶！",
  "在吗？",
  "我先溜了",
  "再睡五分钟",
  "你说得对",
  "给你抱抱",
  "忙完就来",
  "稍等一条鱼",
  "假装在线",
  "今天不卷了",
  "快夸我",
  "收到收到",
  "谢谢你呀",
  "终于周五啦",
];
let selected = "",
  chosenSize = 512;
let version = 0;
const initial = new WeakMap<Card, { design: Settings; title: string }>();
let active:
  | {
      card: Card;
      options: Settings;
      drawing?: Prepared;
      loading: boolean;
      valid: boolean;
      epoch: number;
    }
  | undefined;
function buttons(key: string, label: string) {
  return `<div class="field horizontal"><div class="field-label" id="label-${key}">${label}</div>
  <div class="select-group" role="group" aria-labelledby="label-${key}">
    ${Object.entries(choices[key])
      .map(([v, n]) => `<button data-do="option" data-key="${key}" data-value="${v}">${n}</button>`)
      .join("")}
  </div></div>`;
}
export function pickStrip(items: Card[], selection: string) {
  return `<div class="strip-label"><h2>换一张底图</h2><button class="textlink" data-do="import">${icon("upload", 17)}导入图片</button></div>
    <div class="strip">${items
      .map(
        (
          c,
        ) => `<a class="pick" href="#make/${c.id}" aria-label="选择 ${esc(c.title)}" ${c.id === selection ? 'aria-current="true"' : ""}>
      <img src="${c.preview}" alt="${esc(c.title)}" loading="lazy"></a>`,
      )
      .join("")}</div>`;
}
export function resetOrigin(card: Card) {
  initial.delete(card);
  drafts.delete(card.id);
}
export function editor(id?: string, passedCaption?: string) {
  const items = editable();
  const card = items.find((c) => c.id === (id ?? selected)) ?? items[0];
  version++;
  active = undefined;
  main.innerHTML = `<div class="page-intro"><div><h1>改台词</h1>
    <p>${card && lessons.includes(card) ? "当前用工房图标练习排字。可随时导入自己的无字底图。" : "导入自己的图，或选一张无字底图。所有修改都在本地完成。"}</p></div>
    <a class="textlink" href="#ai">${icon("magic")}想画个新动作？</a></div>`;
  if (!card) {
    main.insertAdjacentHTML(
      "beforeend",
      `<div class="empty big-drop">${icon("upload", 38)}<h2>拖一张图到这里</h2><p>可选 PNG、JPEG 或 WebP，建议用透明底的无字 PNG。</p><button class="primary" data-do="import">从设备选择</button></div>`,
    );
    return;
  }
  selected = card.id;
  if (isLocal(card) && !initial.has(card)) initial.set(card, { design: card.design, title: card.title });
  const fallback = card.design;
  const options = settings({
    ...(drafts.get(card.id) ?? fallback),
    ...(passedCaption !== undefined ? { caption: passedCaption } : {}),
  });
  active = { card, options, loading: true, valid: false, epoch: 0 };
  main.insertAdjacentHTML(
    "beforeend",
    `
  <div class="workspace editor">
    <section class="preview-column" aria-label="排版预览">
      <div class="stage checkers" id="stage">
        <div class="stage-controls">
          <div class="select-group bg-control" role="group" aria-label="预览背景">
            <button data-do="bg" data-value="checkers" aria-label="棋盘底" aria-pressed="true"><span class="checker-icon"></span></button>
            <button data-do="bg" data-value="paper" aria-label="浅色底" aria-pressed="false">${icon("sun", 18)}</button>
            <button data-do="bg" data-value="dark" aria-label="深色底" aria-pressed="false">${icon("moon", 18)}</button>
          </div>
          <button class="stage-size" aria-pressed="false" data-do="chat">${icon("chat", 16)}聊天大小</button>
        </div>
        <canvas width="1024" height="1024" id="canvas" aria-label="带台词的表情预览" role="img"></canvas>
        <span class="loading" id="loading">正在准备底图…</span>
        <div class="stage-caption">${esc(card.title)} · 预览底色不导出</div>
      </div>
      <div class="preflight" id="preflight" role="status"></div>
      ${pickStrip(items, card.id)}
    </section>
    <button class="mobile-proof" data-do="back-stage" hidden>
      <canvas width="192" height="192" id="mini" aria-hidden="true"></canvas>
      <span><b>聊天预览</b><span>点这里看大图</span></span>${icon("up", 18)}</button>
    <section aria-label="字幕设置" class="panel editor-panel">
      <div class="split"><label class="field-label" for="caption">台词</label><button class="plain subtle" data-do="surprise">${icon("random", 17)}换一句</button></div>
      <div class="caption-wrap">
        <textarea id="caption" rows="2" spellcheck="false" maxlength="160" placeholder="输入台词，留空就是无字版" aria-describedby="caption-hint">${esc(options.caption)}</textarea>
        <span id="count"></span>
      </div>
      <div class="hint" id="caption-hint">建议 2–7 个字，可以按回车分成两行。</div>
      <div class="field horizontal"><div class="field-label" id="colour-label">配色</div>
        <div class="swatches" role="group" aria-labelledby="colour-label">${themeNames.map((key) => `<button data-do="option" data-key="style" data-value="${key}" title="${themes[key].name}" aria-label="${themes[key].name}" style="--swatch:${themes[key].ink}">${icon("check", 16)}</button>`).join("")}</div>
      </div>
      ${buttons("font", "字形")}${buttons("layout", "位置")}${buttons("lettering", "排法")}
      <details class="advanced"><summary>微调大小与边缘 ${icon("down", 16)}</summary>
        <div class="range"><label for="typeScale">字号</label><input id="typeScale" type="range" min="65" max="125" step="1" value="${options.typeScale}"><output for="typeScale"></output></div>
        <div class="range"><label for="artScale">主体</label><input id="artScale" type="range" min="65" max="108" step="1" value="${options.artScale}"><output for="artScale"></output></div>
        <label class="switch"><input type="checkbox" id="clean" ${options.clean ? "checked" : ""}>清理透明区散点</label>
        <p class="hint">只影响副本。若星星或水滴消失，请关闭清理。过大的文字会自动缩小。</p>
      </details>
      <div class="export-row"><div class="field-label" id="size-label">尺寸</div>
        <div role="group" class="select-group sizes" aria-labelledby="size-label">
        ${sizes.map((n) => `<button data-do="size" data-value="${n}">${n} px</button>`).join("")}</div>
      </div>
      <div class="actions"><button class="primary" data-do="export" disabled>${icon("download")}下载 PNG</button>
        <button class="secondary" data-do="copy" disabled>${icon("copy", 17)}复制</button>
        <button class="icon-btn" data-do="restore" title="重置本张" aria-label="重置本张">${icon("undo")}</button></div>
      <div class="edit-more"><button data-do="review" class="textlink" disabled>${icon("expand", 16)}对照检查</button>
      <button data-do="one-project" class="textlink" disabled>${icon("box", 16)}保存单张工程</button></div>
    </section>
  </div>`,
  );
  const input = get<HTMLTextAreaElement>("#caption");
  input.addEventListener("input", () => {
    if (active) {
      active.options.caption = input.value;
      redraw();
    }
  });
  for (const n of ["typeScale", "artScale"] as const)
    get<HTMLInputElement>("#" + n).addEventListener("input", (e) => {
      if (active) {
        active.options[n] = (e.target as HTMLInputElement).valueAsNumber;
        redraw();
      }
    });
  get<HTMLInputElement>("#clean").addEventListener("change", (e) => {
    if (active) {
      active.options.clean = (e.target as HTMLInputElement).checked;
      void load();
    }
  });
  const strip = get(".strip"),
    current = strip.querySelector<HTMLElement>('[aria-current="true"]');
  if (current)
    strip.scrollLeft =
      current.offsetLeft - strip.offsetLeft - strip.clientWidth / 2 + current.clientWidth / 2;
  void load();
}
async function load() {
  const job = active;
  if (!job) return;
  const ver = version,
    epoch = ++job.epoch;
  job.loading = true;
  get("#loading").hidden = false;
  redraw();
  try {
    const [drawing] = await Promise.all([prepare(job.card.image, job.options.clean), fonts()]);
    if (ver !== version || !main.querySelector("#canvas") || epoch !== job.epoch) return;
    job.loading = false;
    job.drawing = drawing;
    get("#loading").hidden = true;
    redraw();
  } catch (err) {
    if (ver === version && main.querySelector("#canvas") && job.epoch === epoch) {
      get("#loading").textContent = "加载失败，请换张图重试";
      warn(err);
    }
  }
}
function select(key: string, value: string) {
  for (const b of all(key)) b.setAttribute("aria-pressed", String(b.dataset.value === value));
}
function redraw() {
  if (!active) return;
  const { options: s, card, drawing, loading } = active;
  const hint = get("#caption-hint"),
    flight = get("#preflight");
  for (const key of ["style", "font", "layout", "lettering"] as const)
    select('[data-do="option"][data-key="' + key + '"]', s[key]);
  select('[data-do="size"]', String(chosenSize));
  for (const name of ["typeScale", "artScale"] as const)
    get('output[for="' + name + '"]').textContent = s[name] + "%";
  get("#count").textContent = splitText(s.caption.replace(/\n/g, "")).length + " / 18";
  active.valid = false;
  try {
    cleanCaption(s.caption);
    hint.textContent = "建议 2–7 个字，可以按回车分成两行。";
    hint.classList.remove("bad");
    get("#caption").removeAttribute("aria-invalid");
    drafts.set(card.id, { ...s });
    if (!loading && drawing) {
      const layout = paint(drawing, s, get<HTMLCanvasElement>("#canvas"));
      const feedback: string[] = [];
      if (layout.captions.length && layout.estimatedAt96 < 10) feedback.push("小图字号偏小，建议缩短");
      const warning = glyphWarning(s.caption);
      if (warning) feedback.push(warning);
      if (drawing.report.clear < 0.01) feedback.push("底图不透明，导出会保留原底色");
      if (isLocal(card))
        feedback.push(...diagnose(drawing.report).notes.filter((s) => !s.includes("透明像素")));

      flight.classList.toggle("attention", feedback.length > 0);
      flight.innerHTML = icon(feedback.length ? "info" : "check", 16);
      flight.append(
        document.createTextNode(
          feedback.length ? feedback.join(" · ") : "留白已适配 · 可切换到 96 px 检查小字",
        ),
      );
      active.valid = true;
      drawMini();
    }
  } catch (e) {
    hint.classList.add("bad");
    hint.textContent = e instanceof Error ? e.message : "无法排字";
    get("#caption").setAttribute("aria-invalid", "true");
    flight.textContent = "预览保留上一次有效结果";
  }
  for (const el of all<HTMLButtonElement>(
    '[data-do="copy"],[data-do="export"],[data-do="one-project"],[data-do="review"]',
  ))
    el.disabled = !active.valid;
}
// Keep the 96 px check visible above the controls on a phone. The original
// canvas is still used for export. No scroll handler repaints the full artwork.
function drawMini() {
  const mini = main.querySelector<HTMLCanvasElement>("#mini");
  if (!mini || mini.closest("button")?.hidden) return;
  const ctx = mini.getContext("2d")!;
  ctx.clearRect(0, 0, 192, 192);
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(get<HTMLCanvasElement>("#canvas"), 0, 0, 192, 192);
}
function placeMini() {
  const btn = main.querySelector<HTMLButtonElement>(".mobile-proof");
  if (!btn) return;
  const show =
    window.matchMedia("(max-width:760px) and (min-height:370px)").matches &&
    get("#stage").getBoundingClientRect().bottom < 90 &&
    get(".editor-panel").getBoundingClientRect().bottom > 136;
  if (show === !btn.hidden) return;
  btn.hidden = !show;
  if (show) drawMini();
}
window.addEventListener("scroll", placeMini, { passive: true });
window.addEventListener("resize", placeMini);
export function leaveEditor() {
  // A user's local copy follows its last valid edit. Packaged artworks are
  // immutable, so their draft is visible only in the editor and personal ZIP.
  if (active?.valid && isLocal(active.card)) {
    const { card, options } = active;
    const snapshot = canvas(512);
    const ctx = snapshot.getContext("2d")!;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(get<HTMLCanvasElement>("#canvas"), 0, 0, 512, 512);
    if (card.preview.startsWith("blob:")) URL.revokeObjectURL(card.preview);
    card.preview = snapshot.toDataURL("image/webp", 0.94);
    card.design = settings(options);
    if (/^本地图 [0-9]+$/.test(initial.get(card)?.title ?? ""))
      card.title = options.caption.replace(/\n/g, " ") || initial.get(card)!.title;
  }
  active = undefined;
  version++;
}
async function output() {
  if (!active?.valid || !active.drawing) throw Error("请等待底图或修改无效台词");
  const c = canvas(chosenSize);
  paint(active.drawing, active.options, c);
  const { qa } = inspect(c);
  if (!qa.passed) throw Error(qa.errors.join("，"));
  return toBlob(c);
}
export async function editorAction(action: string, b: HTMLElement) {
  if (!active) return;
  const { options, card } = active;
  switch (action) {
    case "back-stage":
      get("#stage").scrollIntoView({ block: "center" });
      break;
    case "one-project":
      if (active.valid) await exportWorks("project", [card]);
      break;
    case "review":
      if (active.valid && active.drawing) await openReview(card, active.drawing, options, chosenSize);
      break;
    case "option": {
      const key = b.dataset.key!;
      active.options = settings({ ...options, caption: "", [key]: b.dataset.value });
      active.options.caption = options.caption;
      redraw();
      break;
    }
    case "size":
      chosenSize = Number(b.dataset.value);
      redraw();
      break;
    case "bg":
      get("#stage").classList.remove("checkers", "paper", "dark");
      get("#stage").classList.add(b.dataset.value!);
      select('[data-do="bg"]', b.dataset.value!);
      break;
    case "chat": {
      const small = get("#stage").classList.toggle("tiny");
      b.setAttribute("aria-pressed", String(small));
      b.innerHTML = icon(small ? "expand" : "chat", 16) + (small ? "返回大图" : "聊天大小");
      break;
    }
    case "restore": {
      const start = initial.get(card);
      if (start) {
        card.design = start.design;
        card.title = start.title;
      }
      drafts.delete(card.id);
      editor(card.id);
      notify("已恢复这张图的初始设置");
      break;
    }
    case "surprise": {
      const valid = suggestions.filter((v) => v !== options.caption);
      options.caption = valid[Math.floor(Math.random() * valid.length)];
      get<HTMLTextAreaElement>("#caption").value = options.caption;
      redraw();
      break;
    }
    case "export":
      save(await output(), card.id + "-" + chosenSize + ".png");
      break;
    case "copy":
      await copyPng(output);
      break;
  }
}
