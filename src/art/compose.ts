import { cleanCaption, splitText } from "./plan.ts";
import type { Area } from "./pixels.ts";

export const themes = {
  ocean: {
    name: "深海蓝",
    ink: "#283c80",
    light: "#38529d",
    edge: "#142852",
    cast: "#85d9ff",
    accent: "#ffbd3e",
  },
  berry: {
    name: "蜜桃粉",
    ink: "#ab376b",
    light: "#db527a",
    edge: "#73254d",
    cast: "#ffb6d7",
    accent: "#ffce51",
  },
  plum: {
    name: "晚霞紫",
    ink: "#53398b",
    light: "#7555a4",
    edge: "#352364",
    cast: "#c4b6ff",
    accent: "#9fe5ff",
  },
  sun: {
    name: "蛋黄黄",
    ink: "#ffad25",
    light: "#ffe46e",
    edge: "#703d17",
    cast: "#ffdaa0",
    accent: "#fff5be",
  },
  coral: {
    name: "珊瑚红",
    ink: "#cc3e35",
    light: "#f86648",
    edge: "#702738",
    cast: "#ffbd92",
    accent: "#ffda55",
  },
  ink: {
    name: "墨黑",
    ink: "#202036",
    light: "#25253f",
    edge: "#151328",
    cast: "#c2c4d5",
    accent: "#242442",
  },
} as const;
export type Theme = keyof typeof themes;
export const themeNames = Object.keys(themes) as Theme[];
export type Position = "top" | "bottom";
export type Lettering = "bounce" | "arch" | "straight";
export type Face = "round" | "play";
export const faces: Record<Face, string> = { round: "BffRound", play: "BffPlay" };
export const sizes = [240, 512, 1024] as const;
export type Size = (typeof sizes)[number];

export type Settings = {
  caption: string;
  style: Theme;
  layout: Position;
  lettering: Lettering;
  font: Face;
  typeScale: number;
  artScale: number;
  clean: boolean;
};
export const defaults: Settings = {
  caption: "",
  style: "ocean",
  layout: "bottom",
  lettering: "bounce",
  font: "round",
  typeScale: 100,
  artScale: 100,
  clean: true,
};

export function settings(changes: Partial<Settings> = {}): Settings {
  const s = { ...defaults, ...changes };
  if (!themeNames.includes(s.style)) throw Error("配色无效");
  if (!["top", "bottom"].includes(s.layout)) throw Error("文字位置无效");
  if (!["bounce", "arch", "straight"].includes(s.lettering)) throw Error("排字方式无效");
  if (typeof s.font !== "string" || !Object.hasOwn(faces, s.font)) throw Error("字形无效");
  if (typeof s.clean !== "boolean") throw Error("清理参数无效");
  if (!Number.isFinite(s.typeScale) || s.typeScale < 65 || s.typeScale > 125)
    throw Error("字号范围为 65–125%");
  if (!Number.isFinite(s.artScale) || s.artScale < 65 || s.artScale > 108)
    throw Error("画面范围为 65–108%");
  s.caption = cleanCaption(s.caption);
  return s;
}

