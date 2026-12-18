# Blue Fat Fish Studio

[**Open the studio**](https://gliu30504-crypto.github.io/blue-fat-fish/) · [Offline bundle](https://github.com/gliu30504-crypto/blue-fat-fish/releases/latest/download/blue-fat-fish-share.zip) · [Download the Agent Skill](https://github.com/gliu30504-crypto/blue-fat-fish/releases/latest/download/blue-fat-fish-skill.zip) · [中文](README.md)

Build expressive chat stickers from a reference image, then typeset Chinese dialogue offline. The editor has a Chinese interface. Four variations of the studio's fish icon let you practice without sharing a character drawing. The character guide describes a blue-haired chibi maid with fin-shaped ears. Supply a reference you have permission to use.

![Offline editor with a fish icon, two fonts and a transparent preview](docs/editor.png)

## No installation required

Use the [web app](https://gliu30504-crypto.github.io/blue-fat-fish/) on a phone or computer. For offline use, save the [single HTML file](https://github.com/gliu30504-crypto/blue-fat-fish/releases/latest/download/blue-fat-fish.html) and open it in a recent browser. The [practice pack](https://github.com/gliu30504-crypto/blue-fat-fish/releases/latest/download/blue-fat-fish-practice.zip) includes captioned PNGs, unlettered drawings, SVG sources and layout settings.

| UI | Action |
| --- | --- |
| 表情库 | Drop images or a ZIP. Search, preview, favorite and download. |
| 下载练习包 | Save the four icons as editable SVGs, clean PNGs, captioned stickers and a project ZIP. |
| 用工房小鱼试一次 | Try the AI workflow with two optional fish icons as references. |
| 改台词 | Enter one or two lines, then export a 240, 512 or 1024 px transparent PNG. |
| AI 创作 | Choose up to three references and one of 16 moods. Export a brief with numbered images and a text-free drawing prompt. |
| 导入并排字 | Import the illustration from a reference-capable image model, carrying your caption and preset forward. |
| 对照检查 | Check identity and gesture, then inspect light and dark previews at 96 px. |
| 保存我的工程 | Download a portable work ZIP before reloading the page. Drop it back into the gallery to resume. |

The browser never sends your files to an image model. Choose a provider yourself and check usage terms and costs. Keep your untouched originals separately. A local work ZIP contains re-encoded copies.

## Agent and CLI

Copy `.agents/skills/blue-fat-fish` to your client's skills directory or work inside the checkout with a compatible client. Ask it to use the attached character image, create a new reaction with no lettering, then render and check the exact caption separately. The standalone prompt script only needs Node.js 22.18 or newer.

```sh
node .agents/skills/blue-fat-fish/scripts/plan.mjs --idea cake --prompt
npm ci --ignore-scripts
npm run -s fish -- create --ref identity.png --in illustration.png --text '就一口' --idea cake --out local/my-sticker
```

This writes a captioned sticker, a working drawing, a side-by-side proof and an explicit technical report. Visual review remains a human or vision-agent task. The optional online generation path requires an explicit `--send` flag and a local API key. The standalone Skill omits the API client.

## Building

Run `npm run build` and `npm run preview` to serve the public edition locally. For tests use `npx playwright install chromium` and `npm run check`. Run `npm run release` to assemble local distribution files in `dist/packages`. A separate review mode reads a private catalog. Public builds require per-file clearance tied to a digest.

The code and studio logo exercises are [MIT licensed](LICENSE). Fonts have their [own licenses](vendor/README.md). Rights in characters and input or generated images remain separate. The starter distribution omits unverified artwork.
