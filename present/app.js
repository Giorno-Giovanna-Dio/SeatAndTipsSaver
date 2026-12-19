// SeatSaver presentation engine.
// Every slide picture is a function of t (seconds since the slide started). Live mode feeds it the clock;
// the video render (?render=1) feeds it exact frame times through window.PRESENT.renderAt(i, t).
import { buildSlides } from "./slides.js";
import { Device3D } from "./device3d.js";

const cfg = window.PRESENT_CONFIG;
const query = new URLSearchParams(location.search);
const RENDER = query.get("render") === "1";
const SPEAKER = query.get("speaker") === "1";
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const easeOut = (k) => 1 - Math.pow(1 - k, 3);
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const channel = "BroadcastChannel" in window ? new BroadcastChannel("seatsaver-present") : null;

if (RENDER) document.documentElement.classList.add("render");
const REDUCED = !RENDER && matchMedia("(prefers-reduced-motion: reduce)").matches;
if (REDUCED) document.documentElement.classList.add("reduced");

// ---------------------------------------------------------------- slides (content + full-screen scenes)
function sceneSlide(row) {
  return {
    id: row.id, title: row.title, section: "Animation", theme: "dark", duration: row.duration, scene: true,
    notes: row.notes || "This animation plays by itself. Press the right arrow when it ends.",
    html: `<iframe class="scene-frame" title="${esc(row.title)}" tabindex="-1"></iframe><p class="scene-missing muted" hidden>This animation could not be loaded.</p>`,
    _load() {
      const f = $("iframe", this.el);
      if (!this._ready) this._ready = new Promise((resolve) => {
        f.addEventListener("load", async () => {
          try {
            const w = f.contentWindow;
            for (let i = 0; i < 200 && !w.SCENE; i++) await new Promise((r) => setTimeout(r, 50));
            await w.document.fonts.ready;
            await Promise.all([...w.document.images].map((im) => im.complete ? 0 : new Promise((r) => { im.onload = im.onerror = r; })));
            this.duration = w.SCENE.duration; this._scene = w.SCENE;
            // key presses inside the frame must still change slides
            w.addEventListener("keydown", (e) => { document.dispatchEvent(new KeyboardEvent("keydown", { key: e.key, code: e.code, shiftKey: e.shiftKey })); if ([" ", "ArrowRight", "ArrowLeft"].includes(e.key)) e.preventDefault(); });
          } catch (e) { $(".scene-missing", this.el).hidden = false; }
          resolve();
        }, { once: true });
        f.src = cfg.SCENE_BASE + row.scene;
      });
      return this._ready;
    },
    render(t) { if (this._scene) this._scene.render(Math.min(t, this.duration)); },
    async prepare() { await this._load(); },
  };
}
const slides = buildSlides(cfg);
for (const row of cfg.SCENE_SLIDES || []) {
  const at = slides.findIndex((s) => s.id === row.after);
  if (at >= 0) slides.splice(at + 1, 0, sceneSlide(row));
}

// ---------------------------------------------------------------- receipts
let receipts = [];
const STATUS = { PASS: ["Proven", "ok"], PARTIAL: ["Partly proven", "part"], NOT_REPRODUCIBLE: ["Needs the board", "no"] };
const receiptCard = (r) => `<div class="receipt"><span class="rst ${STATUS[r.status]?.[1] || ""}">${STATUS[r.status]?.[0] || esc(r.status)}</span>
  <div class="claim">${esc(r.claim)}</div><div class="rcap">${esc(r.caption)}</div>
  ${r.image ? `<img src="${esc(r.image)}" alt="Proof: ${esc(r.claim)}">` : ""}${r.text ? `<pre>${esc(r.text)}</pre>` : ""}</div>`;
const receiptsFor = (id) => receipts.filter((r) => r.slide === id);
function openDrawer(list) { $("#drawer .list").innerHTML = list.map(receiptCard).join(""); $("#drawer").classList.add("on"); $("#drawer").scrollTop = 0; }

// ---------------------------------------------------------------- stage, 3D, state
const stage = $("#stage"), gl = $("#gl"), host = $("#slides");
let device = null, cur = -1, t0 = 0, dragYaw = 0, dragPitch = 0, scale = 1;

