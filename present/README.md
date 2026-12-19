# SeatSaver live presentation

Open the live site, or run it on this laptop (works with no internet):

```bash
python3 -m http.server 5190
```

Run that from the repo root, then open http://localhost:5190/present/ and press F for full screen.

| Key | What it does |
|---|---|
| → or Space / ← | Next / previous slide |
| O | All slides |
| S | Speaker window: your notes, a timer, the next slide |
| R | Receipts (proof) for this slide |
| P | Play this slide again |
| B | Black screen |
| ? | All keys |

Things to click: turn the 3D device by dragging it, take it apart on "Hardware" (E), try the seat timers on "Seat logic", change duties on "Tip formula".

## Live seat map slide

Start the server and fake camera as in `final/APP_NOTES.md`, but set `CORS_ORIGINS="http://localhost:5190"`.
Without a server the slide replays the recorded Nov 21 states and says so.

## Files

- `slides.js` slide content, `app.js` engine, `device3d.js` the 3D camera, `config.js` settings and links.
- `deploy.sh --prod` puts it on Vercel. The animation frames it copies come from `final/video/out/clips/`, which is not in git (how to remake them: `final/video/ASSETS.md`).
- The concept video is rendered from this site: `final/video/render/build_video.py`.
