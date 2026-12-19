"""Receipts run: live server on port 8010 (throw-away database), the fake camera (scripts/fake_device.py),
and a 390x844 phone (Playwright, iPhone 13 profile) going through the slide claims with NORMAL timers
(120 min check-in, +60 extend, 10 min booking hold, 3 min tip match window).

  python final/proof/scripts/proof_e2e.py
Writes final/proof/screens/NN-*.png, final/proof/logs/e2e-proof.txt (checks) and logs/e2e-server.log.
Never touches backend/data: SEATSAVER_DB points at a temp folder.
"""
from __future__ import annotations

import json
import os
import shutil
import subprocess
import sys
import tempfile
import time
import urllib.request
import uuid
from datetime import datetime, timedelta, timezone
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[3]
PROOF = ROOT / "final" / "proof"
SHOTS = PROOF / "screens"
LOGS = PROOF / "logs"
PORT = int(os.environ.get("PROOF_PORT", "8010"))
URL = f"http://127.0.0.1:{PORT}"
KEY = "dev-device-key-change-me"   # fake_device.py's default (there is no backend/.env)
FD = ROOT / "scripts" / "fake_device.py"
results: list[tuple[str, bool, str]] = []
out_lines: list[str] = []


def say(s: str) -> None:
    print(s, flush=True)
    out_lines.append(s)


def check(name: str, ok, detail: str = "") -> bool:
    results.append((name, bool(ok), detail))
    say(("PASS " if ok else "FAIL ") + name + (f" — {detail}" if detail else ""))
    return bool(ok)


def api(method: str, path: str, body=None, headers=None):
    h = {"Content-Type": "application/json", **(headers or {})}
    req = urllib.request.Request(URL + path, data=json.dumps(body).encode() if body is not None else None,
                                 headers=h, method=method)
    with urllib.request.urlopen(req, timeout=10) as r:
        return json.loads(r.read())


def fake(*args: str) -> str:
    cmd = [sys.executable, str(FD), "--url", URL, *args]
    p = subprocess.run(cmd, capture_output=True, text=True)
    say(f"$ python scripts/fake_device.py --url {URL} {' '.join(args)}  -> exit {p.returncode} {p.stdout.strip()[:160]}")
    return p.stdout


def wait_for(fn, timeout: float, every: float = 0.5):
    end = time.time() + timeout
    while time.time() < end:
        try:
            v = fn()
            if v:
                return v
        except Exception:
            pass
        time.sleep(every)
    return None


def table(tid: str) -> dict:
    return [t for t in api("GET", "/api/tables")["tables"] if t["id"] == tid][0]


