# SeatSaver app + backend on a Mac (notes for the final)

Last checked: 2026-12-19 on macOS, Python 3.14, Node 22.

## 1. Start the backend on the Mac

Run once (makes `backend/.venv` and installs the packages):

```bash
cd backend
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
```

Start the server (window 1). This uses the 4-table demo room and its own database, like `start_all -Fake` on Windows,
so the real room data is not touched:

```bash
cd backend
SEATSAVER_ZONES=../test-room/zones-demo.json SEATSAVER_DB=data/seatsaver-demo.db CAMERA_SOURCE=test \
CORS_ORIGINS="http://localhost:8081,http://localhost:8090" \
.venv/bin/python -m uvicorn app.main:app --host 0.0.0.0 --port 8000
```

- `CORS_ORIGINS` is only needed for the app running **in a browser** (Expo web). Phones in Expo Go don't need it.
- Check it: open http://127.0.0.1:8000/api/health → `{"ok":true}`. The website is at http://127.0.0.1:8000/.
- Staff login is `admin` / `admin` by default (fine on your own Wi-Fi only).

Start the fake camera (window 2), from the repo root. It makes seats change every few seconds:

```bash
backend/.venv/bin/python -u scripts/fake_device.py --url http://127.0.0.1:8000 --interval 3
```

Phones on the same Wi-Fi use `http://<Mac IP>:8000`. Find the Mac IP with `ipconfig getifaddr en0`
(it was `172.17.20.34` on the day of testing; it changes per network). macOS may ask to allow Python to accept
incoming connections: click Allow.

## 2. Backend tests (pytest)

```bash
cd backend
.venv/bin/python -m pytest -q
```

Result on this Mac: **107 passed, 5 skipped, 1 warning in 7.45s**.
The 5 skips all need OpenCV (`cv2`), which `requirements.txt` doesn't install (start_all.ps1 installs it on Windows):
test_recorder, test_waiters, test_address (2), test_api:360. To run them too: `.venv/bin/pip install opencv-python-headless`.
The JS tests in `backend/tests/*.test.js` belong to the unused Node backend and were not run.

## 3. The Expo app (`mobile/`)

Expo SDK 58, TypeScript, Expo Router (guest tabs: Seats, Book, My table, Points; plus Check out and Settings).
Tap the name under "SeatSaver" (top left) to switch between Guest, Staff (Log, Activity, Earnings) and Admin (Overview, Orders, Tips).
Each login screen shows a demo account with a "Use demo account" button: guest `demo@example.com` / `seatsaver`, staff `Mei` / `2468`,
admin `admin` / `admin`. The guest and Mei are created on the server the first time. Admin login only works on the café Wi-Fi.
Live camera, room setup, table links and the room test stay on the admin website. Test: `mobile/scripts/verify_roles.py` (13 checks).
It uses the same endpoints and login as the website (`website/app.js`): `POST /api/auth/signup|login` →
`Authorization: Bearer <token>`, `/api/tables`, `/api/me`, `/api/checkin`, `/api/sessions/{id}/extend|leave|tip|checkout`,
`/api/availability`, `/api/bookings`. Seats refresh every 3 s (polling; the website uses SSE, which React Native lacks).

Server address: Settings (gear icon) → Server URL. Default, first match wins: what you saved in Settings →
`EXPO_PUBLIC_SERVER_URL` → the Mac running `expo start` (port 8000) → the web page's own host (port 8000).

**Demo mode**: if the server can't be reached, the app switches to bundled sample data and shows a yellow
"Demo mode · sample data, not live" banner and a "DEMO DATA" pill on every screen. It keeps checking and switches back
to live when the server answers. You can also force it in Settings (handy for filming on any phone).

**Deep link** (NFC tag or QR): `seatsaver://table/T1` opens My table with T1 filled in (needs a real build;
in Expo Go the same route is `exp://<host>/--/table/T1`). The in-app QR scanner reads the existing table cards
(`<server>/checkin?table=T1`), `seatsaver://table/T1`, or a bare `T1`.

Run it:

```bash
cd mobile
npm install
npx expo start            # scan the QR with Expo Go (phone on the same Wi-Fi as the Mac)
npx expo start --web      # in a browser (port 8081 by default; add --port 8090 if 8081 is busy)
```

