# SeatSaver concept video: script (draft 1)

> **Dec 19 update:** the final video has no voice-over. It uses music only (`render/music.py`). The voice-over text below is kept as the optional subtitles.

- Length: **3:31.5** (16 scenes). Timings below come from the measured voice-over files in `vo/` (`vo/durations.txt`).
- Style: crowdfunding pitch. Warm, plain voice. Espresso background, copper accents, cream text (brand colors from `final/FACTS.md`).
- Every number and claim is from `final/FACTS.md`. Nothing here may be added unless it is in FACTS first.
- Voice-over text lives in `vo/lines.txt` (one line per scene). Change it there, then run `render/vo.sh` to remake the audio and new lengths.
- "MG" = motion graphic we render from HTML (like `sample-scene.mp4`). "KB" = slow zoom/pan on a still (Ken Burns).
- Every scene has a bottom caption bar with the on-screen text, so the video works with the sound off.

## Scene table

### S01 Hook · 0:00.0–0:10.0 (VO 8.4 s)
| Visual | On-screen text | Voice-over |
|---|---|---|
| MG: top view of a café table (same drawing style as S06). A bag and a laptop on one seat, nobody there. A clock spins. Then cut to the real camera frame `image47.png` (T1 Away, 13:59) with a slow push-in. | "Coming back in a minute… or gone for an hour?" | You finally find a seat in a busy café. But there's a bag on it, a laptop, and nobody there. Are they coming back in a minute, or gone for an hour? |

### S02 Problem · 0:10.0–0:21.5 (VO 9.9 s)
| Visual | On-screen text | Voice-over |
|---|---|---|
| MG: three cards pop in one by one (like deck p3), each with a small icon. | Title: "Café seats are shared, but nobody can see them." Cards: **Seat hogging** · **Away or gone?** · **No live info** | Café seats are shared, but nobody can see them. A bag can hold a seat for hours. A restroom break looks just like leaving. And you walk in with no idea which tables are free. |

### S03 Meet SeatSaver · 0:21.5–0:33.5 (VO 10.4 s)
| Visual | On-screen text | Voice-over |
|---|---|---|
| MG: logo reveal. Device render `image10.png` slides in with a soft shadow and slight 3D tilt. Then the five-step chain draws left to right. | "SeatSaver · Human-Centered Smart Seating for Cafés" → "Sense → Understand → Show → Act → Reward" → "Fair seats for everyone." | Meet SeatSaver: human-centered smart seating for cafés. One small AI camera, a live seat map on every phone, and one goal. Fair seats for everyone, with no nagging. |

### S04 The device · 0:33.5–0:45.0 (VO 9.9 s)
| Visual | On-screen text | Voice-over |
|---|---|---|
| MG: device render center, spec callouts draw out on thin lines. Then KB on the real mount photos `image20.jpg` / `image55.jpg` (portrait, in rounded frames side by side) and `image17.jpg` (team mounting it). | Callouts: "Realtek AMB82-mini" · "0.4 TOPS AI chip (NPU)" · "1080p, 130° wide camera" · "Wi-Fi + microSD" · "5 V USB: phone charger or power bank". Caption: "One camera over the table. No per-seat sensors." Small chip: "Room setup: laptop finds tables in ~15 frames, no firmware upload" | Inside is a Realtek AMB82-mini board, with its own AI chip and a wide-angle camera. Mount it high, and one camera covers the whole table. No sensors on every seat. |

### S05 Detection · 0:45.0–0:56.5 (VO 10.0 s)
| Visual | On-screen text | Voice-over |
|---|---|---|
| Real camera frames `image27.png` → `image35.png` (13:56, boxes drawn by the board), slow push-in, crossfade. Animated counters slide in on the right. Small inset of `docs/charts/tuning-occupied.png` at the end. | "YOLOv4-tiny on the board · 5.2 frames/s" · "People, bags, laptops" · "One anonymous ID per person" · "Counts as seated after 5 s" · inset: "3 s: 59% of walk-pasts marked · 5 s: 3%" | The board finds people, bags and laptops on its own, about five times a second. You only count as seated after five seconds, so people walking past don't take a table. |

