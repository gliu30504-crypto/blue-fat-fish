import { recipes, typography, isMood, type Mood } from "./recipes.ts";

export type Portrait = "blue" | "custom";
export type MoodRequest = {
  mood: Mood;
  caption?: string;
  scene?: string;
  portrait?: Portrait;
  references?: number;
};
export type Plan = ReturnType<typeof artPlan>;

export const identity =
  "深靛蓝、蓬松的大块刘海，成组的蓝紫短高光；两边波浪状蓝色长发，卷梢渐变到清透水蓝；单根月牙形上翘呆毛，白色荷叶边女仆发箍，一对深蓝带紫色鳍膜的小鱼鳍耳。奶油色圆脸，鼻子几乎省略，海蓝瞳孔、厚睫毛、粉红脸颊带细排线。黑白泡泡袖女仆小裙、白围裙和黑色小蝴蝶结。";
export const paint =
  "小于二头身的 Q 版比例，头大身小、轮廓团实。深蓝紫色粗细自然变化的外线，细而克制的内线；大块分层的蓝紫赛璐璐阴影，边缘少量柔光，发卷和眼睛的反光简洁透亮。保留手绘感，不做三维玩偶、写实材质或平面图标。";

const segments = new Intl.Segmenter("zh", { granularity: "grapheme" });
export function splitText(s: string) {
  return Array.from(segments.segment(s), (p) => p.segment);
}

/** Keep an explicit line break. Reject overflow instead of silently cutting the joke. */
export function cleanCaption(value: string) {
  if (typeof value !== "string" || value.length > 400) throw Error("请输入不超过 18 个字的台词");
  const text = value.normalize("NFC").replace(/\r\n?/g, "\n").trim();
  if (/[\x00-\x09\x0b-\x1f\x7f\u202a-\u202e\u2066-\u2069\u2028\u2029]/u.test(text))
    throw Error("台词含有控制字符，请换用普通文字");
  const rows = text.split("\n").map((row) => row.trim());
  if (rows.length > 2) throw Error("台词最多两行");
  const lengths = rows.map((row) => splitText(row).length);
  if (lengths.reduce((a, b) => a + b) > 18) throw Error("台词最多 18 个字，建议使用 2 到 7 个字");
  if (rows.length === 2 && lengths.some((n) => n > 10)) throw Error("手动分行时，每行最多 10 个字");
  return rows.join("\n");
}

export function artPlan({ mood, caption, scene = "", portrait = "blue", references = 1 }: MoodRequest) {
  if (!Number.isInteger(references) || references < 1 || references > 3)
    throw Error("请选择 1 至 3 张参考图，最清晰的一张放在第一位");
  if (typeof scene !== "string" || scene.length > 500) throw Error("画面描述请控制在 500 个字符以内");
  if (!isMood(mood)) throw Error("表情无效");
  if (portrait !== "blue" && portrait !== "custom") throw Error("角色设定无效");
  if (/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f\u202a-\u202e\u2066-\u2069]/u.test(scene))
    throw Error("画面描述含有控制字符");
  const r = recipes[mood];
  const line = cleanCaption(caption ?? r.line);
  const direction = scene.trim().replace(/\s+/g, " ");
  const brief = [
    "请按所附参考图绘制同一套聊天表情里的下一张独立高清贴纸。只画一张，正方形，透明背景，无字。先看角色再画动作。",
    "图 1 是人物设定，以它为准核对头身、发型、脸型、左右配饰、服装和颜色。" +
      (references >= 2 ? "图 2 只参考笔触、明暗层次和着色。" : "") +
      (references >= 3 ? "图 3 只参考表情强度和留白。" : "") +
      "忽略参考图中的所有文字、说明、道具和背景，不沿用旧表情与姿势。不要拼图。",
    ...(portrait === "blue"
      ? ["形象核对（仅在符合图 1 时使用）｜" + identity, "画风｜" + paint]
      : [
          "请保持图 1 的物种、比例、关键标志、固有色、眼睛造型和服饰。不要套用其他角色的发色、衣服或道具。保留参考的笔触、线宽层次和光影方式。后文的服饰和身体部位只在主参考图本身具备时才画，按原角色的身体结构表达动作。",
        ]),
    "情绪瞬间｜" + r.cue + "。",
    ...(direction
      ? [
          "新场景｜" +
            JSON.stringify(direction) +
            "。由此决定动作与道具，避免同时加入别的情节。下方只借用相容的神情、重心和构图建议。",
        ]
      : []),
    "眉眼和嘴｜" + r.face + "。",
    ...(direction ? [] : ["身体动作｜" + r.pose + "。"]),
    direction
      ? "构图｜由新场景选择最有表现力的一个动作与视角。手势和眼神方向要一致，脸部最醒目，删掉与情绪无关的装饰。"
      : "构图与点睛｜" + r.beat + "。",
    "保持角色轮廓清楚、四肢数目正确，头发、呆毛、手和道具全部画全。主体外沿一圈平滑实心白色模切边。四周各留约 8% 透明边，人物居中。无需为文字挤压人物。",
    "输出一张真正带 alpha 通道的 PNG。不要画文字、字母、标点、气泡框、假透明棋盘格、水印、商标或背景板。",
  ].join("\n");
  return {
    version: 1,
    mood,
    caption: line,
    scene: direction,
    portrait,
    references,
    ...typography(mood),
    prompt: brief,
    review: [
      "先并排看图 1，逐项比轮廓、脸、发色、标志物和服装，修正最先看错的地方。",
      "遮住台词，缩到 96 px。只看眉眼、嘴和手势，确认能读出「" + r.name + "」。",
      "在浅底和深底检查白边、透明孔洞、断发、手指、多余物件和伪文字。",
      "最后由排字工具逐字加入台词，再按 96 px / 512 px 复核。",
    ],
  };
}

/** Prompt and caption must remain separate even when the instructions are copied as text. */
export function readmeForPlan(plan: Plan) {
  return [
    "蓝色大肥鱼 · 创作单",
    "",
    "1. 把随附的 " +
      plan.references +
      " 张参考图按序交给支持参考图的绘图工具，只粘贴 prompt.txt 的内容。",
    "2. 一次生成一张无字底图。需要复画时保留原始参考，明确只改一个问题。",
    "3. 打开工房的「改台词」，导入返回的 PNG，输入下面的台词。空白表示不排字。",
    "",
    plan.caption,
    "",
    "排字建议 · " +
      (plan.layout === "top" ? "上方" : "下方") +
      "，" +
      (plan.font === "play" ? "快乐体" : "圆体") +
      "，" +
      { straight: "齐排", arch: "微弧", bounce: "跳字" }[plan.lettering] +
      "，字号 " +
      plan.typeScale +
      "%。",
    "",
    ...plan.review.map((s) => "□ " + s),
    "",
    "素材的下载不等同于再分发许可。只将有权使用的图交给你选择的服务。",
    "",
  ].join("\n");
}
