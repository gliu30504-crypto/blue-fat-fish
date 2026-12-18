import type { Card } from "../art/catalog.ts";
import type { Settings } from "../art/compose.ts";
import { proofSheet, proofSize } from "../art/proof.ts";
import type { Area } from "../art/pixels.ts";
import { allCards, related } from "./state.ts";
import { dialog, esc, get, icon, save, modal, warn } from "./ui.ts";
import { imageFrom, paintOriginal, canvas, paint, inspect, toBlob, type Prepared } from "./render.ts";

export async function openReview(card: Card, art: Prepared, s: Settings, size: number) {
  const product = canvas(size);
  const layout = paint(art, s, product);
  const { stats, qa } = inspect(product);
  const candidates = allCards().filter((c) => c !== card);
  const target =
    related.get(card.id) ??
    candidates.find((c) => c.kind === "reference")?.id ??
    candidates.find((c) => c.id === "roger")?.id ??
    card.id;
  const options = [card, ...candidates]
    .map(
      (c) =>
        '<option value="' +
        c.id +
        '" ' +
        (target === c.id ? "selected" : "") +
        ">" +
        esc(c === card ? "本张底图" : c.title) +
        "</option>",
    )
    .join("");
  dialog(
    `<section class="modal-main review">
    <h2 id="dialog-title">对照检查</h2>
    <div class="review-option"><label for="compare-with">角色参考</label>
      <select id="compare-with">${options}</select>
      <button class="plain" id="review-bg">${icon("moon", 16)}切换底色</button></div>
    <div class="compare-row">
      <figure><canvas aria-label="角色参考图" role="img" id="ref-canvas"></canvas><figcaption>角色参考</figcaption></figure>
      <figure><canvas aria-label="本张无字图" role="img" id="art-canvas"></canvas><figcaption>底图</figcaption></figure>
      <figure><canvas aria-label="本张排字效果" role="img" id="final-canvas"></canvas><figcaption>排字成品</figcaption></figure>
    </div>
    <div class="compare-tiny"><div><b>96 px</b><span>聊天大小</span></div><canvas id="light-96" width="96" height="96" aria-label="浅底小图"></canvas>
      <canvas id="dark-96" width="96" height="96" aria-label="深底小图"></canvas></div>
    <p class="fine" id="measure"></p>
    <div class="checklist">
      <label><input type="checkbox">脸型、发型、配饰和线条跟参考图一致</label>
      <label><input type="checkbox">遮住文字后，眼神、嘴和动作能传达语气</label>
      <label><input type="checkbox">手脚、轮廓和透明白边自然，没有多余物件</label>
      <label><input type="checkbox">小图台词清楚，字和标点都对</label>
    </div>
    <div class="actions"><button class="secondary" id="save-proof" disabled>${icon("download", 17)}下载校样</button>
      <button class="textlink" data-do="close">继续编辑</button></div>
  </section>`,
    "review-dialog",
  );
  get("#measure").textContent = [
    size + " × " + size + " px",
    "最窄留白 " + stats.margin + " px",
    "透明像素 " + Math.round(100 * stats.clear) + "%",
    layout.captions.length ? "小图字号约 " + layout.estimatedAt96 + " px" : "无台词",
    ...qa.errors,
    ...qa.notes,
  ].join(" · ");
  const show = (selector: string, sample: HTMLCanvasElement, dim = 512) => {
    const dest = get<HTMLCanvasElement>(selector);
    dest.width = dim;
    dest.height = dim;
    const k = dim / Math.max(sample.width, sample.height);
    const w = k * sample.width,
      h = k * sample.height;
    const ctx = dest.getContext("2d")!;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(sample, (dim - w) / 2, (dim - h) / 2, w, h);
  };
  show("#art-canvas", art.sheet);
  show("#final-canvas", product);
  show("#light-96", product, 96);
  show("#dark-96", product, 96);
  const select = get<HTMLSelectElement>("#compare-with");
  const download = get<HTMLButtonElement>("#save-proof");
  let ref: HTMLCanvasElement | undefined;
  let epoch = 0;
  async function switchRef() {
    const ver = ++epoch;
    const c = candidates.find((v) => v.id === select.value) ?? card;
    download.disabled = true;
    try {
      const sample = c === card ? art.sheet : paintOriginal(await imageFrom(c.image));
      if (ver !== epoch || !select.isConnected || !modal.open) return;
      related.set(card.id, c.id);
      ref = sample;
      show("#ref-canvas", sample);
      download.disabled = false;
    } catch (e) {
      warn(e);
    }
  }
  select.addEventListener("change", switchRef);
  get("#review-bg").addEventListener("click", () => get(".compare-row").classList.toggle("deep"));
  download.addEventListener("click", async () => {
    if (!ref) return;
    try {
      const sheet = canvas(proofSize.width, proofSize.height);
      const ctx = sheet.getContext("2d")!;
      ctx.imageSmoothingQuality = "high";
      const section = (item: HTMLCanvasElement) => ({
        width: item.width,
        height: item.height,
        paint: ({ x, y, width, height }: Area) => ctx.drawImage(item, x, y, width, height),
      });
      proofSheet(ctx, section(ref), section(art.sheet), section(product));
      save(await toBlob(sheet), "fish-proof.png");
    } catch (e) {
      warn(e);
    }
  });
  await switchRef();
}
