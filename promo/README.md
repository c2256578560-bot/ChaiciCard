# 拆词Card ｜ 21 秒竖屏宣传片

项目按 1080 × 1920、30 fps 设计。源文件为 film.jsx，网站截图与原始卡面在 public。背景音乐与音效已混合在 music.wav，可直接使用。sound.py 是再生成音轨的可选脚本，需要 Python、NumPy 和 SciPy。

## 本地预览与导出

建议使用 Node.js 22 或 24、FFmpeg 和带有 Noto Sans CJK SC 粗体的系统。若在有本地 Chromium 的 Linux 上运行，可在渲染命令末尾加 --browser-executable=/usr/bin/chromium 。

1. npm ci
2. npx remotion studio film.jsx
3. npx remotion render film.jsx Card base.mp4 --concurrency=2 --crf=16
4. sh finish.sh

Studio 预览为无声画面。第 4 步会混入配乐、调整响度，并导出成片与竖版封面。

## 剪辑点

- 0–95 帧　向右撕开
- 96–230 帧　逐张翻卡，超高频闪卡
- 231–299 帧　图鉴与每日额度
- 300–434 帧　reduce 的词根和例句
- 435–539 帧　拼写复习与金币
- 540–629 帧　品牌落版
