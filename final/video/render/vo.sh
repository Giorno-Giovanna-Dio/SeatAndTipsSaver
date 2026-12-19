#!/bin/zsh
# Render every VO line in vo/lines.txt to vo/<id>.wav with macOS `say`, then print durations.
# Usage: render/vo.sh [voice] [rate-wpm]     (defaults: Samantha 185; note Samantha clamps rates below ~180 to the same speed)
set -e
cd "${0:A:h}/../vo"
VOICE="${1:-Samantha}"; RATE="${2:-185}"; FF=/opt/homebrew/bin/ffmpeg; FP=/opt/homebrew/bin/ffprobe
total=0
while IFS='|' read -r id text; do
  [[ -z "$id" ]] && continue
  say -v "$VOICE" -r "$RATE" -o "/tmp/seatsaver-vo-$id.aiff" "$text" < /dev/null
  # 48 kHz mono, light high-pass + gentle compression + loudness normalise to -16 LUFS
  $FF -nostdin -v error -y -i "/tmp/seatsaver-vo-$id.aiff" -af "highpass=f=80,acompressor=threshold=-18dB:ratio=2.5:attack=5:release=80,loudnorm=I=-16:TP=-1.5:LRA=7" -ar 48000 -ac 1 "$id.wav"
  rm -f "/tmp/seatsaver-vo-$id.aiff"
  d=$($FP -v error -show_entries format=duration -of csv=p=0 "$id.wav")
  words=$(echo "$text" | wc -w | tr -d ' ')
  printf "%-12s %6.2f s  %3d words\n" "$id" "$d" "$words"
  total=$(echo "$total + $d" | bc)
done < lines.txt
echo "TOTAL VO: $total s"
