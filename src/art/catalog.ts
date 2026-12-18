import { settings, type Settings } from "./compose.ts";
import { isMood, recipes, typography, type Mood } from "./recipes.ts";

export const kinds = {
  editable: "可改字",
  finished: "原表情",
  example: "示例图",
  reference: "参考图",
} as const;
export type Kind = keyof typeof kinds;
export type Source = "archive" | "study" | "independent";
export type Clearance =
  | { state: "review" }
  | { state: "cleared"; license: string; credit: string; basis: string; sha256: string };

export interface CatalogItem {
  id: string;
  file: string;
  kind: Kind;
  source: Source;
  title: string;
  alt: string;
  mood: Mood | "unsorted";
  tags: string[];
  design: Settings;
  rights: Clearance;
}
export type Card = Omit<CatalogItem, "file" | "rights"> & {
  rights: string;
  preview: string;
  image: string;
  raw?: string;
  sticker?: string;
  sourceWidth: number;
  sourceHeight: number;
};
export type Edition = "review" | "public";
export interface Library {
  version: 1;
  edition: Edition;
  items: Card[];
  notices: string;
  /** Only the standalone exercise gallery embeds this offline ZIP. */
  practice?: string;
  downloads?: { stickers: string; art: string; skill: string };
}

export function record(x: unknown): x is Record<string, unknown> {
  return typeof x === "object" && x !== null && !Array.isArray(x);
}
export function field(x: unknown, max = 100) {
  if (
    typeof x !== "string" ||
    !x.trim() ||
    x.length > max ||
    /[\x00-\x1f\u202a-\u202e\u2066-\u2069]/u.test(x)
  )
    throw Error("字段必须是 1–" + max + " 字符的单行文字");
  return x.trim();
}
export function validId(x: unknown): x is string {
  return (
    typeof x === "string" &&
    /^[a-z][a-z0-9-]{0,54}$/.test(x) &&
    !/^(con|aux|prn|nul|com\d|lpt\d|local-\d+)$/i.test(x)
  );
}

export function parseCatalog(input: unknown): CatalogItem[] {
  if (!record(input) || input.version !== 1 || !Array.isArray(input.items))
    throw Error("目录需要 version 1 和 items 列表");
  if (input.items.length > 128) throw Error("单次最多导入 128 项，请分包");
  const ids = new Set<string>();
  return input.items.map((v, i) => {
    try {
      if (!record(v) || !validId(v.id) || ids.has(v.id)) throw Error("id 无效或重复");
      ids.add(v.id);
      if (typeof v.file !== "string" || !/^[a-z][a-z0-9-]{0,54}\.(png|jpe?g|webp)$/.test(v.file))
        throw Error("文件名仅支持小写标识符和 PNG / JPG / WebP 后缀");
      if (!validId(v.file.split(".")[0])) throw Error("素材文件名不能使用保留字");
      if (v.mood !== "unsorted" && !isMood(v.mood)) throw Error("表情分类无效");
      if (typeof v.kind !== "string" || !Object.hasOwn(kinds, v.kind)) throw Error("素材类别无效");
      if (v.source !== "archive" && v.source !== "study" && v.source !== "independent")
        throw Error("缺少来源分类");
      if (!Array.isArray(v.tags) || v.tags.length > 12) throw Error("请提供 0–12 个标签");
      const r = v.rights;
      if (!record(r) || (r.state !== "review" && r.state !== "cleared")) throw Error("请写明授权状态");
      let rights: Clearance = { state: "review" };
      if (r.state === "cleared") {
        if (typeof r.sha256 !== "string" || !/^[0-9a-f]{64}$/.test(r.sha256))
          throw Error("缺少已授权文件的 SHA-256");
        rights = {
          state: "cleared",
          credit: field(r.credit, 140),
          license: field(r.license),
          basis: field(r.basis, 300),
          sha256: r.sha256,
        };
      }
      const title = field(v.title, 80),
        kind = v.kind as Kind;
      const design = record(v.design) ? v.design : {};
      if (v.design !== undefined && !record(v.design)) throw Error("design 必须为对象");
      // Use a known-key allowlist so manifest fields never leak into the page.
      const base = settings(v.mood === "unsorted" ? {} : typography(v.mood));
      for (const key of Object.keys(design)) {
        if (!Object.hasOwn(base, key)) throw Error("未知排版字段 " + key);
      }
      const config = settings({ ...base, caption: kind === "editable" ? title : "", ...design });
      if (kind !== "editable" && config.caption) throw Error("原表情、参考图或示例图不能自动叠字");
      return {
        id: v.id,
        file: v.file,
        kind,
        source: v.source,
        mood: v.mood,
        title,
        alt: field(v.alt, 220),
        tags: v.tags.map((t) => field(t, 26)),
        design: config,
        rights,
      };
    } catch (error) {
      throw Error("第 " + (i + 1) + " 项 · " + (error instanceof Error ? error.message : "格式有误"));
    }
  });
}

export function licenseText(item: CatalogItem) {
  return item.rights.state === "cleared"
    ? item.rights.credit + " · " + item.rights.license
    : "待授权核对，仅供私下审阅";
}
export const sourceNames: Record<Source, string> = {
  archive: "用户存档",
  study: "AI 试作",
  independent: "独立创作",
};
export function filterCards(all: Card[], query: string, filter: string, favorites: Set<string>) {
  const words = query.normalize("NFKC").toLowerCase().split(/\s+/).filter(Boolean);
  return all.filter((c) => {
    const r =
      c.mood === "unsorted" ? { name: "未分类", category: "未分类", keywords: [] } : recipes[c.mood];
    if (filter === "收藏" && !favorites.has(c.id)) return false;
    if (filter === "场景示例" && !c.tags.includes("场景示例")) return false;
    if (filter === "素材" && !["reference", "example"].includes(c.kind)) return false;
    if (
      filter &&
      !["收藏", "素材", "全部", "场景示例"].includes(filter) &&
      filter !== r.category &&
      filter !== kinds[c.kind]
    )
      return false;
    const haystack = [
      c.title,
      c.alt,
      c.id,
      c.design.caption,
      r.name,
      r.category,
      kinds[c.kind],
      sourceNames[c.source],
      ...c.tags,
      ...r.keywords,
    ]
      .join(" ")
      .normalize("NFKC")
      .toLowerCase();
    return words.every((x) => haystack.includes(x));
  });
}
