# 随包许可

代码的 MIT 许可不覆盖字体。以下许可证也会被写入离线工房的「关于」中，不需要外网字体服务。

| 资源 | 来源 | 说明 |
| --- | --- | --- |
| BffRound.woff2 | [资源圆体 CN Heavy v0.990](https://github.com/CyanoHao/Resource-Han-Rounded/releases/tag/v0.990) | [SIL OFL 1.1](bff-round/OFL.txt)。针对常用简体字与符号做了子集、移除 hint、改名并转 WOFF2，保留 8624 个码位。原字体由 Cyano Hao 基于 Adobe 字体开发。 |
| ZCOOLKuaiLe-Regular.ttf | [站酷快乐体](https://github.com/google/fonts/tree/main/ofl/zcoolkuaile) | [SIL OFL 1.1](zcool-kuaile/OFL.txt)。使用 Google Fonts 发行的原始 TTF。 |
| fflate | [项目源码](https://github.com/101arrowz/fflate) | [MIT](fflate-LICENSE.txt)。浏览器离线打包使用。 |

中文生僻字、繁体字和表情符号可能回退到系统字体。发布前请逐字核对。压缩包与内容的 SHA-256 可用 `sha256sum` 或支持 SHA-256 的工具检查。

| 输入 | SHA-256 |
| --- | --- |
| RHR-CN-0.990.7z | `e7005f7b4a7a0b8352d32c4a1358ff47564eb73be7fdb2db00d9f792755e9dc7` |
| ResourceHanRoundedCN-Heavy.ttf | `dfc757d9c5ae597cac15b12a51a1cee07af500cc8cf7439b243e1bb94b2b1f83` |
| ZCOOLKuaiLe-Regular.ttf | `812a6fc1fe54b6d73a419245c32dfeba8aa33104d5be90d1cf6af082007cb71d` |

子集规则保留源字体中 GB 2312 可表示字符，另保留 U+0020–024F、2000–206F、2190–30FF、FF00–FFEE。使用 fontTools 的 subset 模块，保留 name 表 0、1、2、3、4、5、6、8、13、14 项，改名为 BffRound，再用 Brotli 写成 WOFF2。
