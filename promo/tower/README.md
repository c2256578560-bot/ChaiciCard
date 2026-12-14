# 单词塔实机预告

`shoot.py` 使用隔离的移动端 Chromium 打开当前 checkout。它通过真实 DOM 控件走完整流程，不注入卡片或金币：从新存档开卡，答题、触发联招与共鸣、造句、选路线和击败首领，在商店实际花本局获得的金币，并打开图鉴、成就和学习页。
`film.py` 保留旧版剪辑。`reel.py` 把录制的触摸撕包帧和实机截图剪成竖屏短片，封面同样来自实机。所有音乐和 UI 美术来自项目。

```sh
export CHROMIUM_BIN=/path/to/chromium
python promo/tower/shoot.py /tmp/card-takes
python promo/tower/pop.py /tmp/pop.wav
python promo/tower/reel.py /tmp/card-takes /tmp/pop.wav docs/watch/card.mp4 docs/watch/cover.jpg
```

需要 Python Playwright、Pillow、FFmpeg、Chromium、Noto Sans CJK，以及仓库内的 `promo/music.wav`。
新版使用 Pillow、NumPy、Noto Sans CJK、FFmpeg 和 Playwright。请用空目录录制，复剪时检查随机选项顺序和词卡位置，确保 quiz 的高亮指向「阅读，读」，card-03 为 learn。
