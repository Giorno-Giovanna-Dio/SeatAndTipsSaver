# Where we stopped (2026-12-19, paused when David had to leave)

## Done and live
- Slides: final/slides/Team03.pdf (submit this, due 12/20 23:59). Only "Concept video (link coming)" left on the last slide.
- Landing page: https://seatsaver-sigma.vercel.app (Vercel project "seatsaver", deploy from landing/).
- App (web): https://seatsaver-app.vercel.app (Vercel project "seatsaver-app", deploy from mobile/dist-web/).
- App (Expo Go): EAS update on channel "preview" — https://expo.dev/accounts/david-the-creator/projects/seatsaver/updates/81b0255e-7758-4a16-adc3-fd7d62c4f45a
- Video scenes rendered: S01–S05, S07–S10, S12–S16 in final/video/out/scenes/ (not in git; re-render with render/render.js). S06 = final/video/sample-scene.mp4.
- Branch final-deliverables pushed to the fork (main not merged yet — ask David).

## Unfinished (helpers stopped mid-way)
1. Presentation website present/ — stopped before index.html existed. Has config.js, device3d.js (three.js device), slides.js, styles.css, vendor/, media/. Next: finish index.html + slide engine, window.PRESENT render API, screenshots, then deploy to Vercel.
2. Proof run final/proof/ — receipts.json has 23 receipts (17 PASS, 5 PARTIAL, 1 NOT_REPRODUCIBLE: detection fps needs the board). Missing: RECEIPTS.md table and terminal "cards" PNGs. Then add receipts to slides + presentation.
3. Video: S11 (app scene, use final/app-screenshots/), then render the final video FROM the presentation site (David's choice: presentation is the backbone), mix vo/ + music, upload, put link in slides + landing.

## Decisions David made
- Presentation = arrow-key slides; video rendered from it; 3D device built in three.js (no model file).
- Proof = live run on this Mac.
- Leaked vapid key / db in repo: keep as is (class demo).
