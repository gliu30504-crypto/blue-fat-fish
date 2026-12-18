import {
  get,
  all,
  main,
  lib,
  modal,
  setupDialog,
  decorateIcons,
  tap,
  warn,
  practiceFile,
} from "./ui.ts";
import { route, go, view, countFavorites, allCards } from "./state.ts";
import { gallery, galleryAction, cardAction, navigate } from "./gallery.ts";
import { editor, editorAction, leaveEditor } from "./editor.ts";
import { ai, aiAction } from "./ai.ts";
import { guide, resources, licenses, resourceAction, status } from "./guide.ts";
import { pick, enableDrop, askRemove, removeLocal, importFiles } from "./import.ts";

function routePage() {
  const [page, id] = route();
  return { page: ["make", "ai", "guide"].includes(page) ? page : "gallery", id };
}
function render() {
  const { page, id } = routePage();
  if (modal.open) modal.close();
  leaveEditor();
  get("#starred").hidden = !allCards().length;
  if (page === "make") editor(id);
  else if (page === "ai") ai(id);
  else if (page === "guide") guide(id === "agent");
  else gallery();
  for (const item of all("nav a")) {
    if (item.dataset.page === page) item.setAttribute("aria-current", "page");
    else item.removeAttribute("aria-current");
  }
  document.title =
    ({ gallery: "表情库", make: "改台词", ai: "AI 创作", guide: "使用指南" } as Record<string, string>)[
      page
    ] + " · 蓝色大肥鱼";
  window.scrollTo(0, 0);
}
function start() {
  // External image files may taint a file:// canvas. The single-file edition needs no local server.
  if (location.protocol === "file:" && lib.downloads) {
    location.replace(new URL("offline.html" + location.hash, location.href).href);
    return;
  }
  setupDialog();
  decorateIcons();
  enableDrop();
  countFavorites();
  get("#edition").textContent = status;
  get(".skip").addEventListener("click", (e) => {
    e.preventDefault();
    main.focus();
  });
  get("#resources").addEventListener("click", resources);
  get("#license").addEventListener("click", licenses);
  get("#starred").addEventListener("click", () => {
    view.filter = "收藏";
    view.query = "";
    go("gallery");
    requestAnimationFrame(() =>
      document.getElementById("gallery-title")?.scrollIntoView({ block: "start" }),
    );
  });
  window.addEventListener("hashchange", render);
  document.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") navigate(1);
    if (e.key === "ArrowLeft") navigate(-1);
    if (
      e.key === "/" &&
      !modal.open &&
      !["TEXTAREA", "INPUT"].includes(document.activeElement?.tagName ?? "")
    ) {
      const box = document.getElementById("search");
      if (box) {
        e.preventDefault();
        box.focus();
      }
    }
  });
  tap(main, (action, b) => {
    const { page } = routePage();
    if (action === "project" || action === "practice-kit") return resourceAction(action);
    if (action === "try-ai" || action === "try-gallery") return importFiles([practiceFile()], action);
    if (action === "import") return pick(page === "make" ? "make" : "gallery");
    if (action === "import-ref") return pick("ai");
    if (action === "import-result") return pick("result");
    if (action === "remove-local") return askRemove();
    if (action === "guide-skill") return go("guide/agent");
    if (page === "gallery") return galleryAction(action, b);
    if (page === "make") return editorAction(action, b);
    if (page === "ai") return aiAction(action, b);
    if (page === "guide") return resourceAction(action);
  });
  tap(modal, (key) => {
    if (key === "confirm-remove") {
      modal.close();
      return removeLocal();
    }
    return modal.classList.contains("detail-popup") ? cardAction(key) : resourceAction(key);
  });
  render();
}
try {
  start();
} catch (e) {
  warn(e);
  console.error(e);
}
