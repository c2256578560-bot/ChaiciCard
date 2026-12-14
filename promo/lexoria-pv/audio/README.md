# 词界回响 · 影像配乐
发行音轨只有原创配乐和音效，不含口播。剧情以中 / 英字幕呈现。混音程序只读取四个 `*-music.npy` 原创配乐与效果声轨，不读取任何配音草稿。

依赖 Python 3、NumPy、SciPy、FFmpeg。工作目录保持 `../cues.json`、`../phrases.json` 可读。创建 `temp/`，用 `python score.py intro world cast game` 生成原始声轨，再用 `python soundtrack.py temp release-scores` 制作 48 kHz 双声道母带。用 FFmpeg 将原视频轨复制到 MP4，并只映射新的 AAC 音轨。成片和最终字幕在官网静态目录的 `pv/media/`。
