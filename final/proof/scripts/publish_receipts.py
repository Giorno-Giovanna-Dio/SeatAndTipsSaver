"""From final/proof/receipts.json make (1) final/proof/RECEIPTS.md and (2) present/data/receipts.json + small images.
  python final/proof/scripts/publish_receipts.py      (needs Pillow)
"""
import json
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[3]
R = json.loads((ROOT / "final/proof/receipts.json").read_text())
OUT = ROOT / "present/data/receipts"
OUT.mkdir(parents=True, exist_ok=True)
for f in OUT.iterdir():
    f.unlink()

# deck slide number -> presentation slide id
SITE = {8: "hardware", 9: "detection", 10: "seatlogic", 11: "roomsetup", 12: "reliability", 13: "customers", 14: "customers",
        15: "staff", 16: "app", 18: "tipflow", 19: "formula", 20: "nfc", 22: "simresults", 23: "roomtest", 24: "lessons", 27: "status"}
SHORT = {"seat-logic-tests": "Seat timers: 35/35 checks", "sim-700": "700 runs, 0 wrong releases", "sim-tuning": "3 s vs 5 s tuning",
         "backend-pytest": "129 server tests pass", "e2e-seat-map": "Live seat map", "e2e-checkin": "Check-in, 120 min", "e2e-extend": "Extend +60 min",
         "e2e-reminder": "Friendly reminder", "e2e-leave-points": "Leave on time: points", "e2e-booking": "Booking held 10 min",
         "waiter-duties": "Waiter duties 1-9", "tip-13": "The 13% tip example", "tip-rehearsal": "Tip system, end to end", "staff-admin-view": "Staff and admin view",
         "offline-replay": "Offline replay", "firmware-compile": "Firmware compiles", "room-scan": "Room scan", "detection-fps": "5.2 frames/s",
         "board-detection-log": "Board detection log", "room-test-video": "Room test video", "room-test-lesson-zone": "Missed backpack lesson",
         "nfc-tap": "NFC tap on an iPhone", "tuning-charts": "Tuning charts", "expo-app": "Expo app: 10/10 checks"}
MARK = {"PASS": "Proven", "PARTIAL": "Partly proven", "NOT_REPRODUCIBLE": "Needs the board"}

site, rows = [], []
for r in R:
    item = {k: r[k] for k in ("id", "claim", "status", "caption")} | {"slide": SITE[r["slide"]], "short": SHORT[r["id"]]}
    src = ROOT / r["file"] if r["file"] else None
    if src:
        assert src.exists(), src
        if src.suffix == ".png":
            im = Image.open(src).convert("RGB"); im.thumbnail((1100, 1500)); im.save(OUT / f"{r['id']}.webp", quality=80)
            item["image"] = f"data/receipts/{r['id']}.webp"
        else:
            item["text"] = src.read_text(errors="replace")[:1600]
    site.append(item)
    link = f"[open](../../{r['file']})" if r["file"] else "none"
    rows.append(f"| {r['slide']} | {r['claim']} | **{MARK[r['status']]}** | {r['caption']} | {link} |".replace("\n", " "))

(ROOT / "present/data/receipts.json").write_text(json.dumps(site, indent=1, ensure_ascii=False) + "\n")
n = {s: sum(r["status"] == s for r in R) for s in MARK}
(ROOT / "final/proof/RECEIPTS.md").write_text(f"""# Receipts: what we claimed, and the proof

Everything here was run again on one Mac on 2026-12-19. **{n['PASS']} proven, {n['PARTIAL']} partly proven, {n['NOT_REPRODUCIBLE']} needs the camera board.**
"Slide" is the page number in `final/slides/Team03.pdf`. Raw output is in `logs/`, the scripts are in `scripts/`.

| Slide | Claim | Result | What we saw | Proof |
|---|---|---|---|---|
""" + "\n".join(rows) + "\n")
print(n, len(site), "receipts")
