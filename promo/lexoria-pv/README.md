# Lexoria · 四支 PV

- Intro: 15-second, five-beat pre-title film.
- 《万言之初》 (World): 100-second narrated world short. It withholds the actual endgame answer.
- 《以词为刃》 (Game): 70-second gameplay edit. The encounter, actual class active, foil tear, cards, spell, shop/inventory, branching, guardian and journal were captured from the local game in an isolated save. The opening includes a short excerpt from the project's previous Spire trailer for the pack motif. Footage is framed and timed, not recreated game UI.
- 《命运的回响》 (Cast): 50-second role ensemble motion comic. Skill numbers match the game, and each of the three roles uses the common set of all seven elements.

`cues.json` and `phrases.json` retain the approved production timings. `capture-game.py` drives actual browser controls in a disposable session and time-marks the recorded video; `render-game.py` adds title cards, animated transitions and the 1080p presentation. Playwright's browser recorder and FFmpeg are required. Use the current app checkout, a local Chromium binary and the build of FFmpeg expected by Playwright. The reference opening montage is optional: without it, the new run's actual title plays in the opening layout.

Example:

```bash
CHROMIUM_BIN=/path/to/chromium python promo/lexoria-pv/capture-game.py /tmp/game-capture
python promo/lexoria-pv/render-game.py /tmp/game-capture /tmp/game-pv
ffmpeg -i /tmp/game-pv/game-silent.mp4 -i /path/to/approved-game.wav -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -b:a 128k -t 70 -movflags +faststart /tmp/game-pv/game.mp4
python tests/pv-media.py
```

Published at `docs/pv/media/`: H.264/AAC fast-start MP4, landscape 1920×1080 at 60 fps, plus separate Chinese and English WebVTT tracks. Real gameplay capture uses its native browser capture cadence and is presented in the 60 fps edit; it is not claimed to be 60 original captured frames for every second. Existing `/watch/` teaser remains independent.

Artwork, scripts, music and sound design are original to the project. The released masters have no spoken narration: Chinese and English captions carry the text; the soundtracks contain only music and sound effects. The local web title font ships with its OFL notice in `docs/pv/OFL.txt`.