### S06 Seat timers: away vs gone · 0:56.5–1:12.5 (VO 13.4 s, starts at +0.5 s)
| Visual | On-screen text | Voice-over |
|---|---|---|
| **Done: `sample-scene.mp4`.** MG: table T1 seen from above, person + bag with detection boxes, count-up ring, live state diagram Free → Occupied → Away → Released → Free with the "comes back" loop. | Title "Away is not gone." Captions: "Nobody there for 30 s → Away, not gone" · "Back from the restroom → still yours" · "5 min empty (10 with a bag) → Released" · "Empty 10 s → Free for the next guest". Small: "Timers sped up for this video" | Then simple timers keep it fair. If nobody is there for thirty seconds, the seat turns Away, not gone. Come back from the restroom, and it's still yours. Only after five minutes, or ten if you left a bag, is the table released. |

### S07 Customer journey · 1:12.5–1:31.5 (VO 17.8 s)
| Visual | On-screen text | Voice-over |
|---|---|---|
| MG: one phone frame center stage, screens slide like a story: seat map `image28.png` → QR card `test-room/qr/T1.png` being "scanned" (scan line) → my table `image18.png` (120 min) → reminder `docs/screenshots/customer/05-iphone-reminder.png` → points `image25.png` → booked `08-pixel-booked.png`. **Swap in Expo app screens once the app exists.** | "Live seat map" · "Scan QR → check in 120 min" · "Buy something → +60 min" · "Friendly reminder" · "+10 points for leaving on time, +5 after a reminder" · big: "No fines, ever." · "Book ahead: table held 10 min, camera confirms you arrived" | Customers see a live map of every table. Scan the table's QR code to check in for two hours, and buy something to add an hour. A friendly reminder comes before time is up. Leave on time and earn seat points. No fines, ever. Book ahead, and we hold your table for ten minutes, until the camera sees you arrive. |

### S08 Staff view · 1:31.5–1:41.5 (VO 8.6 s)
| Visual | On-screen text | Voice-over |
|---|---|---|
| Laptop frame with `14-laptop-staff.png`, then zoom into `image23.png` (live camera + Record). Three callout chips pop in. | "Live camera (café network only)" · "Record button (.mp4)" · "Mark free · End session · Print QR cards" | Staff get their own view: the live camera, every table's state, and a Record button. They can free a table, end a session, or print QR cards. |

### S09 Tip system · 1:41.5–2:02.5 (VO 19.7 s)
| Visual | On-screen text | Voice-over |
|---|---|---|
| MG part 1: lower-third citation card. Part 2: the 9-duty keypad (like deck p20); keys 1, 2, 3, 4 light up as the VO lists them. Part 3: formula builds as a counter: 10% → +1% (refill) → +2% (first visit within 3 min) = **13%**. Part 4: phone frame with checkout `image44.png` ("Suggested 13%"). Optional 3 s cut-in of `tip-system-walkthrough.mp4` Tip engine tab (~2:46) in a laptop frame. | "Service quality only weakly predicts tip size (Lynn & McCall, 2000)" · keypad labels: 1 Serve water · 2 Take order · 3 Serve food/drinks · 4 Refill drink · 5 Clear plates · 6 Clean/reset table · 7 Bring bill · 8 Special request · 9 Fix a problem · "10% + 1% + 2% = 13%" · "Kept between 5–20%" · "Tipping is always optional" | One more thing: tips. Research shows service quality only weakly predicts tip size. So our Tip Recommendation System logs the real work. The waiter taps duty numbers, one to nine. Water, order, food, one refill, and a first visit after one minute? The formula suggests thirteen percent. Tipping is always optional. |

