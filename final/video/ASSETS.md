# Concept video: asset inventory

> **Dec 19 update:** the final video has no voice-over. Its music is `music/cafe-lofi.wav`, an original track made by `render/music.py` (no samples, no downloads). Notes below about voice and `ambient-bed.wav` are for the older version.

Every picture and clip we can reuse, where it is, and which scene in `SCRIPT.md` uses it.
Paths are from the repo root. Sizes in pixels. Durations measured with `ffprobe`.

## 1. Video clips

| File | Length | Size | What it shows | Use in scene |
|---|---|---|---|---|
| `final/video/footage/iotclass-nfc-testing.mp4` | 0:11.2 | 720x1280 portrait, 29.97 fps, has sound | **Real footage.** An iPhone taps the NFC sticker on a table, a notification pops up, and the waiter page opens with T1 filled in | S10 (NFC, v2). Put the portrait clip in a phone frame with a blurred, brand-colored side fill. No black bars. |
| `docs/tip-system-walkthrough.mp4` | 4:32.8 | 1280x720, 25 fps, no sound | Animated tip-system walkthrough with 8 tabs (rough times): Whole system 0:00–0:55, Camera / shirt-color check 0:56–1:35, Waiter phone 1:36–2:10, Matching 2:11–2:45, Tip engine 2:46–3:10, Checkout 3:11–3:35, Learning 3:36–4:10, Admin 4:11–4:33 | S09 (short cut-ins of Waiter phone and Tip engine, 2–4 s each). It uses a teal palette that is not our brand. No longer in the video: S09 now shows the real website pages (`final/proof/scripts/take_screens.py`). |
| YouTube "testvideo" https://www.youtube.com/watch?v=nKMGRxYxNgc | ? | ? | Unknown test video. We can't download it. | **Ask the user for the original file.** Put it in `final/video/footage/`. |
| Room-test recording (6:38, Nov 21) | 6:38 | ? | Staff-view recording made with the Record button during the room test (`seatsaver-20261121-135540.mp4` shows in the staff screenshot). Not in the repo (there is no `backend/data/recordings/` folder in this clone). | **Ask the user for this file.** It would be the best real footage for S05, S06 and S13. The REC-stamped camera frames below likely come from it. |

## 2. Real photos and camera frames (room test, Nov 21)

| File | Size | What it shows | Scene |
|---|---|---|---|
| `final/slides/assets/image27.png` (= `landing/assets/cam-occupied.webp`) | 960x584 | Board camera, 13:56:05, two customers at T1, boxes drawn, "T1 Occupied" | S05, S13 |
| `final/slides/assets/image35.png` (= `cam-occupied-2.webp`) | 960x584 | 13:56:30, waiter (no orange shirt) standing at T1 | S10 (v1 failed), S13 |
| `final/slides/assets/image47.png` (= `cam-away.webp`) | 960x584 | 13:59:00, empty table, "T1 Away" | S01, S13 |
| `final/slides/assets/image48.png` (= `cam-away-2.webp`) | 960x584 | 13:58:00, people walking off, "T1 Away" | S13 |
| `final/slides/assets/image23.png` (= `landing/assets/staff-camera.webp`) | 1028x790 | Staff view: live camera, Record button, saved recording name | S08 |
| `final/slides/assets/image17.jpg` (= `landing/assets/room.webp`) | 1477x1108 | Teammates mounting the camera in a meeting room | S04 |
| `final/slides/assets/image20.jpg`, `image38.jpg`, `image55.jpg` (= `mount-1/2/3.webp`) | 1108x1477 portrait | Camera board taped high on a pillar / window frame | S04 (Ken Burns, portrait in a frame) |

## 3. Product render and diagrams

| File | Size | What it shows | Scene |
|---|---|---|---|
| `final/slides/assets/image10.png` (= `landing/assets/device.webp`) | 1004x1486, transparent | 3D render of the SeatSaver device (cream case, copper side, logo) | S03, S04 hero |
| `test-room/layout.png` / `layout.svg` | top view | Test-room top view, 4 tables, camera cone. Says "EXAMPLE VALUES". | Optional S04 (room setup). Keep the "example" label. |
| `test-room/qr/T1.png`, `test-room/qr/table-cards.pdf` | | QR card for table T1 | S07, S08 |
| `docs/charts/tuning-occupied.png` | | "5 s stops walk-pasts" chart (3 s → 59%, 5 s → 3%) | S05 (small inset) |
| `docs/charts/tuning-release.png` | | Release-time trade-off chart | Spare |
| `final/slides/assets/image51.png`, `image53.png` | 762x192 / 762x50 | Progress-bar graphics from the midterm deck | Not needed |
| `final/slides/assets/image1–56` (the 256x256 ones) | 256x256 | Icons from the midterm deck | Not needed; we draw icons in the motion graphics |