def main() -> int:
    SHOTS.mkdir(parents=True, exist_ok=True)
    tmp = Path(tempfile.mkdtemp(prefix="seatsaver-proof-"))
    shutil.copy(ROOT / "test-room" / "zones-demo.json", tmp / "zones.json")
    env = {**os.environ, "SEATSAVER_DB": str(tmp / "proof.db"), "SEATSAVER_ZONES": str(tmp / "zones.json"),
           "DEVICE_API_KEY": KEY, "SERVER_FINDER": "0", "AUTO_SCAN": "0", "CAMERA_SOURCE": "test",
           "WAITER_DETECT": "0", "TICK_SECONDS": "3", "PUSH_SECONDS": "3", "PORT": str(PORT)}
    log = open(LOGS / "e2e-server.log", "w")
    server = subprocess.Popen([sys.executable, "-m", "uvicorn", "app.main:app", "--host", "127.0.0.1", "--port", str(PORT)],
                              cwd=ROOT / "backend", env=env, stdout=log, stderr=subprocess.STDOUT)
    say(f"server pid {server.pid} on {URL}, database {tmp / 'proof.db'} (temp copy, not backend/data)")
    try:
        if not wait_for(lambda: api("GET", "/api/health")["ok"], 25):
            check("server starts", False, "no /api/health")
            return 1
        with sync_playwright() as p:
            b = p.chromium.launch()
            dev = {**p.devices["iPhone 13"], "viewport": {"width": 390, "height": 844}}   # full 390x844 screen
            say(f"phone profile iPhone 13: viewport {dev['viewport']}")
            cust_ctx = b.new_context(**dev, permissions=["notifications"])
            ph = cust_ctx.new_page()
            errors: list[str] = []
            ph.on("pageerror", lambda e: errors.append(str(e)))

            def tile(tid: str) -> str:
                return ph.inner_text(f'a.tbl[href*="table={tid}"]').replace("\n", " · ")

            # --- 1. Seat map follows the fake camera: Occupied -> Away -> Released -> Free
            ph.goto(URL + "/"); ph.wait_for_selector('a.tbl[href*="table=T1"]')
            check("seat map loads on a 390x844 phone", True, tile("T1"))
            ph.screenshot(path=SHOTS / "01-map-all-free.png")
            for i, (state, word) in enumerate([("occupied", "Occupied"), ("away", "Away"), ("abandoned", None), ("free", "Free")], 2):
                fake("--once", "T1", state)
                ok = wait_for(lambda: (word or "") in tile("T1") and table("T1")["state"] == state or
                              (state == "abandoned" and table("T1")["state"] == "abandoned"), 8)
                check(f"fake camera says T1 {state} -> phone map shows it live (no reload)", ok, tile("T1"))
                ph.screenshot(path=SHOTS / f"0{i}-map-T1-{state}.png")

            # --- 2. QR check-in at T2 with normal timers: 120 min
            ph.goto(URL + "/checkin?table=T2"); ph.wait_for_selector("#loginBtn")
            check("table QR link /checkin?table=T2 opens check-in", "checkin?table=T2" in ph.url, ph.url)
            ph.click("#modeLink"); ph.wait_for_selector("#cname")
            ph.fill("#cname", "Mia"); ph.fill("#contact", "mia@example.com"); ph.fill("#password", "mia-pass-1")
            ph.screenshot(path=SHOTS / "06-signup.png")
            ph.click("#loginBtn"); ph.wait_for_selector("#startBtn", timeout=10000)
            ph.click("#startBtn"); ph.wait_for_selector("#countdown", timeout=10000)
            cd = ph.inner_text("#countdown")
            token = ph.evaluate("localStorage.getItem('token')")
            auth = {"Authorization": f"Bearer {token}"}
            me = api("GET", "/api/me", headers=auth)
            sess = me.get("active_session") or {}
            check("sign up + check in gives a 120 min session", cd.startswith(("120", "119")), f"countdown '{cd}'")
            ph.screenshot(path=SHOTS / "07-checkin-120min.png")
            fake("--once", "T2", "occupied")

            # --- 3. Extend +60 with a purchase
            ph.goto(URL + "/#/session"); ph.wait_for_selector("#extendBtn")
            before = int(ph.inner_text("#countdown").split()[0])
            ph.click('[data-item="pastry"]'); ph.click("#extendBtn")
            ok = wait_for(lambda: int(ph.inner_text("#countdown").split()[0]) >= before + 59, 8)
            check("+60 min extension with a purchase", ok, f"{before} min -> {ph.inner_text('#countdown')}")
            ph.screenshot(path=SHOTS / "08-extended-plus60.png")

            # --- 4. Waiter logs duties 1 2 3 4 at T2 within ~1 min of check-in; fake camera visit confirms
            staff_tok = api("POST", "/api/staff/login", {"username": "admin", "password": "admin"})
            stok = staff_tok.get("token") or staff_tok.get("staff_token")
            sh = {"X-Staff-Token": stok}
            api("POST", "/api/staff/waiters", {"name": "Mei", "pin": "1234"}, sh)
            w_ctx = b.new_context(**dev); w = w_ctx.new_page()
            w.goto(URL + "/#/waiter"); w.fill("#wn", "Mei"); w.fill("#wp", "1234")
            w.click("#wLogin button"); w.wait_for_selector("#wKeys")
            w.click('#wTables [data-t="T2"]')
            keys = w.locator("#wKeys [data-n]").count()
            check("waiter pad shows the 9 duty numbers", keys == 9, f"{keys} keys")
            for n in "1234":
                w.click(f'#wKeys [data-n="{n}"]')
            w.screenshot(path=SHOTS / "09-waiter-duties-1234.png", full_page=True)
            w.click("#wSave"); w.wait_for_timeout(800)
            fake("--visit", "T2")       # a waiter visit seen by the camera (40 s ago -> now)
            ok = wait_for(lambda: "Camera confirmed" in w.inner_text("main"), 8)
            check("camera visit confirms the waiter's log", ok)
            w.screenshot(path=SHOTS / "10-waiter-log-confirmed.png", full_page=True)

            # --- 5. Checkout: tip suggestion = 13% (10 base +1 refill +2 quick first visit)
            tip = api("GET", f"/api/sessions/{sess.get('id')}/tip", headers=auth)
            say("tip API: " + json.dumps({k: tip.get(k) for k in ("suggested_pct", "options", "first_visit_min", "extra_duties", "suggested_by", "reasons")}, ensure_ascii=False))
            check("tip suggestion is 13% for duties 1 2 3 4 + quick first visit", tip.get("suggested_pct") == 13,
                  f"suggested {tip.get('suggested_pct')}% · first visit {tip.get('first_visit_min')} min · reasons {tip.get('reasons')}")
            ph.goto(URL + "/#/session"); ph.wait_for_timeout(800)
            ph.click("text=Check out: tip and review"); ph.wait_for_selector("#coSend")
            sug = ph.inner_text(".tipopts .topt.sug b")
            check("checkout page shows the 13% suggestion", "13" in sug, sug)
            ph.fill("#bill", "420")
            ph.screenshot(path=SHOTS / "11-checkout-tip-13.png", full_page=True)
            ph.click('#stars [data-s="5"]'); ph.click("#coSend"); ph.wait_for_selector(".thanks")
            ph.screenshot(path=SHOTS / "12-checkout-thanks.png", full_page=True)
            check("checkout saved (thank-you page)", "Mei" in ph.inner_text("main"))
            me2 = api("GET", "/api/me", headers=auth)
            say("points after checkout: " + json.dumps({k: me2.get(k) for k in ("points", "streak")}))

            # --- 6. Booking with normal timers: hold 10 min
            b_ctx = b.new_context(**dev); bk = b_ctx.new_page()
            bk.goto(URL + "/checkin?table=T3"); bk.wait_for_selector("#loginBtn")
            bk.click("#modeLink"); bk.wait_for_selector("#cname")
            bk.fill("#cname", "Ben"); bk.fill("#contact", "ben@example.com"); bk.fill("#password", "ben-pass-1")
            bk.click("#loginBtn"); bk.wait_for_selector("#startBtn", timeout=10000)
            bk.goto(URL + "/#/book"); bk.wait_for_selector("#searchBtn")
            bk.wait_for_selector("[data-book]", timeout=8000)
            bid = bk.get_attribute("[data-book]", "data-book")
            bk.click("[data-book]")
            ok = wait_for(lambda: "check in by" in bk.inner_text("#view"), 8)
            btoken = bk.evaluate("localStorage.getItem('token')")
            bme = api("GET", "/api/me", headers={"Authorization": f"Bearer {btoken}"})
            bookings = bme.get("bookings") or ([bme["booking"]] if bme.get("booking") else [])
            hold = None
            if bookings:
                bb = bookings[0]
                s0 = datetime.fromisoformat(bb["start_at"]); e0 = datetime.fromisoformat(bb.get("hold_until") or bb.get("expires_at"))
                hold = round((e0 - s0).total_seconds() / 60, 1)
            say("booking: " + json.dumps(bookings[:1], ensure_ascii=False))
            check("booking 'hold it now' holds the table 10 min", ok and hold == 10, f"table {bid}, hold {hold} min")
            bk.screenshot(path=SHOTS / "13-booking-hold-10min.png")
            ph.goto(URL + "/"); ph.wait_for_selector(f'a.tbl[href*="table={bid}"]')
            ok = wait_for(lambda: "Reserved" in tile(bid), 8)
            check("other phone sees the booked table as Reserved", ok, tile(bid))
            ph.screenshot(path=SHOTS / "14-map-reserved.png")

            # --- 7. Offline buffer replay (server side): 3 old events, then the same 3 again
            old = datetime.now(timezone.utc) - timedelta(minutes=2)
            evs = [{"table_id": "T4", "state": s, "people": 1 if s == "occupied" else 0, "objects": 0,
                    "device_id": "fake-cam", "event_uid": f"proof-{uuid.uuid4()}",
                    "device_ts": (old + timedelta(seconds=30 * i)).isoformat(timespec="seconds")}
                   for i, s in enumerate(["occupied", "away", "occupied"])]
            r1 = api("POST", "/api/device/batch", {"events": evs}, {"X-Device-Key": KEY})
            r2 = api("POST", "/api/device/batch", {"events": evs}, {"X-Device-Key": KEY})
            say("replay #1: " + json.dumps({"received": r1["received"], "duplicates": r1["duplicates"]}))
            say("replay #2 (same 3 events again): " + json.dumps({"received": r2["received"], "duplicates": r2["duplicates"]}))
            check("backlog replay: 3 events kept, resend counted as 3 duplicates", r1["duplicates"] == 0 and r2["duplicates"] == 3)

            # --- 8. Staff + admin views (desktop and phone)
            desk = b.new_context(viewport={"width": 1280, "height": 860}).new_page()
            desk.goto(URL + "/#/staff"); desk.fill("#su", "admin"); desk.fill("#sp", "admin"); desk.click("#staffLogin button")
            desk.wait_for_selector("#staffShell"); desk.wait_for_timeout(1500)
            desk.screenshot(path=SHOTS / "15-staff-view-laptop.png")
            check("staff view opens after login", True)
            desk.goto(URL + "/#/tips"); desk.wait_for_timeout(1500)
            t = desk.inner_text("main")
            check("admin tips page lists the checkout and waiter Mei", "Mei" in t and "NT$" in t)
            desk.screenshot(path=SHOTS / "16-admin-tips.png", full_page=True)
            check("no page errors on the phones", not errors, "; ".join(errors)[:200])
            b.close()
    finally:
        server.terminate()
        try:
            server.wait(10)
        except Exception:
            server.kill()
        log.close()
    import sqlite3
    con = sqlite3.connect(tmp / "proof.db")
    with open(LOGS / "e2e-proof-db.txt", "w") as f:
        f.write(f"# Server database after the run ({tmp / 'proof.db'})\n")
        for title, q in [("events (camera states, incl. replay)", "SELECT id, table_id, prev_state, state, source, device_ts, received_at FROM events"),
                         ("sessions", "SELECT id, table_id, started_at, ends_at, extended_count, ended_at, end_reason FROM sessions"),
                         ("duty_logs", "SELECT id, table_id, duties, status, visit_id, logged_at FROM duty_logs"),
                         ("waiter_visits", "SELECT id, table_id, started_at, ended_at, source FROM waiter_visits"),
                         ("tip_checkouts", "SELECT session_id, suggested_pct, tip_pct, tip_twd, stars FROM tip_checkouts"),
                         ("bookings", "SELECT id, table_id, start_at, hold_until, status FROM bookings"),
                         ("points_ledger", "SELECT customer_id, delta, reason, created_at FROM points_ledger")]:
            cur = con.execute(q)
            f.write(f"\n## {title}\n" + " | ".join(d[0] for d in cur.description) + "\n")
            for r in cur.fetchall():
                f.write(" | ".join(str(x) for x in r) + "\n")
    con.close()
    passed = sum(ok for _, ok, _ in results)
    say(f"\n{passed}/{len(results)} checks passed")
    (LOGS / "e2e-proof.txt").write_text("$ python final/proof/scripts/proof_e2e.py\n" + time.strftime("%Y-%m-%d %H:%M:%S") + "\n" + "\n".join(out_lines) + "\n", encoding="utf-8")
    return 0 if passed == len(results) else 1


if __name__ == "__main__":
    sys.exit(main())
