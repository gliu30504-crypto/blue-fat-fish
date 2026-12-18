# 架构、验收与发布

[回到工房](../README.md) · [素材授权](artwork.md) · [贡献](../CONTRIBUTING.md)

## 处理路径

```text
参考与动作 → 创作单 → 用户选择的绘图工具 → 无字图
                                              ↓
本地素材包 → 清单核对 → 解码与透明度预检 → 中文排字 → PNG
                                              ↓
                           原参考 + 无字图 + 成品 + 96 px 校样
```

| 模块 | 负责什么 |
| --- | --- |
| `.agents/skills/blue-fat-fish/scripts` | 动作、场景、台词与参考顺序。浏览器和 CLI 复用同一套逻辑。 |
| `src/art` | 字形度量、换行、绘制、图像头检查、清单验证与校样。 |
| `src/studio` | 无框架静态工房。Canvas 在设备上合成，浏览器自身的 Deflate 流负责受限解压。 |
| `src/cli` | 基于 @napi-rs/canvas 的本地图像处理。按需使用的网络模块单独放在 `api.ts`。 |
| `scripts` | 分离公开与审阅构建、生成 Skill 和校样、核对下载文件和摘要。 |
| `vendor` | 随包字体和许可。无需在线字体服务。 |

每个书写单元用实际字体的包围盒测量，旋转、描边和阴影计入留白。长句尝试在标点、空格和词边界附近换行。先统一绘制外描边，再画每个字的内部颜色，避免后一个字擦掉前一个。浏览器与命令行共享布局算法，抗锯齿和系统字体回退可能造成像素差异。

源图先检查格式和像素数再解码。可选散点处理仅修改副本。技术报告以 alpha ≥ 96 的像素估算主体包围盒和留白，alpha < 8 视为透明。成品检查拒绝缺少主体、非方形、透明占比低于 2% 或边距低于边长 1.8% 的图。字号为缩至 96 px 后的估算，低于 10 px 时提示精简文字。

这些检测无法判断角色、表演、错字或是否画了多余的手。需按 [视觉复核指南](../.agents/skills/blue-fat-fish/references/review.md) 对比主参考、底图、成品和深浅底小图。透明留白合格也不保证源图内部没有画上去的棋盘格。

## 重跑测试

```sh
npm ci --ignore-scripts
npx playwright install chromium
npm run check
```

- `npm run typecheck` 对工程和测试做严格 TypeScript 检查。
- `npm test` 覆盖创作单、字体、分行、透明图、导入回滚、ZIP、授权摘要、CLI 和模拟 API 响应。测试图使用临时几何图形。
- `npm run test:web` 用真实浏览器操作已构建的站点，检查无网状态、上传、搜索、收藏、重开工程、导出、校样、窄屏与 axe 自动检查。自动扫描不能取代读屏和真机可用性测试。
- `npm run verify` 读取实际构建目录，逐项核对预览、原尺寸副本、成品、内嵌图、Skill 与 ZIP 的文件范围及哈希。
- 从源码安装过新浏览器后，可以设置 `FISH_CHROMIUM_PATH`、`FISH_FIREFOX_PATH`、`FISH_WEBKIT_PATH` 指向自己的 Playwright 兼容测试可执行文件。默认优先系统 Chromium。如只安装了 Playwright 自带浏览器，将使用其默认路径。

在 macOS 或 Linux 下运行全部三种引擎。Linux 环境可能还需浏览器的系统依赖。

```sh
npx playwright install chromium firefox webkit
FISH_BROWSERS=chromium,firefox,webkit npm run test:web
```

有私人素材目录时，先构建再验收。完整画廊回归用例预期至少有一张可编辑底图、至少一张成品，且整包能在浏览器容量内重新导入。测试失败截图可能含私人素材，请保留在本地。

```sh
npm run build -- --review local/inbox
npm run verify -- --review local/inbox
FISH_REVIEW=1 npm run test:web
```

某些设备会限制本地 HTML 或剪贴板。可用 `npm run preview` 打开本地静态站，审阅版需额外传 `-- --review`。使用离线工房时请选择真正的浏览器，文件管理器的预览窗未必执行 JavaScript。仅供个人使用的审阅站请保持在可信设备上。

