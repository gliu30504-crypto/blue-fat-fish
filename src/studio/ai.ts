import { strToU8, zipSync } from "fflate";
import { ideas, isIdea, type Idea } from "../art/ideas.ts";
import { artPlan, readmeForPlan, type Plan } from "../art/plan.ts";
import { moods, recipes, isMood, suggestMood, type Mood } from "../art/recipes.ts";
import { get, all, icon, main, lib, esc, copyText, notify, save, chunkBlob } from "./ui.ts";
import { allCards, find, isLocal } from "./state.ts";
import { cardCanvas, toBlob } from "./render.ts";

let refs: string[] = [],
  activeMood: Mood = "focus";
let caption: string = recipes.focus.line,
  scene = "",
  custom = false;
let last: Plan | undefined;
let manualRefs = false;
// Exercise mode starts only when the visitor asks for the example. Keep the
// previous plan so selecting their own references cannot inherit fish anatomy.
const lessonPose = "这是一条圆滚滚的小蓝鱼。用眼神、鱼鳍和尾巴来表现情绪，保持简洁的图标风格。";
const lessonScene =
  "圆滚滚的小蓝鱼奋力甩尾，朝右上方冲出一个泡泡圈。两片小鳍贴身收紧，像在赶末班车，保留原图的圆润图标风格。";
