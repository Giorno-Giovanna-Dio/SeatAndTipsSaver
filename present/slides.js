// SeatSaver presentation: slide content. Facts and wording come from final/FACTS.md and the
// 28-slide deck (final/slides/build/build.js). Each slide: {id, title, section, theme, duration, notes,
// html, three?, mount?(el, ctx), enter?(el, ctx), leave?(el, ctx), render?(t, el, ctx), prepare?(t, el, ctx)}.
// render(t) must be a pure function of t (seconds since the slide started) so the video render is exact.

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const easeOut = (k) => 1 - Math.pow(1 - k, 3);
const easeInOut = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const prog = (t, a, b, e = easeInOut) => e(clamp((t - a) / (b - a)));
const ic = (n, cls = "") => `<div class="ic ${cls}"><img src="assets/icons/${n}.webp" alt=""></div>`;
const STATE_C = { free: "#3E8E41", occupied: "#B5532F", away: "#D49A2A", released: "#7A4A2A", reserved: "#4A6FA5" };
const FOOT = `<div class="foot">SeatSaver · Team 03 · CSC9017 IoT Applications and Practice</div>`;
const TEAM = [["楊子葶"], ["陳柔蓁"], ["鍾岳熹"], ["古立雄"]];
const head = (k, t) => `<div class="kicker" data-in="0">${k}</div><h2 class="title" data-in="0.08">${t}</h2>`;
const fmtSim = (s) => { s = Math.floor(s); return s >= 60 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}` : `${s} s`; };

export function buildSlides(cfg) {
  const S = [];

  // 1 ---------------------------------------------------------------- title (3D)
  S.push({
    id: "title", title: "SeatSaver", section: "Opening", theme: "dark", duration: 9, three: "hero",
    notes: "SeatSaver is our smart seating system for cafés. One AI camera sees which tables are really in use, and a phone website and app show customers and staff live seats, check-in, booking and rewards. On top of that we built a tip recommendation system based on the service actually given. Today: the problem, how it works, the product, the tip system, our results, and what is next.",
    html: `
      <div class="abs t-copy">
        <div class="kicker" data-in="0.1">CSC9017 IoT Applications and Practice · Team 03</div>
        <h1 class="t-name" data-in="0.25">SeatSaver</h1>
        <p class="t-sub" data-in="0.45">Human-Centered Smart Seating for Cafés, plus a Tip Recommendation System</p>
        <p class="t-tag" data-in="0.6">Fair seats for everyone.</p>
        <div class="card t-team" data-in="0.8">
          <div class="kicker" style="font-size:17px">Team members</div>
          <div class="t-grid">${TEAM.map(([n]) => `<div><span class="zh">${n}</span></div>`).join("")}</div>
        </div>
      </div>
      <div class="drag-zone abs" style="left:1000px;top:80px;width:880px;height:920px"></div>
      <div class="abs hint live-only" style="left:1300px;top:990px">Drag to turn the device</div>`,
  });

  // 2 ---------------------------------------------------------------- problem
  S.push({
    id: "problem", title: "The problem", section: "Problem and idea", theme: "light", duration: 8,
    notes: "Three everyday pains. Seat hogging, the away-or-gone problem, and no live information. Our design question: help people share seats fairly without nagging them.",
    html: `${head("The problem", "Café seats are shared, but nobody can see them")}
      <div class="abs p-cards">
        ${[["image14", "01", "Seat hogging", "A bag or laptop keeps a seat for hours while its owner is away."],
          ["image13", "02", "Away, or gone?", "A restroom break looks the same as leaving. Releasing too early is unfair; too late wastes seats."],
          ["image1", "03", "No live info", "Customers walk in without knowing which tables are free, held, or about to free up."]]
          .map(([i, n, h, p], k) => `<div class="card p-card" data-in="${0.3 + k * 0.18}">${ic(i)}<div class="p-n">${n}</div><h3>${h}</h3><p>${p}</p></div>`).join("")}
        <div class="card tan p-q" data-in="0.9"><div class="p-ql">Design question</div><p>How can technology help people share limited café seating more fairly, without nagging them?</p></div>
      </div>${FOOT}`,
  });

  // 3 ---------------------------------------------------------------- novelty
  S.push({
    id: "novelty", title: "How we differ", section: "Problem and idea", theme: "light", duration: 8,
    notes: "Reservation apps do not know if anyone is really sitting there. Per-seat sensors need hardware on every chair. People-counting cameras give a number but no away-versus-gone logic and nothing customers can do. SeatSaver combines on-device detection, fair timers and customer actions.",
    html: `${head("How we differ", "Existing approaches each solve one piece")}
      <table class="abs n-table">
        <thead data-in="0.2"><tr><th></th><th>Knows someone is really there</th><th>Tells away from gone</th><th>Hardware</th><th>Customer can act</th></tr></thead>
        <tbody>
          ${[["Reservation apps", "No", "No", "None", "Book only"], ["Per-seat sensors", "Yes", "Partly", "One sensor per seat", "No"],
            ["People-counting cameras", "Yes (counts)", "No", "One camera per room", "No"],
            ["SeatSaver", "Yes, per table", "Yes: timers + bags", "One board per table group", "Check in, extend, leave, book, tip"]]
            .map((r, k) => `<tr class="${k === 3 ? "us" : ""}" data-in="${0.35 + k * 0.16}">${r.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("")}
        </tbody>
      </table>
      <div class="card abs n-nov" data-in="1.1">${ic("image2", "sm")}<p><b>Our novelty:</b> one low-cost camera board runs detection and seat timers on the device itself, tells a restroom break from leaving, and turns the result into actions people can take on their phone, with rewards instead of fines.</p></div>${FOOT}`,
  });

  // 4 ---------------------------------------------------------------- solution chain
  const steps5 = [["image3", "Sense", "An AI camera over the table finds people and bags on the board itself."],
    ["image2", "Understand", "Seat timers decide: occupied, away, or released."],
    ["image16", "Show", "Live seat map on any phone; staff view with the camera."],
    ["image9", "Act", "Scan the table QR to check in, extend, leave or book ahead."],
    ["image11", "Reward", "Seat points for leaving on time. No fines, ever."]];
  S.push({
    id: "solution", title: "Our solution", section: "Problem and idea", theme: "light", duration: 9,
    notes: "Sense, understand, show, act, reward. The key choice is one camera per table group instead of sensors on every seat, and rewards instead of fines.",
    html: `${head("Our solution", "One camera, one app, fair seats")}
      <svg class="abs s-line" viewBox="0 0 1728 20" style="left:96px;top:398px;width:1728px;height:20px"><line x1="160" y1="10" x2="1568" y2="10" stroke="#E6DCD0" stroke-width="4"/><line class="s-fill" x1="160" y1="10" x2="160" y2="10" stroke="#B0673A" stroke-width="4"/><circle class="s-puck" cx="160" cy="10" r="9" fill="#B0673A"/></svg>
      <div class="abs s-steps">${steps5.map(([i, h, p], k) => `<div class="card s-step" data-in="${0.25 + k * 0.12}">${ic(i)}<h3>${h}</h3><p>${p}</p></div>`).join("")}</div>
      <p class="abs s-bottom" data-in="1.2"><b>One camera over the table, no per-seat sensors.</b> Customers use any phone browser or the SeatSaver app; staff use the same server.</p>${FOOT}`,
    render(t, el) {
      const k = prog(t, 0.8, 3.6);
      const x = 160 + (1568 - 160) * k;
      el.querySelector(".s-fill").setAttribute("x2", x);
      el.querySelector(".s-puck").setAttribute("cx", x);
      el.querySelectorAll(".s-step").forEach((s, i) => s.classList.toggle("lit", k * 4 >= i - 0.02));
    },
  });

  // 5 ---------------------------------------------------------------- use case stepper
  const visit = [["image16", "Before arriving", "Mia sees Table 1 is free soon and books it: held 10 min."],
    ["image9", "Arrive", "She scans the table QR; the camera confirms she sat down. 120 min starts."],
    ["image13", "Restroom break", "Nobody for 30 s: Away. She comes back: Occupied again. Seat kept."],
    ["image34", "Waiter visit", "The waiter taps the table's NFC sticker and logs duties 1 2 3 4."],
    ["image49", "Checkout", "Mia sees who served her and a 13% suggested tip; she leaves a review."],
    ["image11", "Leave on time", "+10 seat points (+5 more after a reminder). The table frees up for the next guest."]];
  S.push({
    id: "usecase", title: "Use case: one visit", section: "Problem and idea", theme: "light", duration: 11,
    notes: "Here is one visit end to end, so every feature has a place in a real story. Mia books, checks in, takes a restroom break without losing the seat, the waiter taps the NFC sticker and logs duties, Mia gets a fair tip suggestion, and leaving on time earns points. Click a step to focus it.",
    html: `${head("Use case", "One visit with SeatSaver")}
      <div class="abs u-rail"><div class="u-fill"></div></div>
      <div class="abs u-steps">${visit.map(([i, h, p], k) => `<button class="u-step" data-k="${k}" data-in="${0.2 + k * 0.1}">${ic(i)}<span class="u-n">${k + 1}</span><span class="card u-card"><b>${h}</b><span>${p}</span></span></button>`).join("")}</div>
      <p class="abs u-staff" data-in="1.2">Staff side: if a bag is left with nobody for 10 min, the table is Released and shows under Needs attention in the staff view.</p>${FOOT}`,
    mount(el) {
      el.querySelectorAll(".u-step").forEach((b) => b.addEventListener("click", () => { this._manual = Number(b.dataset.k); }));
    },
    enter() { this._manual = null; },
    render(t, el) {
      const cur = this._manual != null ? this._manual : Math.min(5, Math.floor(clamp((t - 1.0) / 1.5, 0, 5.99)));
      el.querySelectorAll(".u-step").forEach((b, k) => { b.classList.toggle("on", k === cur); b.classList.toggle("done", k < cur); });
      el.querySelector(".u-fill").style.width = `${(cur / 5) * 100}%`;
    },
  });

  // 6 ---------------------------------------------------------------- architecture with moving packets
  S.push({
    id: "architecture", title: "System architecture", section: "How it works", theme: "light", duration: 9,
    notes: "We map the system to the three IoT layers from the course. Perception: the camera board and the NFC stickers. Network: Wi-Fi and HTTP into one FastAPI server, which the board finds by itself, with a microSD buffer when Wi-Fi drops. Application: the phone website, the new Expo app and the staff view, all on the same API.",
    html: `${head("System architecture", "Three IoT layers, one server")}
      <div class="abs a-col" style="left:96px"><div class="a-lab" data-in="0.2">Perception</div>
        <div class="card a-box" data-in="0.3">${ic("image3", "sm")}<div><h4>Camera board</h4><em>Realtek AMB82-mini</em><ul><li>YOLO person + bag detection on the NPU</li><li>Seat timers run on the board</li><li>microSD buffers events offline</li></ul></div></div>
        <div class="card a-box" data-in="0.45">${ic("image34", "sm")}<div><h4>NFC table sticker</h4><em>One per table</em><ul><li>Waiter's phone tap opens the table's page</li></ul></div></div></div>
      <div class="abs a-col" style="left:738px"><div class="a-lab" data-in="0.5">Network</div>
        <div class="card esp a-box a-server" data-in="0.6">${ic("image12", "sm")}<div><h4>Server</h4><em>Python · FastAPI · SQLite</em><ul><li>Wi-Fi + HTTP seat events from the board</li><li>Board finds the server itself on the Wi-Fi</li><li>Seat states, check-ins, bookings, points, tips</li><li>Live updates to every page</li><li>Fixed https address (Tailscale Funnel) for phones on mobile data</li></ul></div></div></div>
      <div class="abs a-col" style="left:1380px"><div class="a-lab" data-in="0.75">Application</div>
        ${[["image16", "Phone website", "Customers, waiters, staff"], ["image15", "SeatSaver app (Expo)", "iOS and Android, same API"], ["image37", "Staff view", "Live camera, tables, Record"]]
          .map(([i, h, s], k) => `<div class="card a-box a-small" data-in="${0.85 + k * 0.1}">${ic(i, "sm")}<div><h4>${h}</h4><em>${s}</em></div></div>`).join("")}</div>
      <svg class="abs a-wires" viewBox="0 0 1920 1080" style="left:0;top:0;width:1920px;height:1080px">
        <path id="w1" d="M640,420 C 690,420 690,520 738,520" /><path id="w2" d="M640,760 C 690,760 690,640 738,640" />
        <path id="w3" d="M1280,560 C 1330,560 1330,410 1380,410" /><path id="w4" d="M1280,600 C 1330,600 1330,600 1380,600" /><path id="w5" d="M1280,640 C 1330,640 1330,790 1380,790" />
        ${[1, 2, 3, 4, 5].map((n) => `<circle class="pk" data-w="w${n}" r="8"/><circle class="pk" data-w="w${n}" r="8"/>`).join("")}
      </svg>
      <p class="abs a-note" data-in="1.2">Seat events and NFC-opened logs travel to the server; every phone reads the same live state.</p>${FOOT}`,
    mount(el) { this._paths = {}; el.querySelectorAll(".a-wires path").forEach((p) => { this._paths[p.id] = { p, len: p.getTotalLength() }; }); },
    render(t, el) {
      const on = prog(t, 1.0, 1.4);
      el.querySelectorAll(".pk").forEach((c, i) => {
        const { p, len } = this._paths[c.dataset.w];
        const ph = ((t * 0.55 + (i % 2) * 0.5 + Math.floor(i / 2) * 0.13) % 1 + 1) % 1;
        const pt = p.getPointAtLength(ph * len);
        c.setAttribute("cx", pt.x); c.setAttribute("cy", pt.y);
        c.style.opacity = on * Math.sin(Math.PI * ph);
      });
    },
  });

  // 7 ---------------------------------------------------------------- hardware (3D exploded)
  const HW = [["wifi", "Dual-band Wi-Fi", "Built in; sends seat events and live video"],
    ["cam", "JXF37 camera", "1080p, 130° wide-angle lens sees the table and both benches"],
    ["board", "AMB82-mini (RTL8735B)", "500 MHz MCU + 0.4 TOPS NPU runs detection on the board"],
    ["rtc", "Real-time clock", "Seat and away timers; set from the internet"],
    ["sd", "microSD card", "Holds seat events while Wi-Fi is down"],
    ["usb", "5 V USB power", "Phone charger or power bank; nothing else to wire"]];
  S.push({
    id: "hardware", title: "Hardware", section: "How it works", theme: "dark", duration: 11, three: "explode",
    claims: ["hardware"],
    notes: "The whole device is a Realtek AMB82-mini with a wide-angle camera. The 0.4 TOPS NPU means detection runs on the board, so no video has to leave it. Power is plain 5 volt USB. Press the button or E to put it back together.",
    html: `${head("Hardware", "One small device watches the table")}
      <svg class="abs hw-lines" viewBox="0 0 1920 1080" style="left:0;top:0;width:1920px;height:1080px">${HW.map(([k]) => `<path data-k="${k}"/><circle data-k="${k}" r="7"/>`).join("")}</svg>
      <div class="abs hw-labels">${HW.map(([k, h, p], i) => `<div class="hw-l" data-k="${k}" style="top:${i * 118}px"><b>${h}</b><span>${p}</span></div>`).join("")}</div>
      <div class="drag-zone abs" style="left:200px;top:220px;width:1000px;height:820px"></div>
      <button class="btn abs hw-toggle" style="left:96px;top:960px">Assemble</button>
      <div class="abs hint live-only" style="left:330px;top:974px">Drag to turn</div>`,
    mount(el, ctx) {
      el.querySelector(".hw-toggle").addEventListener("click", (ev) => {
        const now = ctx.now();
        const cur = this._explodeAt(now);
        this._anim = { from: cur, to: cur > 0.5 ? 0 : 1, t0: now };
        ev.currentTarget.textContent = this._anim.to ? "Assemble" : "Explode";
      });
    },
    enter(el) { this._anim = null; el.querySelector(".hw-toggle").textContent = "Assemble"; },
    _explodeAt(t) {
      if (!this._anim) return prog(t, 0.5, 2.1);
      const k = prog(t, this._anim.t0, this._anim.t0 + 1.2);
      return this._anim.from + (this._anim.to - this._anim.from) * k;
    },
    threeOpts(t) { return { layout: "explode", explode: this._explodeAt(t) }; },
    afterThree(t, el, ctx) {
      const e = this._explodeAt(t);
      const show = clamp((e - 0.55) / 0.35);
      const LX = 1250;
      el.querySelectorAll(".hw-l").forEach((l, i) => {
        const k = l.dataset.k;
        const p = ctx.device.project(k);
        const y = 270 + i * 118 + 28;
        const vis = show * prog(t, 1.6 + i * 0.12, 2.1 + i * 0.12, easeOut) || (this._anim ? show : 0);
        l.style.opacity = vis;
        l.style.transform = `translateX(${(1 - vis) * 24}px)`;
        const path = el.querySelector(`.hw-lines path[data-k="${k}"]`), dot = el.querySelector(`.hw-lines circle[data-k="${k}"]`);
        if (p) {
          path.setAttribute("d", `M${p.x.toFixed(1)},${p.y.toFixed(1)} L${(LX - 60).toFixed(1)},${y} L${LX - 16},${y}`);
          dot.setAttribute("cx", p.x.toFixed(1)); dot.setAttribute("cy", p.y.toFixed(1));
        }
        path.style.opacity = vis * 0.8; dot.style.opacity = vis;
      });
    },
  });

  // 8 ---------------------------------------------------------------- detection (real video)
  const CHAPTERS = [[10, "Customers sit: T1 Occupied"], [50, "Waiter visit"], [112, "Everyone left: T1 Away"]];
  const DET_START = 5;
  S.push({
    id: "detection", title: "On-device detection", section: "How it works", theme: "light", duration: 14,
    notes: "This is the board's own view from our room test on November 21, with the boxes it draws itself. YOLOv4-tiny runs on the NPU at about 5 frames per second. Each person gets an anonymous ID, and a person only counts for a table after 5 seconds, which stops people walking past from flipping the table. Bags and laptops are detected too. Use the chips to jump: customers sit at 0:10, the waiter visits around 0:50, and T1 shows Away near the end.",
    html: `${head("On-device detection", "The board sees people, bags and the table")}
      <div class="abs d-video frame" data-in="0.2"><video muted playsinline preload="auto" src="media/room-test.mp4" poster="media/room-test-poster.jpg"></video>
        <div class="d-tag"><i></i>Real recording · Nov 21</div><div class="d-time">0:00</div></div>
      <div class="abs d-chaps live-only">${CHAPTERS.map(([s, l]) => `<button class="btn" data-s="${s}">${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")} · ${l}</button>`).join("")}<button class="btn d-play">Pause</button></div>
      <p class="abs d-capt" data-in="0.4">Room test, Nov 21, table T1. Boxes and the T1 zone are drawn by the board.</p>
      <div class="abs d-stats">
        ${[["5.2", "frames / s", "YOLOv4-tiny on the NPU (65 ms per frame)"], ["1 ID", "per person", "kept across frames; a person counts for a table after 5 s"], ["Bags", "and laptops", "seen too, so a 'saved' seat is told apart from an empty one"]]
          .map(([b, u, p], k) => `<div data-in="${0.5 + k * 0.15}"><div><span class="big" style="font-size:72px">${b}</span> <b style="font-size:30px">${u}</b></div><p>${p}</p></div>`).join("")}
      </div>${FOOT}`,
    claims: ["detection"],
    mount(el, ctx) {
      const v = (this._v = el.querySelector("video"));
      el.querySelectorAll(".d-chaps [data-s]").forEach((b) => b.addEventListener("click", () => { v.currentTime = Number(b.dataset.s) - 2; v.play(); }));
      const pb = el.querySelector(".d-play");
      pb.addEventListener("click", () => { v.paused ? v.play() : v.pause(); });
      v.addEventListener("play", () => (pb.textContent = "Pause"));
      v.addEventListener("pause", () => (pb.textContent = "Play"));
      v.addEventListener("timeupdate", () => { if (!ctx.renderMode) this._time(el, v.currentTime); });
    },
    _time(el, s) { el.querySelector(".d-time").textContent = `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")} / 2:00`; },
    enter(el, ctx) { if (ctx.renderMode) return; const v = this._v; v.currentTime = DET_START; v.play().catch(() => {}); },
    leave() { this._v.pause(); },
    async prepare(t, el) { await seekVideo(this._v, DET_START + t); this._time(el, DET_START + t); },
  });

  // 9 ---------------------------------------------------------------- seat logic (interactive state machine)
  S.push(seatLogicSlide());

  // 10 --------------------------------------------------------------- room setup
  S.push({
    id: "roomsetup", title: "Room setup", section: "How it works", theme: "light", duration: 9,
    notes: "Setting up a new room takes four steps and no measuring. Mount the camera high, let the laptop scan about 15 frames with YOLO11n to propose table boxes, let staff correct them, and the board downloads the layout over Wi-Fi. We set up both an indoor room and the outdoor test table this way.",
    html: `${head("Room setup", "Any room, no tape measure")}
      <div class="abs r-steps">${[["Mount the camera", "High, looking down at the tables.", "image8"], ["Scan room", "The laptop runs YOLO11n on ~15 frames and finds the table and benches.", "image26"],
        ["Check and save", "Staff fix the proposed boxes and seat counts in the staff view.", "image30"], ["Board updates", "It downloads the new layout over Wi-Fi: no firmware upload.", "image24"]]
        .map(([h, p], k) => `<div class="card r-step" data-in="${0.2 + k * 0.12}"><span class="r-n">${k + 1}</span><div><h4>${h}</h4><p>${p}</p></div></div>`).join("")}</div>
      <figure class="abs r-ph" style="left:1010px" data-in="0.5"><div class="frame"><img src="assets/photo-17.webp" alt="Indoor test room with the camera mounted high"></div><figcaption class="cap">Indoor room</figcaption></figure>
      <figure class="abs r-ph" style="left:1420px" data-in="0.65"><div class="frame"><img src="assets/photo-38.webp" alt="Camera taped above the outdoor test table"></div><figcaption class="cap">Outdoor test table</figcaption></figure>${FOOT}`,
    render(t, el) { const k = Math.floor(clamp((t - 1.2) / 1.2, 0, 3.99)); el.querySelectorAll(".r-step").forEach((s, i) => s.classList.toggle("lit", i === k)); },
  });

  // 11 --------------------------------------------------------------- reliability + offline buffer demo
  S.push({
    id: "reliability", title: "Reliability and privacy", section: "How it works", theme: "light", duration: 10,
    claims: ["reliability"],
    notes: "Café Wi-Fi is unreliable, so the board buffers events on microSD and replays them without duplicates; we tested this on October 19 with 3 events kept through a restart. The little animation shows it: Wi-Fi drops, events wait on the card, Wi-Fi comes back, they are sent once. Privacy: the system never recognizes faces. From the camera we store only table states and times; video is saved only when staff press Record. By default the laptop also looks at live frames for the orange-shirt check and throws them away.",
    html: `${head("Reliability and privacy", "Keeps working when the network doesn't")}
      <div class="abs rl-grid">
        ${[["image34", "Finds the server itself", "The board connects to whichever laptop runs SeatSaver on the same Wi-Fi; no IP to type."],
          ["image46", "Detection never waits", "Wi-Fi runs in a background task, so a slow network can't freeze seat tracking."],
          ["image33", "Phones on any network", "A fixed https address (Tailscale Funnel) for customers on mobile data. Staff login and video stay local."]]
          .map(([i, h, p], k) => `<div class="card rl-card" data-in="${0.2 + k * 0.12}">${ic(i, "sm")}<div><h4>${h}</h4><p>${p}</p></div></div>`).join("")}
      </div>
      <div class="card abs rl-demo" data-in="0.3">
        <div class="row" style="align-items:center;gap:18px">${ic("image7", "sm")}<div><h4>Offline buffer</h4><p class="muted" style="font-size:21px">Tested Oct 19: 3 events kept through a restart, sent without duplicates.</p></div></div>
        <svg viewBox="0 0 760 290" class="rl-svg" style="overflow:visible">
          <rect x="20" y="60" width="170" height="110" rx="18" fill="#F1E6DA"/><text x="105" y="108" text-anchor="middle" class="rl-t">Camera</text><text x="105" y="138" text-anchor="middle" class="rl-s">board</text>
          <rect x="570" y="60" width="170" height="110" rx="18" fill="#231812"/><text x="655" y="108" text-anchor="middle" class="rl-t" fill="#fff">Server</text><text x="655" y="138" text-anchor="middle" class="rl-s" fill="#E0A57A">laptop</text>
          <line x1="200" y1="115" x2="560" y2="115" class="rl-link" stroke-width="5" stroke-dasharray="14 10"/>
          <text x="380" y="95" text-anchor="middle" class="rl-wifi">Wi-Fi up</text>
          <rect x="270" y="160" width="220" height="110" rx="14" fill="#2B1D14"/><text x="380" y="188" text-anchor="middle" class="rl-s rl-q" fill="#E0A57A">microSD · 0 waiting</text>
          ${[0, 1, 2].map((i) => `<g class="rl-ev" data-i="${i}"><rect x="-26" y="-16" width="52" height="32" rx="8"/><text y="7" text-anchor="middle">E${i + 1}</text></g>`).join("")}
          <text x="655" y="200" text-anchor="middle" class="rl-got">received: 0</text>
        </svg>
      </div>
      <div class="card esp abs rl-priv" data-in="0.7">${ic("image41", "sm")}<p><b style="color:#E0A57A">Privacy by design:</b> IDs are anonymous. From the camera, only table states, counts and times are stored; video is saved only when staff press Record.</p></div>${FOOT}`,
    render(t, el) {
      // 9 s loop: 0-1 online; 1 Wi-Fi drops; events at 1.6, 2.6, 3.6 queue; 5.0 back; replay 5.2-6.6; hold
      const T = t % 9;
      const down = T >= 1 && T < 5;
      const link = el.querySelector(".rl-link");
      link.setAttribute("stroke", down ? "#B5532F" : "#3E8E41");
      link.style.opacity = down ? 0.35 : 1;
      el.querySelector(".rl-wifi").textContent = down ? "Wi-Fi down" : T >= 5 ? "Wi-Fi back: replaying" : "Wi-Fi up";
      el.querySelector(".rl-wifi").setAttribute("fill", down ? "#B5532F" : "#3E8E41");
      let waiting = 0, got = 0;
      el.querySelectorAll(".rl-ev").forEach((g, i) => {
        const born = 1.6 + i, send = 5.2 + i * 0.45, rx = 325 + i * 55, ry = 232;
        let x = 105, y = 115, o = 0;
        if (T >= born && T < send) {
          const k = prog(T, born, born + 0.5); x = 105 + (rx - 105) * k; y = 115 + (ry - 115) * k; o = 1; if (k >= 1) waiting++;
        } else if (T >= send) {
          const k = prog(T, send, send + 0.6); x = rx + (655 - rx) * k; y = ry + (115 - ry) * k; o = 1 - prog(T, send + 0.45, send + 0.6); if (k >= 1) got++;
        }
        g.setAttribute("transform", `translate(${x.toFixed(1)},${y.toFixed(1)})`); g.style.opacity = o;
      });
      el.querySelector(".rl-q").textContent = `microSD · ${waiting} waiting`;
      el.querySelector(".rl-got").textContent = `received: ${got}${got === 3 ? " · no duplicates" : ""}`;
    },
  });

  // 12 --------------------------------------------------------------- customers (+ booking, merged)
  S.push({
    id: "customers", title: "For customers", section: "The product", theme: "light", duration: 9,
    claims: ["customers"],
    notes: "Customers see live seats, scan the table QR to check in for 120 minutes, extend by 60 with a purchase, and get a friendly reminder before time runs out. Booking uses a free-soon prediction and holds the table for 10 minutes; the camera confirms arrival. Points reward good sharing; there are never fines.",
    html: `${head("For customers", "Live seats, QR check-in, booking, and rewards")}
      <div class="abs c-phones">${[["phone-28", "Live seat map"], ["phone-18", "My table"], ["phone-21", "Book a table"]]
        .map(([f, c], k) => `<figure data-in="${0.25 + k * 0.12}" style="--r:${(k - 1) * 3}deg"><div class="phone"><img src="assets/${f}.webp" alt="Phone screen: ${c}"></div><figcaption class="phone-cap">${c}</figcaption></figure>`).join("")}</div>
      <div class="abs rows c-rows">${[["image31", "Seat map updates live", "Free, occupied, away or reserved, straight from the camera."],
        ["image9", "Scan the table's QR card", "Check in for 120 min; buy something to extend +60 min. Friendly reminder before time runs out."],
        ["image6", "Book ahead", "Free-soon prediction; table held 10 min; the camera confirms arrival; no-shows are released."],
        ["image11", "Seat points, no fines", "+10 for leaving on time, +5 more after a reminder. Streaks unlock booking further ahead and longer holds."]]
        .map(([i, h, p], k) => `<div class="row" data-in="${0.5 + k * 0.12}">${ic(i, "sm")}<div><h4>${h}</h4><p>${p}</p></div></div>`).join("")}</div>${FOOT}`,
    render(t, el) { el.querySelectorAll(".c-phones figure").forEach((f, k) => { f.style.setProperty("--fy", `${(Math.sin(t * 0.9 + k * 1.3) * 6).toFixed(2)}px`); }); },
  });

  // 13 --------------------------------------------------------------- staff
  S.push({
    id: "staff", title: "For staff", section: "The product", theme: "light", duration: 8,
    notes: "Staff see the live camera with the board's drawing, can record a clip, mark tables free or end sessions, and print table QR cards.",
    html: `${head("For staff", "The staff view: camera, tables and recording")}
      <figure class="abs st-shot" data-in="0.2"><div class="frame"><img src="assets/staff-camera.webp" alt="Manager app overview: table states, the live camera with the board's drawing, and the Record button"></div><figcaption class="cap">Manager app, playing our Nov 21 room-test recording</figcaption></figure>
      <div class="abs rows st-rows">${[["image3", "Live camera", "Café network only; never over the public address."], ["image22", "Record button", "Saves an .mp4 with table states; nothing is saved otherwise."],
        ["image37", "Table tools", "Mark a table free, end a session, see who needs attention."], ["image9", "Phone address + QR cards", "Shows the address phones use and the printable table cards."]]
        .map(([i, h, p], k) => `<div class="row" data-in="${0.4 + k * 0.12}">${ic(i, "sm")}<div><h4>${h}</h4><p>${p}</p></div></div>`).join("")}</div>${FOOT}`,
  });

  // 14 --------------------------------------------------------------- Expo app
  S.push({
    id: "app", title: "New for the final: the Expo app", section: "The product", theme: "light", duration: 8,
    claims: ["app"],
    notes: "New since checkpoint 2: a native mobile app built with Expo. One app has three roles. Guests find a seat, check in and tip. Staff log what they did by number. The admin sees the tables, orders and tips. Tap the name at the top left to switch. It uses the same API as the website, and a table QR code or NFC sticker can open it at that table. If the café server is out of reach it shows clearly labelled demo data.",
    html: `${head("New for the final", "SeatSaver in your pocket: the Expo app")}
      <div class="abs x-phones">${[["expo-seats", "Guest: live seats"], ["expo-mytable", "Guest: my table"], ["expo-checkout", "Guest: checkout and tip"], ["expo-roles", "Switch role"], ["expo-staff", "Staff: log service"], ["expo-admin", "Admin: overview"]]
        .map(([f, c], k) => `<figure data-in="${0.2 + k * 0.1}"><div class="phone"><img src="assets/${f}.webp" alt="SeatSaver app, ${c}"></div><figcaption class="phone-cap">${c}</figcaption></figure>`).join("")}</div>
      <div class="abs rows x-rows">${[["image12", "One app, three roles", "Guests, staff and admin all share one live server."],
        ["image16", "iOS, Android and web", "Built with Expo (React Native); opens from a QR code in Expo Go."],
        ["image45", "Works for demos anywhere", "If the café server is out of reach, it shows clearly labelled demo data."]]
        .map(([i, h, p], k) => `<div class="row" data-in="${0.7 + k * 0.12}">${ic(i, "sm")}<div><h4>${h}</h4><p>${p}</p></div></div>`).join("")}</div>${FOOT}`,
    render(t, el) { el.querySelectorAll(".x-phones figure").forEach((f, k) => { f.style.setProperty("--fy", `${(Math.sin(t * 0.8 + k * 1.1) * 7).toFixed(2)}px`); }); },
  });

  // 15 --------------------------------------------------------------- tip why
  S.push({
    id: "tipwhy", title: "Tip recommendation system", section: "Tip system", theme: "light", duration: 8,
    notes: "Research shows service quality only weakly predicts tips. Our system gives customers facts instead: who served them, what they did, verified by a tap or the camera, and a suggested tip.",
    html: `${head("Tip recommendation system", "Tips based on the service actually given")}
      <div class="card esp abs tw-why" data-in="0.2"><div class="kicker" style="color:#E0A57A">Why</div>
        <h3>Service quality only weakly predicts how much people tip.</h3>
        <p>A meta-analysis of the service and tipping relationship found only a small link between service ratings and tip size (Lynn &amp; McCall, 2000). So tips can reward the wrong things. SeatSaver already watches the tables, so it can log real effort instead.</p></div>
      <div class="abs rows tw-rows">${[["image40", "Duty numbers", "Waiters tap 1–9 on their phone instead of typing."], ["image34", "Verified visit", "The camera (v1) checks that a waiter was at the table; an NFC tap (v2) is next."],
        ["image49", "Suggested tip", "Customer sees who served them, what was done, and a tip %."], ["image50", "Learning", "Stars, tags, a comment and the tip itself teach the formula."]]
        .map(([i, h, p], k) => `<div class="row" data-in="${0.45 + k * 0.12}">${ic(i, "sm")}<div><h4>${h}</h4><p>${p}</p></div></div>`).join("")}</div>${FOOT}`,
  });

  // 16 --------------------------------------------------------------- tip workflow
  S.push({
    id: "tipflow", title: "Tip system · workflow", section: "Tip system", theme: "light", duration: 9,
    notes: "The waiter taps the sticker, logs duty numbers, the server matches the log with a verified visit within 3 minutes, the formula suggests a tip, and the customer decides. Anything that does not match is flagged instead of counted.",
    html: `${head("Tip system · workflow", "From the waiter's tap to the customer's tip")}
      <div class="abs tf-steps">${[["image34", "1 · Waiter taps", "Taps the table's NFC sticker; the waiter page opens at that table."], ["image40", "2 · Logs duties", "Taps duty numbers, e.g. 1 2 3 4."],
        ["image52", "3 · Match", "Log and verified visit at the same table within ±3 min."], ["image56", "4 · Suggest", "Formula turns confirmed duties into a tip %."], ["image39", "5 · Checkout", "Customer sees duties, picks a tip, leaves a review."]]
        .map(([i, h, p], k) => `<div class="card tf-step" data-in="${0.2 + k * 0.1}">${ic(i)}<h4>${h}</h4><p>${p}</p></div>`).join("")}</div>
      <p class="abs tf-learn" data-in="0.9">6 · Learning: every checkout (suggested vs chosen tip, stars, tags) becomes training data for the formula.</p>
      <div class="card tan abs tf-band" data-in="1.05"><p><b>No match:</b> a log with no verified visit is flagged for the admin (count it or dismiss). &nbsp; <b>Nothing logged:</b> the customer can still tip the standard 10% to the team. Tipping is always optional.</p></div>${FOOT}`,
    render(t, el) { const k = Math.floor(clamp((t - 1.2) / 1.0, 0, 4.99)); el.querySelectorAll(".tf-step").forEach((s, i) => s.classList.toggle("lit", i <= k)); },
  });

  // 17 --------------------------------------------------------------- formula calculator
  S.push(formulaSlide());

  // 18 --------------------------------------------------------------- NFC v1 -> v2
  S.push({
    id: "nfc", title: "From orange shirt to NFC tap", section: "Tip system", theme: "light", duration: 12,
    claims: ["nfc"],
    notes: "Version 1 used the camera to spot an orange shirt. In the room test the waiter did not wear one, so nothing was confirmed. Version 2 is a cheap NFC sticker on each table: a tap opens the waiter page at that table. This is the real clip on an iPhone with a real sticker. Honest scope: the NFC page is a standalone web demo today; next it sends the log to the server's tip matching.",
    html: `${head("Tip system · verifying the waiter", "From orange shirt to NFC tap")}
      <div class="card abs nf-v1" data-in="0.2"><div class="kicker" style="color:#6b5a4c">v1 · Camera</div>
        <div class="frame nf-frame"><img src="assets/frame-35.webp" alt="Board camera frame: the waiter at T1 without an orange shirt"><svg viewBox="0 0 100 60" class="nf-x"><path d="M30,10 L70,50 M70,10 L30,50"/></svg></div>
        <h4>Orange-shirt check</h4><p>Server checks the shoulder area: ≥40% orange pixels = waiter; ≥10 s at a table = a visit.</p>
        <p><b style="color:#B5532F">Room test, Nov 21:</b> the waiter wore no orange shirt, so they were tracked as a customer and no tip was suggested.</p></div>
      <svg class="abs" viewBox="0 0 40 40" style="left:722px;top:560px;width:44px;height:44px" data-in="0.5"><path d="M8,6 L32,20 L8,34 z" fill="#B0673A"/></svg>
      <div class="card esp abs nf-v2" data-in="0.4"><div class="kicker" style="color:#E0A57A">v2 · NFC sticker</div>
        <h4>Tap the table</h4><p>A sticker on each table. The waiter taps their phone, the link pops up, and the waiter page opens with the table already filled in.</p>
        <p><b style="color:#E0A57A">Tested:</b> works on an iPhone with a real sticker. No shirt or camera angle needed; one cheap sticker per table.</p>
        <p class="nf-scope"><b>Honest scope:</b> today the NFC page is a standalone web demo; next it sends the log to the server's tip matching, with a signed tag link so it can't be copied.</p></div>
      <figure class="abs nf-phone" data-in="0.6"><div class="phone"><video muted playsinline preload="auto" loop src="media/nfc-tap.mp4" poster="media/nfc-tap-poster.jpg"></video></div>
        <figcaption class="phone-cap">Real clip · iPhone + NFC sticker · tap → link → waiter page at T1</figcaption></figure>${FOOT}`,
    mount(el) { this._v = el.querySelector("video"); },
    enter(el, ctx) { if (ctx.renderMode) return; this._v.currentTime = 0; this._v.play().catch(() => {}); },
    leave() { this._v.pause(); },
    async prepare(t) { await seekVideo(this._v, Math.min(t, 11.1)); },
  });

  // 19 --------------------------------------------------------------- simulation results (bars)
  const SIM = [["Normal stay", 100.0], ["Restroom break", 99.9], ["Bag left", 99.9], ["Bag-only seat", 98.5], ["Group of 3", 100.0], ["Lights dimmed", 99.9], ["False detections", 98.3]];
  S.push({
    id: "simresults", title: "Results · simulation", section: "Results", theme: "light", duration: 9,
    claims: ["simresults"],
    notes: "Before the real room, we ran the real seat logic on 700 noisy simulated runs. Accuracy stayed above 98 percent in every scenario, even with lights dimmed, and no seat was wrongly released in these seven scenarios. In a later, harder test with trips of 1 to 10 minutes, guests who left a bag always kept the table, but 51 percent of guests who left nothing lost it, so they should check in by QR to get the full 10 minutes. The simulation also told us to raise the occupied delay from 3 to 5 seconds.",
    html: `${head("Results · simulation", "700 noisy runs, zero wrong releases")}
      <div class="card abs sr-chart" data-in="0.15"><div class="sr-h">State accuracy by scenario (%) · axis from 95 to 100</div>
        <div class="sr-axis">${[95, 96, 97, 98, 99, 100].map((v) => `<span style="left:${((v - 95) / 5) * 100}%">${v}</span>`).join("")}</div>
        ${SIM.map(([n, v]) => `<div class="sr-row"><span class="sr-n">${n}</span><span class="sr-track">${[1, 2, 3, 4].map((g) => `<i style="left:${g * 20}%"></i>`).join("")}<span class="sr-bar" data-v="${v}"></span></span><span class="sr-v" data-v="${v}">0.0</span></div>`).join("")}
      </div>
      <div class="abs sr-stats">${[["700", "simulated runs", "100 per scenario, with missed detections, jitter and false boxes"], ["0", "wrong releases", "no seat was released while someone still had it"], ["~30 s", "to notice leaving", "from the person leaving to the table showing Away"]]
        .map(([b, u, p], k) => `<div data-in="${0.4 + k * 0.15}"><div><span class="big sr-big" data-final="${b}" style="font-size:76px">${b}</span> <b style="font-size:28px">${u}</b></div><p>${p}</p></div>`).join("")}
        <p class="sr-tune" data-in="1.0">Tuning: occupied-after 3 s let 59% of walk-pasts mark a table; 5 s cut it to 3%.</p></div>${FOOT}`,
    render(t, el) {
      el.querySelectorAll(".sr-bar").forEach((b, i) => {
        const v = Number(b.dataset.v), k = prog(t, 0.5 + i * 0.12, 1.6 + i * 0.12, easeOut);
        b.style.width = `${(((v - 95) / 5) * 100 * k).toFixed(2)}%`;
        const lab = el.querySelectorAll(".sr-v")[i];
        lab.textContent = (95 + (v - 95) * k).toFixed(1);
        lab.style.opacity = prog(t, 0.5 + i * 0.12, 0.9 + i * 0.12);
      });
      const n = el.querySelector('.sr-big[data-final="700"]');
      n.textContent = Math.round(700 * prog(t, 0.4, 1.8, easeOut));
    },
  });

  // 20 --------------------------------------------------------------- room test timeline
  const TL = [["13:55:51", "Occupied", "they sat down", "occupied"], ["13:57:27", "Away", "≈30 s after leaving", "away"], ["14:02:27", "Released", "5 min later", "released"], ["14:02:38", "Free", "11 s later", "free"]];
  S.push({
    id: "roomtest", title: "Results · real room test, Nov 21", section: "Results", theme: "light", duration: 10,
    claims: ["roomtest"],
    notes: "On November 21 we tested at an outdoor table with four people. The event log shows occupied when they sat down, away about 30 seconds after leaving, released 5 minutes later, and free 11 seconds after that.",
    html: `${head("Results · real room test, Nov 21", "In the room, the timers worked as designed")}
      <div class="abs rt-frames">${[["frame-27", "13:56 · two customers, T1 occupied"], ["frame-35", "13:56 · waiter at T1 (no orange shirt)"], ["frame-47", "13:59 · they left: T1 away"]]
        .map(([f, c], k) => `<figure data-in="${0.2 + k * 0.12}"><div class="frame"><img src="assets/${f}.webp" alt="${c}"></div><figcaption class="cap" style="text-align:center">${c}</figcaption></figure>`).join("")}</div>
      <div class="card abs rt-tl" data-in="0.5">
        <div class="rt-rail"><div class="rt-fill"></div></div>
        ${TL.map(([tm, n, d, s], k) => `<div class="rt-pt" style="left:${60 + k * 480}px"><span class="rt-dot" style="background:${STATE_C[s]}"></span><b>${tm}</b><span>${n} · ${d}</span></div>`).join("")}
        <p class="rt-meta">4 people (1 admin, 2 customers, 1 waiter) · both customers left a 5-star review · 6:38 of video recorded</p>
      </div>${FOOT}`,
    render(t, el) {
      const k = prog(t, 1.0, 4.2, (x) => x);
      el.querySelector(".rt-fill").style.width = `${k * 1440}px`;
      el.querySelectorAll(".rt-pt").forEach((p, i) => { const on = k * 3 >= i - 0.001; p.classList.toggle("on", on); });
    },
  });

  // 21 --------------------------------------------------------------- lessons
  S.push({
    id: "lessons", title: "Results · lessons", section: "Results", theme: "light", duration: 8,
    notes: "Four lessons, each turned into a fix. The biggest one, the missing orange shirt, led directly to the NFC sticker.",
    html: `${head("Results · lessons", "What the room test taught us, and what we fixed")}
      <div class="abs ls-grid">${[["image36", "Zone too small", "T1's box covered only the tabletop, so a backpack on the bench was missed.", "Redo Room setup with both benches inside the zone."],
        ["image54", "No orange shirt, no logs", "The waiter was tracked as a customer, so no tip was suggested.", "Standard 10% team tip + waiter reminder; then NFC tap (v2)."],
        ["image9", "QR card for the wrong address", "Cards were made before the laptop had Wi-Fi, so they pointed to 127.0.0.1.", "Cards are never made for 127.0.0.1; the server re-checks."],
        ["image24", "Layout re-saved mid-test", "The board restarted T1 at free without telling the server.", "The server now resets its tables when the board reloads."]]
        .map(([i, h, p, f], k) => `<div class="card ls-card" data-in="${0.2 + k * 0.12}">${ic(i, "sm")}<div><h4>${h}</h4><p>${p}</p><p class="ls-fix"><b>Fix:</b> ${f}</p></div></div>`).join("")}</div>${FOOT}`,
  });

  // 22 --------------------------------------------------------------- market
  S.push({
    id: "market", title: "Target market", section: "Market, status, next", theme: "light", duration: 8,
    notes: "Our market is anywhere people stay and work: study cafés, campus cafés and libraries, and co-working lounges. Customers, owners and waiters each get something. A room needs only a camera board per table group, a small server, QR cards and NFC stickers.",
    html: `${head("Target market", "Built for places where people stay and work")}
      <div class="abs mk-seg">${[["image31", "Study and work cafés", "Long stays, laptops, few seats: hogging hurts most here."], ["image32", "Campus cafés and libraries", "Students need to know where a free seat is before walking over."], ["image12", "Co-working lounges", "Shared desks with drop-in users and booking."]]
        .map(([i, h, p], k) => `<div class="card mk-card" data-in="${0.2 + k * 0.12}">${ic(i, "sm")}<h4>${h}</h4><p>${p}</p></div>`).join("")}</div>
      <div class="abs mk-val">${[["For customers", "See free seats before walking in; keep your seat on a short restroom break; fair, transparent tips."], ["For café owners", "More guests per table without policing anyone; staff see problems at a glance."], ["For waiters", "Tips that follow the work they actually did, not guesswork."]]
        .map(([h, p], k) => `<div class="mk-row" data-in="${0.6 + k * 0.1}"><b>${h}</b><span>${p}</span></div>`).join("")}</div>
      <div class="card esp abs mk-room" data-in="0.9"><div class="kicker" style="color:#E0A57A;font-size:18px">Per room</div><ul><li>1 camera board per table group</li><li>1 laptop or mini PC server</li><li>Printed QR cards</li><li>1 NFC sticker per table</li></ul></div>${FOOT}`,
  });

  // 23 --------------------------------------------------------------- semester timeline
  const EV = [["Oct 5", "Survey of related projects"], ["Oct 14", "Firmware compiles; 700-run simulation"], ["Oct 19", "Offline buffer tested"], ["Nov 2", "Checkpoint 1: prototype"],
    ["Nov 5", "Tip system added"], ["Nov 21", "Real room test at T1"], ["Nov 23", "Checkpoint 2"], ["Dec", "NFC sticker tap tested"], ["Dec 21", "Expo app, website, concept video"]];
  S.push({
    id: "timeline", title: "Timeline", section: "Market, status, next", theme: "light", duration: 9,
    notes: "Our semester in one line: the survey in October, simulation and the offline buffer by mid-October, the tip system in November, the real room test on November 21, the NFC tap in December, and the app, website and concept video for the final.",
    html: `${head("Timeline", "From survey to working system in one semester")}
      <div class="abs tl-wrap"><div class="tl-line"><div class="tl-fill"></div></div>
        ${EV.map(([d, p], k) => `<div class="tl-ev ${k % 2 ? "down" : "up"} ${k === EV.length - 1 ? "last" : ""}" style="left:${(k / (EV.length - 1)) * 100}%"><span class="tl-dot"></span><div class="tl-txt"><b>${d}</b><span>${p}</span></div></div>`).join("")}</div>${FOOT}`,
    render(t, el) {
      const k = prog(t, 0.4, 3.6, (x) => x);
      el.querySelector(".tl-fill").style.width = `${k * 100}%`;
      el.querySelectorAll(".tl-ev").forEach((e, i) => { const a = clamp((k * (EV.length - 1) - i + 0.6) / 0.6); e.style.opacity = a; e.style.setProperty("--k", a); });
    },
  });

  // 24 --------------------------------------------------------------- status
  S.push({
    id: "status", title: "Status and next steps", section: "Market, status, next", theme: "light", duration: 9,
    claims: ["status"],
    notes: "We are honest about what is tested. The camera, timers, website, offline buffer and the NFC tap were tested for real. Booking, points, the tip formula and the app were tested in simulation and rehearsal scripts. Next: a multi-table test, wiring NFC into tip matching, and a pilot at a real café.",
    html: `${head("Status and next steps", "What is tested, and what comes next")}
      <div class="abs ss-cols">${[["Tested with real hardware", "free", ["Camera detection and seat timers", "Website and staff view", "Offline buffer (microSD)", "NFC sticker tap (iPhone)"]],
        ["Built, tested in simulation", "away", ["Booking and holds", "Seat points and streaks", "Tip formula and checkout", "Expo app on the same API"]],
        ["Next", "copper", ["Multi-table room test, scored runs", "Send NFC taps to the server's tip matching", "Signed tag links that can't be copied", "Pilot at one or two real cafés"]]]
        .map(([h, c, items], k) => `<div class="card ss-col" data-in="${0.2 + k * 0.15}"><h3><span class="dot" style="background:${c === "copper" ? "#B0673A" : STATE_C[c === "free" ? "free" : "away"]};width:20px;height:20px"></span>${h}</h3><ul>${items.map((x, j) => `<li data-in="${0.45 + k * 0.15 + j * 0.08}">${x}</li>`).join("")}</ul></div>`).join("")}</div>${FOOT}`,
  });

  // 25 --------------------------------------------------------------- live demo
  S.push(liveSlide(cfg));

  // 26 --------------------------------------------------------------- receipts wall
  S.push({
    id: "receipts", title: "Receipts wall", section: "Market, status, next", theme: "dark", duration: 9,
    notes: "We ran our own claims again on one laptop. Green means proven, yellow means partly proven, grey needs the camera board. The re-run even found a bug in the waiter page, which we fixed. Click any card to open it.",
    html: `${head("Receipts", "Every claim, checked for real")}<div class="abs rw-grid"></div><p class="abs rw-empty muted"></p>`,
    mount(el, ctx) { ctx.fillReceiptsWall(el); },
    render(t, el) { el.querySelectorAll(".rw-card").forEach((c, i) => { const k = prog(t, 0.3 + i * 0.05, 0.8 + i * 0.05, easeOut); c.style.opacity = k; c.style.transform = `translateY(${(1 - k) * 16}px)`; }); },
  });

  // 27 --------------------------------------------------------------- thanks (3D)
  const L = cfg.LINKS || {};
  const link = (v) => (v ? v : "link coming");
  S.push({
    id: "thanks", title: "Thank you", section: "Market, status, next", theme: "dark", duration: 9, three: "outro",
    notes: "Thank you. The website, app, video and code are all linked here. We are happy to take questions.",
    html: `<div class="abs th-copy"><h1 class="th-big" data-in="0.1">Thank you</h1><p class="th-q" data-in="0.3">Questions welcome.</p>
        <div class="th-links" data-in="0.5">${[["Website", L.site], ["Expo app", L.app], ["Concept video", L.video], ["Code", L.github]].map(([k, v]) => `<div><b>${k}</b><span>${link(v)}</span></div>`).join("")}</div>
        <p class="th-team" data-in="0.7">Team 03 · ${TEAM.map(([n]) => `<span class="zh">${n}</span>`).join(" · ")}</p></div>
      <div class="drag-zone abs" style="left:1060px;top:80px;width:820px;height:920px"></div>`,
  });

  return S;
}

