import type { Area } from "./pixels.ts";

export const proofSize = { width: 1536, height: 936 };
type Panel = { width: number; height: number; paint: (frame: Area) => void };
type ProofContext = Pick<
  CanvasRenderingContext2D,
  "fillText" | "fillRect" | "font" | "textAlign" | "textBaseline" | "save" | "restore"
> & { fillStyle: unknown };

export function proofSheet(ctx: ProofContext, ref: Panel, art: Panel, sticker: Panel) {
  function rect(x: number, y: number, w: number, h: number, color: string) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  }
  function label(text: string, x: number, y: number, size: number, color = "#192c5b") {
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.font = size + "px BffRound, sans-serif";
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
  }
  const place = (source: Panel, x: number, y: number, dim: number) => {
    const scale = dim / Math.max(source.width, source.height);
    const w = source.width * scale,
      h = source.height * scale;
    source.paint({ x: x + (dim - w) / 2, y: y + (dim - h) / 2, width: w, height: h });
  };
  ctx.save();
  rect(0, 0, proofSize.width, proofSize.height, "#eff4fc");
  label("蓝色大肥鱼   /   表情校样", 48, 60, 40);
  label("BLUE FAT FISH     •     REVIEW", 1112, 60, 23, "#4a6193");
  for (const [i, input] of [ref, art, sticker].entries()) {
    const x = 48 + 488 * i;
    rect(x, 114, 464, 527, "#ffffff");
    label(["01   角色参考", "02   无字画面", "03   最终排字"][i], x + 24, 153, 27, "#304fbe");
    rect(x + 20, 194, 424, 424, ["#f0f4ff", "#202a46", "#f0f4ff"][i]);
    place(input, x + 20, 194, 424);
  }
  rect(48, 668, 1440, 220, "#ffffff");
  label("聊天大小   /   96 px", 77, 711, 25);
  for (const [i, input] of [ref, art, sticker, sticker].entries()) {
    rect(78 + 145 * i, 748, 130, 120, i === 3 ? "#202a46" : "#f0f4ff");
    place(input, 95 + 145 * i, 760, 96);
  }
  label("先遮住字，再判断表情", 710, 717, 28);
  for (const [i, text] of [
    "对照脸型、头身比例、配饰和线条的轻重。",
    "看眼神、眉毛、嘴和双手能否传达同一种语气。",
    "逐字读台词。检查发梢、白边、透明区和多余的肢体。",
  ].entries()) {
    label(text, 710, 765 + 38 * i, 23, "#455a82");
  }
  ctx.restore();
}
