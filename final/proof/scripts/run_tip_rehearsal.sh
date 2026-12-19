#!/bin/bash
# Runs tests/rehearsal/tip_rehearsal.py as-is against a throw-away server on port 8010 (1-minute match window,
# no live-video watcher), then moves its screenshots into final/proof/rehearsal/tips and stops the server.
# Usage: PY=<python with backend deps + playwright> bash final/proof/scripts/run_tip_rehearsal.sh
set -u
ROOT="$(cd "$(dirname "$0")/../../.." && pwd)"; cd "$ROOT"
PY="${PY:-python3}"
TMP="$(mktemp -d)"; cp test-room/zones-demo.json "$TMP/zones.json"
LOG="final/proof/logs/tip-rehearsal-server.log"
( cd backend && TIP_MATCH_MINUTES=1 WAITER_DETECT=0 SERVER_FINDER=0 AUTO_SCAN=0 CAMERA_SOURCE=test \
  SEATSAVER_ZONES="$TMP/zones.json" SEATSAVER_DB="$TMP/rehearsal.db" PORT="${PROOF_PORT:-8010}" \
  exec "$PY" -m uvicorn app.main:app --host 127.0.0.1 --port "${PROOF_PORT:-8010}" ) > "$LOG" 2>&1 &
SRV=$!
for i in $(seq 1 40); do curl -sf http://127.0.0.1:${PROOF_PORT:-8010}/api/health >/dev/null && break; sleep 0.5; done
echo "\$ python tests/rehearsal/tip_rehearsal.py http://127.0.0.1:${PROOF_PORT:-8010}"; date
"$PY" tests/rehearsal/tip_rehearsal.py http://127.0.0.1:${PROOF_PORT:-8010}; RC=$?
echo "exit code: $RC"; date
kill $SRV; wait $SRV 2>/dev/null
mkdir -p final/proof/rehearsal
rm -rf final/proof/rehearsal/tips; mv tests/rehearsal/out/tips final/proof/rehearsal/tips && rmdir tests/rehearsal/out 2>/dev/null
echo "DB: $TMP/rehearsal.db"
exit $RC
