import { lessons } from "./practice.ts";
import { editInfo } from "./metadata.ts";
import { isIdea } from "../art/ideas.ts";
import { recipes } from "../art/recipes.ts";
import { filterCards, type Card, sourceNames, kinds } from "../art/catalog.ts";
import { all, get, main, lib, icon, esc, modal, dialog, warn } from "./ui.ts";
import {
  allCards,
  find,
  go,
  favorites,
  toggleFavorite,
  view,
  isSticker,
  isLocal,
  local,
} from "./state.ts";
import { copyPng, cardCanvas, downloadCard, downloadMany, downloadPack, toBlob } from "./render.ts";

function hero() {
  const c = lib.items.find((x) => x.id === "roger") ?? lib.items[0] ?? local[0];
  const canPack = lib.items.some(isSticker);
  const intro =
    lib.edition === "review"
      ? lib.items.length && lib.items.every((c) => c.source === "study")
        ? lib.items.length + " 张 AI 试作，仅供私下审阅。挑一张看看，或换句台词。"
        : "私人素材库，仅供审阅。选择一张，查看来源和使用范围。"
      : lib.items.length
        ? "挑一张收藏，或给大肥鱼换句台词。"
        : "导入你的角色图，排好中文台词，做一套会说话的表情。";
  return `<section class="hero ${!c ? "no-art" : ""}" aria-labelledby="headline">
    <div class="hero-copy">
      <div class="eyebrow"><span class="ripples" aria-hidden="true">〰</span> BLUE FAT FISH</div>
      <h1 id="headline">蓝色大肥鱼<span>${c ? "表情包" : "表情工房"}</span></h1>
      <p>${intro}</p>
      <div class="actions">
        ${canPack ? `<button class="primary" data-do="pack">${icon("download")}下载整套</button>` : `<button class="primary" data-do="import">${icon("upload")}导入图片</button>`}
        <a class="secondary" href="#${c ? "make" : "ai"}">${icon(c ? "pencil" : "magic")}${c ? "自己做一张" : "用 AI 画一张"}</a>
      </div>
    </div>
    <div class="hero-splash" aria-hidden="true">
      <svg viewBox="0 0 560 310" fill="none">
        <path d="M22 277Q72 243 123 264T228 264T345 258T451 259T560 236V310H22Z" fill="#A0CAFF"/>
        <path d="M0 290Q66 264 127 286T269 280T391 280T502 270L560 258V310H0Z" fill="#CBEDFF"/>
        <g stroke-linecap="round" stroke-linejoin="round">
          <path d="M65 96q9 25 28 25-22 7-26 28-6-22-28-25 24-7 26-28Z" stroke="#345592" fill="#FFDE73" stroke-width="3"/>
          <path d="M462 46q6 18 20 18-15 4-19 20-3-14-17-17 12-3 16-21Z" stroke="#2B4C91" fill="#fff" stroke-width="3"/>
          <path d="M98 64q12 1 15 12m-6-25q16 4 22 16" stroke="#638AEA" stroke-width="5"/>
          <path d="M467 231q7-14 17-5t17-5 17-5" stroke="#547CD3" stroke-width="5"/>
          <g stroke="#fff" stroke-width="3" fill="#fff" fill-opacity=".36">
            <circle cx="109" cy="205" r="15"/><circle cx="85" cy="186" r="6"/>
            <circle cx="510" cy="129" r="18"/><circle cx="530" cy="99" r="7"/>
          </g>
        </g>
      </svg>
      ${c ? `<img class="hero-art" src="${c.image}" alt="" fetchpriority="high">` : `<div class="demo-lettering">收到啦<span>！</span></div>`}
    </div>
  </section>`;
}
const fav = (c: Card) => {
  const marked = favorites.has(c.id);
  return `<button aria-label="${marked ? "取消收藏" : "收藏"} ${esc(c.title)}" aria-pressed="${marked}" class="icon-btn fav" data-do="fav" data-id="${c.id}">${icon("heart", 18)}</button>`;
};
function tile(c: Card) {
  const label = esc(c.title);
  return `<article class="sticker-tile" data-id="${c.id}">${isLocal(c) ? `<span class="mine-stamp">本地</span>` : ""}
    <button class="tile-picture" aria-label="查看 ${label}" data-do="detail" data-id="${c.id}"><img loading="lazy" src="${c.preview}" alt="${esc(c.alt)}"></button>
    ${fav(c)}
    <div class="tile-foot"><button class="caption-label" data-do="detail" data-id="${c.id}">${label}</button>
    ${c.kind === "editable" ? `<a href="#make/${c.id}" class="icon-btn" aria-label="改台词 ${label}" title="改台词">${icon("pencil", 17)}</a>` : ""}
    <button class="icon-btn" data-do="save" data-id="${c.id}" aria-label="下载 ${label}" title="下载 PNG">${icon("download", 18)}</button></div>
  </article>`;
}
const visible = () => filterCards(allCards(), view.query, view.filter, favorites);
export function grid() {
  const cards = visible(),
    n = cards.length;
  get("#match-count").textContent = n + " 张";
  get("#result-pack").hidden = !(n > 0 && (view.query.trim() || view.filter !== "全部"));
  for (const b of all("[data-do=filter]"))
    b.setAttribute("aria-pressed", String(b.dataset.name === view.filter));
  get("#clear").hidden = !view.query;
  const message =
    view.filter === "收藏"
      ? "还没有收藏，点一下卡片上的爱心就能存到这里。"
      : "没有匹配的表情，换个关键词试试。";
  get("#grid").innerHTML = n
    ? cards.map(tile).join("")
    : `<div class="empty">${icon(allCards().length ? "search" : "image", 32)}
    <strong>${allCards().length ? message : "从一张图开始"}</strong>
    ${allCards().length ? `<button class="secondary" data-do="reset">查看全部</button>` : `<p>当前为工具版，不含待授权的画稿。可以一次选多张图片，或导入素材 ZIP。</p><button class="secondary" data-do="import">${icon("upload")}导入本地素材</button>`}
  </div>`;
}
async function practice() {
  main.innerHTML =
    hero() +
    `
  <section class="gallery practice" aria-labelledby="gallery-title">
    <div class="section-head"><h2 id="gallery-title">先试试排字</h2>
    ${lib.practice ? `<button class="textlink" data-do="practice-kit">${icon("download", 16)}下载练习包</button>` : `<a class="textlink" href="#guide">${icon("book", 16)}快速上手</a>`}</div>
    <p class="muted">这些是工房自绘的小鱼图标。选一张改字，或拖入自己的角色图。${lib.practice ? ` <button data-do="try-gallery" class="textlink">用这 4 张体验表情库 ${icon("right", 14)}</button>` : ""}</p>
    <div class="tiles">${lessons
      .map(
        (c) => `<a class="sticker-tile" href="#make/${c.id}">
      <div class="tile-picture"><canvas width="512" height="512" role="img" aria-label="${esc(c.alt)}" id="${c.id}"></canvas></div>
      <div class="tile-foot"><span class="caption-label">${esc(c.title)}</span><span class="textlink">${icon("pencil", 16)}改台词</span></div>
    </a>`,
      )
      .join("")}</div>
  </section>`;
  for (const c of lessons) {
    const canvas = main.querySelector<HTMLCanvasElement>("#" + c.id);
    if (!canvas) return;
    const art = await cardCanvas(c);
    canvas.getContext("2d")!.drawImage(art, 0, 0);
  }
}
export function gallery() {
  if (!allCards().length) {
    void practice().catch(warn);
    return;
  }
  const cats = [
    ...new Set(allCards().map((c) => (c.mood === "unsorted" ? "未分类" : recipes[c.mood].category))),
  ];
  const filters = [
    "全部",
    ...["日常", "开心", "摸鱼", "贴贴", "委屈", "问号", "生气", "未分类"].filter((f) =>
      cats.includes(f as (typeof cats)[number]),
    ),
  ];
  if (allCards().some((c) => c.kind === "reference" || c.kind === "example")) filters.push("素材");
  if (allCards().some((c) => c.tags.includes("场景示例"))) filters.splice(1, 0, "场景示例");
  filters.push("收藏");
  if (!filters.includes(view.filter)) view.filter = "全部";
  main.innerHTML =
    hero() +
    `
  <section class="gallery" aria-labelledby="gallery-title">
    <div class="section-head">
      <h2 id="gallery-title">${lib.items.length && lib.items.every((c) => c.source === "study") ? "试作表情库" : "表情库"}<span id="match-count" aria-live="polite"></span></h2>
      <div class="search-tools"><div class="search">${icon("search", 20)}<input id="search" type="search" autocomplete="off" aria-label="搜索台词或心情" placeholder="搜索台词或心情" value="${esc(view.query)}"><button class="icon-btn" data-do="clear" id="clear" type="button" aria-label="清空搜索">${icon("x", 16)}</button></div>
      <button class="plain import-trigger" data-do="import" aria-label="导入本地素材">${icon("upload", 18)}<span>导入</span></button></div>
    </div>
    <div class="filter-row"><div class="filters" role="group" aria-label="筛选心情">
      ${filters.map((x) => `<button data-do="filter" data-name="${x}">${x === "收藏" ? icon("heart", 16) : ""}${x}</button>`).join("")}
      </div><button id="result-pack" data-do="pack-results" class="textlink">${icon("download", 16)}打包结果</button>
    </div>
    ${local.length ? `<div class="local-notice"><span>已导入 ${local.length} 张，刷新后清空。</span><button class="textlink" data-do="project">保存我的工程</button><button class="plain" data-do="remove-local">移除本地图</button></div>` : ""}
    <div id="grid" class="tiles"></div>
  </section>`;
  get<HTMLInputElement>("#search").addEventListener("input", (e) => {
    view.query = (e.target as HTMLInputElement).value;
    grid();
  });
  grid();
}