### S10 Turning point: orange shirt v1 → NFC v2 · 2:02.5–2:19.5 (VO 15.5 s)
| Visual | On-screen text | Voice-over |
|---|---|---|
| Split screen. Left: "v1" card with real frame `image35.png` (waiter at T1, 13:56, no orange shirt); a copper cross fades over it. Right: **real clip `footage/iotclass-nfc-testing.mp4`** (all 11.2 s) inside an iPhone-style frame; the 16:9 space around it is filled with a blurred, darkened, copper-tinted copy of the same clip (no black bars). Tap moment ~2 s in: small ripple ring at the tap point. Keep the clip's real sound very low under the VO. | Left: "v1: camera looks for an orange shirt (≥10 s, ≥40% orange)" → "Room test: no orange shirt → nothing confirmed" · Right: "v2: NFC sticker on the table" → "Tap → waiter page opens with T1 filled in" · small honest line: "Real sticker, real iPhone · not yet linked to tip matching" | Our first idea was for the camera to spot the waiter's orange shirt. In the room test, the waiter wore no orange shirt, so nothing was confirmed. So we built version two: an NFC sticker on the table. Tap a phone, and the waiter page opens with the table already filled in. |

### S11 Mobile app (Expo) · 2:19.5–2:28.5 (VO 7.3 s)
| Visual | On-screen text | Voice-over |
|---|---|---|
| **Needs the Expo app screen recording.** Phone frame, 3 quick screens with swipe transitions. Placeholder until then: `landing/assets/app-*.webp`. | "New: SeatSaver mobile app · built with Expo" + the tab names the real app has | And now, SeatSaver is a mobile app too, built with Expo. The seat map, your table, booking and points, all in your pocket. **(Check against the real app; change the list of features if needed.)** |

### S12 Reliability & privacy · 2:28.5–2:43.5 (VO 13.5 s)
| Visual | On-screen text | Voice-over |
|---|---|---|
| MG part 1: Wi-Fi icon cuts out; 3 seat-event cards drop into a microSD icon; Wi-Fi returns; cards fly to the laptop in order, no duplicates. Part 2: shield icon with three short lines. | Title: "Keeps working when the network doesn't." · "microSD buffer · replays without duplicates · tested Oct 19: 3 events kept through a restart" · "IDs are anonymous and stay on the board" · "Only table states, counts and times are stored" · "Video only when staff press Record" | If Wi-Fi drops, seat events wait on a memory card and replay later, with no duplicates. And privacy comes first: IDs stay on the board, only table states and times are stored, and video is saved only when staff press Record. |

### S13 Real results · 2:43.5–3:06.5 (VO 21.5 s)
| Visual | On-screen text | Voice-over |
|---|---|---|
| MG part 1: horizontal timeline with four dots (like deck p15), each lighting up in its state color as the VO says it; behind it the real frames `image27` (Occupied) → `image48` / `image47` (Away) crossfade. Part 2: big counter 0 → 700 runs, then "0 wrong releases"; seven thin accuracy bars grow. | "Room test · Nov 21, 2026 · outdoor table T1 · 4 people" · "13:55:51 Occupied" · "13:57:27 Away (~30 s after leaving)" · "14:02:27 Released (5 min later)" · "14:02:38 Free (11 s later)" · "The timers ran as designed" · "700 noisy simulation runs · 0 wrong releases" · bars: normal stay 100.0% · restroom break 99.9% · bag left 99.9% · bag-only seat 98.5% · group of 3 100.0% · lights dimmed 99.9% · noisy detections 98.3% · small honest line: "Booking, points and tips: tested in simulation and rehearsal" | Does it work? On November twenty-first, we tested a real outdoor table with four people. They sat down: Occupied. They left: Away, thirty seconds later. Five minutes on: Released. Eleven seconds later: Free. In the room, the timers ran just as we designed them. And in seven hundred noisy simulation runs, not one seat was released by mistake. |

### S14 Vision / next steps · 3:06.5–3:15.5 (VO 7.5 s)
| Visual | On-screen text | Voice-over |
|---|---|---|
| MG: a road line with three milestone chips lighting up; the single table grows into a small room of four tables (the test-room layout style). | "Next: multi-table room test" · "Scored scenario runs in a real room" · "NFC tap linked to tip matching (signed tag link)" | Next, we want to test many tables at once, run scored tests in a real room, and connect the NFC tap to tip suggestions. |

