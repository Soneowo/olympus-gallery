# 神相 · 奥林匹斯

[进入交互展厅](https://soneowo.github.io/olympus-gallery/)　·　[下载离线版、演示视频与原画](https://github.com/Soneowo/olympus-gallery/releases/latest)　·　[手机预览](preview/mobile.jpg)

[![雅典娜头戴金叶冠，身着群青披帛，远处是日光下的雅典卫城](preview/desktop.jpg)](https://soneowo.github.io/olympus-gallery/)

在雅典娜肩头按住片刻，金色光环会从指尖展开。群青披帛变成玫瑰色的绸缎，卫城让位于塞浦路斯的海岸。再按一次，阿耳忒弥斯在月下回首。

## 观展

- **长按幻化**　按住画面约 1.6 秒完成变换，中途放开可回到原画。也可以点选头像、滑动或滚动切换。
- **细赏画作**　轻触眉眼、发冠或首饰，进入十二处局部特写。按 Esc 返回展厅。
- **自动巡展**　使用右上角的播放按钮循环观赏。琴声默认关闭，可单独开启。

| 快捷键 | 操作 |
| --- | --- |
| 方向键 / 数字键 | 切换画作或局部特写 |
| 空格 | 长按幻化 |
| D / P | 细赏画作 / 自动巡展 |
| M / F | 音乐 / 全屏 |

## 本地运行

在仓库根目录运行 `python -m http.server 8000 --bind 127.0.0.1`，打开 [本地展厅](http://127.0.0.1:8000/)。运行 `python build.py` 可将当前网页、字体和图像打包成单个 HTML 文件。

在线版采用 WebP 图片。发布包保留原始 PNG、离线网页和 40 秒的 1080p 演示。网页使用原生 JavaScript、WebGL 2、Canvas 2D 和 Web Audio API。人物与风景取材于古希腊神话，采用 AI 生成的二维静态原画，转场、镜头、飘落物、光照和配乐由代码驱动。

更多信息见[源码说明](源码说明.txt)与[所用模型说明](所用模型说明.txt)。Cormorant Garamond 与 Noto Serif SC 字体均使用 [SIL Open Font License 1.1](license/)。
