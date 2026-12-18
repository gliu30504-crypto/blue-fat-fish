# 蓝色大肥鱼表情工房

**把「收到」「在写了」「就一口」变成能发进聊天框的中文表情。**

[**在线做表情**](https://gliu30504-crypto.github.io/blue-fat-fish/)　·　[下载工具包](https://github.com/gliu30504-crypto/blue-fat-fish/releases/latest/download/blue-fat-fish-share.zip)　·　[下载 Agent Skill](https://github.com/gliu30504-crypto/blue-fat-fish/releases/latest/download/blue-fat-fish-skill.zip)　·　[English](README.en.md)

手机和电脑都能用。图片和台词留在浏览器里，排字和导出不需要账号或密钥。想让 AI 画新动作时，由你选择绘图工具。

[![质量检查](https://github.com/gliu30504-crypto/blue-fat-fish/actions/workflows/quality.yml/badge.svg)](https://github.com/gliu30504-crypto/blue-fat-fish/actions/workflows/quality.yml)　[所有下载](https://github.com/gliu30504-crypto/blue-fat-fish/releases/latest) · [创作示例](docs/creation.md) · [素材整理](docs/artwork.md) · [使用指南](https://gliu30504-crypto.github.io/blue-fat-fish/#guide)

![工房界面，展示本地导入、AI 创作和四种排字练习](docs/preview.png)

## 第一次用，先做一张

1. 打开[在线工房](https://gliu30504-crypto.github.io/blue-fat-fish/)，或者保存[单文件离线版](https://github.com/gliu30504-crypto/blue-fat-fish/releases/latest/download/blue-fat-fish.html)后用现代浏览器打开。仓库里也有同一份 [studio.html](studio.html)。
2. 选一张练习图，或者点「导入图片」选自己的透明底图。在「改台词」里输入一句话，例如「马上就来！」。回车可以分两行。
3. 点「聊天大小」和「对照检查」，在浅色、深色背景上核对文字。下载 240、512 或 1024 像素的 PNG。
4. 下次还想改，点「资源下载 → 保存我的工程」。把 ZIP 拖回表情库，底图和排字会一起恢复。

**手头没有角色图也可以试。** 点首页的「用这 4 张体验表情库」就能试搜索、收藏、打包。点[下载练习包](https://github.com/gliu30504-crypto/blue-fat-fish/releases/latest/download/blue-fat-fish-practice.zip)可以得到 4 张小鱼成品、无字 PNG、SVG 源文件和可导回的排字工程。在「AI 创作」里点「用工房小鱼试一次」，就能用两张小鱼参考图做出「马上就到！」的创作单。

蓝色大肥鱼的角色指南描述的是蓝发小鱼女仆。工具版的自绘小鱼图标只用于练习，角色画稿另行核对许可，不附未确认的原作、试作或私人文件。

![同一张无字图可以换台词、字形、颜色、位置、弧度和尺寸](docs/editor.png)

## 想让鱼做个新动作

试试把[「摸鱼中」](https://gliu30504-crypto.github.io/blue-fat-fish/#ai/@fishbreak)画成真的在摸鱼。手指戳出一个浅窝，小鱼翻个白眼，隔着屏幕也看得出她在偷懒。

1. 在「AI 创作」选择一至三张参考图。第一张管角色，第二张管画风，第三张管情绪幅度。自带其他角色时勾选相应选项。
2. 展开「试用场景示例」，选「摸鱼中」，改写动作或台词。下载创作包。
3. 解压后，将编号参考图按顺序附给你选择的绘图工具，只粘贴 `prompt.txt`。先画透明、无字的单张贴纸。
4. 回到工房点「导入并排字」，台词与排版预设会跟过来。遮住字再看一遍，核对眼神、手势和道具。错字可以单改，人物无需重画。

工房内有 16 种情绪与动作、4 份可改写场景、2 套内置中文字体、6 种配色和 3 种排法。浏览器端只在本地处理文件。实际绘画由你选择的图像模型完成，上传前请核实参考图权限及服务费用。

## 给 Agent

本仓库已包含 [`.agents/skills/blue-fat-fish`](.agents/skills/blue-fat-fish)。支持 Agent Skills 的客户端可直接读取，也可以把整个文件夹放进 `~/.agents/skills/` 并新开会话。[独立 Skill 包](https://github.com/gliu30504-crypto/blue-fat-fish/releases/latest/download/blue-fat-fish-skill.zip)多带一个离线工房和可选命令行工具。[安装与验收](docs/agents.md)

> 用 $blue-fat-fish 把我附的角色画成「在写了」。手指飞快敲键盘，眼睛心虚地往旁边瞟。保留无字版，单独排中文，给我透明 PNG 和深浅底校样。

用 Node.js 22.18+，不装依赖也能试创作单。

```sh
node .agents/skills/blue-fat-fish/scripts/plan.mjs --idea fishbreak
```

有了角色参考和 AI 返回的无字底图，一条命令完成排字、校样和技术检查。

```sh
npm ci --ignore-scripts
npm run -s fish -- create --ref reference.png --in drawing.png --idea fishbreak --out local/my-first-fish
```

打开 `local/my-first-fish/sticker.png` 和 `proof.png`。校样含参考图，请留在获准范围内。更多例子见 [命令行与可选绘图 API](docs/cli.md)。

## 整理素材库

- 多选或拖入 PNG、JPEG、WebP 或普通 ZIP。表情库支持搜索、分类、收藏、逐张预览和筛选打包。导入后点卡片里的「整理名称与分类」，可区分原表情、可改字底图、示例与参考。
- 改过的台词保存在当前页面内。下载「我的排字成品」可打包改动，「下载整套」保留随包的默认排字。
- 大批量归档、重复文件处理、素材许可与公开构建见 [素材手册](docs/artwork.md)。请另外保留原始文件。

## 本地开发与质量检查

```sh
npm ci --ignore-scripts
npm run build
npm run preview
```

浏览器访问 `http://127.0.0.1:4173`。`npm run release` 生成静态站点、单文件工房、Skill ZIP 和 SHA-256 清单，全程只写本地。首次运行浏览器测试前执行 `npx playwright install chromium`，之后运行 `npm run check`。

[架构与测试方法](docs/quality.md) · [贡献指南](CONTRIBUTING.md) · [隐私与安全](SECURITY.md)

## 许可

代码、说明与工房自绘图标使用 [MIT](LICENSE)。两款字体遵循 [SIL OFL 1.1](vendor/README.md)，随包保留许可。角色设定背后的形象权利、导入素材及生成作品按各自权利与服务条款处理。请勿把代码许可当成角色或图库授权。