Checks that passed:
- `npx tsc --noEmit` → no errors
- `npx expo-doctor` → **20/20 checks passed. No issues detected!**
- `npx expo export` → web, ios and android bundles built (`Exported: dist`)

## 4. End-to-end test with screenshots

`mobile/scripts/verify_web.py` drives the web build with Playwright against the live server + fake camera and saves
phone-size screenshots (390x844, 2x) to `final/app-screenshots/`. It needs `pip install playwright` (and a Chromium:
`playwright install chromium`, or pass `--chromium <path>`).

```bash
cd mobile && npx expo export --platform web       # then serve mobile/dist on :8090 (start the server with CORS_ORIGINS=http://localhost:8090; any static server with
                                                  # index.html fallback), or: npx expo start --web --port 8090
backend/.venv/bin/python mobile/scripts/verify_web.py --app http://localhost:8090
```

Result of the last run (fresh demo database, `final/app-screenshots/verify-log.txt`), 10/10 PASS:

```
PASS seat states change live: {'T3': ('free', 'occupied')}; app now shows T3 = 'Quiet corner Occupied Free ~01:33' (T1 before: 'Window 1 Free 2 seats')
PASS signed up as amy1797697087@example.test
PASS deep link /table/T1 opened My table with the code filled in
PASS checked in at T1; time left shows '120 min'
PASS extended: time left now '180 min'
PASS booked a table (held 10 min)
PASS checkout shows served by Mei; Suggested tip: 13%
PASS checkout sent: Mei gets your tip of NT$42 (13%).
PASS left T3; Points screen shows 20 seat points (server: 20), streak 2
PASS demo mode shows the 'Demo mode · sample data, not live' banner and DEMO DATA pill
```

The 13% is the FACTS.md example coming out of the real tip formula: the script logs duties 1-4 as waiter "Mei"
and sends a fake orange-shirt visit at the table → 10 + 1 (refill) + 2 (first visit within 3 min) = 13%.
Note: if you run the script twice on the same database, Mei's earlier log at T1 also counts and the suggestion becomes 14%.

Screenshots (in `final/app-screenshots/`):
01-seats, 02-seats-changed, 03-sign-up, 04-check-in, 05-my-table, 06-extended, 07-book, 08-book-held,
09-checkout (+ 09-checkout-full), 10-checkout-filled, 11-thank-you, 12-points (+ 12-points-full), 13-settings, 14-demo-mode.

## 5. Publish to Expo Go (done: channel "preview", last update 2026-12-20)

Already set up: `app.json` (name SeatSaver, slug `seatsaver`, scheme `seatsaver`, `runtimeVersion: {policy: "sdkVersion"}`
so the update targets Expo Go's runtime `exposdk:58.0.0`, `expo-updates` installed) and `eas.json` (channels
development / preview / production).

Run from `mobile/`:

```bash
npx eas-cli@latest login                 # your Expo account (free)
npx eas-cli@latest init                  # creates the "seatsaver" project, writes extra.eas.projectId into app.json
npx eas-cli@latest update --channel preview --environment preview --message "SeatSaver final demo"
```

If `update` asks to configure updates, answer yes (`eas update:configure` adds `updates.url` to app.json).
To bake in a default server address for phones, prefix the update command with
`EXPO_PUBLIC_SERVER_URL=https://<your-public-address>` (otherwise people type it in Settings, or the app shows demo data).

What you get: the command prints a link like `https://expo.dev/accounts/<you>/projects/seatsaver/updates/<group-id>`.
That page has a **Preview** QR code; scan it with Expo Go (latest version from the App Store / Play Store) to open
the app. Put that link in FACTS.md → Links → Expo app. Not verified end-to-end (no account was used); if the page
offers no Expo Go QR, use `npx expo start --tunnel` and share its QR during the demo instead.

## What was not done / limits

- Not run on a real phone or the iOS simulator here; verified on the web build only (same code).
  The QR scanner (expo-camera) only appears on phones, so it was not exercised in the browser test.
- Live updates are polling every 3 s, not SSE push.
- No push notifications/reminders in the app (the website handles Web Push).
- Food ordering and the staff/waiter views stay in the website.
- `backend/data/seatsaver-demo.db` is created by the commands above; `backend/data/.gitignore` keeps it out of git.
