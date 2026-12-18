import { coverage } from "./font-data.ts";
import { splitText } from "./plan.ts";
const map = atob(coverage);

export function missingGlyphs(caption: string) {
  const unsupported = splitText(caption).filter(
    (g) =>
      !/^\s+$/u.test(g) &&
      Array.from(g).some((s) => {
        const n = s.codePointAt(0)!;
        return n >= 65536 || !(map.charCodeAt(n >> 3) & (1 << (n & 7)));
      }),
  );
  return [...new Set(unsupported)];
}
export function glyphWarning(caption: string) {
  const missing = missingGlyphs(caption);
  return missing.length
    ? "随包字体缺少「" + missing.slice(0, 4).join("、") + "」，请检查是否显示为方框"
    : "";
}
