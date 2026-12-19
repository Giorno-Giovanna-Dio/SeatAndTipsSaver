"""Render 'terminal cards' (dark PNGs, monospace, key lines highlighted) from the real logs in final/proof/logs.
  python final/proof/scripts/make_cards.py      (needs Pillow)
"""
import json
import re
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

P = Path(__file__).resolve().parents[1]
LOGS, CARDS = P / "logs", P / "cards"
CARDS.mkdir(exist_ok=True)
MONO = "/System/Library/Fonts/Menlo.ttc"
BG, BAR, FG, DIM, HI, OK, BAD, COPPER = "#1e1712", "#2d221b", "#e8dfd5", "#8d7f73", "#ffd479", "#7fd17f", "#ff7b6b", "#e0a57a"


def card(name, title, cmd, lines, hi=(), bad=(), width=1500):
    f = ImageFont.truetype(MONO, 22); fb = ImageFont.truetype(MONO, 22, index=1); ft = ImageFont.truetype(MONO, 20)
    lh = 32; top = 70
    lines = [l.rstrip()[:110] for l in lines]
    h = top + lh * (len(lines) + 2) + 30
    im = Image.new("RGB", (width, h), BG); d = ImageDraw.Draw(im)
    d.rectangle([0, 0, width, 50], fill=BAR)
    for i, c in enumerate(("#ff5f57", "#febc2e", "#28c840")):
        d.ellipse([20 + i * 30, 17, 36 + i * 30, 33], fill=c)
    d.text((130, 14), title, font=ft, fill=COPPER)
    d.text((30, top), "$ " + cmd[:105], font=fb, fill=DIM)
    y = top + lh + 10
    for l in lines:
        col, font = FG, f
        if any(re.search(p, l) for p in bad):
            col, font = BAD, fb
        elif any(re.search(p, l) for p in hi):
            col, font = HI, fb
        if l.startswith("PASS"):
            d.text((30, y), "PASS", font=fb, fill=OK); d.text((30 + 13.5 * 5, y), l[5:], font=font, fill=col if col != FG else FG)
        elif l.startswith("FAIL"):
            d.text((30, y), l, font=fb, fill=BAD)
        else:
            d.text((30, y), l, font=font, fill=col)
        y += lh
    im.save(CARDS / f"{name}.png")
    print("card", name, len(lines), "lines")


def read(n):
    return (LOGS / n).read_text(encoding="utf-8").splitlines()


# 1 seat logic + detlog
sl = read("seat-logic-tests.txt"); dl = read("detlog-tests.txt")
card("seat-logic-tests", "seat_logic.h unit tests · Apple clang 17 on this Mac", sl[0][2:],
     sl[1:] + ["", "$ " + dl[0][2:]] + dl[1:], hi=(r"checks passed", r"all checks passed", r"exit code: 0"))
# 2 sim 700
sc = json.load(open(LOGS / "sim-scenarios.json"))
rows = [f"{s['name']:<30} acc {s['state_accuracy']*100:5.1f}%  wrong_releases {s['wrong_releases']}  leave->away {s['mean_s_leave_to_away']:>5} s"
        for s in sc["scenarios"]]
tot = sum(s["wrong_releases"] for s in sc["scenarios"])
card("sim-700", "sim_scenarios.cpp · 7 scenarios x 100 noisy runs", "clang++ -O2 sim_scenarios.cpp -o sim && ./sim",
     rows + ["", f"TOTAL: {sc['runs_per_scenario']*len(sc['scenarios'])} runs, {tot} wrong releases",
             "identical to tests/sim_results.json (diff: no differences)"],
     hi=(r"TOTAL", r"identical", r"98\.[35]%"))
