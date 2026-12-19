# Blue Fat Fish Studio

[Open the studio](https://gliu30504-crypto.github.io/blue-fat-fish/) · [Download the illustrated Skill](https://gliu30504-crypto.github.io/blue-fat-fish/blue-fat-fish-skill.zip) · [Original PNGs](originals/) · [中文](README.md)

Blue Fat Fish is a blue-haired whale maid. She swears she barely ate anything while balancing four empty bowls.

| Just a bite | Still typing | Caught | All mine |
| --- | --- | --- | --- |
| [![Rice bowls](workshop/thumb/bite.webp)](originals/bite.png) | [![Asleep at the keyboard](workshop/thumb/typing.webp)](originals/typing.png) | [![Laptop](workshop/thumb/panic.webp)](originals/panic.png) | [![Coins](workshop/thumb/hoard.webp)](originals/hoard.png) |

## Create a new pose

Install the [blue-fat-fish Skill](.agents/skills/blue-fat-fish/) with its seven reference images in an agent that supports reference-based image generation. Try asking it to draw “I am working” as she secretly pets a whale beneath her desk. Or open [画新动作](https://gliu30504-crypto.github.io/blue-fat-fish/#draw), choose three drawings, describe a scene, and send the resulting reference sheet to ChatGPT. The image model runs in the conversation.

## Change the caption

Open 做表情, choose one of ten poses and type a short line. Clear the text for an unlettered version. Switch between four lettering styles, check at chat size, and export a PNG. The gallery has 23 existing stickers and one new finished piece. Three more unlettered poses are available alongside them in [originals](originals/). Local edits and favorites stay in the browser.

## Development

With Node.js 22.18 or later, run `npm run test:workshop`, `npm run build`, then `npm run preview`. Open [localhost](http://127.0.0.1:4173/). Deploy the contents of `dist/workshop`. The [legacy offline editor](studio.html) remains available for project archives.

The [MIT license](LICENSE) covers code and instructions. Artwork is provided for personal chat and same-character sticker creation. The [fonts](workshop/fonts/README.md) have separate SIL OFL licenses.