export function galleryAction(action: string, b: HTMLElement) {
  const c = find(b.dataset.id ?? "");
  switch (action) {
    case "fav":
      if (c) {
        toggleFavorite(c.id);
        grid();
        main
          .querySelector<HTMLElement>('[data-do="fav"][data-id="' + c.id + '"]')
          ?.focus({ preventScroll: true });
      }
      break;
    case "detail":
      if (c) showCard(c);
      break;
    case "save":
      if (c) return downloadCard(c);
      break;
    case "pack":
      return downloadPack("stickers");
    case "pack-results":
      return downloadMany(visible(), false, "blue-fat-fish-selection.zip");
    case "filter":
      view.filter = b.dataset.name!;
      grid();
      break;
    case "reset":
      view.filter = "全部";
      view.query = "";
      gallery();
      break;
    case "clear":
      view.query = "";
      get<HTMLInputElement>("#search").value = "";
      grid();
      get("#search").focus();
      break;
  }
}
let current: Card | null = null,
  raw = false;
export function showCard(c: Card, showRaw = false) {
  current = c;
  raw = showRaw;
  const where = visible(),
    editable = c.kind === "editable",
    src = showRaw ? (c.raw ?? c.image) : (c.sticker ?? c.preview);
  dialog(
    `<div class="card-detail">
    <section class="zoom ${view.dark ? "dark" : ""}" aria-label="表情预览">
      <div class="zoom-tools"><button class="icon-btn" data-do="switch-bg" aria-label="切换深浅背景">${icon(view.dark ? "sun" : "moon")}</button>${fav(c)}</div>
      <img src="${src}" alt="${esc(c.alt)}">
      ${where.length > 1 ? `<div class="page-links"><button class="icon-btn" data-do="prev" aria-label="上一张">${icon("left")}</button>${where.indexOf(c) + 1} / ${where.length}<button class="icon-btn" data-do="next" aria-label="下一张">${icon("right")}</button></div>` : ""}
    </section>
    <div class="card-desc"><div class="overline">${isLocal(c) ? "本地导入" : sourceNames[c.source]}　/　${kinds[c.kind]}</div>
      <h2 id="dialog-title">${esc(c.title)}</h2><p>${esc(c.alt)}</p>
      ${editable ? `<div class="select-group"><button data-do="finished" aria-pressed="${!showRaw}">成品</button><button data-do="raw" aria-pressed="${showRaw}">无字素材</button></div>` : ""}
      <div class="actions"><button class="primary" data-do="save-one">${icon("download")}下载 PNG</button>
       <button class="secondary" data-do="copy-one">${icon("copy", 17)}复制</button></div>
      <div class="actions">
      ${editable ? `<button class="textlink" data-do="edit-one">${icon("pencil", 17)}改台词</button>` : ""}
      <button class="textlink" data-do="ai-one">${icon("magic", 17)}用作参考图</button></div>
      ${!isLocal(c) && c.source === "study" && isIdea(c.id) ? `<a class="textlink" href="#ai/@${c.id}">${icon("magic", 16)}查看创作单</a>` : ""}
      ${isLocal(c) ? `<button class="textlink" data-do="metadata">${icon("book", 16)}整理名称与分类</button>` : ""}
      <p class="fine">${esc(c.rights)}</p>
    </div>
  </div>`,
    "detail-popup",
  );
}
export function navigate(step: number) {
  if (!current || !modal.open || !modal.classList.contains("detail-popup")) return;
  const items = visible();
  if (items.length) showCard(items[(items.indexOf(current) + step + items.length) % items.length]);
}
export async function cardAction(key: string) {
  if (!current || !modal.classList.contains("detail-popup")) return;
  const c = current;
  switch (key) {
    case "metadata":
      editInfo(c, () => {
        view.filter = "全部";
        view.query = "";
        gallery();
      });
      break;
    case "fav": {
      const next = visible();
      const i = next.indexOf(c);
      toggleFavorite(c.id);
      if (get("main").querySelector("#grid")) grid();
      if (!visible().includes(c)) {
        const left = visible();
        if (!left.length) modal.close();
        else showCard(left[Math.min(i, left.length - 1)]);
      } else showCard(c, raw);
      break;
    }
    case "next":
      navigate(1);
      break;
    case "prev":
      navigate(-1);
      break;
    case "switch-bg":
      view.dark = !view.dark;
      showCard(c, raw);
      break;
    case "finished":
      showCard(c);
      break;
    case "raw":
      showCard(c, true);
      break;
    case "save-one":
      await downloadCard(c, raw);
      break;
    case "copy-one":
      await copyPng(async () => toBlob(await cardCanvas(c, raw)));
      break;
    case "edit-one":
    case "ai-one":
      modal.close();
      go((key === "edit-one" ? "make/" : "ai/") + c.id);
      break;
  }
}