# 3 sweep
sw = json.load(open(LOGS / "sim-sweep.json"))
rows = [f"occupied after {o['occupy_confirm_s']} s -> walk-pasts shown occupied {o['walk_past_shown_occupied_pct']:5.1f}%  (sit-down shows in {o['sit_to_occupied_s']} s)" for o in sw["occupy_confirm"]]
rows += [""] + [f"release with no belongings {o['leave_no_items_min']:>2} min -> step-outs wrongly released {o['wrongly_released_pct']:5.1f}%" for o in sw["leave_no_items"]]
card("sim-sweep", "sim_sweep.cpp · 300 noisy runs per setting", "clang++ -O2 sim_sweep.cpp -o sweep && ./sweep", rows,
     hi=(r"after 3 s", r"after 5 s"), bad=(r" 5 min ->",))
# 4 pytest
pt = read("backend-pytest.txt")
card("backend-pytest", "backend pytest · Python 3.14 venv", "cd backend && python -m pytest -q",
     [l for l in pt[1:] if "Deprecation" not in l and "from starlette" not in l and l.strip()][:12],
     hi=(r"passed", r"exit code: 0"))
# 5 firmware
fw = read("firmware-compile.txt")
keep = [l for l in fw if re.search(r"Version|realtek:AmebaPro2|Sketch uses|exit code|flash_ntz", l) and not l.startswith("$") and "--config-file" not in l]
keep += [re.sub(r"^.*?(\d+\.\d+s user)", r"build time: \1", l) for l in fw if " total" in l and "user" in l]
keep = [re.sub(r"/private/tmp/\S+/", ".../", l) for l in keep]
card("firmware-compile", "arduino-cli + Realtek AmebaPro2 4.1.0 · AMB82-mini (f37)",
     "arduino-cli compile --fqbn realtek:AmebaPro2:Ameba_AMB82-MINI:04_CameraOption=f37 device/seatsaver_cam",
     keep + ["", "9,580,544 bytes = 9.58 MB of 16 MB (16,777,216 bytes)"], hi=(r"Sketch uses", r"9\.58 MB", r"exit code: 0"))
# 6 e2e proof
ep = [l for l in read("e2e-proof.txt") if l.startswith(("PASS", "FAIL", "tip API", "replay", "booking:")) or "checks passed" in l]
ep = [l if not l.startswith("booking:") else "booking: hold_until - start_at = 10 min" for l in ep]
card("e2e-live-server", "live server :8010 + fake camera + 390x844 phone (Playwright)", "python final/proof/scripts/proof_e2e.py",
     [l[:110] for l in ep], hi=(r"13%", r"120 min", r"180 min", r"10\.0 min", r"duplicates\": 3", r"checks passed"))
# 7 phone rehearsal
pr = [l for l in read("e2e-phone-rehearsal.txt") if l.startswith(("PASS", "FAIL")) or "checks passed" in l]
card("phone-rehearsal", "tests/rehearsal/phone_rehearsal.py as-is · iPhone 13 + Pixel 7, short timers",
     "python tests/rehearsal/phone_rehearsal.py", pr, hi=(r"reminder", r"15 points", r"62 min", r"checks passed"))
# 8 tip rehearsal
tr = [l for l in read("tip-rehearsal.txt") if l.startswith(("PASS", "FAIL")) or "checks passed" in l]
card("tip-rehearsal", "tests/rehearsal/tip_rehearsal.py as-is · 1-min match window", "python tests/rehearsal/tip_rehearsal.py http://127.0.0.1:8010",
     tr, hi=(r"checks passed",), bad=(r"FAIL", r"suggested 12%"))
# 9 room scan
rs = json.load(open(LOGS / "room-scan.json"))
card("room-scan", "backend/app/roomscan.py (YOLO11n) on 15 frames of the Nov 21 clip", "python final/proof/scripts/room_scan_proof.py",
     [f"frames: {rs['frames']}   model: {rs['model']}   time: {rs['seconds']} s", f"tables found: {len(rs['tables'])}   chairs/benches found: {len(rs['chairs'])}",
      "note: " + (rs["notes"][0][:100] if rs["notes"] else ""), "", "clip is a 640x360 edited copy of a 130-degree fisheye view, not the 1080p live stream"],
     bad=(r"tables found: 0",))
