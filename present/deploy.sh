#!/bin/bash
# Copies the presentation plus the few files its animation slides need into one folder, then deploys it to Vercel.
#   bash present/deploy.sh            build the folder only (prints its path)
#   bash present/deploy.sh --prod     build and deploy
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"; OUT="$ROOT/present/.deploy"
find "$OUT" -mindepth 1 -maxdepth 1 ! -name .vercel -exec rm -rf {} + 2>/dev/null || true
mkdir -p "$OUT/final/video/render" "$OUT/final/video/out/clips" "$OUT/final/slides/assets" "$OUT/docs/screenshots" "$OUT/test-room/qr"
rsync -a --exclude .deploy --exclude deploy.sh --exclude README.md --exclude .DS_Store "$ROOT/present" "$OUT/"
rsync -a "$ROOT/final/video/render/scenes" "$OUT/final/video/render/"
rsync -a "$ROOT/final/video/out/clips/tipwalk" "$OUT/final/video/out/clips/"
rsync -a --include 'f_*.jpg' --exclude '*' "$ROOT/final/video/out/clips/v1/" "$OUT/final/video/out/clips/v1/"
cp "$ROOT"/final/slides/assets/image{10.png,18.png,18b.png,28.png,44.png,47.png} "$OUT/final/slides/assets/"
rsync -a "$ROOT/docs/screenshots/customer" "$OUT/docs/screenshots/"
cp "$ROOT/test-room/qr/T1.png" "$OUT/test-room/qr/"
cp "$ROOT/final/video/SeatSaver-concept-video.mp4" "$OUT/"
{ echo "WEBVTT"; echo; sed -E 's/([0-9]{2}:[0-9]{2}:[0-9]{2}),/\1./g' "$ROOT/final/video/SeatSaver-concept-video.srt"; } > "$OUT/captions.vtt"
cp "$ROOT/present/thumbs/title.webp" "$OUT/poster.webp"
mkdir -p "$OUT/video" && cp "$ROOT/present/video.html" "$OUT/video/index.html"
echo '{"redirects":[{"source":"/","destination":"/present/index.html"}]}' > "$OUT/vercel.json"
du -sh "$OUT"; echo "$OUT"
if [ "${1:-}" = "--prod" ]; then cd "$OUT" && vercel link --yes --project seatsaver-live >/dev/null && vercel deploy --prod --yes; fi
