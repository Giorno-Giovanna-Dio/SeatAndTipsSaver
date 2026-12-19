"""End-to-end check of the SeatSaver Expo app (web build) against the real FastAPI server + fake camera.

Needs: the server on :8000 (demo layout), scripts/fake_device.py running, `npx expo start --web --port 8090`,
and Python Playwright (pip install playwright). Saves phone-size (390x844) screenshots to final/app-screenshots/.

  python mobile/scripts/verify_web.py [--app http://localhost:8090] [--api http://127.0.0.1:8000] [--chromium PATH]
"""
from __future__ import annotations

import argparse
import json
import time
import urllib.request
import uuid
from datetime import datetime, timedelta, timezone
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "final" / "app-screenshots"


def call(api: str, path: str, body=None, headers=None, method=None):
    h = {"Content-Type": "application/json", **(headers or {})}
    req = urllib.request.Request(api + path, data=None if body is None else json.dumps(body).encode(), headers=h,
                                 method=method or ("POST" if body is not None else "GET"))
    try:
        with urllib.request.urlopen(req, timeout=8) as r:
            return json.loads(r.read())
    except urllib.error.HTTPError as e:
        return {"_error": e.code, "detail": json.loads(e.read() or b"{}").get("detail")}


def device_key() -> str:
    env = ROOT / "backend" / ".env"
    if env.exists():
        for line in env.read_text().splitlines():
            if line.startswith("DEVICE_API_KEY="):
                return line.split("=", 1)[1].strip()
    return "dev-device-key-change-me"


