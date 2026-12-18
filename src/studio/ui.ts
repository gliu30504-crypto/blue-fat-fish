import type { Library } from "../art/catalog.ts";

export function get<T extends HTMLElement = HTMLElement>(
  selector: string,
  scope: ParentNode = document,
): T {
  const node = scope.querySelector<T>(selector);
  if (!node) throw Error("缺少界面元素 " + selector);
  return node;
}
export const all = <T extends HTMLElement = HTMLElement>(sel: string, scope: ParentNode = document) =>
  Array.from(scope.querySelectorAll<T>(sel));
export const main = get("main");
export const lib = JSON.parse(get("#library").textContent!) as Library;
export function practiceFile() {
  if (!lib.practice) throw Error("当前版本不含练习包");
  const zip = Uint8Array.from(atob(lib.practice), (c) => c.charCodeAt(0));
  return new File([zip], "blue-fat-fish-practice.zip", { type: "application/zip" });
}
export const modal = get<HTMLDialogElement>("#popup");
export const esc = (s: string) =>
  s.replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!,
  );
export const prettySize = (n: number) =>
  n > 1048576 ? (n / 1048576).toFixed(1) + " MB" : Math.ceil(n / 1024) + " KB";
export const imageTypes = "image/png,image/jpeg,image/webp";
const icons: Record<string, string> = {
  grid: "M4 3h5q1 0 1 1v5q0 1-1 1H4q-1 0-1-1V4q0-1 1-1Zm11 0h5q1 0 1 1v5q0 1-1 1h-5q-1 0-1-1V4q0-1 1-1ZM4 14h5q1 0 1 1v5q0 1-1 1H4q-1 0-1-1v-5q0-1 1-1Zm11 0h5q1 0 1 1v5q0 1-1 1h-5q-1 0-1-1v-5q0-1 1-1Z",
  heart: "M12 20.8C9 18 2 13.8 2 8.2 2 3 8.3 1.3 12 6c3.7-4.7 10-3 10 2.2 0 5.6-7 9.8-10 12.6Z",
  star: "M12 2l3.2 6.4L22 9.5l-4.9 4.9 1.2 7L12 18l-6.3 3.4 1.2-7L2 9.5l6.8-1.1Z",
  download: "M12 2.5v12m-5-5 5 5 5-5M3.5 15v3q0 2.5 2.5 2.5h12q2.5 0 2.5-2.5v-3",
  upload: "M12 15V3m-5 5 5-5 5 5M3 15v3q0 2.5 2.5 2.5h13Q21 20.5 21 18v-3",
  box: "M3 7l9-4.7L21 7v10l-9 5-9-5Zm0 0 9 5 9-5m-9 5v10M7.6 4.6l9 4.9V13",
  book: "M12 6Q7 3 2.5 4.8V20q4.5-2.4 9.5.2 5-2.6 9.5-.2V4.8Q17 3 12 6Zm0 0v14",
  arrow: "M4 12h15m-6-6 6 6-6 6",
  left: "M15 5l-7 7 7 7",
  right: "M9 5l7 7-7 7",
  down: "M5 9l7 7 7-7",
  up: "M5 15l7-7 7 7",
  copy: "M9 8h10q2 0 2 2v9q0 2-2 2H9q-2 0-2-2v-9q0-2 2-2ZM3 15V5q0-2 2-2h10",
  search: "M17.5 10.5a7.25 7.25 0 1 1-14.5 0 7.25 7.25 0 1 1 14.5 0ZM16 16l5 5",
  pencil: "M4 15 15.6 3.4q1.6-1.6 3.2 0l1.8 1.8q1.6 1.6 0 3.2L9 20l-6 1Zm9.8-9.8 5 5M4 15l5 5",
  magic:
    "M9.7 4.2C11 10 11.5 11 17.5 12.5c-6 1.6-6.5 2.1-7.8 8.5C8.4 14.6 7.8 14.1 2 12.5 7.8 11 8.4 10 9.7 4.2Zm8.6-2.5v6.4M15 5h6.5m-1.7 11.4v4.4M17.6 18.6H22",
  image:
    "M5 3.5h14q2 0 2 2v13q0 2-2 2H5q-2 0-2-2v-13q0-2 2-2Zm-2 13 5-4 4 3 4-5 5 5M9 8.5a1 1 0 1 1-2 0 1 1 0 1 1 2 0Z",
  x: "m6 6 12 12M18 6 6 18",
  plus: "M12 4v16M4 12h16",
  check: "m4 13 5 5L20 6",
  undo: "M3 10V4m0 6h6M3 10a9 9 0 1 1 1 6",
  software: "M8 6l-6 6 6 6m8-12 6 6-6 6m-2-15-4 18",
  random: "M4 6h2c7 0 5 12 12 12h3m-3-3 3 3-3 3M4 18h2q3 0 4-3m4-6q1-3 4-3h3m-3-3 3 3-3 3",
  lock: "M5 10h14q1 0 1 1v9q0 1-1 1H5q-1 0-1-1v-9q0-1 1-1Zm2 0V7a5 5 0 0 1 10 0v3m-5 5v2",
  chat: "M3 5q0-2 2-2h14q2 0 2 2v11q0 2-2 2H9l-6 4Zm4.5 5h.1m4.4 0h.1m4.4 0h.1",
  expand: "M3 9V3h6m6 0h6v6m0 6v6h-6M9 21H3v-6",
  info: "M21.6 12a9.6 9.6 0 1 0-19.2 0 9.6 9.6 0 1 0 19.2 0ZM12 11v5m0-9v.1",
  sun: "M17 12a5 5 0 1 0-10 0 5 5 0 0 0 10 0ZM12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1",
  moon: "M20.5 15a9 9 0 1 1-11-11A8.8 8.8 0 0 0 20.5 15Z",
};
export const icon = (name: string, size = 20) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[name] ?? icons.info}"/></svg>`;
export function decorateIcons() {
  for (const item of all("[data-icon]")) {
    const tmp = document.createElement("template");
    tmp.innerHTML = icon(item.dataset.icon!);
    item.replaceWith(tmp.content);
  }
}