// ------------------------------------------------------------------ helpers shared with app.js
export function seekVideo(v, s) {
  return new Promise((resolve) => {
    v.pause();
    const target = Math.max(0, Math.min(s, (v.duration || 1e9) - 0.05));
    const done = () => { v.removeEventListener("seeked", done); requestAnimationFrame(() => requestAnimationFrame(resolve)); };
    const go = () => {
      if (Math.abs(v.currentTime - target) < 1e-3 && v.readyState >= 2) { requestAnimationFrame(() => resolve()); return; }
      v.addEventListener("seeked", done); v.currentTime = target;
    };
    if (v.readyState >= 1) go(); else v.addEventListener("loadedmetadata", go, { once: true });
  });
}

// ------------------------------------------------------------------ seat logic slide
function seatLogicSlide() {
  // Real timers and sped-up demo durations (seconds).
  const REAL = { occ: 5, away: 30, rel: 300, relBag: 600, free: 10 };
  const DEMO = { occ: 1.4, away: 2.2, rel: 4.0, relBag: 6.0, free: 1.4 };
  const LABEL = { occ: "person seen", away: "nobody", rel: "nothing left", relBag: "bag left, nobody", free: "table empty" };
  const NEXT = { free: "occupied", occupied: "away", away: "released", released: "free" };
  // Story for autoplay and the video: [time, action]
  const SCRIPT = [[0.6, "sit"], [3.0, "leaveBag"], [6.0, "back"], [7.4, "leave"]];
  const init = () => ({ state: "free", person: false, bag: false, timer: 0, kind: null, edge: -1, edgeAt: -9, clock: 0 });

  function act(s, a) {
    if (a === "sit" || a === "back") s.person = true;
    if (a === "leave") { s.person = false; s.bag = false; }
    if (a === "leaveBag") { s.person = false; s.bag = true; }
    if (a === "clear") s.bag = false;
  }
  function pending(s) {
    if (s.state === "free") return s.person ? "occ" : null;
    if (s.state === "occupied") return !s.person ? "away" : null;
    if (s.state === "away") return s.person ? null : s.bag ? "relBag" : "rel";
    if (s.state === "released") return s.person ? "occ" : !s.bag ? "free" : null;
    return null;
  }
  function step(s, dt) {
    s.clock += dt;
    if (s.state === "away" && s.person) { s.state = "occupied"; s.timer = 0; s.edge = 4; s.edgeAt = s.clock; return; }
    const k = pending(s);
    if (k !== s.kind) { s.kind = k; s.timer = 0; }
    if (!k) return;
    s.timer += dt;
    if (s.timer >= DEMO[k]) {
      const from = s.state;
      s.state = k === "occ" ? "occupied" : NEXT[from];
      s.edge = { free: 0, occupied: 1, away: 2, released: k === "occ" ? 5 : 3 }[from];
      s.edgeAt = s.clock; s.timer = 0; s.kind = null;
    }
  }
  function simulate(t) {
    const s = init(); const dt = 1 / 60; let i = 0;
    for (let x = 0; x < t - 1e-9; x += dt) {
      while (i < SCRIPT.length && SCRIPT[i][0] <= x + 1e-9) act(s, SCRIPT[i++][1]);
      step(s, Math.min(dt, t - x));
    }
    while (i < SCRIPT.length && SCRIPT[i][0] <= t) act(s, SCRIPT[i++][1]);
    return s;
  }

  return {
    id: "seatlogic", title: "Seat logic: try it", section: "How it works", theme: "light", duration: 15,
    claims: ["seatlogic"],
    notes: "Four states. A person for 5 seconds makes the table occupied. Nobody for 30 seconds makes it away, not free. Only after 5 minutes with nothing left, or 10 minutes with a bag, is it released. Coming back while away restores occupied, so a short restroom break keeps the seat. It plays a short story by itself; press any button to take over. Timers are sped up.",
    html: `${head("Seat logic", "Away is not gone: timers decide fairly")}
      <div class="card abs sl-table" data-in="0.15">
        <svg viewBox="0 0 640 520">
          <defs><pattern id="slpl" width="400" height="34" patternUnits="userSpaceOnUse"><rect width="400" height="34" fill="#8A4F2C"/><rect y="32" width="400" height="2" fill="#6E3D21"/></pattern></defs>
          <rect class="sl-zone" x="60" y="40" width="520" height="440" rx="28" stroke-width="5"/>
          <text x="84" y="80" class="sl-zl">T1</text>
          <rect x="110" y="96" width="420" height="52" rx="12" fill="#5A3A26"/>
          <rect x="96" y="168" width="448" height="200" rx="14" fill="url(#slpl)"/>
          <rect x="110" y="388" width="420" height="52" rx="12" fill="#5A3A26"/>
          <g class="sl-person" transform="translate(230,414)"><rect x="-56" y="-46" width="20" height="46" rx="10" fill="#C9B29A"/><rect x="36" y="-46" width="20" height="46" rx="10" fill="#C9B29A"/><ellipse rx="58" ry="26" fill="#D9C7B2"/><circle cy="-4" r="22" fill="#2B1D14"/>
            <g class="sl-pbox"><rect x="-72" y="-52" width="144" height="98" fill="none" stroke="#2B1D14" stroke-width="3"/><rect x="-72" y="-80" width="120" height="28" fill="#2B1D14"/><text x="-64" y="-59" class="sl-bt" fill="#FAF6F1">person · ID 1</text></g></g>
          <g class="sl-bag" transform="translate(400,414)"><rect x="-34" y="-28" width="68" height="56" rx="13" fill="#3B5168"/><rect x="-34" y="-28" width="68" height="22" rx="11" fill="#2E4054"/>
            <g><rect x="-48" y="-42" width="96" height="84" fill="none" stroke="#D49A2A" stroke-width="3"/><rect x="-48" y="-68" width="52" height="26" fill="#D49A2A"/><text x="-42" y="-48" class="sl-bt" fill="#231812">bag</text></g></g>
        </svg>
        <div class="sl-chip">T1 · Free</div>
        <div class="sl-timer"><svg viewBox="0 0 96 96"><circle cx="48" cy="48" r="40" fill="none" stroke="#E6DCD0" stroke-width="9"/><circle class="sl-ring" cx="48" cy="48" r="40" fill="none" stroke-width="9" stroke-linecap="round" transform="rotate(-90 48 48)" stroke-dasharray="251.3" stroke-dashoffset="251.3"/></svg>
          <div><b class="sl-tl">waiting</b><span class="sl-tc"></span></div></div>
      </div>
      <div class="abs sl-diagram" data-in="0.3">
        <svg viewBox="0 0 760 470">
          <defs><marker id="slah" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="context-stroke"/></marker></defs>
          <g fill="none" stroke-width="4" marker-end="url(#slah)">
            <path class="sl-e" data-e="0" d="M250,80 H 500"/><path class="sl-e" data-e="1" d="M600,128 V 330"/><path class="sl-e" data-e="2" d="M500,380 H 250"/>
            <path class="sl-e" data-e="3" d="M150,330 V 128"/><path class="sl-e" data-e="4" d="M640,330 C 720,280 720,180 640,130"/><path class="sl-e" data-e="5" d="M210,330 L 520,128"/>
          </g>
          <text x="375" y="62" class="sl-el" text-anchor="middle">person 5 s</text><text x="586" y="234" class="sl-el" text-anchor="end">nobody 30 s</text>
          <text x="375" y="456" class="sl-el" text-anchor="middle">5 min, or 10 min with a bag</text><text x="164" y="234" class="sl-el">empty 10 s</text>
          <text x="726" y="236" class="sl-el" text-anchor="middle" transform="rotate(90 726 236)">comes back</text>
          ${[["free", "Free", 150, 80], ["occupied", "Occupied", 600, 80], ["away", "Away", 600, 380], ["released", "Released", 150, 380]]
            .map(([k, n, x, y]) => `<g class="sl-n" data-s="${k}" transform="translate(${x},${y})"><rect x="-100" y="-46" width="200" height="92" rx="22"/><circle cx="-64" cy="0" r="10" fill="${STATE_C[k]}"/><text x="-44" y="9">${n}</text></g>`).join("")}
        </svg>
      </div>
      <div class="abs sl-btns">
        <button class="btn" data-a="sit">Person sits</button><button class="btn" data-a="leave">Leaves</button><button class="btn" data-a="back">Comes back</button><button class="btn" data-a="leaveBag">Leaves bag</button><button class="btn" data-a="clear">Staff clears bag</button><button class="btn" data-a="reset">Reset</button>
      </div>
      <p class="abs sl-note">Timers sped up for the demo: 5 s · 30 s · 5 min · 10 min · 10 s are shown in seconds.</p>${FOOT}`,
    mount(el, ctx) {
      el.querySelectorAll(".sl-btns [data-a]").forEach((b) => b.addEventListener("click", () => {
        const now = ctx.now();
        if (!this._manual) { this._manual = simulate(now); this._last = now; }
        if (b.dataset.a === "reset") { this._manual = init(); this._last = now; return; }
        act(this._manual, b.dataset.a);
      }));
    },
    enter() { this._manual = null; },
    render(t, el) {
      let s;
      if (this._manual) { const dt = Math.max(0, Math.min(0.1, t - this._last)); this._last = t; let r = dt; while (r > 1e-6) { const d = Math.min(1 / 60, r); step(this._manual, d); r -= d; } s = this._manual; }
      else s = simulate(t);
      const c = STATE_C[s.state];
      const zone = el.querySelector(".sl-zone"); zone.setAttribute("stroke", c); zone.setAttribute("fill", c + "1f");
      const chip = el.querySelector(".sl-chip"); chip.textContent = `T1 · ${s.state[0].toUpperCase() + s.state.slice(1)}`; chip.style.background = c;
      el.querySelector(".sl-person").style.opacity = s.person ? 1 : 0;
      el.querySelector(".sl-bag").style.opacity = s.bag ? 1 : 0;
      const ring = el.querySelector(".sl-ring");
      if (s.kind) {
        const f = clamp(s.timer / DEMO[s.kind]);
        ring.style.strokeDashoffset = 251.3 * (1 - f);
        const tgt = s.kind === "occ" ? "occupied" : NEXT[s.state];
        ring.setAttribute("stroke", STATE_C[tgt]);
        el.querySelector(".sl-tl").textContent = LABEL[s.kind];
        el.querySelector(".sl-tc").textContent = `${fmtSim(f * REAL[s.kind])} / ${fmtSim(REAL[s.kind])}`;
      } else {
        ring.style.strokeDashoffset = 251.3;
        el.querySelector(".sl-tl").textContent = s.state === "released" && s.bag ? "Needs attention: items left" : "no timer running";
        el.querySelector(".sl-tc").textContent = "";
      }
      el.querySelectorAll(".sl-n").forEach((n) => n.classList.toggle("on", n.dataset.s === s.state));
      const lit = s.clock - s.edgeAt < 1.2 ? s.edge : -1;
      el.querySelectorAll(".sl-e").forEach((p) => { const e = Number(p.dataset.e); p.classList.toggle("lit", e === lit); p.style.display = e === 5 && lit !== 5 ? "none" : ""; });
      const can = { sit: !s.person && s.state !== "away", leave: s.person, back: !s.person && (s.state === "away" || s.state === "occupied"), leaveBag: s.person && !s.bag, clear: s.bag && !s.person, reset: true };
      el.querySelectorAll(".sl-btns [data-a]").forEach((b) => { b.disabled = !can[b.dataset.a]; });
    },
  };
}

