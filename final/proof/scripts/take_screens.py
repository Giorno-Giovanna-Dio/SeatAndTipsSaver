"""Takes every website picture used in the slides, the presentation, the landing page and the video.
A real server runs on a throw-away database; the fake camera sends the seat states, and the manager app's live
camera plays our own room-test recording (Nov 21). Usage: python final/proof/scripts/take_screens.py"""
import json, os, shutil, subprocess, sys, tempfile, time, urllib.request
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright
ROOT = Path(__file__).resolve().parents[3]; PORT = int(os.environ.get("PROOF_PORT", "8024")); U = f"http://127.0.0.1:{PORT}"
SL, PA, LA = ROOT / "final/slides/assets", ROOT / "present/assets", ROOT / "landing/assets"
WALK = ROOT / "final/video/out/clips/tipwalk"; WALK.mkdir(parents=True, exist_ok=True)
tmp = Path(tempfile.mkdtemp(prefix="seatsaver-screens-"))
z = json.loads((ROOT / "test-room/zones-demo.json").read_text())
for i, t in enumerate(z["tables"], 1): t["name"] = f"Table {i}"
(tmp / "z.json").write_text(json.dumps(z))
video = tmp / "room-test-nov-21.mp4"   # the part of the recording where two guests sit at the table, without the black bars
subprocess.run(["ffmpeg", "-v", "error", "-y", "-start_number", "1", "-framerate", "30", "-i", str(ROOT / "final/video/out/clips/v1-s08/f%03d.jpg"),
                "-vf", "crop=592:333:24:0,scale=1280:720", "-c:v", "libx264", "-pix_fmt", "yuv420p", str(video)], check=True)
env = {**os.environ, "SEATSAVER_DB": str(tmp / "d.db"), "SEATSAVER_ZONES": str(tmp / "z.json"), "DEVICE_API_KEY": "dev-device-key-change-me", "SERVER_FINDER": "0",
       "AUTO_SCAN": "0", "CAMERA_SOURCE": video.name, "WAITER_DETECT": "0", "TICK_SECONDS": "3"}
srv = subprocess.Popen([sys.executable, "-m", "uvicorn", "app.main:app", "--port", str(PORT), "--app-dir", str(ROOT / "backend")], cwd=tmp, env=env, stdout=open(tmp / "log", "w"), stderr=subprocess.STDOUT)
def api(m, p, b=None, h={}):
    return json.load(urllib.request.urlopen(urllib.request.Request(U + p, json.dumps(b).encode() if b is not None else None, {"Content-Type": "application/json", **h}, method=m)))
def fake(*a): subprocess.run([sys.executable, str(ROOT / "scripts/fake_device.py"), "--url", U, *a], check=True, capture_output=True, timeout=30)
rects = {}
def save(raw, size, *outs):
    im = Image.open(raw).convert("RGB").resize(size, Image.LANCZOS)
    for o, w in outs:
        if o.suffix == ".png": im.save(o)
        else: im.resize((w, round(im.height * w / im.width)), Image.LANCZOS).save(o, quality=90, method=6)