### S15 Team · 3:15.5–3:22.0 (VO 5.3 s)
| Visual | On-screen text | Voice-over |
|---|---|---|
| MG: credit card on cream background, four names fade in one by one. | "Team 03 · CSC9017 IoT Applications and Practice · NTNU, Fall 2026" · 楊子葶 41447031S · 陳柔蓁 41371125H · 鍾岳熹 41370034H · 古立雄 61447093S | SeatSaver was built by Team 03, for IoT Applications and Practice at N T N U. |

### S16 Call to action · 3:22.0–3:31.5 (VO 6.2 s + 3 s hold)
| Visual | On-screen text | Voice-over |
|---|---|---|
| MG end card: logo, tagline, three tiles with QR codes: app, landing page, GitHub. Music swells and fades. | "Try the app: [Expo link TBD]" · "Visit: [landing page TBD]" · "Code: github.com/Giorno-Giovanna-Dio/SeatAndTipsSaver" · "SeatSaver · Fair seats for everyone." | Try the app, visit our page, and explore the code on GitHub. SeatSaver. Fair seats for everyone. |

## Production plan

**Pipeline (chosen): HTML/CSS motion graphics, rendered frame by frame in headless Chrome, encoded with ffmpeg.**

- Each scene is one HTML page in `render/scenes/` with a `render(t)` function. `render/render.js` steps t one frame at a time (1/30 s), takes a screenshot and pipes it to ffmpeg. Because time is stepped, not played, frames never drop and every render is identical.
- Real footage and stills are placed inside the HTML too (`<img>` / `<video>` seeked per frame), so phone frames, blurred side fills and captions all come from one tool.
- Why this and not the others: ffmpeg here has no text filter (`drawtext` is missing from this build), so text overlays in pure ffmpeg would not work. Remotion would also work but needs a React project and a big install; this setup uses Playwright + Chrome that are already on this Mac, and plain HTML that anyone on the team can edit. Speed: ~5 s of render time per 1 s of video (16 s scene took 85 s).
- Audio: `render/mix.sh` puts the scene's VO at its start time and the music bed under it, ducked (turned down) automatically while the voice speaks.

**Commands**
```
node render/render.js render/scenes/06-timers.html out.mp4             # render a scene (silent)
node render/render.js render/scenes/06-timers.html x --still 7.5 a.png # preview one frame
render/mix.sh out.mp4 vo/06-timers.wav 0.5 0 scene-with-audio.mp4      # add VO + music
render/vo.sh                                                           # remake all VO + print lengths
python3 render/music.py 215                                            # remake the music bed
python3 render/full_audio.py   # full 3:31.5 VO + music track (vo/full-vo-with-music.wav) + timeline.json
```
Playwright: `render.js` uses an existing Playwright install on this Mac; on another machine run `npm i playwright-core && npx playwright install chromium` first.

**Order of work for the final edit**
1. Build scenes S01–S05 and S07–S16 as HTML pages using `06-timers.html` as the template (shared `brand.css`, `lib.js`).
2. Drop in Expo screens (S07, S11) and landing URL + QR codes (S16) when ready.
3. Render each scene, join them in order with short 8-frame crossfades, lay the full VO (each line at its scene start + 0.4 s) and the music bed under it, export 1920x1080 30 fps H.264, AAC 192k, about −16 LUFS.
4. Burn-in captions are already part of each scene. Also export an `.srt` from `vo/lines.txt` for YouTube.

## Honesty checklist (from FACTS "Honest status")
- Say "tested in a real room" only for: camera detection, seat timers, website, staff view, offline buffer, and the NFC sticker tap.
- Booking, points and tip suggestions: shown as features, with the small line "tested in simulation and rehearsal" (S13).
- NFC: "real sticker, real iPhone · not yet linked to tip matching" (S10).
- No customer counts, sales or café partners: we have none. Don't add any.