const stop = /^[？！!?、，,。…~～：；:.）》”]/u;
const open = /[（(《“]$/u;

/** Respect explicit breaks. Use punctuation and word boundaries before exact balance. */
export function wrapCaption(caption: string) {
  const text = cleanCaption(caption);
  if (!text) return [];
  if (text.includes("\n")) return text.split("\n");
  const chars = splitText(text);
  if (chars.length <= 7 || (chars.length <= 10 && /^[\x20-\x7e]+$/.test(text))) return [text];
  const choices = [] as { cost: number; lines: string[] }[];
  for (let i = Math.max(1, chars.length - 10); i <= Math.min(10, chars.length - 1); i++) {
    const first = chars.slice(0, i).join(""),
      last = chars.slice(i).join("");
    const lines = [first.trim(), last.trim()];
    if (!lines.every(Boolean)) continue;
    let cost = Math.abs(2 * i - chars.length);
    if (stop.test(lines[1]) || open.test(lines[0])) cost += 20;
    if (stop.test(chars[i - 1]) || /\s$/u.test(first) || /^\s/u.test(last)) cost -= 2.25;
    if (/[a-zA-Z0-9]$/.test(first) && /^[a-zA-Z0-9]/.test(last)) cost += 3;
    choices.push({ cost, lines });
  }
  return choices.sort((a, b) => a.cost - b.cost)[0]?.lines ?? [text];
}

type Painter = Pick<
  CanvasRenderingContext2D,
  | "save"
  | "restore"
  | "scale"
  | "rotate"
  | "translate"
  | "fillText"
  | "strokeText"
  | "clearRect"
  | "font"
  | "lineWidth"
  | "lineCap"
  | "lineJoin"
  | "textBaseline"
  | "textAlign"
  | "measureText"
> & {
  fillStyle: unknown;
  strokeStyle: unknown;
  createLinearGradient: (
    x0: number,
    y0: number,
    x1: number,
    y1: number,
  ) => { addColorStop: (n: number, c: string) => void };
};

const unit = 200;
const stroke = 0.14;
const family = (f: Face) =>
  unit + "px " + faces[f] + ", " + (f === "round" ? "BffPlay" : "BffRound") + ", sans-serif";
const base = 1024;
const pad = 42;

function measureLine(ctx: Painter, row: string, s: Settings, double: boolean) {
  const text = splitText(row),
    last = text.length - 1;
  const gap = s.font === "play" ? 0.115 : 0.105;
  let cursor = 0;
  const glyphs = text.map((g, i) => {
    const m = ctx.measureText(g);
    const w = (m.actualBoundingBoxRight + m.actualBoundingBoxLeft) / unit;
    const h = (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent) / unit;
    const space = /^\s$/u.test(g);
    const width = space ? 0.34 : Math.max(w, 0.24);
    const t = last > 0 ? (i / last) * 2 - 1 : 0;
    const rot =
      s.lettering === "straight"
        ? 0
        : s.lettering === "arch"
          ? t * 0.14
          : [-0.095, 0.045, -0.04, 0.068, -0.056, 0.037][i % 6] + t * 0.026;
    const y =
      s.lettering === "straight"
        ? 0
        : s.lettering === "arch"
          ? 0.16 * t * t
          : [0.024, -0.04, 0.048, -0.025, 0.04, -0.026][i % 6];
    const x = cursor + width / 2;
    cursor += width + gap;
    const punctuation = /^[，,。；、．.]$/u.test(g);
    const dy = punctuation ? 0.3 : 0;
    return {
      g,
      x,
      y: y + dy,
      rot,
      width,
      h,
      space,
      accent: /^[!?？！♥♡~～]$/u.test(g),
      originX: (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) * 0.5,
      originY: (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) * 0.5,
    };
  });
  const total = cursor - gap;
  // Conservative rotated bounds and the outermost stroke including the shadow.
  let minX = 0,
    maxX = total,
    minY = -0.27,
    maxY = 0.27;
  for (const { x, y, rot, width, h } of glyphs) {
    const cos = Math.cos(rot),
      sin = Math.abs(Math.sin(rot));
    const halfW = (width * cos + h * sin) / 2,
      halfH = (h * cos + width * sin) / 2;
    minX = Math.min(minX, x - halfW);
    maxX = Math.max(maxX, x + halfW);
    minY = Math.min(minY, y - halfH);
    maxY = Math.max(maxY, y + halfH);
  }
  const top = minY - stroke,
    bottom = maxY + stroke + 0.04;
  const fontSize = Math.min(
    ((double ? 116 : 181) * s.typeScale) / 100,
    (base - pad * 2) / (maxX - minX + stroke * 2),
    (double ? 157 : 270) / (bottom - top),
  );
  return { glyphs, fontSize, center: (maxX + minX) / 2, top, bottom };
}

type Line = ReturnType<typeof measureLine>;
function drawLine(ctx: Painter, line: Line, options: Settings, y: number, size: number) {
  const theme = themes[options.style];
  // Draw all outer strokes first; a later white outline must never cut into its neighbour.
  for (const layer of ["paper", "shadow", "paperInner", "ink", "paint"] as const) {
    for (const g of line.glyphs) {
      if (g.space) continue;
      ctx.save();
      ctx.translate(base / 2 + (g.x - line.center) * size, y + (g.y - line.top) * size);
      ctx.rotate(g.rot);
      ctx.scale(size / unit, size / unit);
      const x = g.originX,
        baseline = g.originY;
      if (layer === "paint") {
        const gradient = ctx.createLinearGradient(0, -unit * 0.35, 0, unit * 0.35);
        gradient.addColorStop(0, g.accent ? theme.accent : theme.light);
        gradient.addColorStop(1, g.accent ? theme.accent : theme.ink);
        ctx.fillStyle = gradient;
        ctx.fillText(g.g, x, baseline);
      } else {
        const [color, width, offset] =
          layer === "paper"
            ? (["#fff", 0.26, 0.033] as const)
            : layer === "shadow"
              ? ([theme.cast, 0.19, 0.047] as const)
              : layer === "paperInner"
                ? (["#fff", 0.185, -0.005] as const)
                : ([
                    theme.edge,
                    g.accent || options.style === "sun"
                      ? options.font === "play"
                        ? 0.059
                        : 0.043
                      : options.font === "play"
                        ? 0.031
                        : 0.013,
                    0.005,
                  ] as const);
        ctx.strokeStyle = color;
        ctx.lineWidth = unit * width;
        ctx.strokeText(g.g, x, baseline + offset * unit);
      }
      ctx.restore();
    }
  }
}

export type LayoutResult = { art: Area; captions: string[]; fontSize: number; estimatedAt96: number };

/** Shared by browser & CLI. The callback draws only the subject, in 1024-space. */
export function compose(
  ctx: Painter,
  size: number,
  subject: { width: number; height: number },
  config: Settings,
  draw: (frame: Area) => void,
): LayoutResult {
  const s = settings(config);
  if (!(subject.width > 0 && subject.height > 0)) throw Error("没有可用的画面");
  const captions = wrapCaption(s.caption);
  ctx.save();
  try {
    ctx.clearRect(0, 0, size, size);
    ctx.scale(size / base, size / base);
    ctx.font = family(s.font);
    ctx.textBaseline = "alphabetic";
    ctx.textAlign = "left";
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    const lines = captions.map((row) => measureLine(ctx, row, s, captions.length > 1));
    const fontSize = lines.length ? Math.min(...lines.map((l) => l.fontSize)) : 0;
    const height = lines.reduce((total, line) => total + (line.bottom - line.top) * fontSize, 0);
    const overlap = lines.length ? Math.min(44, height * 0.21) : 0;
    const available = base - 2 * pad - height + overlap;
    // Cap the art before it touches the image margin. An increase may overlap the
    // caption slightly, but never crops the character outside the canvas.
    const scale =
      (Math.min((base - 2 * pad) / subject.width, available / subject.height) * s.artScale) / 100;
    const k = Math.min(
      scale,
      (base - 60) / subject.width,
      (base - 60) / subject.height,
      (available + overlap) / subject.height,
    );
    const w = subject.width * k,
      h = subject.height * k;
    const start = (base - h - height + overlap) * 0.5;
    const firstCaption = s.layout === "top";
    const art = {
      x: (base - w) * 0.5,
      y: Math.max(30, Math.min(base - h - 30, start + (firstCaption ? height - overlap : 0))),
      width: w,
      height: h,
    };
    ctx.save();
    draw(art);
    ctx.restore();
    let y = Math.max(32, Math.min(base - height - 32, firstCaption ? start : start + h - overlap));
    for (const l of lines) {
      drawLine(ctx, l, s, y, fontSize);
      y += (l.bottom - l.top) * fontSize;
    }
    return { art, captions, fontSize, estimatedAt96: Math.round((fontSize * 96) / base) };
  } finally {
    ctx.restore();
  }
}
