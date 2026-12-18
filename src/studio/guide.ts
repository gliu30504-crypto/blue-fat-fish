import { get, icon, lib, dialog, main, esc, save, practiceFile } from "./ui.ts";
import { isSticker, local, allCards, favorites } from "./state.ts";
import { works, exportWorks } from "./project.ts";
import { downloadMany, downloadPack } from "./render.ts";

export const status =
  lib.edition === "review" ? "私下审阅版" : lib.items.length ? "表情工房" : "开源工具版";

export function licenses() {
  dialog(`<div class="modal-main legal"><h2 id="dialog-title">许可与隐私</h2>
    <p>工房代码采用 MIT。字体单独遵循 SIL OFL 1.1。角色、绘画、示例和你的导入文件有各自的权利归属。</p>
    <p>${lib.edition === "review" ? "此版供私下审阅。标记为 AI 试作的图仅依据缩略图推演，尚未和原作逐张校准。请勿直接公开发布或商业使用。" : lib.items.length ? "下方列出每项素材的署名与使用范围。" : "练习包中的小鱼图标由工房自绘，按 MIT 许可使用。其他角色请导入你有权使用的图片。"}</p>
    <p>页面不上传文件、台词或密钥。已发布条目的收藏编号会留在本机浏览器，本地图及草稿在刷新后消失。手动把文件发给 AI 之前，请核对所选服务的隐私条款。</p>
    <details><summary>查看许可与署名原文 ${icon("down", 16)}</summary><pre>${esc(lib.notices)}</pre></details>
  </div>`);
}
export function resources() {
  const offline = !lib.downloads;
  const count = lib.items.filter(isSticker).length;
  const mine = works();
  const links = [
    ...(mine.length
      ? [["project", "box", "保存我的工程", mine.length + " 张 · 底图和排字可再次导入 · ZIP"]]
      : []),
    ...(mine.some(isSticker)
      ? [
          [
            "my-pack",
            "download",
            "我的排字成品",
            mine.filter(isSticker).length + " 张 · 当前台词 · PNG 打包",
          ],
        ]
      : []),
    ...(lib.practice
      ? [["practice-kit", "box", "小鱼练习包", "4 张成品、无字图、SVG 源码与可导回的排字工程 · ZIP"]]
      : []),
    ...(count ? [["pack", "download", "成品表情包", count + " 张 PNG · ZIP"]] : []),
    ...(count && !offline
      ? [
          ["overview", "grid", "表情总览", "整套预览 · PNG"],
          ["chat-proof", "chat", "聊天大小校样", "96 像素深浅底对照 · PNG"],
        ]
      : []),
    ...(lib.items.length
      ? [
          [
            "all-art",
            "image",
            offline ? "离线底图包" : "原尺寸素材包",
            offline
              ? "从随包预览底图转存为 PNG，长边上限 1120 px"
              : "去元数据的 PNG、排版目录与素材说明 · ZIP",
          ],
        ]
      : []),
    ...(lib.downloads?.skill
      ? [["skill", "software", "Agent Skill", "创作指南、脚本与离线排字工具 · ZIP"]]
      : []),
    ...(!offline ? [["offline", "box", "离线工房", "下载单个 HTML 文件，在浏览器打开"]] : []),
    ...(favorites.size ? [["favs", "heart", "我的收藏", favorites.size + " 张 · ZIP"]] : []),
    ...(local.length ? [["mine", "image", "本页导入的图片", "按当前画布分辨率另存 PNG · ZIP"]] : []),
  ];
  dialog(
    `<section class="modal-main"><h2 id="dialog-title">资源下载</h2>
    <p class="muted">${status}${lib.edition === "review" ? " · 未确认授权前请勿对外分发" : ""}</p>
    <div class="resource-list">${links
      .map(
        ([key, name, title, detail]) => `<button data-do="${key}">
      <span>${icon(name, 22)}</span><span><b>${title}</b><small>${detail}</small></span>${icon("download")}
    </button>`,
      )
      .join("")}
    ${links.length ? "" : `<p>当前文件是独立的离线工具。导入你的素材后即可在这里打包。</p>`}</div>
    <button data-do="licenses" class="textlink">${icon("info", 17)}素材许可与隐私</button>
  </section>`,
    "resources",
  );
}
export async function resourceAction(k: string) {
  switch (k) {
    case "project":
      await exportWorks("project");
      break;
    case "my-pack":
      await exportWorks("stickers");
      break;
    case "licenses":
      licenses();
      break;
    case "practice-kit": {
      const file = practiceFile();
      save(file, file.name);
      break;
    }
    case "pack":
      await downloadPack("stickers");
      break;
    case "overview":
    case "chat-proof":
      if (lib.downloads) save(k + ".png", "blue-fat-fish-" + k + ".png");
      break;
    case "all-art":
      await downloadPack("art");
      break;
    case "skill":
      if (lib.downloads) save(lib.downloads.skill, "blue-fat-fish-skill.zip");
      break;
    case "offline":
      save("offline.html", "blue-fat-fish.html");
      break;
    case "mine":
      await downloadMany(local, true, "local-images.zip");
      break;
    case "favs":
      await downloadMany(
        allCards().filter((c) => favorites.has(c.id)),
        false,
        "favorites.zip",
      );
      break;
  }
}
export function guide(skill = false) {
  const example =
    lib.items.find((x) => x.id === "focus") ?? lib.items.find((c) => c.kind === "editable");
  main.innerHTML = `<div class="page-intro"><div><h1>怎么用大肥鱼工房</h1><p>想浏览成品就去表情库。想画一个新梗，从角色参考图开始。</p></div></div>
    <div class="guide-layout">
    <section class="guide-text">
      <h2>三种玩法</h2>
      <article><span class="step">1</span><div><h3>挑一张，看看大图</h3>
        <p>在<a href="#gallery">表情库</a>搜索「上班」「委屈」等词，点图片看大图，用左右键切换。点爱心收藏，在资源下载里把喜欢的几张打成一包。</p></div></article>
      <article><span class="step">2</span><div><h3>画面不动，换句台词</h3>
        <p>进入<a href="#make">改台词</a>，选无字底图或从设备导入，写一句聊天里真的会发的话。回车可分两行。点「聊天大小」看缩略图，用「对照检查」并排看角色与成品，再下载透明 PNG。改字不会替换整套的默认台词，想打包改动请用「资源下载 → 我的排字成品」。</p></div></article>
      <article><span class="step">3</span><div><h3>用 AI 画个新动作</h3>
        <p>在<a href="#ai">AI 创作</a>里挑参考图和情绪，补一句动作，下载创作包。解压后把参考图按顺序附到支持看图的绘图对话中，再粘贴 <code>prompt.txt</code>。得到无字底图，用「导入并排字」把台词加回来。</p>
        <p>画面不对就只修最明显的地方。例如人物跑偏时保留主参考，拿掉冲突的图。字不对只改台词。使用外部 AI 可能产生费用。</p></div></article>
      <div id="agent-install" class="install"><h2>给 AI Agent</h2>
      <p>下载独立 Skill 并解压。支持 Agent Skills 的客户端可按其说明安装。使用 Codex 时，将整个 <code>blue-fat-fish</code> 文件夹复制到 <code>~/.agents/skills/</code> 或项目的 <code>.agents/skills/</code>，新开会话后试试下面这句话。</p>
      <blockquote>用 $blue-fat-fish 做一张「在写了」，手里飞快敲键盘，眼神心虚地瞥向老板。把成品和无字图都给我。</blockquote>
      <p>Skill 在没有绘图能力的环境中可以先制作创作单。仓库内还提供批量导入、局部排字和透明度检查命令。</p>
      ${lib.downloads ? `<button class="secondary" data-do="skill">${icon("download", 17)}下载 Skill</button>` : "<p>独立 HTML 不附 Skill 压缩包，可从完整项目的资源下载页获取。</p>"}</div>
      <h2>常见问题</h2>
      <details><summary>原图已经有字怎么办？${icon("down", 18)}</summary><p>排字工具不会自动抹掉原字。请导入无字图，或在绘图工具中只修复旧字区域，核对角色和轮廓后再导入。</p></details>
      <details><summary>导出的图为什么有底色？${icon("down", 18)}</summary><p>换预览背景不会改变源图。JPEG 和画上去的棋盘格都不透明，请尽量让绘图工具返回带 alpha 通道的 PNG。</p></details>
      <details><summary>导入以后，文件会保存在哪里？${icon("down", 18)}</summary><p>只保留在当前页面内存。你可以多选或拖入静态 PNG、WebP、JPEG，或普通 ZIP。一次最多 64 张，总计 96 MiB，单图最多 20 MiB。离开前点「资源下载 → 保存我的工程」，下次把 ZIP 拖进表情库就能继续。工程含本次导入和改过的作品，使用工作分辨率，请另存原始文件。</p></details>
      <details><summary>可以发布和商用吗？${icon("down", 18)}</summary><p>代码遵循 MIT，字体遵循 OFL。下载素材不等于获得再分发或商用授权。<button class="textlink" data-do="licenses">逐项查看许可</button></p></details>
    </section>
    <aside class="tip">${example ? `<img src="${example.preview}" alt="${esc(example.alt)}">` : `<div class="type-sample">在写了</div>`}
    <h2>遮住字，还看得懂吗？</h2><p>先看眼睛和嘴，再看两只手的方向。一个心虚的眼神，往往比三个感叹号更有用。</p>
    <a class="textlink" href="#ai">试试新表情 ${icon("arrow", 17)}</a></aside></div>`;
  if (skill) requestAnimationFrame(() => get("#agent-install").scrollIntoView({ block: "start" }));
}
