import type { Mood } from "./recipes.ts";

/** Four open-ended scene tests. A role describes a compatible pose for a reference,
 * never permission to upload it. The user's chosen files take precedence. */
export const ideas = {
  cake: {
    mood: "shock",
    line: "就一口",
    scene:
      "正打算偷吃草莓蛋糕，忽然发现有人在看。半身大头近景，眼珠僵住看向画面右侧，嘴角已经沾了一点白奶油。画面左边小手拿着短叉子，叉子上小小一口蛋糕悬在嘴边，另一只手托着盘里的一角粉红草莓蛋糕。蛋糕不要挡脸，脸才是笑点。",
    roles: ["salute", "sulk"],
  },
  pan: {
    mood: "rage",
    line: "这锅我不背",
    scene:
      "她扭头撅嘴，胳膊伸直，两只小手掌同时把一口想扣给她的黑色平底锅用力推回画面左侧，锅底朝外、短柄斜指左上。大头半身特写，动作停在锅刚弹离手心的一刻，两小道动感线。平底锅比半张脸小，锅和双手不挡脸。",
    roles: ["salute", "rush"],
  },
  fishbreak: {
    mood: "smug",
    line: "摸鱼中",
    scene:
      "偷偷摸鱼被抓了，还若无其事地继续摸。半身近景，怀里是一尾胖嘟嘟淡蓝小鱼，她一只胳膊托住小鱼，另一只手用食指在鱼的圆脑袋上轻轻戳出一个浅窝，几滴俏皮小水珠从鱼头弹出。主角坏笑看向观众，小鱼翻白眼，手与鱼头接触位置清楚。",
    roles: ["sulk", "salute"],
  },
  zoom: {
    mood: "rush",
    line: "火速赶来",
    scene:
      "全身大动作。她跨坐在一条飞奔的胖乎乎粉蓝色小飞鱼背上，从左下角向右上角斜冲，双腿分别垂在鱼身两侧。一只手扶稳鱼背，另一只手向前握拳，呆毛逆风向后。脸最大，鱼小一点、眼神呆萌，尾巴甩出两小滴浪花。姿态像骑鱼冲浪。",
    roles: ["rush", "sulk"],
  },
} as const satisfies Record<string, { mood: Mood; line: string; scene: string; roles: readonly Mood[] }>;
export type Idea = keyof typeof ideas;
export function isIdea(value: unknown): value is Idea {
  return typeof value === "string" && Object.hasOwn(ideas, value);
}
export function ideaById(value?: string) {
  if (value === undefined) return;
  if (!isIdea(value)) throw Error("未知示例，请选择 " + Object.keys(ideas).join(" / "));
  return ideas[value];
}
