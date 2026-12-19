import json
from pathlib import Path
P = Path(__file__).resolve().parents[1]
R = [
 ("seat-logic-tests", "Seat timers: free -> occupied (5 s) -> away (30 s) -> released (5/10 min) -> free (10 s); restroom break keeps the seat", 10, "PASS", "final/proof/cards/seat-logic-tests.png", "35/35 seat-logic checks and the detection-log check pass, compiled with Apple clang on this Mac."),
 ("sim-700", "700 noisy simulated runs, 0 wrong releases, accuracy 98.3-100% per scenario, leaving noticed ~30 s", 22, "PASS", "final/proof/cards/sim-700.png", "Fresh run = tests/sim_results.json exactly: 700 runs, 0 wrong releases, leave->away 29.6-29.9 s (41.3 s with false detections)."),
 ("sim-tuning", "Occupied-after 3 s let 59% of walk-pasts mark a table; 5 s -> 3%", 22, "PASS", "final/proof/cards/sim-sweep.png", "Fresh sweep: 3 s -> 58.3% (repo file 58.7%), 5 s -> 3.0%. Small gap = Mac's C++ library makes slightly different random numbers."),
 ("backend-pytest", "Server rules (check-in, extend, reminders, booking, no-show, points, tips, replay, hashed passwords) are tested", 27, "PASS", "final/proof/cards/backend-pytest.png", "129 passed in 13 s (Python 3.14, fresh venv)."),
 ("e2e-seat-map", "Live seat map follows the camera: Occupied / Away / Released / Free, no reload", 13, "PASS", "final/proof/screens/02-map-T1-occupied.png", "Fake camera (scripts/fake_device.py) sent each state; the 390x844 phone map changed live each time (screens 01-05)."),
 ("e2e-checkin", "Scan table QR, sign up, check in for 120 min", 13, "PASS", "final/proof/screens/07-checkin-120min.png", "/checkin?table=T2 -> account created -> countdown '120 min'."),
 ("e2e-extend", "Buy something to extend +60 min", 13, "PASS", "final/proof/screens/08-extended-plus60.png", "Countdown 120 min -> 180 min after 'Buy and extend +60 min'."),
 ("e2e-reminder", "Friendly reminder before time runs out", 13, "PASS", "final/proof/rehearsal/phone/05-iphone-reminder.png", "Short timers (3-min session): '2 minutes left' notification sent and shown on the phone."),
 ("e2e-leave-points", "Leave on time: +10 points, +5 more after a reminder; table freed", 14, "PASS", "final/proof/rehearsal/phone/07-iphone-points.png", "Leave after the reminder gave 15 points (ledger: +10 'Left on time', +5 'Released after a reminder'); other phone saw T1 Free."),
 ("e2e-booking", "Book ahead, table held 10 min, others see Reserved, no-shows released", 14, "PASS", "final/proof/screens/13-booking-hold-10min.png", "Normal timers: hold_until - start = 10.0 min, other phone shows Reserved. No-show release proven in the short-timer rehearsal."),
 ("waiter-duties", "Waiter taps duty numbers 1-9; camera visit confirms the log", 18, "PASS", "final/proof/screens/09-waiter-duties-1234.png", "Duty pad has 9 keys; log '1 2 3 4' at T2 confirmed by a fake-camera visit."),
 ("tip-13", "Example: water, order, food, one refill, fast first visit -> 10 + 1 + 2 = 13%", 19, "PASS", "final/proof/screens/11-checkout-tip-13.png", "Server suggested 13% (options 10/13/15): '+1% extra effort (1 refill)', '+2% quick first visit'."),
 ("tip-rehearsal", "Tip workflow end to end incl. offline waiter log, flagged log, admin view", 18, "PASS", "final/proof/cards/tip-rehearsal.png", "14/14 pass. The first run found a real bug (after a QR scan, Save jumped the waiter pad back to the scanned table); we fixed it in website/app.js and ran it again."),
 ("staff-admin-view", "Staff view (tables, camera, record) and admin tips page", 15, "PASS", "final/proof/screens/16-admin-tips.png", "Staff login works; admin tips page lists the checkout and waiter Mei (screens 15-16)."),
 ("offline-replay", "microSD buffers seat events and replays them without duplicates", 12, "PARTIAL", "final/proof/logs/e2e-proof.txt", "Server side proven: 3 old events stored as 'replay', the same 3 resent = 3 duplicates. The board's microSD part needs the board; no Oct 19 log is in the repo."),
 ("firmware-compile", "Firmware compiles for AMB82-mini: 9.58 MB of 16 MB", 8, "PASS", "final/proof/cards/firmware-compile.png", "arduino-cli 1.6.1 + AmebaPro2 4.1.0: 'Sketch uses 9580544 bytes (57%) ... Maximum is 16777216 bytes.'"),
 ("room-scan", "Laptop runs YOLO11n on ~15 frames and finds table + benches", 11, "PARTIAL", "final/proof/cards/room-scan.png", "The scan code runs (15 frames, 0.44 s) but finds 0 tables on the 640x360 fisheye clip; not tested on the live 1080p stream."),
 ("detection-fps", "YOLOv4-tiny on the NPU at 5.2 frames/s (65 ms)", 9, "NOT_REPRODUCIBLE", "", "Needs the AMB82-mini board; no serial log with fps=5.2 is in the repo."),
 ("board-detection-log", "One anonymous ID per person; bags detected", 9, "PASS", "tests/board-detection-log-2026-11-18.md", "Real board log, Nov 18: 19 anonymous person IDs, 1 ID break, a backpack seen for 16 s."),
 ("room-test-video", "Nov 21 room test: Occupied -> Away ~30 s after leaving", 23, "PARTIAL", "final/proof/frames/room-4-away-135731.png", "Burned-in overlay: Occupied at 13:55:55, table empty by 13:57:02, Away at 13:57:31. 4 s later than FACTS times; Released/Free and the '2 s' delay are not in this 2-min clip."),
 ("room-test-lesson-zone", "Lesson: zone too small, backpack on the bench missed", 24, "PASS", "final/proof/frames/room-3-left-still-occupied.png", "13:57:02 frame: people gone, backpack still on the bench, outside the T1 box."),
 ("nfc-tap", "NFC sticker tap opens the waiter page with T1 filled in (iPhone)", 20, "PASS", "final/proof/frames/nfc-3-waiter-page-T1.png", "Frames at 1.5 s / 4.5 s / 10.5 s: phone on the sticker -> link pops up -> waiter page with T1 and duties 1-9."),
 ("expo-app", "Expo app: live seats, check-in, extend, booking, tip and points on the same server", 16, "PASS", "final/app-screenshots/05-my-table.png", "10/10 end-to-end checks on the web build against the live server. It also opened on a real iPhone in Expo Go and loaded the live seats; check-in is not yet tested on the phone."),
 ("tuning-charts", "Tuning charts behind the 5 s / 5 min choice", 22, "PASS", "docs/charts/tuning-occupied.png", "Charts in the repo; numbers re-made by the fresh sweep (sim-tuning)."),
]
out = [dict(id=a, claim=b, slide=c, status=d, file=e, caption=f) for a, b, c, d, e, f in R]
(P / "receipts.json").write_text(json.dumps(out, indent=1, ensure_ascii=False) + "\n")
print(len(out), {s: sum(o["status"] == s for o in out) for s in ("PASS", "PARTIAL", "NOT_REPRODUCIBLE")})
