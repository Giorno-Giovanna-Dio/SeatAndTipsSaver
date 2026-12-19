"""Room-setup receipt: run the server's own room scan (backend/app/roomscan.py, YOLO11n) on 15 frames of the
Nov 21 footage while T1 is empty, and draw what it proposes.

  python final/proof/scripts/room_scan_proof.py
Writes final/proof/logs/room-scan.json and final/proof/screens/20-room-scan-yolo11n.png.
Note: the footage file is a 640x360 edited copy, not the board's 1080p stream.
"""
import json
import sys
import time
from pathlib import Path

import cv2

ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / "backend"))
from app import roomscan  # noqa: E402

VIDEO = ROOT / "final/video/footage/IoT-class-v1-test-vid.mp4"
cap = cv2.VideoCapture(str(VIDEO))
fps = cap.get(cv2.CAP_PROP_FPS)
frames = []
for i in range(15):                      # 15 frames, 0.8 s apart, from 88 s on (people have left T1)
    cap.set(cv2.CAP_PROP_POS_FRAMES, int((88 + i * 0.8) * fps))
    ok, img = cap.read()
    if ok:
        frames.append(img)
t0 = time.time()
res = roomscan.scan(frames)
res["seconds"] = round(time.time() - t0, 2)
res["model"] = str(roomscan.MODEL_PATH.name)
res["video"] = str(VIDEO.relative_to(ROOT))
print(json.dumps(res, indent=1))
(ROOT / "final/proof/logs/room-scan.json").write_text(json.dumps(res, indent=1))
img = frames[-1].copy()
h, w = img.shape[:2]
for t in res["tables"]:
    pts = [(int(x * w), int(y * h)) for x, y in (t.get("zone") or t.get("poly") or [])]
    if pts:
        cv2.polylines(img, [cv2.UMat(__import__("numpy").array(pts, dtype="int32")).get()], True, (0, 200, 0), 2)
    b = t.get("box")
    if b:
        cv2.rectangle(img, (int(b[0] * w), int(b[1] * h)), (int(b[2] * w), int(b[3] * h)), (0, 140, 255), 2)
    lab = f"{t.get('id', 'table')} seats={t.get('seats')}"
    p = pts[0] if pts else (int(b[0] * w), int(b[1] * h))
    cv2.putText(img, lab, (p[0] + 4, p[1] + 18), cv2.FONT_HERSHEY_SIMPLEX, 0.6, (0, 255, 0), 2)
for c in res["chairs"]:
    cv2.rectangle(img, (int(c[0] * w), int(c[1] * h)), (int(c[2] * w), int(c[3] * h)), (255, 200, 0), 1)
cv2.imwrite(str(ROOT / "final/proof/screens/20-room-scan-yolo11n.png"), img)
