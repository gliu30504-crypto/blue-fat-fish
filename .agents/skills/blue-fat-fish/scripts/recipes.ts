/** Direct the beat, not just the expression. All text here is safe to ship. */
export const recipes = {
  salute: {
    name: "收到",
    line: "收到啦！",
    category: "日常",
    style: "ocean",
    cue: "刚接下任务，想让对方放心",
    face: "眉峰抬起，一只眼弯成倒 V，另一只眼里有十字高光，嘴巴笑成小三角",
    pose: "身体前倾，一只手掌并拢在太阳穴旁敬礼，另一只握小拳放在胸前，发尾往身后扬",
    beat: "腰部以上近景，手掌轮廓和眉毛分开，两颗暖黄四角星点出抬手的力道",
    keywords: ["收到", "好嘞", "明白", "遵命", "没问题", "roger", "ok"],
  },
  cheer: {
    name: "狂喜",
    line: "好耶！",
    category: "开心",
    style: "sun",
    cue: "期待了很久的事终于成了，刚从地上蹦起来",
    face: "眼睛笑成两道粗弯月，眉毛飞起，嘴巴张成大大的豆形，露出一点小虎牙",
    pose: "双臂举成 V，两脚蹬向不同方向，发卷和裙摆因惯性慢半拍，整个人呈跳起的斜线",
    beat: "全身景，脚底留空气，头顶三小片彩纸，开心到画面都跟着跳了一下",
    keywords: ["好耶", "耶", "棒", "开心", "哈哈", "赢", "芜湖", "狂喜", "yay", "happy"],
  },
  hug: {
    name: "贴贴",
    line: "抱一个",
    category: "贴贴",
    style: "berry",
    cue: "隔着屏幕也想抱住对方，已经往镜头这里扑了",
    face: "眉尾松下，双眼闪着温暖湿润的大高光，脸颊红到鼻尖，嘴角上扬",
    pose: "两只张开的圆手朝观众伸来，近大远小，身体往前扑，头歪在一边",
    beat: "正面近景，让两手围出抱人的空间，两颗大小不一的粉心靠近脸侧",
    keywords: ["抱", "贴", "爱", "啵", "亲", "想你", "么么", "喜欢", "hug", "love"],
  },
  sulk: {
    name: "委屈",
    line: "不想上班",
    category: "委屈",
    style: "ocean",
    cue: "心里一点都不乐意，嘴上又不肯说",
    face: "眉心提起，厚上眼皮半垂，下眼睑各噙一粒泪珠，视线偷偷往上抬，嘴抿成短波浪",
    pose: "缩成一团坐着，两只手箍着浅蓝圆鱼抱枕，脸埋进抱枕上缘，脚尖相碰",
    beat: "正面全身，圆圆的紧凑轮廓，脸旁两滴小水珠，抱枕的呆眼回望她",
    keywords: ["上班", "早八", "委屈", "呜呜", "难受", "伤心", "哭", "难过", "sad"],
  },
  peek: {
    name: "探头",
    line: "在吗？",
    category: "日常",
    style: "ocean",
    cue: "打了半天字，终于小心翼翼冒头",
    face: "双眼圆睁，瞳孔望向斜上方，一边眉毛略高，嘴巴是好奇的小圆点",
    pose: "双手一高一低扒住画面右侧竖直窄门边，只探出大半颗脑袋和一截飘出的长发",
    beat: "头部特写，左侧轮廓留给好奇的小气泡，门边也是一个有尽头的贴纸道具",
    keywords: ["在吗", "探头", "偷看", "路过", "早", "来啦", "hi", "hello"],
  },
  shock: {
    name: "震惊",
    line: "啊？！",
    category: "问号",
    style: "coral",
    cue: "刚听到一个完全意料之外的消息，一瞬间石化",
    face: "白眼底中两粒缩小的蓝瞳，眉毛冲起，嘴巴竖着张大，下巴差点掉下来",
    pose: "两只小手拍在脸颊两边，脸被轻轻挤扁，发梢和呆毛都炸开",
    beat: "正面超近景，在头侧安排一小块明黄爆炸形，减少其他装饰",
    keywords: ["啊", "什么", "问号", "哈？", "震惊", "离谱", "真的假的", "what", "wow"],
  },
  rage: {
    name: "气鼓鼓",
    line: "哼！",
    category: "生气",
    style: "coral",
    cue: "明明很在乎，还在努力装作很凶",
    face: "眉毛压成倒八字，眼睛用力斜睨，腮帮子像河豚鼓起，嘴唇紧抿",
    pose: "双臂抱在胸前，脸甩向一侧，身体还冲着观众，鱼鳍竖起，头发随转身甩过去",
    beat: "半身，头顶一小团喷开的白蒸汽和一枚红色怒筋，暖色只放在情绪点上",
    keywords: ["气", "哼", "怒", "不理", "不听", "凶", "坏", "讨厌", "angry"],
  },
  sleep: {
    name: "困了",
    line: "再睡五分钟",
    category: "摸鱼",
    style: "plum",
    cue: "闹钟又响了，整个人正努力往枕头里融化",
    face: "闭眼的睫毛松松地下弯，脸颊在枕面摊开，嘴角冒一个小鼻涕泡",
    pose: "趴在浅蓝鱼形软枕上睡觉，一只手从枕边无力垂下，头发像水一样铺在两边",
    beat: "接近枕头高度的横向近景，孤零零一颗弯月或小星星，舒缓、克制",
    keywords: ["睡", "晚安", "困", "早安", "困困", "起床", "安安", "梦", "zzz", "night"],
  },
  flat: {
    name: "没电",
    line: "累扁了",
    category: "摸鱼",
    style: "plum",
    cue: "能量耗尽，身体比心情先瘫成了饼",
    face: "两只失去高光的半睁眼看向虚空，下巴搭在地上，嘴巴吐出一小团叹气",
    pose: "正面整个人趴平，两只手向前瘫开，头发摊成一大片，两只小鞋从头后露出",
    beat: "低机位扁宽轮廓，头上一只红色见底的小电池，脸和身体一起往下坠",
    keywords: ["累", "没电", "躺", "寄了", "下线", "摆烂", "瘫", "累了", "tired"],
  },
  rush: {
    name: "开溜",
    line: "我先溜了",
    category: "摸鱼",
    style: "ocean",
    cue: "刚听到散会，下一秒人已经在门口",
    face: "回头眨眼，眉梢飞起，嘴角藏不住笑，带一点做了坏事的得意",
    pose: "身体向右斜冲，短腿迈开大步，头回望观众，左手拎一只棕色行李箱，发尾朝左甩",
    beat: "全身动势沿左下至右上，脚底一小团烟尘，行李箱落在身体之后",
    keywords: ["溜", "走", "下班", "撤", "跑", "拜", "回家", "出发", "bye"],
  },
  help: {
    name: "慌张",
    line: "救命呀",
    category: "委屈",
    style: "coral",
    cue: "事情闹大了，正在努力保持镇定但手已经出卖了她",
    face: "眉心高高拱起，眼里转着两圈小漩涡，嘴巴张成颤抖的波浪形",
    pose: "两只手在脸侧向外乱挥，肩膀耸起，呆毛弹直，身体朝后仰",
    beat: "上半身占满主体，两侧大小汗珠沿挥手方向飞出，保留清楚的手势剪影",
    keywords: ["救", "慌", "怎么办", "完了", "崩溃", "急", "不要", "help", "panic"],
  },
  thanks: {
    name: "感谢",
    line: "谢谢投喂",
    category: "贴贴",
    style: "berry",
    cue: "好意收到了，忍不住双手捧着举给对方看",
    face: "眉眼弯起，蓝眼睛里是星星，脸颊粉扑扑，笑嘴小小地张着",
    pose: "双手珍重地捧一条金黄色鲷鱼烧举到脸颊旁，身体微微前倾致意",
    beat: "三分之二身，香气向上飘成小心形，暖色食物和蓝发形成干净的对比",
    keywords: ["谢", "投喂", "饿", "吃", "辛苦", "爱你", "thanks", "food"],
  },
  deadpan: {
    name: "无语",
    line: "你说得对",
    category: "问号",
    style: "ink",
    cue: "短暂思考后决定不再争辩，礼貌中透一点敷衍",
    face: "上眼皮压成两条平行直线，瞳孔看向侧边，眉毛一高一低，嘴是极短横线",
    pose: "脑袋歪一点，一手托腮，另一只手竖起一根短胖拇指，手肘向外",
    beat: "直立上半身正面近景，镜头在胸口截止，画面中不出现鞋和腿。拇指和脸错开，背景不加符号，靠眼神和拇指反差讲笑点",
    keywords: ["对", "行吧", "无语", "呵", "嗯", "敷衍", "好的呢", "已读", "sure"],
  },
  focus: {
    name: "赶工",
    line: "在写了",
    category: "日常",
    style: "ocean",
    cue: "消息突然弹出，前一秒还在发呆，现在开始假装忙碌",
    face: "认真皱眉，目光心虚地瞟向旁边，嘴唇抿住，一滴汗挂在鬓角",
    pose: "飞快敲小巧的浅色笔记本电脑，两只手落在键盘上，身体紧绷，头发向前倾",
    beat: "略俯视半身构图，电脑没有文字和品牌，键盘上方两小道动作线",
    keywords: ["写", "忙", "改", "加班", "工作", "作业", "学习", "赶稿", "coding"],
  },
  smug: {
    name: "坏笑",
    line: "拿捏了",
    category: "开心",
    style: "sun",
    cue: "早就知道会是这个结果，得意又不想太明显",
    face: "一边眉毛挑得高高的，半眯眼睛斜看观众，露出单侧小虎牙",
    pose: "一只手轻掩得意的嘴角，另一只手叉腰，下巴抬起一点，鱼鳍和发尾上翘",
    beat: "侧倾半身，两枚窄小金星落在翘起的眉旁，保留嘴角的弧线",
    keywords: ["拿捏", "嘿嘿", "机智", "懂", "厉害", "看我", "偷笑", "smug"],
  },
  comfort: {
    name: "安慰",
    line: "摸摸头",
    category: "贴贴",
    style: "berry",
    cue: "看到对方有点低落，轻轻摸摸头陪一会儿",
    face: "眉头略抬，眼神柔软，眼睛弯成温柔的弧线，嘴角轻轻上扬",
    pose: "左手抱着一条委屈的小鱼，右手掌心向下在小鱼头上轻拍，头向小鱼靠过去",
    beat: "中近景，视线落在小鱼身上，手掌和鱼头之间一短弧线表达轻拍",
    keywords: ["摸摸", "安慰", "不哭", "没事", "加油", "乖", "陪", "comfort"],
  },
} as const;

