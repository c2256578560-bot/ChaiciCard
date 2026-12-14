# 单词塔实机预告

`shoot.py` 使用隔离的移动端 Chromium 打开当前 checkout。它通过真实 DOM 控件走完整流程，不注入卡片或金币：从新存档开卡，答题、触发联招与共鸣、造句、选路线和击败首领，在商店实际花本局获得的金币，并打开图鉴、成就和学习页。
`film.py` 保留旧版剪辑。`reel.py` 把按 60 Hz 采样的网页撕包动画和实机截图剪成竖屏短片，封面同样来自实机。所有音乐和 UI 美术来自项目。

```sh
export CHROMIUM_BIN=/path/to/chromium
python promo/tower/shoot.py /tmp/card-takes
python promo/tower/pop.py /tmp/pop.wav
python promo/tower/reel.py /tmp/card-takes /tmp/pop.wav docs/watch/card.mp4 docs/watch/cover.jpg
```

依赖 Python Playwright、Pillow、NumPy、opencv-python-headless、FFmpeg、Chromium、Noto Sans CJK。使用空目录录制。录制脚本按固定步长驱动游戏中的封条和开包动画，保存题目的正确选项位置和 learn 在卡包中的序号。其余实机画面使用移动端截图合成。输出为 1080 × 1920、60 fps、30 秒。
