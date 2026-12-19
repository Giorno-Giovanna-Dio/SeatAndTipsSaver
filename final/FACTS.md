# SeatSaver — single source of truth (final deliverables)

Every deliverable (slides, Expo app, landing page, concept video, report) uses ONLY these facts and words.
If you need a number that is not here, find it in the repo and add it here with its source file.

## Identity
- Product: **SeatSaver** — "Human-Centered Smart Seating for Cafés", plus a **Tip Recommendation System**.
- Tagline: "Fair seats for everyone."
- Course: CSC9017 IoT Applications and Practice (NTNU, Fall 2026), **Team 03**.
- Team (all names must appear on slides/video): 楊子葶 41447031S · 陳柔蓁 41371125H · 鍾岳熹 41370034H · 古立雄 61447093S
- Brand colors: espresso `231812` (dark bg), copper `B0673A` (accent), cream `FAF6F1` (light bg), ink `2B1D14` (text),
  state colors: free `3E8E41`, occupied `B5532F`, away `D49A2A`, released `7A4A2A`, reserved `4A6FA5`.

## Problem (3 pains)
1. Seat hogging: a bag or laptop keeps a seat for hours while its owner is away.
2. Away or gone? A restroom break looks the same as leaving. Releasing too early is unfair; too late wastes seats.
3. No live info: customers walk in without knowing which tables are free, held, or about to free up.
Design question: How can technology help people share limited café seating more fairly, without nagging them?

## Solution: Sense → Understand → Show → Act → Reward
- Sense: one AI camera over the table finds people and bags on the board itself (no per-seat sensors).
- Understand: seat timers decide occupied, away, or released.
- Show: live seat map on any phone; staff view with the camera.
- Act: scan the table QR to check in, extend, leave or book ahead.
- Reward: seat points for leaving on time. No fines, ever.

## Hardware
- Realtek **AMB82-mini** (RTL8735B): 500 MHz MCU + **0.4 TOPS NPU**; JXF37 camera 1080p, 130° wide-angle;
  dual-band Wi-Fi; real-time clock; microSD offline buffer; 5 V USB power (phone charger or power bank).

## Detection (measured)
- **YOLOv4-tiny on the NPU, 5.2 frames/s (65 ms per frame)**.
- One anonymous ID per person, kept across frames; a person counts for a table after **5 s**.
- Bags and laptops are detected too, so a "saved" seat is told apart from an empty one.

## Seat logic (timers)
Free →(person 5 s)→ Occupied →(nobody 30 s)→ Away →(5 min nothing left / 10 min with a bag)→ Released →(empty 10 s)→ Free.
- Comes back while Away → Occupied again (restroom break never loses the seat).
- Checked-in customers keep a 10-minute grace; checking out on the phone frees the table as soon as the camera sees it empty.

## Room setup
Mount camera high → laptop runs **YOLO11n on ~15 frames** to find table + benches → staff fix boxes and seat counts → board downloads the layout over Wi-Fi (no firmware upload).

## Software
- Camera board firmware (Arduino, AmebaPro2 core 4.1.0) → **laptop server: Python · FastAPI · SQLite** → website (any phone browser) + **Expo mobile app (new, final)**.
- Customer: seat map, QR check-in (**120 min**, buy something to extend **+60 min**), reminders, booking, seat points, own account (password stored hashed).
- Booking: free-soon prediction, hold **10 min**, camera confirms arrival, no-shows released.
- Points: +10 for leaving on time, +5 more if you leave after a reminder; streaks unlock booking further ahead and longer holds. No fines.
- Staff: live camera (café network only), Record button (.mp4), mark table free / end session, phone address + printable QR cards.
- Reliability: board finds the server itself on the Wi-Fi; Wi-Fi runs in a background task so detection never waits;
  microSD buffers seat events and replays them without duplicates (proven Oct 19: 3 events kept through a restart);
  fixed https address (Tailscale Funnel) for phones on mobile data.
- Privacy: IDs are anonymous and stay on the board; only table states, counts and times are stored; video is saved only when staff press Record. No cameras images stored otherwise.

## Tip Recommendation System
- Why: service quality only weakly predicts tip size (Lynn & McCall, 2000, meta-analysis), so tips can reward the wrong things. SeatSaver reuses the same camera to log real effort.
- Workflow: 1 waiter taps duty numbers on phone → 2 camera sees an **orange shirt** at that table for **≥10 s** = a visit (server checks shoulder area, **≥40% orange pixels**) → 3 match log and visit within **±3 min** → 4 formula suggests a tip % → 5 customer sees who served them and what was done, picks a tip, leaves a review → 6 every checkout becomes training data.
- Duties: 1 Serve water · 2 Take order · 3 Serve food/drinks · 4 Refill drink · 5 Clear plates · 6 Clean/reset table · 7 Bring bill/payment · 8 Special request · 9 Fix a problem.
- Formula: base **10%**; **+1%** per confirmed 4, 8 or 9 (max +5%); **+2%** first visit within 3 min; **−2%** first visit after 10 min; kept **5–20%**. Example: water, order, food, one refill, first visit after 1 min → 10 + 1 + 2 = **13%**.
- No match → log flagged for admin. Nothing logged → customer can still tip the standard 10% to the team. Tipping always optional.
- **NFC table tag (v2 of waiter check-in, tested with a real sticker):** the orange-shirt check failed in the Nov 21 room test,
  so we added an NFC sticker on each table. A waiter taps their phone on the sticker → the phone pops up the link → the
  waiter page opens with the table (T1) already filled in, ready to tap duties 1–9. Proven on an iPhone with a real NFC
  sticker (footage: final/video/footage/iotclass-nfc-testing.mp4, 11 s). Web demo: https://stupendous-douhua-9b0ade.netlify.app/
  Honest scope: the NFC demo page is a standalone web demo (no server); the tag proves the waiter's phone was at that
  table. Not yet wired into the FastAPI tip matching, and the tag link alone can be copied (future: signed/rotating tag URL).
  Story to tell: camera orange-shirt check = v1 (failed in room: no shirt) → NFC tap = v2 (works, cheap, no camera needed for waiters).

