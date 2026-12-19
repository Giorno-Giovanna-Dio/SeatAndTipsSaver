#!/bin/zsh
# Mux a rendered (silent) scene with its VO line and the ambient bed, music ducked under the voice.
# Usage: render/mix.sh <video.mp4> <vo.wav> <vo-start-seconds> <music-offset-seconds> <out.mp4>
set -e
V=$1; VO=$2; AT=$3; MO=$4; OUT=$5
MUSIC="${0:A:h}/../music/ambient-bed.wav"
D=$(/opt/homebrew/bin/ffprobe -v error -show_entries format=duration -of csv=p=0 "$V")
DELAY=$(printf "%.0f" $(echo "$AT*1000" | bc))
/opt/homebrew/bin/ffmpeg -nostdin -v error -y -i "$V" -i "$VO" -ss "$MO" -i "$MUSIC" -filter_complex "
 [1:a]adelay=${DELAY}:all=1,apad,atrim=0:${D},aformat=channel_layouts=stereo,asplit=2[vo][key];
 [2:a]atrim=0:${D},volume=0.55,afade=t=in:st=0:d=0.8,afade=t=out:st=$(echo "$D-1.2"|bc):d=1.2[mu];
 [mu][key]sidechaincompress=threshold=0.03:ratio=6:attack=20:release=400[duck];
 [vo][duck]amix=inputs=2:normalize=0,alimiter=limit=0.9[a]" \
 -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 192k -shortest "$OUT"
echo "wrote $OUT"