let beforePractice: { activeMood: Mood; caption: string; scene: string; custom: boolean } | undefined;
const practiced = new Set<string>();
export function usePractice(ids: string[]) {
  beforePractice ??= { activeMood, caption, scene, custom };
  for (const id of ids) practiced.add(id);
  refs = ids.slice(0, 2);
  manualRefs = true;
  custom = true;
  if (caption === recipes.focus.line && activeMood === "focus" && !scene.trim()) {
    activeMood = "rush";
    caption = "马上就到！";
    scene = lessonScene;
  }
}
function leavePractice() {
  if (!beforePractice) return;
  custom = beforePractice.custom;
  if (scene === lessonScene || scene === lessonPose) scene = beforePractice.scene;
  if (caption === "马上就到！" && activeMood === "rush") {
    activeMood = beforePractice.activeMood;
    caption = beforePractice.caption;
  }
  beforePractice = undefined;
}
function useIdea(id: Idea) {
  const idea = ideas[id];
  activeMood = idea.mood;
  caption = idea.line;
  scene = idea.scene;
  // Only the included trials have a known, reviewed mapping. A person's
  // own reference choice is never silently overridden by an example.
  if (
    !manualRefs &&
    !custom &&
    lib.items.every((c) => c.source === "study") &&
    !allCards().some(isLocal)
  ) {
    const compatible = idea.roles.map((mood) =>
      lib.items.find((c) => c.source === "study" && c.mood === mood),
    );
    if (compatible.every(Boolean)) refs = compatible.map((c) => c!.id);
  }
}
export function activePlan() {
  return last;
}
export function primaryRef() {
  return refs[0] ? find(refs[0]) : undefined;
}
export function useReferences(ids: string[]) {
  if (!ids.some((id) => practiced.has(id))) leavePractice();
  refs = [...ids].slice(0, 3);
  manualRefs = true;
}
function updateRefs() {
  const items = allCards();
  get("#references").innerHTML = items.length
    ? items
        .map((c) => {
          const n = refs.indexOf(c.id);
          return `<button class="pick" aria-pressed="${n >= 0}" data-do="ref" data-id="${c.id}" aria-label="${esc(c.title)}${n >= 0 ? "，第 " + (n + 1) + " 张参考" : ""}">
      <img src="${c.kind === "editable" ? c.image : c.preview}" alt="" loading="lazy">${n >= 0 ? `<b>${n + 1}</b>` : ""}</button>`;
        })
        .join("")
    : '<button class="empty empty-ref" data-do="import-ref">' +
      icon("upload", 24) +
      "选一张清晰的正面图</button>" +
      (lib.practice
        ? `<button class="plain try-example" data-do="try-ai">${icon("magic", 16)}用工房小鱼试一次</button>`
        : "");
  get("#refnote").textContent = refs.length
    ? "已按顺序选择 " + refs.map((id) => find(id)?.title).join("、")
    : "请先导入 1–3 张有权使用的角色图";
  get("#ref-hint").textContent = refs.some((id) => find(id)?.kind === "finished")
    ? "选有字图时可请 AI 忽略原台词。优先选无字图。"
    : "第 1 张定角色，第 2 张看上色。下载时使用无字底图，导入会替换当前选择。";
}
export function ai(id?: string) {
  refs = refs.filter((x) => find(x));
  if (!Array.from(practiced).some((x) => find(x))) {
    practiced.clear();
    leavePractice();
  }
  if (id?.startsWith("@") && isIdea(id.slice(1))) {
    useIdea(id.slice(1) as Idea);
  } else if (id && find(id)) {
    const current = find(id)!;
    useReferences([id]);
    if (practiced.has(id)) {
      beforePractice ??= { activeMood, caption, scene, custom };
      custom = true;
    }
    activeMood = current.mood === "unsorted" ? "focus" : current.mood;
    caption = recipes[activeMood].line;
    scene = practiced.has(id) ? lessonPose : "";
  } else if (!refs.length) {
    manualRefs = false;
    const choices = allCards().filter((c) => c.kind === "editable" || c.kind === "reference");
    const pool = choices.some(isLocal) ? choices.filter(isLocal) : choices;
    const front = pool.find((c) => c.id === "roger") ?? pool[0];
    const alt = pool.find((c) => c.id === "hold");
    refs = front ? [front.id] : [];
    if (alt && alt !== front) refs.push(alt.id);
  }
  main.innerHTML = `<div class="page-intro">
    <div><h1>画一个新表情</h1><p>选参考图，写动作，把创作包交给支持参考图的 AI。画好后回来加字。</p></div>
    <button class="textlink" data-do="guide-skill">${icon("software", 18)}Agent 用法</button>
  </div>
  <div class="workspace ai">
    <div class="panel ai-brief">
      <div class="split"><h2><span class="step">1</span>挑参考图</h2><button class="textlink" data-do="import-ref">${icon("upload", 17)}从设备导入</button></div>
      <p class="hint" id="ref-hint"></p>
      <div id="references" class="strip ref-strip"></div>
      <p id="refnote" class="hint" role="status"></p>
      <label class="switch"><input type="checkbox" id="custom-character" ${custom ? "checked" : ""}>使用自带角色，跳过蓝发女仆设定</label>
      <h2><span class="step">2</span>想说什么？</h2>
      <label for="line" class="field-label">台词</label>
      <input id="line" type="text" maxlength="100" value="${esc(caption)}" placeholder="先想一句想发给朋友的话">
      <div class="split"><span class="field-label" id="emotion-label">情绪与动作</span><button class="textlink" data-do="infer">${icon("magic", 16)}根据台词推荐</button></div>
      <div id="moods" class="moods" role="group" aria-labelledby="emotion-label">
        ${moods.map((key) => `<button data-do="mood" data-value="${key}">${recipes[key].name}</button>`).join("")}
      </div>
      <label class="field-label" for="scene">换个动作或道具 <span class="muted">选填</span></label>
      <textarea id="scene" rows="2" maxlength="300" placeholder="例如：刚要偷吃一口蛋糕，突然被发现">${esc(scene)}</textarea>
      <p class="hint">留空会用推荐动作。此处仅写画面，不要填私人聊天记录。</p>
      <details class="advanced scene-examples"><summary>试用场景示例 ${icon("down", 16)}</summary>
        <p class="hint">点一下填入台词和动作，手动选择的参考图会保留。</p>
        <div class="ideas">${Object.entries(ideas)
          .map(([k, v]) => `<button data-do="idea" data-id="${k}">${v.line}</button>`)
          .join("")}</div>
      </details>
    </div>
    <div class="panel ai-result">
      <h2><span class="step">3</span>带走创作包</h2>
      <div class="beat" id="beat"></div>
      <div id="ai-warning" class="bad hint" aria-live="polite"></div>
      <div class="split"><label class="field-label" for="prompt">无字画面提示词</label>
        <button class="plain subtle" data-do="copy-prompt">${icon("copy", 16)}复制</button>
      </div>
      <textarea id="prompt" rows="8" readonly></textarea>
      <div class="actions"><button class="primary" data-do="save-brief">${icon("download")}下载创作包</button>
        <button class="secondary" data-do="get-ref">单下参考图</button>
      </div>
      <p class="hint">解压 ZIP，把编号参考图和 <code>prompt.txt</code> 交给绘图工具。工房不会自动上传，也不会代扣费用。</p>
      <div class="return"><div><b>有无字图了？</b><p class="hint">把台词带到下一步。</p></div>
        <button class="secondary" data-do="import-result">${icon("pencil", 16)}导入并排字</button></div>
    </div>
  </div>`;
  updateRefs();
  update();
  get<HTMLInputElement>("#line").addEventListener("input", (e) => {
    caption = (e.target as HTMLInputElement).value;
    update();
  });
  get<HTMLTextAreaElement>("#scene").addEventListener("input", (e) => {
    scene = (e.target as HTMLTextAreaElement).value;
    update();
  });
  get<HTMLInputElement>("#custom-character").addEventListener("change", (e) => {
    custom = (e.target as HTMLInputElement).checked;
    update();
  });
}