## 维护者发布步骤

1. 检查 [素材清单](../artwork/catalog.json) 及 [随包许可](../vendor/README.md)，核实每项内容的对外使用权。
2. 运行 `npm run studio`，更新仓库根目录的一键离线工具。这个命令仅从公开清单构建。界面变更后运行 `npm run screenshots`，复核公开版截图。
3. 运行 `npm run check` 和 `npm run guard`，从新的检出目录复查启动流程与文档。`guard` 会检查 Git 跟踪的图片与常见私人文件路径。它不能识别所有敏感数据，还需人工检查实际差异。
4. `npm run release` 只在本地生成 `dist/packages/`，不会创建远程发布。确认网页与离线版一致后，在 GitHub Release 上传这个目录里的文件。不要公开 `dist/review`、`local`、测试截图或尚未批准的图片。

| 文件 | 给谁 |
| --- | --- |
| `blue-fat-fish.html` | 下载后离线打开。 |
| `blue-fat-fish-skill.zip` | 给 Agent，含创作指南、脚本和离线编辑器。 |
| `blue-fat-fish-practice.zip` | 公开角色清单为空时提供。包含自绘图标、无字 PNG、排好字的成品和 SVG 源文件。工具版 HTML 也内嵌同一个包。 |
| `blue-fat-fish-share.zip` | 另行整理的朋友分享包。解压后打开 `studio.html`，另带练习包、Skill、版本源码和许可。 |
| `blue-fat-fish-site.zip` | 解压后将内容置于静态站点目录，保留相对路径。 |
| `stickers.zip`、`art.zip` | 有相应授权条目时生成。分别装成品和有排版记录的素材。 |
| `overview.png`、`chat-proof.png` | 有成品时生成的总览、深浅底小图。 |
| `CREDITS.txt`、`SHA256SUMS.txt` | 素材说明与发布文件摘要。 |

清单与各压缩包使用固定条目顺序和归档时间。同平台、同依赖的重复构建可直接比较 SHA-256。不同平台、原生绘制引擎和字体回退可能产生差异。

## GitHub Pages 与发布附件

[在线工房](https://gliu30504-crypto.github.io/blue-fat-fish/) 从独立的 `gh-pages` 分支根目录提供。公开版本的编译输出在该分支，源代码在 `main`。[版本下载](https://github.com/gliu30504-crypto/blue-fat-fish/releases/latest) 提供离线工房和适合转发的压缩包。部署时从 `dist/public` 复制，不要直接推送整个工作目录。

维护者可以直接用 GitHub 的 Release 页面发布。对于只有工房练习图的版本，也可使用[手动上传流程](../.github/workflows/stage-release.yml)。它仅向已有草稿添加附件，发布版本仍需另行操作。

1. 确定通过测试的提交，创建指向该提交的版本草稿。用 `git archive --format=zip --prefix=blue-fat-fish/ --output=source.zip 提交编号` 取得源码。单独准备分享包，把离线工房改名为 `studio.html`，附上源码 ZIP、练习 ZIP、独立 Skill ZIP、许可与打开说明。核对压缩包文件清单。
2. 把下面列出的六个文件放进站点的 `downloads/`，在该目录生成总清单。只把已经核对、决定公开的文件放到站点分支，推送即公开。
3. 在 Actions 里选 **Attach verified downloads to a draft release**，从 `main` 手动运行。填写版本草稿的数字 ID、已审核的 `gh-pages` 完整提交编号和清单本身的 SHA-256。脚本核对每一项后才上传。它不会覆盖同名且内容不同的附件。
4. 对照草稿里的大小和摘要后再发布。最后用未登录的窗口试用网页版，并下载附件复核。若有额外的角色素材，按各自许可逐项审阅，勿直接套用这份练习包清单。

```sh
sha256sum CREDITS.txt blue-fat-fish-practice.zip blue-fat-fish-share.zip \
  blue-fat-fish-site.zip blue-fat-fish-skill.zip blue-fat-fish.html > SHA256SUMS.txt
sha256sum -c SHA256SUMS.txt
sha256sum SHA256SUMS.txt
```