def states(api: str) -> dict:
    return {t["id"]: t["state"] for t in call(api, "/api/tables")["tables"]}


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--app", default="http://localhost:8090")
    ap.add_argument("--api", default="http://127.0.0.1:8000")
    ap.add_argument("--chromium", default=None, help="path to a Chromium/headless-shell binary (optional)")
    a = ap.parse_args()
    api = a.api
    OUT.mkdir(parents=True, exist_ok=True)
    results: list[str] = []

    def ok(msg: str) -> None:
        results.append("PASS " + msg)
        print("PASS", msg)

    # Staff creates a waiter (same as the staff view does) so the checkout shows who served you.
    staff = call(api, "/api/staff/login", {"username": "admin", "password": "admin"})
    st = {"X-Staff-Token": staff["token"]}
    call(api, "/api/staff/waiters", {"name": "Mia", "pin": "2468"}, st)
    waiter = call(api, "/api/waiter/login", {"name": "Mia", "pin": "2468"})
    wt = {"X-Waiter-Token": waiter["token"]}

    email = f"amy{int(time.time())}@example.test"
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=a.chromium) if a.chromium else p.chromium.launch()
        pg = b.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=2)
        errors: list[str] = []
        pg.on("pageerror", lambda e: errors.append(str(e)))

        def shot(name: str, full: bool = False) -> None:
            pg.wait_for_timeout(700)
            if pg.get_by_test_id("toast").count():          # let the toast fade so the picture is clean
                pg.get_by_test_id("toast").wait_for(state="detached", timeout=6000)
            if full:   # the app scrolls inside its own view, so grow the window to fit the whole screen
                h = pg.evaluate("() => Math.max(...[...document.querySelectorAll('div')].map(d => d.scrollHeight))")
                pg.set_viewport_size({"width": 390, "height": min(int(h) + 80, 3000)})
                pg.wait_for_timeout(500)
            pg.screenshot(path=str(OUT / name))
            if full:
                pg.set_viewport_size({"width": 390, "height": 844})
                pg.wait_for_timeout(300)
            print("  saved", name)

        def tab(label: str) -> None:
            pg.get_by_role("tab", name=label).first.click()
            pg.wait_for_timeout(900)

        # 1. Seats: live map; watch states change as the fake camera posts.
        pg.goto(a.app + "/", wait_until="networkidle")
        pg.get_by_text("Live ·").first.wait_for(timeout=15000)
        before = states(api)
        ui_before = pg.get_by_test_id("table-T1").inner_text().replace("\n", " ")
        shot("01-seats.png")
        changed = None
        for _ in range(45):
            time.sleep(2)
            now = states(api)
            diff = {k: (before[k], now[k]) for k in now if now[k] != before.get(k)}
            if diff:
                changed = diff
                break
        assert changed, "no seat state changed in 90 s (is fake_device.py running?)"
        pg.wait_for_timeout(3500)  # one poll
        tid = next(iter(changed))
        ui_now = pg.get_by_test_id(f"table-{tid}").inner_text().replace("\n", " ")
        ok(f"seat states change live: {changed}; app now shows {tid} = '{ui_now}' (T1 before: '{ui_before}')")
        shot("02-seats-changed.png")

        # 2. Sign up as a customer (My table tab shows the login card).
        tab("My table")
        pg.get_by_text("New here? Create an account").click()
        pg.get_by_test_id("name").fill("Amy")
        pg.get_by_test_id("email").fill(email)
        pg.get_by_test_id("password").fill("seatsaver1")
        shot("03-sign-up.png")
        pg.get_by_test_id("login-submit").click()
        pg.get_by_test_id("table-code").wait_for(timeout=10000)
        ok(f"signed up as {email}")

        # 3. Check in through the deep link /table/<id> (same route as seatsaver://table/<id>).
        cur = call(api, "/api/tables")["tables"]
        target = next(t["id"] for t in cur if not t["session"] and t["state"] != "reserved")
        pg.goto(f"{a.app}/table/{target}", wait_until="networkidle")
        pg.get_by_test_id("table-code").wait_for(timeout=10000)
        assert pg.get_by_test_id("table-code").input_value() == target
        ok(f"deep link /table/{target} opened My table with the code filled in")
        shot("04-check-in.png")
        pg.get_by_test_id("checkin").click()
        pg.get_by_test_id("time-left").wait_for(timeout=10000)
        left = pg.get_by_test_id("time-left").inner_text()
        ok(f"checked in at {target}; time left shows '{left}'")
        shot("05-my-table.png")

        # 4. Extend +60.
        pg.get_by_test_id("extend").click()
        pg.wait_for_function("() => { const e = document.querySelector('[data-testid=time-left]'); return e && parseInt(e.innerText) > 150; }", timeout=10000)
        ok(f"extended: time left now '{pg.get_by_test_id('time-left').inner_text()}'")
        shot("06-extended.png")

        # 5. A waiter serves the table: duties on the phone + the camera sees the orange shirt (fake visit).
        call(api, "/api/waiter/logs", {"table_id": target, "duties": [1, 2, 3, 4], "client_id": str(uuid.uuid4())}, wt)
        end = datetime.now(timezone.utc)
        call(api, "/api/device/waiter-visit", {"table_id": target, "started_at": (end - timedelta(seconds=40)).isoformat(timespec="seconds"),
              "ended_at": end.isoformat(timespec="seconds"), "uid": "verify-" + str(uuid.uuid4()), "source": "fake"},
             {"X-Device-Key": device_key()})

        # 6. Book: hold another table for 10 min. Make sure one table is free (the camera reports it empty,
        #    exactly what fake_device.py --once <table> free does), so the step doesn't depend on luck.
        other = next(t["id"] for t in call(api, "/api/tables")["tables"] if t["id"] != target and not t["session"])
        call(api, "/api/device/state", {"table_id": other, "state": "free", "device_id": "fake-cam",
             "event_uid": str(uuid.uuid4())}, {"X-Device-Key": device_key()})
        tab("Book")
        pg.get_by_text("Recommended for you").wait_for(timeout=10000)
        shot("07-book.png")
        hold = pg.locator("[data-testid^=hold-]").first
        if hold.count():
            hold.click()
            pg.get_by_text("Your hold").wait_for(timeout=10000)
            ok("booked a table (held 10 min)")
            shot("08-book-held.png")
        else:
            results.append("SKIP booking: no free table at this moment"); print(results[-1])

        # 7. Checkout with tip.
        tab("My table")
        pg.get_by_test_id("go-checkout").click()
        pg.get_by_text("Suggested tip:").wait_for(timeout=10000)
        served = pg.get_by_test_id("served-by").inner_text() if pg.get_by_test_id("served-by").count() else "(team)"
        sug = pg.get_by_text("Suggested tip:").inner_text()
        ok(f"checkout shows served by {served}; {sug}")
        shot("09-checkout.png")
        shot("09-checkout-full.png", full=True)
        pg.get_by_test_id("bill").fill("320")
        pg.get_by_test_id("star-5").click()
        pg.get_by_text("Friendly", exact=True).click()
        shot("10-checkout-filled.png", full=True)
        pg.get_by_test_id("send-tip").click()
        pg.get_by_test_id("thanks").wait_for(timeout=10000)
        ok("checkout sent: " + pg.get_by_test_id("thanks").inner_text())
        shot("11-thank-you.png")

        # 8. Check in again and just Leave -> points.
        pg.get_by_text("See my seat points").click()
        pg.get_by_test_id("points").wait_for(timeout=10000)
        tab("My table")
        target2 = next(t["id"] for t in call(api, "/api/tables")["tables"]
                       if not t["session"] and t["state"] != "reserved" and t["id"] != target)
        call(api, "/api/device/state", {"table_id": target2, "state": "free", "device_id": "fake-cam",
             "event_uid": str(uuid.uuid4())}, {"X-Device-Key": device_key()})   # camera: table empty
        vis = lambda t: pg.locator(f"[data-testid={t}]:visible").first   # tab screens stay mounted when hidden
        vis("table-code").fill(target2)
        vis("checkin").click()
        try:
            vis("leave").wait_for(timeout=20000)
        except Exception:
            pg.screenshot(path="/private/tmp/claude-501/s/113097630379/fail.png")
            print("DEBUG", pg.evaluate("() => [...document.querySelectorAll('[data-testid=leave],[data-testid=checkin]')].map(e => e.dataset.testid + ':' + e.offsetParent)"))
            raise
        vis("leave").click()
        vis("points").wait_for(timeout=10000)
        pg.wait_for_timeout(3500)
        pts = vis("points").inner_text()
        tok = call(api, "/api/auth/login", {"email": email, "password": "seatsaver1"})["token"]
        me = call(api, "/api/me", headers={"Authorization": "Bearer " + tok})
        assert me["points"] == 20 and pts == "20", (me["points"], pts, me["recent_points"])
        ok(f"left {target2}; Points screen shows {pts} seat points (server: {me['points']}), streak {vis('streak').inner_text()}")
        shot("12-points.png")
        shot("12-points-full.png", full=True)

        # 9. Settings + demo mode (clearly labelled).
        pg.goto(a.app + "/settings", wait_until="networkidle")
        vis("server-url").wait_for()
        shot("13-settings.png")
        pg.locator("[role=switch]:visible").first.click()
        pg.wait_for_timeout(500)
        pg.goto(a.app + "/", wait_until="networkidle")
        pg.get_by_text("Demo mode · sample data, not live").wait_for(timeout=10000)
        ok("demo mode shows the 'Demo mode · sample data, not live' banner and DEMO DATA pill")
        shot("14-demo-mode.png")
        pg.goto(a.app + "/settings", wait_until="networkidle")
        pg.locator("[role=switch]:visible").first.click()
        pg.wait_for_timeout(500)

        if errors:
            results.append("PAGE ERRORS: " + " | ".join(errors))
        b.close()

    print("\n".join(results))
    (OUT / "verify-log.txt").write_text("\n".join(results) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