// ------------------------------------------------------------------ tip formula slide (logic from landing/main.js)
function formulaSlide() {
  const DUTIES = [[1, "Serve water"], [2, "Take order"], [3, "Serve food/drinks"], [4, "Refill drink"], [5, "Clear plates"], [6, "Clean/reset table"], [7, "Bring bill/payment"], [8, "Special request"], [9, "Fix a problem"]];
  const EXTRA = new Set([4, 8, 9]);
  // Scripted build-up of the FACTS example (water, order, food, one refill, first visit after 1 min -> 13%)
  function scripted(t) {
    const on = new Set();
    if (t >= 0.8) on.add(1); if (t >= 1.2) on.add(2); if (t >= 1.6) on.add(3);
    const count = { 4: t >= 2.2 ? 1 : 0, 8: 0, 9: 0 };
    const first = t < 2.9 ? 5 : Math.round(5 - 4 * prog(t, 2.9, 3.7));
    return { on, count, first };
  }
  function compute(st) {
    const t = st.first;
    const extraCount = st.count[4] + st.count[8] + st.count[9];
    const anything = st.on.size + extraCount > 0;
    const extra = Math.min(5, extraCount);
    const speed = t <= 3 ? 2 : t > 10 ? -2 : 0;
    if (!anything) return { pct: 10, math: "Nothing logged: standard team tip", lines: `<li><span>No duties logged</span><b>10% to the team</b></li>` };
    const pct = Math.max(5, Math.min(20, 10 + extra + speed));
    const parts = ["10"]; if (extra) parts.push(`+ ${extra}`); if (speed) parts.push(speed > 0 ? `+ ${speed}` : `− ${-speed}`);
    const speedText = t <= 3 ? "within 3 min" : t > 10 ? "after 10 min" : "3 to 10 min";
    return { pct, math: `${parts.join(" ")} = ${pct}%`,
      lines: `<li><span>Base</span><b>10%</b></li><li><span>Refills, requests, fixes (${extraCount}${extraCount > 5 ? ", capped" : ""})</span><b>+${extra}%</b></li><li><span>First visit ${speedText}</span><b>${speed > 0 ? "+" : speed < 0 ? "−" : "+"}${Math.abs(speed)}%</b></li>` };
  }
  return {
    id: "formula", title: "Tip formula: try it", section: "Tip system", theme: "light", duration: 10,
    claims: ["formula"],
    notes: "Nine duties. Duties 1 to 3 and 5 to 7 are the normal job and sit in the 10 percent base. Refills, special requests and fixing problems add 1 percent each, up to 5. A fast first visit adds 2, a slow one takes 2 away. The result always stays between 5 and 20 percent. It builds the 13 percent example by itself; click duties or move the slider to try others.",
    html: `${head("Tip system · duties and formula", "Nine duty numbers, one simple formula")}
      <div class="abs f-grid">${DUTIES.map(([n, name]) => EXTRA.has(n)
        ? `<div class="card f-duty ex" data-n="${n}"><span class="f-n">${n}</span><span class="f-name">${name}</span><span class="f-cnt"><button class="btn" data-d="-1" aria-label="${name}: one less">−</button><output>0</output><button class="btn" data-d="1" aria-label="${name}: one more">+</button></span></div>`
        : `<button class="card f-duty" data-n="${n}"><span class="f-n">${n}</span><span class="f-name">${name}</span></button>`).join("")}</div>
      <p class="abs f-key">Copper = extra effort (+1% each, max +5%)</p>
      <div class="card abs f-out">
        <label class="f-sl">First visit after <output class="f-first">1 min</output><input type="range" min="0" max="15" step="1" value="1"></label>
        <div class="f-pct"><span class="f-num">13</span><span class="f-unit">%</span></div>
        <div class="f-math">10 + 1 + 2 = 13%</div>
        <ul class="f-lines"></ul>
        <p class="f-rule">Base 10% · +2% first visit within 3 min · −2% after 10 min · always kept 5–20%. Tipping is always optional.</p>
        <button class="btn f-reset">Show the example again</button>
      </div>${FOOT}`,
    mount(el, ctx) {
      const take = () => { if (!this._st) { const s = scripted(ctx.now()); this._st = { on: new Set(s.on), count: { ...s.count }, first: s.first }; } return this._st; };
      el.querySelectorAll("button.f-duty").forEach((b) => b.addEventListener("click", () => { const st = take(), n = Number(b.dataset.n); st.on.has(n) ? st.on.delete(n) : st.on.add(n); }));
      el.querySelectorAll(".f-duty.ex").forEach((d) => d.querySelectorAll("button").forEach((b) => b.addEventListener("click", () => {
        const st = take(), n = Number(d.dataset.n); st.count[n] = Math.max(0, Math.min(5, st.count[n] + Number(b.dataset.d)));
      })));
      el.querySelector(".f-sl input").addEventListener("input", (e) => { take().first = Number(e.target.value); });
      el.querySelector(".f-reset").addEventListener("click", () => { this._st = null; ctx.restartSlide(); });
    },
    enter() { this._st = null; },
    render(t, el) {
      const st = this._st || scripted(t);
      el.querySelectorAll(".f-duty").forEach((d) => {
        const n = Number(d.dataset.n);
        if (EXTRA.has(n)) { d.querySelector("output").textContent = st.count[n]; d.classList.toggle("checked", st.count[n] > 0); }
        else d.classList.toggle("checked", st.on.has(n));
      });
      const inp = el.querySelector(".f-sl input");
      if (Number(inp.value) !== st.first) inp.value = st.first;
      el.querySelector(".f-first").textContent = `${st.first} min`;
      const r = compute(st);
      el.querySelector(".f-num").textContent = r.pct;
      el.querySelector(".f-math").textContent = r.math;
      const ul = el.querySelector(".f-lines"); if (ul.innerHTML !== r.lines) ul.innerHTML = r.lines;
    },
  };
}

