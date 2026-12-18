/** Protect decoders from accidental giant inputs. Never use a file extension as a MIME check. */
export const maxBytes = 20 * 1024 * 1024;
export const maxPixels = 16_777_216;
export const maxSide = 8192;
export type Format = "png" | "jpeg" | "webp";

export function bounds(width: number, height: number) {
  if (
    !Number.isInteger(width) ||
    !Number.isInteger(height) ||
    width < 1 ||
    height < 1 ||
    width > maxSide ||
    height > maxSide ||
    width * height > maxPixels
  )
    throw Error("尺寸无效，请使用不超过 1600 万像素、单边不超过 8192 px 的静态图");
}
export function header(bytes: Uint8Array) {
  if (bytes.length > maxBytes) throw Error("图片超过 20 MiB");
  if (bytes.length < 24) throw Error("图片文件不完整");
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const u32 = (i: number) => view.getUint32(i);
  const ascii = (i: number, s: string) =>
    Array.from(s).every((char, n) => bytes[i + n] === char.charCodeAt(0));
  let width = 0,
    height = 0,
    format: Format;
  if (u32(0) === 0x89504e47 && u32(4) === 0x0d0a1a0a && ascii(12, "IHDR") && u32(8) === 13) {
    format = "png";
    width = u32(16);
    height = u32(20);
    for (let i = 8; i + 12 <= bytes.length; ) {
      const len = u32(i);
      if (len > bytes.length - i - 12) throw Error("PNG 文件不完整");
      if (ascii(i + 4, "acTL")) throw Error("请先将动图导出为单张静态图");
      if (ascii(i + 4, "IEND")) break;
      i += len + 12;
    }
  } else if (view.getUint16(0) === 0xffd8 && bytes[2] === 0xff) {
    format = "jpeg";
    let p = 2;
    while (p + 9 < bytes.length && bytes[p] === 0xff) {
      while (bytes[p] === 0xff) p++;
      const marker = bytes[p++];
      if (p + 7 > bytes.length || marker === 0xda || marker === 0xd9) break;
      if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) continue;
      const count = view.getUint16(p);
      if (count < 2 || p + count > bytes.length) break;
      if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
        height = view.getUint16(p + 3);
        width = view.getUint16(p + 5);
        break;
      }
      p += count;
    }
  } else if (ascii(0, "RIFF") && ascii(8, "WEBP") && bytes.length >= 30) {
    format = "webp";
    if (ascii(12, "VP8X")) {
      if ((bytes[20] & 2) !== 0) throw Error("请先将动图导出为单张静态图");
      width = 1 + bytes[24] + (bytes[25] << 8) + (bytes[26] << 16);
      height = 1 + bytes[27] + (bytes[28] << 8) + (bytes[29] << 16);
    } else if (ascii(12, "VP8L") && bytes[20] === 0x2f) {
      const size = view.getUint32(21, true);
      width = 1 + (size & 16383);
      height = 1 + ((size >>> 14) & 16383);
    } else if (ascii(12, "VP8 ") && bytes[23] === 0x9d && bytes[24] === 1 && bytes[25] === 0x2a) {
      width = view.getUint16(26, true) & 16383;
      height = view.getUint16(28, true) & 16383;
    }
  } else throw Error("仅接收静态 PNG、JPEG 或 WebP 图片");
  bounds(width, height);
  return { width, height, format, mime: "image/" + format };
}