const ctx = {
  renderMode: RENDER, get device() { return device; },
  now: () => (performance.now() - t0) / 1000,
  restartSlide() { t0 = performance.now(); slides[cur].enter?.(slides[cur].el, ctx); },
  backendUrl() { const b = query.get("backend"); return b === "off" ? "" : b || cfg.BACKEND_URL; },
  fillReceiptsWall(el) {
    const n = (s) => receipts.filter((r) => r.status === s).length;
    $(".rw-grid", el).innerHTML = receipts.map((r, i) => `<button class="rw-card" data-i="${i}">
      ${r.image ? `<img src="${esc(r.image)}" alt="">` : `<span class="rw-txt">${esc((r.text || "Needs the camera board to run again.").slice(0, 160))}</span>`}
      <span class="rw-lab"><i class="${STATUS[r.status][1]}"></i>${esc(r.short || r.claim)}</span></button>`).join("");
    $(".rw-empty", el).textContent = receipts.length
      ? `${n("PASS")} proven · ${n("PARTIAL")} partly proven · ${n("NOT_REPRODUCIBLE")} needs the board. All re-run on one Mac, Dec 19. Full list: final/proof/RECEIPTS.md`
      : "No receipts loaded.";
    $$(".rw-card", el).forEach((b) => b.addEventListener("click", () => openDrawer([receipts[b.dataset.i]])));
  },
};

function fit() {
  if (SPEAKER) return;
  const w = innerWidth, h = innerHeight;
  scale = Math.min(w / 1920, h / 1080);
  stage.style.transform = `translate(${(w - 1920 * scale) / 2}px, ${(h - 1080 * scale) / 2}px) scale(${scale})`;
  device?.setSize(1920, 1080, RENDER ? 1 : Math.min(1.5, Math.max(0.5, scale * devicePixelRatio)));
}

// Draw slide i at time t. Elements with data-in="s" fade and rise in at that second.
function draw(i, t) {
  const s = slides[i], el = s.el;
  if (s.three && device) {
    device.render(t, { layout: s.three, userYaw: dragYaw, userPitch: dragPitch, still: REDUCED, ...(s.threeOpts ? s.threeOpts(t) : {}) });
  }
  for (const [node, at] of s._ins) {
    const k = REDUCED ? 1 : easeOut(clamp((t - at) / 0.6));
    if (node._k === k) continue;
    node._k = k; node.style.opacity = k; node.style.translate = k === 1 ? "none" : `0 ${((1 - k) * 26).toFixed(2)}px`;
  }
  s.render?.(t, el, ctx);
  if (s.three && device) s.afterThree?.(t, el, ctx);
}

function show(i, { animate = true } = {}) {
  i = clamp(i, 0, slides.length - 1);
  if (i === cur) return;
  const prev = slides[cur], s = slides[i], fwd = i > cur;
  $$(".slide", host).forEach((e) => e.classList.remove("leaving", "to-left", "to-right", "enter-from-left", "enter-from-right"));
  if (prev) {
    prev.leave?.(prev.el, ctx);
    prev.el.classList.remove("active");
    if (animate && !RENDER && !REDUCED) {
      prev.el.classList.add("leaving", fwd ? "to-left" : "to-right");
      setTimeout(() => prev.el.classList.remove("leaving", "to-left", "to-right"), 380);
    }
  }
  cur = i; dragYaw = dragPitch = 0;
  if (animate && prev && !RENDER && !REDUCED) s.el.classList.add(fwd ? "enter-from-right" : "enter-from-left");
  s.el.classList.add("active");
  stage.dataset.theme = s.theme; gl.classList.toggle("on", !!s.three);
  t0 = performance.now();
  draw(i, 0);
  if (s.scene && !RENDER) s._load().then(() => { if (slides[cur] === s) t0 = performance.now(); });
  s.enter?.(s.el, ctx);
  slides.slice(i + 1, i + 3).forEach((n) => n.scene && !RENDER && n._load());
  if (RENDER) return;
  history.replaceState(null, "", "#" + s.id);
  $("#chrome .count").textContent = `${i + 1} / ${slides.length}`;
  const rs = receiptsFor(s.id);
  $("#receiptsBtn").classList.toggle("has", rs.length > 0); $("#receiptsBtn").textContent = `Receipts (${rs.length})`;
  $("#notes").innerHTML = `<div class="nt">${esc(s.title)}</div>${esc(s.notes)}`;
  $("#drawer").classList.remove("on");
  channel?.postMessage({ type: "at", i });
}
const go = (d) => show(cur + d);