function update() {
  const r = recipes[activeMood];
  get("#beat").innerHTML =
    `<h3>${r.name} <span>· ${r.category}</span></h3><p>${r.face}。</p><p>${scene.trim() ? esc(scene) : r.pose + "。"}</p>`;
  for (const b of all("#moods button"))
    b.setAttribute("aria-pressed", String(b.dataset.value === activeMood));
  const box = get<HTMLTextAreaElement>("#prompt"),
    feedback = get("#ai-warning");
  try {
    const plan = artPlan({
      mood: activeMood,
      caption,
      scene,
      portrait: custom ? "custom" : "blue",
      references: refs.length || 1,
    });
    last = plan;
    box.value = plan.prompt;
    feedback.textContent = "";
  } catch (e) {
    last = undefined;
    box.value = "";
    feedback.textContent = e instanceof Error ? e.message : "无法制作创作单";
  }
  for (const b of all<HTMLButtonElement>(
    '[data-do="save-brief"],[data-do="copy-prompt"],[data-do="get-ref"],[data-do="import-result"]',
  )) {
    b.disabled = !last || (!refs.length && ["save-brief", "get-ref"].includes(b.dataset.do!));
  }
}
async function take(out: "zip" | "first") {
  if (!last) throw Error("请先修改台词");
  const plan = last;
  const cards = refs.map((id) => find(id)!);
  if (!cards.length) throw Error("请先添加参考图");
  const files: Record<string, Uint8Array> = {
    "prompt.txt": strToU8(plan.prompt),
    "plan.json": strToU8(JSON.stringify(plan, null, 2)),
    "README.txt": strToU8(readmeForPlan(plan)),
    "CREDITS.txt": strToU8(
      cards
        .map(
          (c, i) =>
            "reference-" + (i + 1) + ".png · " + (isLocal(c) ? "本地参考" : c.title) + " · " + c.rights,
        )
        .join("\n"),
    ),
  };
  for (const [i, c] of cards.entries()) {
    const png = await toBlob(await cardCanvas(c, true));
    const filename = "reference-" + (i + 1) + ".png";
    if (out === "first") {
      save(png, filename);
      return;
    }
    files[filename] = new Uint8Array(await png.arrayBuffer());
  }
  save(chunkBlob(zipSync(files, { level: 0 })), "fish-" + plan.mood + "-brief.zip");
  notify("创作包已准备好，提示词和台词已分开");
}
export async function aiAction(action: string, b: HTMLElement) {
  switch (action) {
    case "idea": {
      const id = b.dataset.id;
      if (!isIdea(id)) return;
      useIdea(id);
      get<HTMLInputElement>("#line").value = caption;
      get<HTMLTextAreaElement>("#scene").value = scene;
      updateRefs();
      update();
      notify("已填入「" + caption + "」的创作单");
      break;
    }
    case "mood": {
      const k = b.dataset.value;
      if (!isMood(k)) return;
      if (!caption || caption === recipes[activeMood].line) {
        caption = recipes[k].line;
        get<HTMLInputElement>("#line").value = caption;
      }
      activeMood = k;
      update();
      break;
    }
    case "infer": {
      const k = suggestMood(caption);
      if (k) {
        activeMood = k;
        update();
        notify("推荐「" + recipes[k].name + "」，也可手动选择");
      } else notify("这句话可以有多种语气，请手选一个动作");
      break;
    }
    case "ref": {
      const id = b.dataset.id!;
      manualRefs = true;
      if (!refs.includes(id) && refs.length >= 3) {
        notify("最多 3 张，再点已选图片可取消");
        return;
      }
      const x = get("#references").scrollLeft,
        y = get("#references").scrollTop;
      const next = refs.includes(id) ? refs.filter((r) => r !== id) : [...refs, id];
      if (next.length && practiced.has(next[0]) && !beforePractice) {
        beforePractice = { activeMood, caption, scene, custom };
        custom = true;
        if (!scene) scene = lessonPose;
      } else if (next.length && !practiced.has(next[0])) leavePractice();
      refs = next;
      get<HTMLInputElement>("#custom-character").checked = custom;
      get<HTMLInputElement>("#line").value = caption;
      get<HTMLTextAreaElement>("#scene").value = scene;
      updateRefs();
      update();
      get("#references").scrollLeft = x;
      get("#references").scrollTop = y;
      get('#references [data-id="' + id + '"]').focus({ preventScroll: true });
      break;
    }
    case "copy-prompt":
      if (last) await copyText(last.prompt);
      break;
    case "save-brief":
      await take("zip");
      break;
    case "get-ref":
      await take("first");
      break;
  }
}
