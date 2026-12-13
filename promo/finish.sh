#!/bin/sh
set -eu
ffmpeg -y -loglevel error -i "${1:-base.mp4}" -i music.wav -map 0:v:0 -map 1:a:0 -c:v copy -af volume=-2.2dB -c:a aac -b:a 224k -movflags +faststart -metadata title="拆词Card · 拆一包，记住五个词" "${2:-ChaiciCard.mp4}"
ffmpeg -y -loglevel error -ss 20.066667 -i "${2:-ChaiciCard.mp4}" -frames:v 1 -q:v 1 "${3:-ChaiciCard-cover.jpg}"
