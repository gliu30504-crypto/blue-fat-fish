import { parseCatalog, type Card, type CatalogItem } from "../art/catalog.ts";
import { typography } from "../art/recipes.ts";
import { settings } from "../art/compose.ts";
import { maxBytes } from "../art/raster.ts";
import { batchLimit, batchBytes, parseZip } from "./archive.ts";
import { local, drafts, related, favorites, countFavorites, view, go, route } from "./state.ts";
import { notify, warn, chunkBlob, idle, imageTypes, dialog } from "./ui.ts";
import { localUrl, imageFrom, paintOriginal, toBlob, cardCanvas } from "./render.ts";
import { activePlan, useReferences, primaryRef, usePractice } from "./ai.ts";

type Purpose = "gallery" | "make" | "ai" | "result" | "try-ai" | "try-gallery";
let sequence = 0;
let reading = false;
function revoke(c: Card) {
  for (const url of [c.preview, c.image]) if (url.startsWith("blob:")) URL.revokeObjectURL(url);
}
export function askRemove() {
  dialog(
    '<div class="modal-main"><h2 id="dialog-title">移除本地导入的图片？</h2><p>当前页面的 ' +
      local.length +
      ' 张本地图和它们的排字将被清空。原文件不会被删除。需要保留进度可先保存工程。</p><div class="actions"><button class="secondary" data-do="close">取消</button><button class="primary" data-do="confirm-remove">确认移除</button></div></div>',
  );
}
export function removeLocal() {
  for (const c of local) {
    revoke(c);
    drafts.delete(c.id);
    favorites.delete(c.id);
    related.delete(c.id);
  }
  local.splice(0);
  view.query = "";
  view.filter = "全部";
  countFavorites();
  go("gallery");
}
export function pick(purpose: Purpose) {
  // Keep the picker in the document until the native dialog resolves.
  // Clearing its value also lets a user choose the same file twice.
  const input = document.querySelector<HTMLInputElement>("#file-picker")!;
  input.value = "";
  input.multiple = purpose !== "result";
  input.accept = imageTypes + (purpose !== "result" ? ",.zip,application/zip" : "");
  input.onchange = () => {
    const files = Array.from(input.files ?? []);
    input.value = "";
    void importFiles(files, purpose);
  };
  input.click();
}
type Incoming = { blob: Blob; item?: CatalogItem | undefined };

async function unpackFiles(files: File[]) {
  const arr: Incoming[] = [];
  let total = 0;
  if (files.length > batchLimit || files.reduce((v, f) => v + f.size, 0) > batchBytes)
    throw Error("一次最多导入 64 张，共 96 MiB");
  for (const file of files) {
    if (/\.zip$/i.test(file.name)) {
      const entries = await parseZip(new Uint8Array(await file.arrayBuffer()), batchBytes - total);
      const desc = entries.find((x) => x.name === "catalog.json");
      let catalog: CatalogItem[] = [];
      if (desc) catalog = parseCatalog(JSON.parse(new TextDecoder().decode(desc.data)));
      const images = entries.filter((e) => e.name !== "catalog.json");
      if (desc) {
        for (const item of catalog) {
          const e = images.find((f) => "drawings/" + item.file === f.name);
          if (!e) throw Error("素材包缺少目录中列出的底图");
          total += e.data.length;
          arr.push({ blob: chunkBlob(e.data, "application/octet-stream"), item });
        }
      } else
        for (const e of images) {
          total += e.data.length;
          arr.push({ blob: chunkBlob(e.data, "application/octet-stream") });
        }
    } else {
      if (file.size > maxBytes) throw Error("单张请控制在 20 MiB 内");
      total += file.size;
      arr.push({ blob: file });
    }
    if (arr.length > batchLimit || total > batchBytes) throw Error("一次最多导入 64 张，共 96 MiB");
  }
  if (!arr.length) throw Error("没有找到 PNG、JPEG 或 WebP 图片");
  if (local.length + arr.length > batchLimit) throw Error("当前窗口最多 64 张本地图，可先移除再导入");
  return arr;
}

