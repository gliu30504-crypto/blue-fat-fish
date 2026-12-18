import {
  readFileSync,
  readdirSync,
  writeFileSync,
  mkdirSync,
  renameSync,
  rmSync,
  existsSync,
} from "node:fs";
import { resolve, join, dirname, relative } from "node:path";
import { zipSync, strToU8 } from "fflate";
import { project } from "../src/cli/library.ts";

export const pathOf = (...pieces: string[]) => join(project, ...pieces);
export const read = (path: string) => readFileSync(pathOf(path), "utf8");
export function store(path: string, bytes: string | Uint8Array) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, bytes);
}
export function tree(folder: string) {
  const files: Record<string, Uint8Array> = {};
  function descend(dir: string) {
    for (const d of readdirSync(dir, { withFileTypes: true }).sort((a, b) =>
      a.name.localeCompare(b.name, "en"),
    )) {
      const path = join(dir, d.name);
      if (d.isSymbolicLink()) throw Error("打包遇到链接");
      if (d.isDirectory()) descend(path);
      else if (d.isFile()) files[relative(folder, path).split("\\").join("/")] = readFileSync(path);
    }
  }
  descend(folder);
  return files;
}
export function pack(files: Record<string, string | Uint8Array>) {
  const input = Object.fromEntries(
    Object.keys(files)
      .sort()
      .map((k) => {
        if (
          !k ||
          k.includes("\\") ||
          k.startsWith("/") ||
          k.split("/").some((p) => !p || p === "." || p === "..")
        )
          throw Error("压缩包路径无效");
        const b = files[k];
        return [k, typeof b === "string" ? strToU8(b) : new Uint8Array(b)];
      }),
  );
  return zipSync(input, { level: 0, mtime: new Date(2000, 0, 1, 0, 0, 0) });
}
export function replaceBuild(staging: string, out: string) {
  const root = pathOf("dist");
  if (dirname(resolve(out)) !== root || dirname(resolve(staging)) !== root) throw Error("构建目录异常");
  const old = staging + ".old";
  if (existsSync(out)) renameSync(out, old);
  try {
    renameSync(staging, out);
  } catch (e) {
    if (existsSync(old)) renameSync(old, out);
    throw e;
  }
  rmSync(old, { force: true, recursive: true });
}