## Results
- Simulation (`tests/sim_results.json`, 100 noisy runs per scenario, 700 total): **0 wrong releases**; leaving noticed **~30 s** after the person goes.
  State accuracy: normal stay 100.0% · restroom break 99.9% · bag left 99.9% · bag-only "saved" seat 98.5% · group of 3 100.0% · lights dimmed (45% missed detections) 99.9% · noisy false detections 98.3%.
- Tuning: occupied-after 3 s let 59% of walk-pasts mark a table occupied; **5 s → 3%** (chosen).
- Real room test, **Nov 21, 2026**, outdoor table T1 (4 seats, two benches), 4 people (1 admin, 2 customers, 1 waiter):
  13:55:51 Occupied (sat down) → 13:57:27 Away (~30 s after leaving) → 14:02:27 Released (5 min later) → 14:02:38 Free (11 s later).
  Each change reached the laptop **within 2 s**; both customers left a 5-star review; 6:38 of video recorded.
- Lessons: zone too small (backpack on bench missed) → redo zone with benches; waiter wore no orange shirt → no duties confirmed, no tip suggested → standard 10% team tip + waiter reminder; QR cards pointed to the wrong address → fixed; board reload restarted T1 at free → server now resets tables on board reload.

## Honest status (say this, don't overclaim)
- Built and tested in a real room: camera detection, seat timers, website, staff view, offline buffer.
- Built, tested only in simulation / rehearsal scripts: booking, points, tip system (orange-shirt retest not yet done in a room).
- New for the final: Expo mobile app, landing page, polished concept video.
- Expo app (mobile/, Expo SDK 58): Seats (live, polls every 3 s), My table (check in 120 min, +60), Book (hold 10 min), Points, Checkout + tip, Settings, demo mode with clear banner, deep link seatsaver://table/T1.
  Verified: mobile/scripts/verify_web.py 10/10 PASS on the web build against the live FastAPI server + fake camera (checkout showed "Suggested tip: 13%"). Not yet run on a physical phone.
- Backend tests on Mac: pytest 107 passed, 5 skipped (need OpenCV).
- Built and tested for real (small): NFC sticker tap opens the waiter page with the table filled in (iPhone).
- Not done: multi-table room test, scored scenario runs in a real room, NFC wired into the server's tip matching.

## Links (fill in when live)
- GitHub: https://github.com/Giorno-Giovanna-Dio/SeatAndTipsSaver
- Landing page: https://seatsaver-sigma.vercel.app
- Expo app (web, demo mode online): https://seatsaver-app.vercel.app
- Expo Go update (scan QR in Expo Go): https://expo.dev/accounts/david-the-creator/projects/seatsaver/updates/81b0255e-7758-4a16-adc3-fd7d62c4f45a
- Concept video: TBD

## Added Dec 19 (evening)
- Live presentation: https://seatsaver-live.vercel.app (32 slides, 13/13 automatic checks). Concept video: https://seatsaver-live.vercel.app/video (3:55).
- Server tests now: 129 passed, 0 skipped (with OpenCV installed). Tip rehearsal 14/14 after fixing the waiter-pad table bug in website/app.js.
- Proof re-run: 20 proven, 3 partly proven, 1 needs the board (final/proof/RECEIPTS.md).
- Student IDs are only in the PDF slides and repo notes, not on the public websites or in the video.

## Added Dec 19 (night, for the report)
- Policy comparison at 5.2 frames/s, 1000 runs each (`device/tests/sim_ablation.cpp` -> `tests/sim_ablation.json`), trips of 1-10 min:
  bag left behind: 51.3% wrongly released if bags are ignored, 0% with SeatSaver. Nothing left behind: still 51.3% (check in to get 10 min).
- "A restroom break never loses the seat" is only true within the limit: 5 min with nothing left, 10 min with a bag or after check-in.
- Load test on this Mac (`tests/load_results_2026-12-19.json`): 60 live maps, 12,000 of 12,000 updates delivered, 4.0 ms median, 14.3 ms p95, no Wi-Fi involved.
- Video is pulled by the laptop by default for the orange-shirt check (about 2 pictures/s, café network, not stored). Do not say "no picture leaves the board" without this.
- Room test: the backpack was outside the zone, so the 5 min rule ran where the 10 min rule was meant.
- NFC: the server can bind a tag to a table and refuse a log from the wrong tag; a tap does not yet confirm a visit.
- Simulated noise: "15% missed" is the base rate; with bursts about 45% of person detections are missing overall ("dim light": about 64%).
- The only saved board log (Nov 18) saw people about once per second, which is about 80% missed at 5.2 frames/s. The real miss rate is not measured.
- Room-test clip: T1 starts as Away (earlier use), not Free. The event log of that day is not saved, and "within 2 s" is from notes only (the clip shows about 3 s).
- The board's RTSP video has no password: keep it on a network guests cannot join.
