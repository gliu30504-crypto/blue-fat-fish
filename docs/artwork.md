# 从一批原图建立表情库

[回到工房](../README.md) · [创作方法](creation.md) · [检查与发布](quality.md)

## 不写代码

从「表情库」导入静态图片或 ZIP。点击一张本地图，在详情中选择「整理名称与分类」，填写标题、类型、情绪、来源、画面描述和标签。名称和标签可以搜索，画面描述也供看不到图片的用户理解内容。

| 类型 | `kind` | 下载时的处理 |
| --- | --- | --- |
| 原表情 | `finished` | 保留原台词与画面尺寸，不额外叠字。 |
| 可改字 | `editable` | 用无字底图和排版记录生成方形透明成品。 |
| 示例图 | `example` | 可浏览和单独下载。 |
| 参考图 | `reference` | 可用于创作参考，不加入成品表情 ZIP。 |

直接从浏览器导入的普通图片初始为「可改字」且台词为空。原图已有字时，先设为「原表情」。有排版记录的 ZIP 会使用原记录。点「资源下载 → 保存我的工程」保留目前的底图和有效排字。再次打开时直接把 ZIP 拖回页面。页面刷新后本地图片与草稿会清空。

浏览器支持 PNG、JPEG、WebP 和普通单卷 ZIP，最多 64 张本地图，每次最多 96 MiB，单图最多 20 MiB、单边不超过 8192 像素、总像素不超过 16,777,216。ZIP 支持存储和 Deflate。较旧浏览器不支持直接解压时请手动解压。超出限制请分批。

**请另外保管原始文件。** 浏览器工作副本长边最多 2048 像素。单文件离线工房内的随包图片使用长边不超过 1120 像素的压缩底图，离线下载时会重新编码。需要高分辨率素材时用完整站点的「原尺寸素材包」或维护者保留的原文件。

## 在电脑上归档原作

```sh
npm ci --ignore-scripts
npm run -s fish -- import --from originals --out local/inbox --kind finished
npm run build -- --review local/inbox
npm run verify -- --review local/inbox
npm run preview -- --review
```

`originals` 替换为自己的素材目录。默认读取顶层 1–128 个图片文件，重复的相同字节只保留一份。导入器保留输入不动，按 SHA-256 命名副本，不使用源文件名作为标题。CLI 私人副本可能仍含元数据和署名信息，请保留在私人目录。

浏览器工程 ZIP 或下载的 `art.zip` 也可以先解压到一个新目录，直接从上面第 3 条命令开始。请使用同时包含 `catalog.json` 和 `drawings/` 的目录。浏览器和 CLI 的数量、大小上限不同，计划再次用浏览器导入时以浏览器限制为准。

```text
local/inbox/
├── catalog.json
└── drawings/
    ├── sample.png
    └── another.webp
```

在 `catalog.json` 中整理各项。下面展示一条无字底图的审阅记录，文件名应与实际目录对应。

```json
{
  "version": 1,
  "items": [
    {
      "id": "sample",
      "file": "sample.png",
      "title": "我先溜了",
      "alt": "主角拎着行李箱小跑，回头眨眼",
      "kind": "editable",
      "source": "archive",
      "mood": "rush",
      "tags": ["下班", "出发"],
      "design": {
        "caption": "我先溜了",
        "style": "ocean",
        "layout": "top",
        "font": "play",
        "lettering": "arch",
        "typeScale": 102,
        "artScale": 100,
        "clean": false
      },
      "rights": { "state": "review" }
    }
  ]
}
```

- `id`、文件名主干以小写字母开头，后跟小写字母、数字或连字符，共最多 55 个字符。避免系统保留名和 `local-数字`。一个 `id` 只出现一次。
- `source` 取 `archive` 用户存档、`study` AI 试作或 `independent` 独立创作。它描述来源，与授权状态分开。
- `mood` 可用 `npm run -s fish -- list` 查看。没有分类时用 `unsorted`。素材已经有字时台词须为空。
- `clean` 只影响生成副本。开启后会尝试清理透明区的孤立小点，检查水珠和星星有没有丢失。
- 把真实主参考放在最前面。Skill 包会从可编辑图和参考图中最多选三张。已有非试作候选时优先使用非试作。

## 公开前逐张核实

1. 核实角色设计、原绘、AI 服务条款、署名、公开下载、再分发和供 AI 参考的范围。检查画面内文字、水印、截图界面、私人路径和隐含元数据。授权凭证留在受限位置。
2. 未确认的图片始终留在 `local/`。确认后只复制可公开的图片到 `artwork/drawings/`，在 `artwork/catalog.json` 增加对应条目。不要把私人目录整体提交。
3. 用 `npm run -s fish -- check --drawing --in artwork/drawings/sample.png` 读取实际 SHA-256。将 `rights` 改为 `state: cleared` 并写入非空的 `license`、`credit`、`basis`、`sha256`。`basis` 仅填可公开的依据摘要，不要放联系方式、合同原文或私人链接。
4. 运行 `npm run studio`、`npm run verify` 和完整测试。检查所有缩略图、参考图和下载包。公开构建发现未核实条目、摘要不匹配或异常链接时会停止。**检查摘要只能识别文件变化，无法证明授权真实有效。**

默认忽略 `artwork/drawings/`。如需把已授权的源文件纳入 Git 历史，先独立审查原文件和附带信息，再逐个明确添加。网站下载版会重新编码以减少元数据泄露，可能包含经控制的散点清理。任何工作副本再次导出为工程时都会回到待审状态。
