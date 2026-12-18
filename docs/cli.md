# 命令行与可选绘图 API

[回到工房](../README.md) · [素材管理](artwork.md)

使用 Node.js 22.18 或更新的稳定版，推荐 Node 24。在项目根目录执行 `npm ci --ignore-scripts`。`npm run -s fish -- ...` 与 `node src/cli/fish.ts ...` 等价。除帮助外，成功输出 JSON 到标准输出，失败说明写到标准错误。参数里有空格请加引号。输出不会覆盖已有文件或工程目录。

## 本地工作

```sh
npm run -s fish -- list
npm run -s fish -- ideas
npm run -s fish -- plan --mood deadpan --text "你说得对"
npm run -s fish -- plan --idea cake
npm run -s fish -- render --in drawing.png --text "秒回" --out local/reply.png
npm run -s fish -- render --in drawing.png --mood rush --size 240 --out local/quick.png
npm run -s fish -- check --in local/reply.png
npm run -s fish -- check --in drawing.png --drawing
npm run -s fish -- create --ref identity.png --in drawing.png --idea cake --out local/cake
npm run -s fish -- import --from originals --out local/inbox --kind finished
```

`create` 需要真实可读的主参考。已有底图时传 `--in` 可直接做校样。`render` 只需要一张底图，不传台词和情绪则导出无字版。`check` 通过返回 0，发现技术不合格返回 2，参数、文件读取或解码失败返回 1。警告保留在 `notes` 中。

| 选项 | 可用值与作用 |
| --- | --- |
| `--mood`、`--idea` | 从 `list` 或 `ideas` 选择。手动指定的情绪、台词和场景优先。 |
| `--text`、`--scene` | 最终台词与新动作分别输入。手写场景替换默认道具和姿势。 |
| `--custom` | 使用自带角色和形象比例。 |
| `--ref` | 按顺序重复一至三次。第一张为主参考。 |
| `--style` | `ocean`、`berry`、`plum`、`sun`、`coral`、`ink` |
| `--font` | `round` 或 `play` |
| `--layout` | `top` 或 `bottom` |
| `--lettering` | `bounce`、`arch` 或 `straight` |
| `--size` | 64 至 2048 的整数，默认 512。工房按钮提供 240、512、1024。 |
| `--type-scale`、`--art-scale` | 字号 65–125，主体 65–108。实际大小受安全边距限制。 |
| `--keep-dust` | 关闭透明区散点清理，适合有细碎装饰的原图。 |
| `--kind` | 归档用 `finished`、`editable`、`example` 或 `reference`。 |

`create` 输出 `drawings/`、`catalog.json`、`sticker.png`、`proof.png`、`plan.json`、`prompt.txt`、`quality.json` 等文件。图像由其他工具绘制时，创作单仅说明创作意图。对照图包含参考，私人目录会附带忽略文件。`catalog.json` 可以重新构建，画廊默认展示 512 px 的可编辑成品。

## 可选联网绘制

下面的命令只校验参考并打印计划，**不发送请求**。`generate` 只保存服务返回的图，`create` 会继续排字和校样。

```sh
npm run -s fish -- generate --ref identity.png --idea cake --out local/drawing.png
npm run -s fish -- create --ref identity.png --ref style.png --idea cake --out local/study
```

仅在有权上传图片且接受费用时，在本机环境中设置 `OPENAI_API_KEY`，再给其中一条命令加 `--send`。请勿把密钥粘贴到提示词或放进仓库。`--in` 与 `--send` 不能一起使用。请求固定发往 `https://api.openai.com/v1/images/edits`。工具会把参考图重新编码为匿名 PNG，发送绘图描述、编号图片和模型参数。画面描述里请勿包含隐私内容。独立台词字段不会发送。

默认模型为 `gpt-image-2.5-sunburst`。可用 `--model` 指定有权限的 GPT Image 型号。一次请求一张 1024 × 1024 高质量 PNG。`gpt-image-2` 不传透明背景参数，结果需自行检查底色。早于 GPT Image 2 的云端型号已经退役，旧参数仅供兼容性测试。支持项、费用、额度和地区以 [OpenAI 图像文档](https://developers.openai.com/api/docs/guides/image-generation/) 和账户状态为准。

请求不会自动重试。超时后先查用量，避免重复扣费。`create` 会在本地排版前保留已校验的服务返回图 `response.png`。仓库测试使用模拟响应，不自动调用收费服务。
