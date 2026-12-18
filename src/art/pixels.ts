export type Raster = { width: number; height: number; data: Uint8ClampedArray };
export type Area = { x: number; y: number; width: number; height: number };
type RGB = [number, number, number];

const ratio = (n: number) => Math.round(n * 10000) / 10000;
const primaryAlpha = 96;

/** Only measure observable properties. Never infer artistic quality from a pixel score. */
export function inspectPixels({ width, height, data }: Raster) {
  let left = width,
    top = height,
    right = -1,
    bottom = -1;
  let ink = 0,
    clear = 0,
    mist = 0,
    touch = 0,
    blue = 0,
    solid = 0;
  const palette = new Map<number, { sum: RGB; count: number }>();
  for (let y = 0, i = 0; y < height; y++) {
    for (let x = 0; x < width; x++, i += 4) {
      const a = data[i + 3];
      if (a < 8) {
        clear++;
        continue;
      }
      if (a < primaryAlpha) {
        mist++;
        continue;
      }
      ink++;
      left = Math.min(left, x);
      top = Math.min(top, y);
      right = Math.max(right, x);
      bottom = Math.max(bottom, y);
      if (!x || !y || x === width - 1 || y === height - 1) touch++;
      if (a < 208) continue;
      solid++;
      const r = data[i],
        g = data[i + 1],
        b = data[i + 2];
      if (b - r > 34 && b > g && g >= r - 32) blue++;
      // Coarse buckets make a stable visual swatch independent of PNG compression.
      if ((i & 12) !== 0 || Math.max(r, g, b) - Math.min(r, g, b) < 18) continue;
      const k = ((r >> 5) << 6) + ((g >> 5) << 3) + (b >> 5);
      let cell = palette.get(k);
      if (!cell) {
        cell = { sum: [0, 0, 0], count: 0 };
        palette.set(k, cell);
      }
      cell.sum[0] += r;
      cell.sum[1] += g;
      cell.sum[2] += b;
      cell.count++;
    }
  }
  const n = width * height;
  const box: Area | null = ink
    ? { x: left, y: top, width: right - left + 1, height: bottom - top + 1 }
    : null;
  const margin = box ? Math.min(left, top, width - right - 1, height - bottom - 1) : 0;
  const colors = [...palette.values()]
    .sort((a, b) => b.count - a.count)
    .slice(0, 6)
    .map(
      ({ sum, count }) =>
        "#" +
        sum
          .map((v) =>
            Math.round(v / count)
              .toString(16)
              .padStart(2, "0"),
          )
          .join(""),
    );
  return {
    width,
    height,
    box,
    margin,
    edgePixels: touch,
    coverage: ratio(ink / n),
    clear: ratio(clear / n),
    lowAlpha: ratio(mist / n),
    blueShare: ratio(blue / Math.max(1, solid)),
    colors,
  };
}
export type Report = ReturnType<typeof inspectPixels>;

export function diagnose(r: Report, stage: "drawing" | "sticker" = "drawing") {
  const errors: string[] = [],
    notes: string[] = [];
  if (!r.box || r.coverage < 0.005) errors.push("没有可见主体");
  if (r.clear < 0.01) notes.push("几乎没有透明像素，检查是否有底色或假棋盘");
  if (r.edgePixels) notes.push("有内容贴边，请放大检查发梢、字和模切边");
  if (Math.min(r.width, r.height) < 512 && stage === "drawing")
    notes.push("源图短边小于 512 px，放大会模糊");
  if (r.lowAlpha > 0.035) notes.push("低透明度像素较多，请对照深色底检查残影");
  if (stage === "sticker") {
    if (r.width !== r.height) errors.push("画布不是正方形");
    if (r.clear < 0.02) errors.push("缺少透明留白");
    if (r.margin < r.width * 0.018) errors.push("安全边距不足 1.8%");
    if (r.coverage < 0.13) notes.push("主体可能偏小，请在聊天尺寸复核");
  }
  return { errors, notes, passed: !errors.length };
}

/**
 * Remove only isolated flecks and weak dust outside the retained islands.
 * A non-recursive component walk bounds memory. Work on an export copy only.
 */
export function cleanFringe(raster: Raster): number {
  const { width: w, height: h, data } = raster;
  const n = w * h,
    state = new Uint8Array(n),
    queue = new Int32Array(n);
  // 0 unvisited, 1 visited, 2 material. Retain a generous halo for antialiasing.
  const minArea = Math.max(3, Math.round(n * 0.00011));
  for (let p = 0; p < n; p++) {
    if (state[p] || data[4 * p + 3] < 128) continue;
    let head = 0,
      tail = 0,
      opaque = 0;
    queue[tail++] = p;
    state[p] = 1;
    while (head < tail) {
      const q = queue[head++],
        x = q % w,
        y = Math.floor(q / w);
      if (data[4 * q + 3] >= 212) opaque++;
      for (let a = Math.max(0, y - 1); a <= Math.min(h - 1, y + 1); a++) {
        for (let b = Math.max(0, x - 1); b <= Math.min(w - 1, x + 1); b++) {
          const k = a * w + b;
          if (!state[k] && data[k * 4 + 3] >= 128) {
            state[k] = 1;
            queue[tail++] = k;
          }
        }
      }
    }
    if (tail >= minArea && (opaque >= minArea / 3 || tail >= minArea * 10))
      for (let i = 0; i < tail; i++) state[queue[i]] = 2;
  }
  if (state.indexOf(2) < 0) return 0;
  let count = 0;
  for (let p = 0; p < n; p++) {
    if (state[p] === 2 || !data[4 * p + 3]) continue;
    const x = p % w,
      y = Math.floor(p / w);
    let near = false;
    for (let a = Math.max(0, y - 2); !near && a <= Math.min(h - 1, y + 2); a++)
      for (let b = Math.max(0, x - 2); b <= Math.min(w - 1, x + 2); b++)
        if (state[a * w + b] === 2) {
          near = true;
          break;
        }
    if (!near) {
      data.fill(0, 4 * p, 4 * p + 4);
      count++;
    }
  }
  return count;
}