// ---------------------------------------------------------------- live controls
function setupLive() {
  let idle;
  const wake = () => { $("#chrome").classList.remove("idle"); document.body.classList.remove("cursor-hidden"); clearTimeout(idle);
    idle = setTimeout(() => { $("#chrome").classList.add("idle"); document.body.classList.add("cursor-hidden"); }, 3000); };
  addEventListener("pointermove", wake); wake();

  const overview = $("#overview");
  $(".grid", overview).innerHTML = slides.map((s, i) => `<button class="tile" data-i="${i}"><img src="thumbs/${s.id}.webp" alt="" onerror="this.remove()"><span class="lab"><span class="n">${i + 1}</span>${esc(s.title)}</span></button>`).join("");
  const toggleOverview = (on = !overview.classList.contains("on")) => {
    overview.classList.toggle("on", on);
    $$(".tile", overview).forEach((t, i) => t.classList.toggle("cur", i === cur));
    if (on) $(".tile.cur", overview).scrollIntoView({ block: "center" });
  };
  overview.addEventListener("click", (e) => { const t = e.target.closest(".tile"); if (t) { toggleOverview(false); show(Number(t.dataset.i), { animate: false }); } });

  const toggleDrawer = () => { const d = $("#drawer"); if (d.classList.contains("on")) d.classList.remove("on"); else if (receiptsFor(slides[cur].id).length) openDrawer(receiptsFor(slides[cur].id)); };
  const help = $("#help"), toggleHelp = () => help.classList.toggle("on");
  const full = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {});
  const speaker = () => window.open(`${location.pathname}?speaker=1#${slides[cur].id}`, "seatsaver-speaker", "width=1200,height=760");
  help.addEventListener("click", toggleHelp);
  $("#prevBtn").onclick = () => go(-1); $("#nextBtn").onclick = () => go(1);
  $("#overviewBtn").onclick = () => toggleOverview(); $("#helpBtn").onclick = toggleHelp;
  $("#receiptsBtn").onclick = toggleDrawer; $("#replayBtn").onclick = () => ctx.restartSlide();
  $("#drawer .close").onclick = () => $("#drawer").classList.remove("on");
  $$("button").forEach((b) => b.addEventListener("click", () => b.blur())); // so Space goes on to the next slide

  document.addEventListener("keydown", (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.target.matches?.("input[type=range]") && e.key.startsWith("Arrow")) return;
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if ($("#blackout").classList.contains("on") && k !== "b") { $("#blackout").classList.remove("on"); return; }
    if (k === "Escape") {
      if (help.classList.contains("on")) help.classList.remove("on");
      else if ($("#drawer").classList.contains("on")) $("#drawer").classList.remove("on");
      else toggleOverview();
      return;
    }
    const act = { ArrowRight: () => go(1), ArrowDown: () => go(1), PageDown: () => go(1), " ": () => go(e.shiftKey ? -1 : 1), Enter: () => go(1),
      ArrowLeft: () => go(-1), ArrowUp: () => go(-1), PageUp: () => go(-1), Home: () => show(0), End: () => show(slides.length - 1),
      o: () => toggleOverview(), n: () => $("#notes").classList.toggle("on"), r: toggleDrawer, f: full, s: speaker, p: () => ctx.restartSlide(),
      b: () => $("#blackout").classList.toggle("on"), "?": toggleHelp,
      e: () => slides[cur].id === "hardware" && $(".hw-toggle", slides[cur].el).click() }[k];
    if (!act) return;
    if (overview.classList.contains("on") && k !== "o") toggleOverview(false);
    e.preventDefault(); act();
  });

  // swipe (phone) and drag (3D device)
  let start = null;
  addEventListener("pointerdown", (e) => { start = { x: e.clientX, y: e.clientY, dz: !!e.target.closest?.(".drag-zone"), type: e.pointerType, yaw: dragYaw, pitch: dragPitch }; });
  addEventListener("pointermove", (e) => {
    if (!start?.dz) return;
    dragYaw = start.yaw + (e.clientX - start.x) / scale * 0.006;
    dragPitch = clamp(start.pitch + (e.clientY - start.y) / scale * 0.004, -0.5, 0.9);
  });
  addEventListener("pointerup", (e) => {
    if (start && !start.dz && start.type === "touch" && !e.target.closest?.("button, input, #overview, #drawer")) {
      const dx = e.clientX - start.x; if (Math.abs(dx) > 60 && Math.abs(dx) > 1.5 * Math.abs(e.clientY - start.y)) go(dx < 0 ? 1 : -1);
    }
    start = null;
  });
  addEventListener("pointercancel", () => { start = null; });
  addEventListener("hashchange", () => { const i = slides.findIndex((s) => "#" + s.id === location.hash); if (i >= 0) show(i); });
  if (channel) channel.onmessage = ({ data }) => { if (data.type === "go") go(data.d); if (data.type === "hello") channel.postMessage({ type: "at", i: cur }); };

  // Keep drawing while the slide is open: interactive slides and the 3D device need it.
  const loop = () => { if (!document.hidden) { const s = slides[cur]; draw(cur, s.scene && !s._scene ? 0 : ctx.now()); } requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
}