## 4. App and website screens (current web app)

All are phone screenshots in brand colors. They are the **website**, not the new Expo app.

| File | What it shows | Scene |
|---|---|---|
| `final/slides/assets/image28.png` (= `landing/assets/app-seatmap.webp`) | Seats right now: T1 Occupied, legend | S07 |
| `final/slides/assets/image18.png` (= `app-mytable.webp`) | My table: 120 min left, Buy and extend +60 min, Leaving | S07 |
| `final/slides/assets/image25.png` (= `app-points.webp`) | Seat points 10, streak, book-ahead unlocks, 10 min hold | S07 |
| `final/slides/assets/image21.png` (= `app-book.webp`) | Find a table / Book | S07 |
| `final/slides/assets/image42.png` (= `app-waiter.webp`) | Waiter log: duty keypad 1–9, T1 | S09 |
| `final/slides/assets/image44.png` (= `app-checkout.webp`) | Checkout: served by Waiter1, duties, suggested 13% | S09 |
| `final/slides/assets/image43.png` (= `app-staff.webp`) | Admin tables: suggested 13%, waiters today, flagged logs | S09 |
| `docs/screenshots/customer/01–13` | iPhone/Pixel flow: QR login, session, live map, away notice, reminder, extended, points, booked, reserved, no-show, my table | S07 (reminder = `05-iphone-reminder.png`, away notice = `04-iphone-away-notice.png`, booked = `08-pixel-booked.png`) |
| `docs/screenshots/customer/14-laptop-staff.png` | Staff view on a laptop | S08 |
| `docs/screenshots/tips/1–7` | Waiter pad, offline pad, waiter log, admin tips, checkout, checkout filled, thanks, admin after | S09 |
| `docs/screenshots/overview.png` | All screens side by side | Spare (end montage) |
| `landing/assets/nfc-tap.webp`, `nfc-page.webp`, `nfc-duties.webp` | Stills from the NFC clip | S10 poster frame, thumbnail |

## 5. Slide deck pages (rendered for the video)

`docs/slides/seatsaver-presentation.pdf` (22 pages) rendered at 1920x1080 (pdftoppm -r 192) to `final/video/stills/deck/deck-01.png` … `deck-22.png`.
Most useful as references for the motion graphics, or as fast cut-ins:
p3 problem cards · p4 Sense→Reward chain · p6 hardware specs · p8 seat-timer diagram · p9 room setup · p13 reliability and privacy · p15 room-test timeline · p16 lessons · p19 tip workflow · p20 nine duties + formula.

## 6. Made for the video (in this folder)

| File | What |
|---|---|
| `final/video/sample-scene.mp4` | Finished S06 seat-timer scene, 16 s, 1920x1080 30 fps, with voice and music |
| `final/video/vo/*.wav` | Voice-over, one file per scene (macOS voice "Samantha") |
| `final/video/vo/full-vo-with-music.wav` + `final/video/timeline.json` | Whole 3:31.5 soundtrack (all VO lines at their scene times, music ducked under) and the scene start/end times |
| `final/video/music/ambient-bed.wav` | Original ambient music, 3:35, made with ffmpeg (no license issues) |

## 7. Still needed

1. **Expo app screen recording** (stills are starting to appear in `final/app-screenshots/` from the app work: seats, sign-up, check-in, my table, extended, book; use those for S07/S11 once final) (iPhone, 1080x2340 or similar, 20–30 s): seat map → my table → booking → points. For S11 and to swap into S07.
2. **Landing page**: final URL and a 10 s scroll recording or a full-page screenshot, for S16.
3. **Expo app link** (Expo Go QR or store link), for the S16 QR code.
4. From the user: the 6:38 room-test recording, and the YouTube "testvideo" original file.
