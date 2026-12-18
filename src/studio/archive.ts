import { maxBytes } from "../art/raster.ts";

export const batchLimit = 64,
  batchBytes = 96 * 1024 * 1024;
export interface ArchiveEntry {
  name: string;
  data: Uint8Array;
}

const crcTable = Array.from({ length: 256 }, (_, i) => {
  let x = i;
  for (let j = 0; j < 8; j++) x = x & 1 ? (x >>> 1) ^ 0xedb88320 : x >>> 1;
  return x;
});
export function crc32(data: Uint8Array) {
  let crc = 0xffffffff;
  for (const v of data) crc = (crc >>> 8) ^ crcTable[(crc ^ v) & 255];
  return ~crc >>> 0;
}

async function inflate(b: Uint8Array, expected: number) {
  if (typeof DecompressionStream === "undefined") throw Error("浏览器无法解压，请先解压再导入");
  const reader = new Blob([new Uint8Array(b)])
    .stream()
    .pipeThrough(new DecompressionStream("deflate-raw"))
    .getReader();
  const result = new Uint8Array(expected);
  let at = 0;
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    if (at + value.length > expected) {
      await reader.cancel();
      throw Error("实际解压大小超过声明值");
    }
    result.set(value, at);
    at += value.length;
  }
  if (at !== expected) throw Error("解压后大小不匹配");
  return result;
}

/** Read a bounded subset of ZIP in memory. No paths are ever written to disk. */
export async function parseZip(bytes: Uint8Array, limit = batchBytes) {
  if (bytes.length > batchBytes) throw Error("ZIP 超过 96 MiB，请分批导入");
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const short = (i: number) => view.getUint16(i, true);
  const int = (i: number) => view.getUint32(i, true);
  let end = bytes.length - 22;
  const invalid = () => Error("ZIP 结构不完整，请先手动解压");
  while (
    end >= Math.max(0, bytes.length - 65557) &&
    !(int(end) === 0x06054b50 && end + 22 + short(end + 20) === bytes.length)
  )
    end--;
  if (end < Math.max(0, bytes.length - 65557)) throw invalid();
  if (short(end + 4) || short(end + 6) || short(end + 8) !== short(end + 10) || short(end + 10) > 512)
    throw Error("请使用文件数较少的普通单卷 ZIP");
  const count = short(end + 10);
  let p = int(end + 16),
    total = 0;
  if (p + int(end + 12) !== end) throw invalid();
  const decoder = new TextDecoder();
  const entries: ArchiveEntry[] = [];
  const names = new Set<string>();
  for (let i = 0; i < count; i++) {
    if (p + 46 > end || int(p) !== 0x02014b50) throw invalid();
    const flags = short(p + 8),
      method = short(p + 10),
      compressed = int(p + 20),
      length = int(p + 24);
    const crc = int(p + 16),
      offset = int(p + 42);
    const metaEnd = p + 46 + short(p + 28) + short(p + 30) + short(p + 32);
    if (metaEnd > end) throw invalid();
    const name = decoder.decode(bytes.subarray(p + 46, p + 46 + short(p + 28)));
    p = metaEnd;
    if (
      name.includes("\\") ||
      name.includes("\0") ||
      name.startsWith("/") ||
      name.includes(":") ||
      name.split("/").some((s) => s === "..")
    )
      throw Error("ZIP 包含不安全的路径");
    if (name.endsWith("/") || name.split("/").some((s) => s.startsWith(".") || s === "__MACOSX"))
      continue;
    const manifest = name === "catalog.json";
    if (!manifest && !/\.(png|jpe?g|webp)$/i.test(name)) continue;
    if (names.has(name)) throw Error("ZIP 内有重名文件");
    names.add(name);
    total += length;
    if (entries.length >= batchLimit + 1 || length > (manifest ? 512 * 1024 : maxBytes) || total > limit)
      throw Error("压缩包内图片过多或过大，请分批导入");
    if (flags & 1 || ![0, 8].includes(method)) throw Error("请先解压加密或特殊压缩格式的 ZIP");
    if (offset + 30 > end || int(offset) !== 0x04034b50 || short(offset + 8) !== method) throw invalid();
    const start = offset + 30 + short(offset + 26) + short(offset + 28);
    if (start + compressed > int(end + 16)) throw invalid();
    const raw = bytes.subarray(start, start + compressed);
    const data = method === 0 ? raw : await inflate(raw, length);
    if (data.length !== length || crc32(data) !== crc) throw Error("ZIP 中有损坏的文件");
    entries.push({ name, data });
  }
  if (p !== end) throw invalid();
  if (entries.filter((x) => x.name !== "catalog.json").length > batchLimit)
    throw Error("单次最多 64 张");
  return entries;
}
