import type { Card } from "../art/catalog.ts";
import type { Settings } from "../art/compose.ts";
import { lessons } from "./practice.ts";
import { lib, get, notify } from "./ui.ts";

export const local: Card[] = [];
export const related = new Map<string, string>();
export const favorites = new Set<string>();
export const view = { filter: "全部", query: "", dark: false };
export const drafts = new Map<string, Settings>();
export const allCards = () => [...local, ...lib.items];
export const find = (id: string) => allCards().find((c) => c.id === id);
export function isLocal(card: Card) {
  return local.includes(card);
}
export function isSticker(c: Card) {
  return c.kind === "editable" || c.kind === "finished";
}
export function editable() {
  const choices = allCards().filter((c) => c.kind === "editable");
  return lib.items.length ? choices : [...choices, ...lessons];
}
export const route = () => location.hash.slice(1).split("/");
export const go = (where: string) => {
  if (location.hash === "#" + where) window.dispatchEvent(new HashChangeEvent("hashchange"));
  else location.hash = where;
};

const key = "blue-fat-fish.favourites.v1";
try {
  const ids = JSON.parse(localStorage.getItem(key) ?? "[]");
  if (Array.isArray(ids)) for (const c of lib.items) if (ids.includes(c.id)) favorites.add(c.id);
} catch {
  /* File URLs and private windows may have no persistent storage. */
}
export function countFavorites() {
  const count = get("#fav-count");
  count.textContent = String(favorites.size);
  count.hidden = !favorites.size;
  get("#starred").setAttribute("aria-label", "我的收藏，" + favorites.size + " 张");
}
export function toggleFavorite(id: string) {
  const prev = favorites.has(id);
  if (prev) favorites.delete(id);
  else favorites.add(id);
  countFavorites();
  try {
    localStorage.setItem(
      key,
      JSON.stringify(lib.items.map((c) => c.id).filter((x) => favorites.has(x))),
    );
  } catch {
    notify("当前窗口无法保存收藏，关闭后将清空");
    return;
  }
  if (local.some((c) => c.id === id)) notify("本地图的收藏仅在当前页面保留");
  else notify(prev ? "已取消收藏" : "已加入收藏");
}