export type Mood = keyof typeof recipes;
export const moods = Object.keys(recipes) as Mood[];

export function isMood(value: unknown): value is Mood {
  return typeof value === "string" && Object.hasOwn(recipes, value);
}

/** Longer, more specific clues win. No match means the user should see the fallback. */
export function suggestMood(input: string): Mood | undefined {
  const text = input.trim().normalize("NFKC").toLowerCase();
  let best: Mood | undefined;
  let score = 0;
  for (const id of moods) {
    const entry = recipes[id];
    for (const keyword of [entry.line, ...entry.keywords]) {
      const phrase = keyword.normalize("NFKC").toLowerCase();
      if (
        /^[a-z]+$/.test(phrase) ? !new RegExp("\\b" + phrase + "\\b").test(text) : !text.includes(phrase)
      )
        continue;
      const weight = keyword.length + (entry.line === keyword ? 10 : 0);
      if (weight > score) {
        score = weight;
        best = id;
      }
    }
  }
  return best;
}

/** The typesetting choices used for the proof series. Keep expressive punctuation
 * large, leave running feet and laptops unobstructed, and let deadpan lines sit still. */
const directions = {
  salute: {},
  rush: { layout: "top", lettering: "arch", font: "play", typeScale: 102 },
  sulk: { font: "play" },
  shock: { typeScale: 119 },
  flat: { font: "play", typeScale: 104 },
  hug: { lettering: "arch" },
  rage: { typeScale: 121, font: "play" },
  sleep: { font: "play" },
  peek: { typeScale: 110 },
  cheer: { font: "play", typeScale: 114 },
  thanks: { font: "play" },
  focus: { layout: "top", lettering: "arch" },
  smug: { font: "play" },
  deadpan: { lettering: "straight", font: "play" },
  help: { typeScale: 109 },
  comfort: { font: "play", typeScale: 107 },
} as const satisfies Record<Mood, object>;
export function typography(mood: Mood) {
  return {
    style: recipes[mood].style,
    layout: "bottom" as const,
    font: "round" as const,
    lettering: "bounce" as const,
    typeScale: 100,
    ...directions[mood],
  };
}