export async function importFiles(files: File[], purpose: Purpose) {
  if (!files.length) return;
  if (reading) {
    notify("正在处理上一批图片");
    return;
  }
  reading = true;
  const cards: Card[] = [];
  const plan = purpose === "result" ? activePlan() : undefined;
  const reference = primaryRef();
  const urls: string[] = [];
  try {
    const incoming = await unpackFiles(files);
    if (purpose === "result" && incoming.length !== 1) throw Error("请选择一张绘制完成的底图");
    if (purpose === "ai" && incoming.length > 3) throw Error("参考图最多选择三张");
    for (const [i, { blob, item }] of incoming.entries()) {
      if (incoming.length > 1) {
        notify("正在导入 " + (i + 1) + " / " + incoming.length);
        await idle();
      }
      const url = await localUrl(blob);
      urls.push(url);
      const img = await imageFrom(url),
        w = img.naturalWidth,
        h = img.naturalHeight;
      const id = "local-" + ++sequence;
      const title = plan?.caption || item?.title || "本地图 " + sequence;
      const image = URL.createObjectURL(await toBlob(paintOriginal(img)));
      urls.push(image);
      const card: Card = {
        id,
        kind: plan ? "editable" : (item?.kind ?? "editable"),
        title,
        source: plan ? "independent" : (item?.source ?? "archive"),
        alt: item?.alt ?? "你从本机导入的素材",
        mood: plan?.mood ?? item?.mood ?? "unsorted",
        tags: item?.tags ?? [],
        design: settings(
          plan
            ? { ...typography(plan.mood), caption: plan.caption, clean: false }
            : (item?.design ?? { clean: false }),
        ),
        rights:
          item?.rights.state === "cleared"
            ? "请复核原包许可 · " + item.rights.credit + " · " + item.rights.license
            : "本地导入，请自行确认使用授权。",
        preview: "",
        image,
        sourceWidth: w,
        sourceHeight: h,
      };
      const small =
        card.kind === "editable" && card.design.caption
          ? await cardCanvas(card)
          : paintOriginal(img, 384);
      card.preview = URL.createObjectURL(await toBlob(small, "image/webp", 0.94));
      urls.push(card.preview);
      URL.revokeObjectURL(url);
      cards.push(card);
    }
    local.unshift(...cards);
    const first = cards[0];
    view.filter = "全部";
    view.query = "";
    if (purpose === "try-ai" || purpose === "try-gallery") {
      usePractice(cards.map((c) => c.id));
      go(purpose === "try-ai" ? "ai" : "gallery");
    } else if (purpose === "ai") {
      useReferences(cards.map((c) => c.id));
      go("ai");
    } else if (purpose === "result" || purpose === "make") {
      if (plan && reference) related.set(first.id, reference.id);
      if (first.kind === "editable") go("make/" + first.id);
      else go("gallery");
    } else go("gallery");
    notify("已导入 " + cards.length + " 张到本页，刷新后清空");
  } catch (e) {
    urls.forEach((url) => URL.revokeObjectURL(url));
    warn(e);
  } finally {
    reading = false;
  }
}
export function enableDrop() {
  document.addEventListener("dragover", (e) => {
    if (e.dataTransfer?.types.includes("Files")) e.preventDefault();
  });
  document.addEventListener("drop", (e) => {
    if (!e.dataTransfer?.types.includes("Files")) return;
    e.preventDefault();
    if (document.querySelector("dialog[open]")) {
      notify("请先关闭弹窗再导入");
      return;
    }
    const [page] = route();
    void importFiles(
      Array.from(e.dataTransfer.files),
      page === "ai" ? "ai" : page === "make" ? "make" : "gallery",
    );
  });
}