// ---------------------------------------------------------------- speaker window (S)
function setupSpeaker() {
  document.body.className = "speaker"; document.title = "SeatSaver · Speaker notes";
  document.body.innerHTML = `<div class="spk"><div><div class="counter"></div><div class="now"></div><div class="notes"></div></div>
    <div class="side"><div class="clock">0:00</div><div class="next"></div><button data-d="1">Next →</button><button data-d="-1">← Back</button><button class="reset">Restart timer</button></div></div>`;
  let i = Math.max(0, slides.findIndex((s) => "#" + s.id === location.hash)), begun = Date.now();
  const paint = () => {
    $(".counter").textContent = `${i + 1} / ${slides.length} · ${slides[i].section}`; $(".now").textContent = slides[i].title; $(".notes").textContent = slides[i].notes;
    $(".next").innerHTML = slides[i + 1] ? `Next<b>${esc(slides[i + 1].title)}</b>` : "Last slide";
  };
  const send = (d) => channel?.postMessage({ type: "go", d });
  $$("[data-d]").forEach((b) => (b.onclick = () => { send(Number(b.dataset.d)); b.blur(); }));
  $(".reset").onclick = () => { begun = Date.now(); };
  addEventListener("keydown", (e) => { if (["ArrowRight", " ", "PageDown"].includes(e.key)) { e.preventDefault(); send(1); } if (["ArrowLeft", "PageUp"].includes(e.key)) { e.preventDefault(); send(-1); } });
  if (channel) { channel.onmessage = ({ data }) => { if (data.type === "at") { i = data.i; paint(); } }; channel.postMessage({ type: "hello" }); }
  setInterval(() => { const s = Math.floor((Date.now() - begun) / 1000); $(".clock").textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; }, 500);
  paint();
}

// ---------------------------------------------------------------- start
async function boot() {
  if (SPEAKER) return setupSpeaker();
  try { receipts = await (await fetch("data/receipts.json")).json(); } catch { receipts = []; }
  for (const s of slides) {
    const el = document.createElement("section");
    el.className = `slide ${s.theme}${s.scene ? " scene" : ""}`; el.dataset.id = s.id; el.setAttribute("aria-label", s.title);
    el.innerHTML = s.html; host.append(el); s.el = el;
    s._ins = $$("[data-in]", el).map((n) => [n, Number(n.dataset.in)]);
  }
  try { device = new Device3D(gl); await device.ready; } catch (e) { console.warn("3D is not available on this machine:", e.message); }
  // mount needs real layout (SVG path lengths), so show each slide for a moment
  for (const s of slides) { s.el.style.display = "block"; s.mount?.(s.el, ctx); s.el.style.display = ""; }
  fit(); addEventListener("resize", fit);
  await document.fonts.ready;
  if (!RENDER) setupLive();
  show(Math.max(0, slides.findIndex((s) => "#" + s.id === location.hash)), { animate: false });

  window.PRESENT = {
    slides: slides.map((s, index) => ({ index, id: s.id, title: s.title, get duration() { return s.duration; } })),
    goto: (i) => show(i, { animate: false }),
    async renderAt(i, t) { if (typeof i === "string") i = slides.findIndex((s) => s.id === i); show(i, { animate: false }); await slides[i].prepare?.(t, slides[i].el, ctx); draw(i, t); },
  };
}
boot();