try:
    for _ in range(100):
        try: api("GET", "/api/health"); break
        except Exception: time.sleep(.2)
    H = {"X-Staff-Token": api("POST", "/api/staff/login", {"username": "admin", "password": "admin"})["token"]}
    api("POST", "/api/staff/waiters", {"name": "Mei", "pin": "1234"}, H)
    with sync_playwright() as p:
        b = p.chromium.launch()
        def page(w, h, s=3):
            g = b.new_context(viewport={"width": w, "height": h}, device_scale_factor=s, has_touch=True).new_page(); g.set_default_timeout(10000)
            return g
        def clean(g): g.evaluate("document.getElementById('toasts').replaceChildren(); document.activeElement.blur()"); g.wait_for_timeout(400)
        def box(g, sel, name):
            r = g.evaluate("([s])=>{const r=document.querySelector(s).getBoundingClientRect();return [r.left/innerWidth,r.top/innerHeight,r.width/innerWidth,r.height/innerHeight].map(x=>+(x*100).toFixed(2))}", [sel]); rects[name] = r
        def shot(g, tall, n, present=None, landing=None):
            clean(g); g.screenshot(path=tmp / "raw.png"); outs = [(SL / f"{n}.png", 0)]
            if present: outs.append((PA / f"{present}.webp", 520))
            if landing: outs.append((LA / f"{landing}.webp", 560))
            save(tmp / "raw.png", (1005, 2045) if tall else (1170, 1992), *outs)
        def admin(g):
            g.on("pageerror", lambda e: print("page error:", e)); g.goto(U + "/manager.html#/admin"); g.fill("#su", "admin"); g.fill("#sp", "admin"); g.click("#staffLogin button")
            g.wait_for_selector("#staffShell"); g.wait_for_timeout(5000); print("camera:", g.inner_text("#camMsg"))
        std, tall = (412, 701), (390, 794)
        def join(g, name, table):
            g.goto(f"{U}/checkin?table={table}"); g.click("#modeLink"); g.fill("#cname", name); g.fill("#contact", f"{name.lower()}@example.com"); g.fill("#password", "test-pass-1")
            g.click("#loginBtn"); g.click("#startBtn"); g.wait_for_selector("#countdown")
        c = page(*std); fake("--once", "T2", "occupied"); fake("--once", "T4", "away")
        join(c, "Mia", "T1"); fake("--once", "T1", "occupied"); c.wait_for_function("document.querySelector('.tracker .state').textContent==='Occupied'")
        shot(c, 0, "image18", "phone-18", "app-mytable"); box(c, "#countdown", "countdown")
        c.evaluate("window.scrollTo(0, document.querySelector('.picks').getBoundingClientRect().top + scrollY - 190)"); shot(c, 0, "image18b"); box(c, "#extendBtn", "extend"); box(c, ".picks", "picks")
        c.goto(U + "/#/"); c.wait_for_selector("a.tbl"); c.evaluate("window.scrollTo(0,0)"); shot(c, 0, "image28", "phone-28", "app-seatmap"); box(c, 'a.tbl[href*="table=T1"]', "T1 on map")
        o = page(*tall); o.goto(U + "/#/book"); o.wait_for_selector("[data-book]"); shot(o, 1, "image21", "phone-21", "app-book")
        w = page(*tall); w.goto(U + "/crew.html"); w.fill("#wn", "Mei"); w.fill("#wp", "1234"); w.click("#wLogin button"); w.wait_for_selector("#wKeys")
        # crew frames for the video's walkthrough part
        steps = []
        def step(tap=None):
            clean(w); f = tmp / f"w{len(steps)}.png"; w.screenshot(path=f); r = None
            if tap: q = w.locator(tap).bounding_box(); r = [(q["x"] + q["width"] / 2) / tall[0], (q["y"] + q["height"] / 2) / tall[1]]
            steps.append((f, r))
        w.evaluate("window.scrollTo(0,0)"); step('#wTables [data-t="T1"]')
        w.click('#wTables [data-t="T1"]'); w.evaluate("window.scrollTo(0, document.querySelector('#wTables').getBoundingClientRect().top + scrollY - 130)"); step('#wKeys [data-n="1"]')
        for n in (1, 2):
            w.click(f'#wKeys [data-n="{n}"]'); step(f'#wKeys [data-n="{n + 1}"]')
        shot(w, 1, "image42", "phone-42", "app-waiter")
        for n in (3, 4):
            w.click(f'#wKeys [data-n="{n}"]'); step(f'#wKeys [data-n="{n + 1}"]' if n == 3 else "#wSave")
        w.click("#wSave"); w.wait_for_function("document.querySelector('main').innerText.includes('Checking')"); fake("--visit", "T1"); w.goto(U + "/crew.html#/waiter/activity"); w.wait_for_selector("text=Camera confirmed"); step()
        m = page(*std); m.goto(U + "/manager.html#/tips"); m.fill("#su", "admin"); m.fill("#sp", "admin"); m.click("#staffLogin button"); m.wait_for_selector("#tipRules")
        m.evaluate("window.scrollTo(0, [...document.querySelectorAll('h2')].find(h=>h.textContent==='Tables now').getBoundingClientRect().top + scrollY - 84)"); shot(m, 0, "image43", "phone-43", "app-staff")
        # manager app on a laptop, with an order waiting
        c.goto(U + "/#/session"); c.click("text=Order food and drinks"); c.click('[data-qty="coffee"]'); c.click('[data-qty="cake"]'); c.click("#placeOrder"); c.wait_for_selector(".progress")
        d = page(1280, 860, 2); admin(d); d.wait_for_function("document.querySelector('#camMsg')?.textContent.startsWith('Live')", timeout=20000)
        clean(d); d.wait_for_timeout(900); d.screenshot(path=SL / "manager-overview.png"); save(SL / "manager-overview.png", (2560, 1720), (PA / "staff-camera.webp", 1600), (LA / "staff-camera.webp", 1280)); box(d, "[data-clear]", "mark free"); box(d, ".video", "desktop video")
        d.goto(U + "/manager.html#/more"); d.goto(U + "/manager.html#/links"); d.wait_for_selector(".qr-preview"); d.wait_for_timeout(500); clean(d); d.screenshot(path=SL / "manager-links.png"); box(d, ".table-link-card", "first QR card")
        n = page(560, 1500, 2); admin(n); n.wait_for_function("document.querySelector('#camMsg')?.textContent.startsWith('Live')", timeout=20000); n.wait_for_selector("#recStart"); n.wait_for_timeout(900); clean(n)
        r = n.evaluate("()=>{const q=s=>document.querySelector(s).getBoundingClientRect();const v=q('.video'),c=document.querySelector('#recBox').closest('.card').getBoundingClientRect(),rec=q('#recStart');return {v:[v.x,v.y,v.width,v.height],rec:[rec.x,rec.y,rec.width,rec.height],top:c.top-44}}")
        n.evaluate("y=>scrollTo(0,y)", r["top"] - 90); n.wait_for_timeout(300); y0 = n.evaluate("scrollY"); H0 = 560 * 790 / 1028; clip = {"x": 0, "y": r["top"] - y0, "width": 560, "height": H0}
        n.screenshot(path=tmp / "raw.png", clip=clip); save(tmp / "raw.png", (1120, round(H0 * 2)), (SL / "image23.png", 0))
        for k in ("v", "rec"): x, y, ww, hh = r[k]; rects["panel " + k] = [round(a * 100, 2) for a in (x / 560, (y - r["top"]) / H0, ww / 560, hh / H0)]
        # checkout, then points
        c.goto(U + "/#/session"); c.click("text=Check out: tip and review"); c.wait_for_selector("#coSend"); c.fill("#bill", "420")
        c.evaluate("window.scrollTo(0, 0)"); clean(c); c.screenshot(path=tmp / "top.png")
        c.evaluate("window.scrollTo(0, document.querySelector('.server').getBoundingClientRect().top + scrollY - 90)"); shot(c, 0, "checkout-top")
        c.evaluate("window.scrollTo(0, document.querySelector('#bill').getBoundingClientRect().top + scrollY - 110)"); shot(c, 0, "image44", "phone-44", "app-checkout"); box(c, ".topt.sug", "13%")
        c.click('#stars [data-s="5"]'); c.click("#coSend"); c.wait_for_selector(".thanks"); c.goto(U + "/#/me"); c.wait_for_selector(".pass"); shot(c, 0, "image25", "phone-25", "app-points")
        # walkthrough: the crew phone is tapped, the guest and manager phones show the result (3.4 s, 30 fps)
        import base64
        uri = lambda f: "data:image/png;base64," + base64.b64encode(Path(f).read_bytes()).decode()
        s = b.new_page(viewport={"width": 1280, "height": 720})
        s.set_content("""<style>body{margin:0;width:1280px;height:720px;background:#f4ece3;font:600 24px -apple-system,sans-serif;color:#231812;overflow:hidden}.p{position:absolute;top:70px;border-radius:34px;border:9px solid #15100c;overflow:hidden;background:#15100c}.p img{display:block;height:590px}b{position:absolute;top:20px;width:340px;text-align:center}#tap{position:absolute;width:54px;height:54px;margin:-27px;border-radius:50%;background:rgba(255,255,255,.75);border:3px solid #fff;box-shadow:0 0 0 3px rgba(0,0,0,.35)}</style>
        <b style="left:65px">Waiter taps</b><b style="left:470px">Guest sees who served</b><b style="left:882px">Manager sees it all</b><div class="p" style="left:80px" id=a><img id=ai></div><div class="p" style="left:458px"><img src="%s"></div><div class="p" style="left:870px"><img src="%s"></div><i id=tap></i>""".replace("%s", uri(SL / "checkout-top.png"), 1).replace("%s", uri(SL / "image43.png"), 1))
        src = [uri(f) for f, _ in steps]; s.evaluate("x=>window.SRC=x", src)
        for f in WALK.glob("f*.jpg"): f.unlink()
        per = 102 / len(steps)
        for i in range(102):
            k = min(len(steps) - 1, int(i / per)); fr = i / per - k; tap = steps[k][1]
            s.evaluate("""async ([k,t,fr])=>{const a=document.getElementById('ai');if(a.dataset.k!=k){a.dataset.k=k;a.src=SRC[k];await a.decode()}const e=document.getElementById('tap');const on=t&&fr>.45;e.style.opacity=on?1:0;if(on){e.style.left=89+t[0]*a.clientWidth+'px';e.style.top=79+t[1]*a.clientHeight+'px';e.style.transform=`scale(${1.25-.45*Math.min(1,(fr-.45)/.3)})`}}""", [k, tap, fr])
            s.screenshot(path=WALK / f"f{i + 1:03d}.jpg", type="jpeg", quality=92)
        b.close()
    for k, v in rects.items(): print(k, v)
    print(len(steps), "steps")
finally:
    srv.terminate()