// ------------------------------------------------------------------ live demo slide
function liveSlide(cfg) {
  // Recorded fallback: T1 states from the Nov 21 room-test log, replayed (sped up).
  const REC = [[0, "free", "13:55:40"], [1.2, "occupied", "13:55:51"], [3.6, "away", "13:57:27"], [5.8, "released", "14:02:27"], [7.0, "free", "14:02:38"]];
  const LBL = { free: "Free", occupied: "Occupied", away: "Away", released: "Released", abandoned: "Released", reserved: "Reserved" };
  return {
    id: "live", title: "Live demo", section: "Market, status, next", theme: "light", duration: 9,
    notes: "If the SeatSaver server is running on this laptop, this slide shows the live seat map straight from the API. If not, it says offline and replays the recorded Nov 21 states of table T1, sped up.",
    html: `${head("Live demo", "The seat map, straight from the server")}
      <div class="abs lv-status"><span class="dot"></span><span class="lv-text">Checking server…</span></div>
      <div class="card abs lv-map"><div class="lv-tables"></div><div class="lv-cam muted"></div></div>
      <div class="abs lv-side">
        <div class="rows">${["free", "occupied", "away", "released", "reserved"].map((k) => `<div class="row" style="align-items:center;gap:16px"><span class="dot" style="background:${STATE_C[k]};width:22px;height:22px"></span><h4 style="font-size:26px">${LBL[k]}</h4></div>`).join("")}</div>
        <p class="lv-src muted"></p>
      </div>${FOOT}`,
    mount(el, ctx) { this._ctx = ctx; },
    enter(el, ctx) {
      this._live = null;
      clearInterval(this._iv);
      const url = ctx.backendUrl();
      if (ctx.renderMode || !url) { this._showOffline(el, url ? "render mode" : "turned off"); return; }
      const poll = async () => {
        try {
          const ctl = new AbortController(); const to = setTimeout(() => ctl.abort(), 2500);
          const r = await fetch(url.replace(/\/$/, "") + "/api/tables", { signal: ctl.signal, cache: "no-store" });
          clearTimeout(to);
          if (!r.ok) throw new Error("HTTP " + r.status);
          const j = await r.json();
          this._live = j; this._drawLive(el, j, url);
        } catch (e) { this._live = null; this._showOffline(el, url); }
      };
      poll(); this._iv = setInterval(poll, 3000);
    },
    leave() { clearInterval(this._iv); },
    _showOffline(el, why) {
      el.querySelector(".lv-status").className = "abs lv-status off";
      el.querySelector(".lv-text").textContent = "Offline · showing the recorded Nov 21 replay (sped up)";
      el.querySelector(".lv-src").textContent = "To go live, start the SeatSaver server on this laptop (steps in present/README.md).";
    },
    _drawLive(el, j, url) {
      el.querySelector(".lv-status").className = "abs lv-status on";
      el.querySelector(".lv-text").textContent = `Live · ${url}`;
      const tables = j.tables || [];
      el.querySelector(".lv-tables").innerHTML = tables.map((t) => `<div class="lv-t" style="--c:${STATE_C[t.state === "abandoned" ? "released" : t.state] || "#888"}"><b>${esc(t.name || t.id)}</b><span>${LBL[t.state] || esc(t.state)}${t.objects && t.state === "away" ? " · items" : ""}</span><i>${t.seats || "?"} seats</i></div>`).join("") || `<p class="muted">No tables configured on the server.</p>`;
      const cam = j.camera || {};
      el.querySelector(".lv-cam").textContent = !cam.known ? "No camera has reported yet." : cam.online ? "Camera online." : "Camera offline: states may be out of date.";
      el.querySelector(".lv-src").textContent = "Polling GET /api/tables every 3 s.";
    },
    render(t, el) {
      if (this._live) return;
      let i = 0; const T = t % 9; REC.forEach((r, k) => { if (T >= r[0]) i = k; });
      const [, s, clock] = REC[i];
      el.querySelector(".lv-tables").innerHTML = `<div class="lv-t big1" style="--c:${STATE_C[s]}"><b>T1</b><span>${LBL[s]}</span><i>4 seats · outdoor · two benches</i><em>${clock} (Nov 21 log)</em></div>`;
      el.querySelector(".lv-cam").textContent = "Recorded replay: 13:55:51 Occupied → 13:57:27 Away → 14:02:27 Released → 14:02:38 Free.";
    },
  };
}
function esc(s) { return String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])); }
