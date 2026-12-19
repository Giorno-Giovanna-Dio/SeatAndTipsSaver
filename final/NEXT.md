# Where we are (2026-12-20)

## Hand in by 12/20 23:59
1. `final/slides/Team03.pdf` (29 pages, keep this exact name).
2. Concept video (music only, no voice) link: https://seatsaver-live.vercel.app/video  (file: `final/video/SeatSaver-concept-video.mp4`, subtitles: the `.srt` next to it).

## Live
- Presentation: https://seatsaver-live.vercel.app (arrow keys, S = speaker notes, ? = all keys). How to run offline: `present/README.md`.
- Landing page: https://seatsaver-sigma.vercel.app
- App: https://seatsaver-app.vercel.app, and Expo Go (EAS channel "preview").

The slides, video and both sites show the new three-app website (`docs/three-apps.md`). To take all pictures again: `python final/proof/scripts/take_screens.py`, then rebuild the deck and `build_video.py --only 07-customer,08-staff,09-tips,13b-proof`.
Kept on purpose: the real NFC clip and the Nov 21 room-test footage.
The Expo app has the same look as the guest website since 2026-12-20. Its pictures come from `mobile/scripts/verify_web.py` (`final/app-screenshots/`); video parts: `--only 11-app,13b-proof`.

## Left to do
- 12/21: hand in `final/report/Team03_Report.pdf` (source `report.html`, rebuild with `node final/report/build.js`, charts with `figs/make_figs.py`). Read it once first. Practise the talk.
- 12/25 23:55: PeerReview_03_41370034H.pdf and TeamEvaluation_03_41370034H.pdf.
- Try the app on a real phone in Expo Go (it opened and loaded live seats on David's iPhone on 12/20; walk through check-in, staff and admin once before the talk).
- Ask David: merge `final-deliverables` into `main`?

## Weak spots a professor could ask about (final/proof/RECEIPTS.md)
- A guest who leaves nothing behind and has not checked in loses the table after 5.5 min (51.3% of 1-10 min trips in simulation). Answer: check in to get 10 min.
- The laptop pulls camera video by default for the orange-shirt check (café network only, not stored).
- 5.2 frames/s: needs the board to show again; no saved log has this number.
- Offline buffer on Oct 19: the server half is proven again; there is no saved log of the board half.
- Room scan: the code runs, but found 0 tables in our small 640x360 clip.
- Room-test video shows Away at 13:57:31 on screen; our slides use the event-log time 13:57:27.
