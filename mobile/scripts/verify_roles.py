"""Guest, staff and admin in one app: switch roles, log in with the demo accounts, and check the server's side.
  python mobile/scripts/verify_roles.py --app http://localhost:8091 --api http://127.0.0.1:8032
Use a throw-away server (it creates the demo guest and the waiter Mei). Pictures go to final/app-screenshots/."""
import argparse, json, re, urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright

OUT = Path(__file__).resolve().parents[2] / "final" / "app-screenshots"
a = argparse.ArgumentParser(); a.add_argument("--app", default="http://localhost:8090"); a.add_argument("--api", default="http://127.0.0.1:8000")
a = a.parse_args()
log = []
def ok(m): log.append("PASS " + m); print(log[-1], flush=True)
def api(path, body=None, method=None, **h):
    r = urllib.request.Request(a.api + path, json.dumps(body).encode() if body is not None else None, {"Content-Type": "application/json", **h}, method=method)
    return json.load(urllib.request.urlopen(r, timeout=10))

with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=2)
    errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    class Top:
        """The match that is really on top: tabs you left stay in the page underneath."""
        def __init__(self, loc): self.loc = loc
        def wait_for(self, timeout=12000):
            for _ in range(timeout // 150):
                for x in self.loc.all():
                    try:
                        if x.evaluate("""e => { e.scrollIntoView({block: 'center'}); const r = e.getBoundingClientRect();
                            return r.width > 0 && e.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)); }""", timeout=1000): return x
                    except Exception: pass
                pg.wait_for_timeout(150)
            raise TimeoutError(str(self.loc))
        def click(self): self.wait_for().click()
        def fill(self, v): self.wait_for().fill(v)
    def tid(t): return Top(pg.locator(f'[data-testid="{t}"]'))
    def text(t, exact=True): return Top(pg.get_by_text(t, exact=exact))
    def tab(n): Top(pg.get_by_role("tab", name=n)).click()
    def shot(n): pg.wait_for_timeout(700); pg.screenshot(path=str(OUT / n))
    def switch(r): tid("role-switch").click(); tid(f"role-{r}").click()
    def settle(): pg.locator('[data-testid="toast"]').wait_for(state="detached", timeout=9000)
    try:
        pg.goto(a.app); tid("live").wait_for(timeout=15000)
        tid("role-switch").click(); tid("role-crew").wait_for(); shot("15-role-drawer.png"); tid("role-guest").click()
        tab("My table"); tid("demo-login").wait_for(); shot("16-guest-demo-login.png")
        tid("demo-login").click(); tid("table-code").wait_for(); ok("guest: demo account made on first use, logged in")
        tid("table-code").fill("T4"); tid("checkin").click(); tid("time-left").wait_for(); ok("guest: checked in at T4")
        me = api("/api/auth/login", {"email": "demo@example.com", "password": "seatsaver"})
        H = {"Authorization": "Bearer " + me["token"]}
        sid = api("/api/me", **H)["active_session"]["id"]
        item = api("/api/menu", **H); items = item.get("items") or item.get("menu") or item
        order = api(f"/api/sessions/{sid}/orders", {"items": [{"item_id": items[0]["id"], "quantity": 2}]}, **H)

        switch("crew"); text("Start your shift").wait_for(); settle(); shot("17-staff-login.png")
        tid("demo-login").click(); tid("log-T4").wait_for(); ok("staff: Mei created on first use, logged in")
        text("Waiting for a log", False).wait_for()
        tid("log-T4").click(); [tid(f"duty-{n}").click() for n in (1, 2, 4)]; shot("18-staff-log.png"); tid("log-save").click()
        w = api("/api/waiter/login", {"name": "Mei", "pin": "2468"})
        text("Serve water, Take order, Refill drink").wait_for(timeout=9000)
        lg = api("/api/waiter/me", **{"X-Waiter-Token": w["token"]})["recent_logs"]
        assert len(lg) == 1 and lg[0]["duties"] == [1, 2, 4] and lg[0]["table_id"] == "T4", lg
        ok("staff: duties 1, 2, 4 saved on the server once")
        tab("Activity"); text("What you logged", False).wait_for(); tab("Earnings"); text("Your tips today").wait_for(); settle(); shot("19-staff-earnings.png"); ok("staff: activity and earnings open")

        switch("manager"); text("Admin login").wait_for(); tid("demo-login").click(); text("Needs attention").wait_for(); shot("20-admin-overview.png"); ok("admin: logged in, overview shows the live tables")
        tab("Orders"); text("Accept").wait_for(); shot("21-admin-orders.png"); text("Accept").click(); text("Start making").wait_for(); ok("admin: guest's order accepted")
        tok = {"X-Staff-Token": api("/api/staff/login", {"username": "admin", "password": "admin"})["token"]}
        assert api("/api/staff/orders", **tok)["orders"][0]["status"] == "accepted"
        tab("Tips"); text("How tips are suggested").wait_for(); settle(); shot("22-admin-tips.png"); ok("admin: tips page opens")
        tab("Overview"); text("End").click(); text("Sure?").click(); text("No one is checked in.").wait_for(timeout=9000)
        assert not api("/api/admin/summary", **tok)["active_sessions"]; ok("admin: ended the guest's session after a second tap")

        switch("guest"); text("Floor map").wait_for(); tab("My table"); tid("table-code").wait_for(); ok("back to guest: still logged in, table released")
        pg.reload(); tid("live").wait_for(timeout=15000); switch("manager"); text("Needs attention").wait_for(); ok("logins are kept after a restart")

        # No server: every role still works with labelled sample data
        c2 = b.new_context(viewport={"width": 390, "height": 844}); pg = c2.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.route(a.api + "/**", lambda r: r.abort()); pg.goto(a.app); text("DEMO DATA").wait_for(timeout=15000)
        switch("crew"); tid("demo-login").click(); tid("log-T4").click(); tid("duty-1").click(); tid("log-save").click(); text("T4 · ", False).wait_for()
        switch("manager"); tid("demo-login").click(); text("Needs attention").wait_for(); tab("Orders"); text("Accept").click(); tab("Tips"); text("Count it").click(); text("DEMO DATA").wait_for()
        switch("guest"); tab("Points"); tid("demo-login").click(); tid("points").wait_for(); ok("demo data: all three roles work without a server")
        assert not errs, errs; ok("no page errors")
    except Exception:
        pg.screenshot(path=str(OUT.parent / "fail.png")); raise
    b.close()
(OUT / "verify-roles-log.txt").write_text("\n".join(log) + "\n"); print(len(log), "passed")
