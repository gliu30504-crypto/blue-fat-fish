import { createHash } from "node:crypto";
import {
  existsSync,
  lstatSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  realpathSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseCatalog, type Edition, type CatalogItem, type Kind, kinds } from "../art/catalog.ts";
import { settings } from "../art/compose.ts";
import { decode, readArtwork } from "./imaging.ts";

export const project = fileURLToPath(new URL("../../", import.meta.url));
export const sha256 = (b: Uint8Array | string) => createHash("sha256").update(b).digest("hex");

export function loadCatalog(dir: string, edition: Edition) {
  const manifest = join(dir, "catalog.json");
  if (!existsSync(manifest)) throw Error("未找到 catalog.json，请先导入素材或检查目录");
  const root = realpathSync(dir);
  if (
    !lstatSync(manifest).isFile() ||
    lstatSync(manifest).isSymbolicLink() ||
    lstatSync(manifest).size > 512 * 1024
  )
    throw Error("目录文件过大或指向链接");
  const entries = parseCatalog(JSON.parse(readFileSync(manifest, "utf8")));
  return entries.map((item) => {
    const path = join(dir, "drawings", item.file);
    if (lstatSync(path).isSymbolicLink() || dirname(realpathSync(path)) !== join(root, "drawings"))
      throw Error("素材必须是 drawings 中的常规文件");
    if (edition === "public" && item.rights.state !== "cleared")
      throw Error(item.id + " 还在待审区，公开构建已中止");
    const digest = sha256(readArtwork(path));
    if (item.rights.state === "cleared" && digest !== item.rights.sha256)
      throw Error(item.id + " 文件与授权记录不符，请重新核对");
    return { item, path, digest };
  });
}

export function writeNew(file: string, bytes: Uint8Array | string) {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, bytes, { flag: "wx", mode: 0o600 });
}

/** Batch import creates a new local pack. Never touch the input files or publish output. */
export async function ingest(from: string, to: string, kind: Kind = "finished") {
  if (!Object.hasOwn(kinds, kind)) throw Error("素材类型无效");
  const src = resolve(from),
    out = resolve(to);
  if (existsSync(out)) throw Error("导入目录已存在，请换一个新目录以保留原文件");
  const inputs = readdirSync(src, { withFileTypes: true })
    .filter((d) => d.isFile() && !d.name.startsWith(".") && /\.(png|jpe?g|webp)$/i.test(d.name))
    .map((f) => f.name)
    .sort();
  if (!inputs.length || inputs.length > 128)
    throw Error("文件夹顶层应有 1–128 张 PNG / JPG / WebP 图片");
  const staging = out + ".stage-" + process.pid;
  mkdirSync(dirname(out), { recursive: true });
  mkdirSync(staging, { mode: 0o700 });
  const items: CatalogItem[] = [];
  const duplicates: number[] = [],
    hashes = new Set<string>();
  let total = 0;
  try {
    for (const [i, name] of inputs.entries()) {
      const file = join(src, name);
      const bytes = readArtwork(file),
        hash = sha256(bytes);
      if (hashes.has(hash)) {
        duplicates.push(i + 1);
        continue;
      }
      hashes.add(hash);
      total += bytes.byteLength;
      if (total > 512 * 1024 * 1024) throw Error("单个素材包最多 512 MiB");
      const { meta } = await decode(bytes);
      const id = "archive-" + hash.slice(0, 12);
      const title =
        (kind === "reference"
          ? "参考图"
          : kind === "example"
            ? "示例图"
            : kind === "editable"
              ? "无字图"
              : "原表情") +
        " " +
        (items.length + 1);
      const renamed = id + "." + meta.format;
      writeNew(join(staging, "drawings", renamed), bytes);
      items.push({
        id,
        file: renamed,
        source: "archive",
        kind,
        title,
        alt: title + "（待补描述）",
        mood: "unsorted",
        tags: [],
        design: settings({ clean: false }),
        rights: { state: "review" },
      });
    }
    writeNew(join(staging, "catalog.json"), JSON.stringify({ version: 1, items }, null, 2) + "\n");
    writeNew(join(staging, ".gitignore"), "*\n");
    renameSync(staging, out);
    return {
      directory: basename(out),
      items: items.length,
      duplicates,
      review: true,
      note: "原文件仅复制到本地。请在 catalog.json 核对类别、情绪和描述。不会自动发布。",
    };
  } catch (error) {
    rmSync(staging, { recursive: true, force: true });
    throw error;
  }
}
