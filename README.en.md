# Blue Fat Fish Studio

**[Make a sticker](https://gliu30504-crypto.github.io/blue-fat-fish/?lang=en#make) · [Browse the gallery](https://gliu30504-crypto.github.io/blue-fat-fish/?lang=en#gallery) · [Download the Skill](https://gliu30504-crypto.github.io/blue-fat-fish/blue-fat-fish-skill.zip) · [Original PNGs](originals/) · [中文](README.md)**

Blue Fat Fish is a blue-haired whale maid who swears she only had “just a bite.” Count the empty bowls.

| Just a bite! | Still typing… | I can explain! | Your tokens are mine! |
| --- | --- | --- | --- |
| [![Four empty rice bowls](workshop/thumb/bite.webp)](originals/bite.png) | [![Asleep at the keyboard](workshop/thumb/typing.webp)](originals/typing.png) | [![Peeking over a laptop](workshop/thumb/panic.webp)](originals/panic.png) | [![Sneaking away with a bag of coins](workshop/thumb/hoard.webp)](originals/hoard.png) |

## Give her a line

1. In **Make**, pick one of ten poses or import a PNG, WebP or JPEG. Try **Shuffle** for another line that fits the pose.
2. Write your caption. Press Enter to choose the line break, or clear the box for a sticker without text. Pick a lettering style and open **Adjust** to set the font, size, curve and position.
3. Tap **Chat size** to see the sticker at 96 pixels. Choose 240, 512, 1024 or 1254 pixels and tap **Download PNG**. The preview background stays out of the file. Any background in the source image stays in place.

Editing and export happen in your browser. You don’t need an API key. Tap the heart to keep a design in [Favorites](https://gliu30504-crypto.github.io/blue-fat-fish/?lang=en#favorites) on this browser. If you imported your own image, download your sticker before you leave the page.

The gallery includes 23 original stickers and one new piece. Search in English or Chinese, or filter by mood. The original illustrations keep their Chinese lettering. Choose **Edit caption** where available to make your own version. Three more new poses without captions are in [originals](originals/).

## Switch languages

Choose **中文** or **English** at the top of any page. Preset lines change with the interface. Your own captions, saved designs and custom scene descriptions stay as you wrote them.

The studio starts in Chinese if your browser’s primary language is Chinese and in English for other languages. A choice you make in the header takes priority on later visits when browser storage is available. Links with [`?lang=en`](https://gliu30504-crypto.github.io/blue-fat-fish/?lang=en) or [`?lang=zh`](https://gliu30504-crypto.github.io/blue-fat-fish/?lang=zh) override that preference for the visit without overwriting it. Put the language before the section, as in `?lang=en#draw`.

## Draw a new pose

Open [New pose](https://gliu30504-crypto.github.io/blue-fat-fish/?lang=en#draw). Pick references for the character, style and pose. Describe the scene and add a caption if you want one. Choose **Save reference sheet**, attach that one image in ChatGPT and ask it to draw a sticker following the sheet. The studio doesn’t send the sheet automatically. Generation happens in your chat and uses that service’s image quota.

If your image generation tool supports Agent Skills and reference images, install the [blue-fat-fish folder](.agents/skills/blue-fat-fish/) with all seven references in its `assets` folder. The Skill instructions are in Chinese. You can copy an English prompt from **Draw with ChatGPT** or try this one.

> Use $blue-fat-fish to draw a single transparent sticker. She stares intently at her laptop while one hand sneaks into a fishbowl to tickle a tiny whale. The whale rolls its eyes. The only caption should be “Hard at work!”

## Run locally

The workshop uses native browser modules and needs Node.js 22.18 or later. No dependencies are needed for these commands.

```sh
npm run test:workshop
npm run build
npm run preview
```

Open [the local studio](http://127.0.0.1:4173/) or jump to [English](http://127.0.0.1:4173/?lang=en#make) or [Chinese](http://127.0.0.1:4173/?lang=zh#make). The preview serves `dist/workshop/`. See [studio.js](workshop/studio.js) for interactions, [language.js](workshop/language.js) for language selection and English sticker copy, and [paint.js](workshop/paint.js) for rendering. The [asset manifest](workshop/approved.json) records checksums for the existing artwork.

For the full test suite, install the locked dependencies and a browser. The suite builds and tests the workshop and the [legacy offline editor](studio.html), which still supports project archives.

```sh
npm ci --ignore-scripts
npx playwright install chromium
npm run check
npm run guard
```

## Usage

The [MIT license](LICENSE) covers the code and instructions. It does not cover the character, illustrations or fonts. The illustrations are for personal chats and making stickers of this same character. The [two bundled fonts](workshop/fonts/README.md) are separately licensed under SIL OFL 1.1.
