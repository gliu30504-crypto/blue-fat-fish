# 蓝色大肥鱼表情工坊

**[打开工坊](https://gliu30504-crypto.github.io/blue-fat-fish/) · [下载带原画的 Skill](https://gliu30504-crypto.github.io/blue-fat-fish/blue-fat-fish-skill.zip) · [PNG 原图](originals/) · [English](README.en.md)**

大肥鱼是那个偷吃白饭还要理直气壮的蓝发鲸鱼女仆。试着跟她说“就吃了一点点”，然后数数她手上的空碗。

| 就吃了一点点 | 在写了在写了 | 我能解释！ | 你的额度归我了 |
| --- | --- | --- | --- |
| [![鼓着腮帮，一摞空碗](workshop/thumb/bite.webp)](originals/bite.png) | [![睡着了还在敲键盘](workshop/thumb/typing.webp)](originals/typing.png) | [![从屏幕后面探头](workshop/thumb/panic.webp)](originals/panic.png) | [![抱着金币偷跑](workshop/thumb/hoard.webp)](originals/hoard.png) |

## 想让她做一个新动作

把 [blue-fat-fish](.agents/skills/blue-fat-fish/) 文件夹装进支持 Agent Skills 和参考图生图的客户端。仓库里已带上这份 Skill。单独下载时解压后保留 `assets` 文件夹，里面有 7 张参考原画。在支持图像生成的对话里试试这句话。

> 用 $blue-fat-fish 画一张「我没摸鱼」。她一本正经地盯着电脑，手却偷偷伸进鱼缸，戳得小鲸鱼翻了个白眼。

没有装 Skill 也可以在[画新动作](https://gliu30504-crypto.github.io/blue-fat-fish/#draw)选三张原画，写动作和台词，保存参考单。把这**一张图**发给 ChatGPT，告诉它“照单画一张”。参考图里的旧字无需复用。新图在对话里生成，工坊不会代你发送或扣费。

| 角色和比例 | 发色和眼睛 | 表演和道具 |
| --- | --- | --- |
| [![就吃白饭](workshop/thumb/just_eat_rice.webp)](originals/just_eat_rice.png) | [![我要吃更多token](workshop/thumb/more_tokens_please.webp)](originals/more_tokens_please.png) | [![终于上当了](workshop/thumb/glm_price_trick.webp)](originals/glm_price_trick.png) |

## 只想改台词

打开[做表情](https://gliu30504-crypto.github.io/blue-fat-fish/#make)，点一个动作，输入台词。可以手动换行，或清空台词保留无字版。调整字形、字号、弧度和位置后，在 96 像素聊天预览里检查，再下载透明 PNG。支持 240、512、1024 和 1254 像素。

- 10 个可改字动作，4 种排字样式。自己导入的底图也能配字。
- [表情库](https://gliu30504-crypto.github.io/blue-fat-fish/#gallery)包含 23 张系列原作和 1 张新作。按台词、心情或关键词搜索。收藏仅保存在当前浏览器中。
- [原图目录](originals/)另外收录了三张这次新画的无字图。网页采用轻量 WebP，点原图链接可以下载完整 PNG。少数原作自带背景。
- 本地配字不需要 API 密钥。绘制新动作需要能读取参考图的图像模型，使用额度由所选工具决定。

## 在本地运行

使用 Node.js 22.18 或更新版本。新版工坊使用浏览器原生模块，运行以下命令即可，无须安装依赖。

```sh
npm run test:workshop
npm run build
npm run preview
```

打开 [本地工坊](http://127.0.0.1:4173/)。公开站点使用 `dist/workshop/`。渲染与排字见 [paint.js](workshop/paint.js)，网页交互见 [studio.js](workshop/studio.js)。[素材清单](workshop/approved.json)逐一核对原图、网页图、缩略图与 Skill 参考图。增加素材前先核实来源、公开范围和图片元数据。

[旧版单文件工具](studio.html)保留练习、批量导入和工程归档功能。维护旧版或运行[命令行工具](docs/cli.md)前先执行 `npm ci --ignore-scripts`。使用 `npm run build:legacy` 和 `npm run preview:legacy` 复现旧版。早期 Release 仅供历史版本使用。

## 使用范围

代码和说明按 [MIT](LICENSE) 提供。角色插画供个人聊天及同角色表情创作使用。代码许可不覆盖角色、插画或字体。两款内置字体各自遵循 [SIL OFL 1.1](workshop/fonts/README.md)。