let hide = 0;
export function notify(text: string) {
  const toast = get("#toast");
  toast.textContent = text;
  toast.hidden = false;
  // Status must remain visible and announced above open dialogs.
  if (modal.open) modal.append(toast);
  window.clearTimeout(hide);
  hide = window.setTimeout(() => {
    toast.hidden = true;
  }, 3200);
}
export function warn(error: unknown) {
  notify(error instanceof Error ? error.message : "操作未完成，请重试");
}
export function tap(
  target: ParentNode,
  fn: (code: string, button: HTMLElement, e: MouseEvent) => unknown,
) {
  target.addEventListener("click", (ev: Event) => {
    const button = (ev.target as Element).closest<HTMLElement>("[data-do]");
    if (!button) return;
    try {
      Promise.resolve(fn(button.dataset.do!, button, ev as MouseEvent)).catch(warn);
    } catch (e) {
      warn(e);
    }
  });
}

export function dialog(content: string, kind = "") {
  const toast = get("#toast");
  if (modal.contains(toast)) document.body.append(toast);
  modal.className = kind;
  modal.innerHTML = `<button class="icon-btn close" type="button" aria-label="关闭" data-do="close">${icon("x")}</button>${content}`;
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
}
export function setupDialog() {
  tap(modal, (action) => {
    if (action === "close") modal.close();
  });
  modal.addEventListener("close", () => {
    if (modal.open) return;
    const toast = get("#toast");
    if (modal.contains(toast)) document.body.append(toast);
    modal.innerHTML = "";
  });
  modal.addEventListener("click", (e) => {
    if (e.target !== modal) return;
    const b = modal.getBoundingClientRect();
    if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom)
      modal.close();
  });
}
export function save(url: string | Blob, filename: string) {
  const link = document.createElement("a");
  link.href = typeof url === "string" ? url : URL.createObjectURL(url);
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  if (typeof url !== "string") window.setTimeout(() => URL.revokeObjectURL(link.href), 45000);
}
export async function copyText(text: string) {
  try {
    if (!navigator.clipboard?.writeText) throw Error();
    await navigator.clipboard.writeText(text);
    notify("提示词已复制");
  } catch {
    const out = get<HTMLTextAreaElement>("#prompt");
    out.focus();
    out.select();
    notify("已选中提示词，请长按复制或按 Ctrl/Cmd + C");
  }
}
export function chunkBlob(bytes: Uint8Array, type = "application/zip") {
  return new Blob([new Uint8Array(bytes)], { type });
}
export const idle = () => new Promise<void>((resolve) => window.setTimeout(resolve, 0));
