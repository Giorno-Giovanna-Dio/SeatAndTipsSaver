/* ============================================================
   LINKS: edit these when the video and app are live.
   Leave a link as "#" and its buttons show "Coming soon".
   ============================================================ */
const LINKS = {
  video: "https://seatsaver-live.vercel.app/video",   // concept video URL (e.g. YouTube)
  app: "https://seatsaver-app.vercel.app",     // web version of the Expo app (demo mode online)
  github: "https://github.com/Giorno-Giovanna-Dio/SeatAndTipsSaver",
  nfcDemo: "https://stupendous-douhua-9b0ade.netlify.app/",
};

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- Links ---------- */
document.querySelectorAll("[data-link]").forEach((a) => {
  const url = LINKS[a.dataset.link] || "#";
  if (url === "#") {
    a.setAttribute("href", "#");
    a.setAttribute("aria-disabled", "true");
    a.addEventListener("click", (e) => e.preventDefault());
    if (a.classList.contains("btn")) {
      const tag = document.createElement("span");
      tag.className = "soon";
      tag.textContent = "Coming soon";
      a.append(tag);
    } else {
      a.append(" (coming soon)");
    }
  } else {
    a.href = url;
    a.target = "_blank";
    a.rel = "noopener";
  }
});

/* ---------- Scroll reveal ---------- */
const reveals = document.querySelectorAll(".reveal");
if (reduceMotion || !("IntersectionObserver" in window)) {
  reveals.forEach((el) => el.classList.add("in"));
} else {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
    });
  }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
  reveals.forEach((el, i) => {
    el.style.transitionDelay = `${(i % 4) * 70}ms`;
    io.observe(el);
  });
}

/* ---------- Seat state diagram ---------- */
(() => {
  const svg = document.getElementById("state-svg");
  if (!svg) return;
  const nodes = [...svg.querySelectorAll(".node")];
  const edges = [...svg.querySelectorAll(".edge")];
  const token = document.getElementById("token");
  const cap = document.getElementById("diagram-cap");
  const rules = [...document.querySelectorAll("#rules li")];
  const toggle = document.getElementById("logic-toggle");
  const next = document.getElementById("logic-next");

  // A short story: sit, restroom break, come back, leave, release, free again.
  const story = [
    { edge: 0, to: 1, text: "Someone sits down. Seen for 5 s: Occupied." },
    { edge: 1, to: 2, text: "They step away. Nobody for 30 s: Away." },
    { edge: 4, to: 1, text: "Back from the restroom: Occupied again. Seat kept." },
    { edge: 1, to: 2, text: "They leave for real. 30 s later: Away." },
    { edge: 2, to: 3, text: "5 min with nothing left (10 min with a bag): Released." },
    { edge: 3, to: 0, text: "Empty for 10 s: Free for the next guest." },
  ];
  let i = -1, playing = !reduceMotion, timer = null, raf = null;

  function setNode(n) { nodes.forEach((el, k) => el.classList.toggle("on", k === n)); }
  function setToken(x, y) { token.setAttribute("cx", x); token.setAttribute("cy", y); }

  function go() {
    i = (i + 1) % story.length;
    const s = story[i];
    edges.forEach((e, k) => e.classList.toggle("on", k === s.edge));
    rules.forEach((r) => r.classList.toggle("on", Number(r.dataset.step) === s.edge));
    cap.textContent = s.text;
    const path = edges[s.edge];
    const len = path.getTotalLength();
    cancelAnimationFrame(raf);
    if (reduceMotion) {
      setNode(s.to);
    } else {
      token.setAttribute("opacity", "1");
      const start = performance.now(), dur = 1100;
      const tick = (now) => {
        const t = Math.min(1, (now - start) / dur);
        const e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        const p = path.getPointAtLength(e * len);
        setToken(p.x, p.y);
        if (t < 1) raf = requestAnimationFrame(tick);
        else { token.setAttribute("opacity", "0"); setNode(s.to); }
      };
      raf = requestAnimationFrame(tick);
    }
    schedule();
  }
  function schedule() {
    clearTimeout(timer);
    if (playing) timer = setTimeout(go, 3000);
  }
  function setPlaying(p) {
    playing = p;
    toggle.textContent = p ? "Pause" : "Play";
    toggle.setAttribute("aria-pressed", String(!p));
    schedule();
  }

  setNode(0);
  toggle.addEventListener("click", () => setPlaying(!playing));
  next.addEventListener("click", () => { setPlaying(false); go(); });
  if (reduceMotion) setPlaying(false);

  // Only animate while the diagram is on screen.
  if ("IntersectionObserver" in window && !reduceMotion) {
    new IntersectionObserver(([en]) => {
      if (en.isIntersecting && playing) { if (i < 0) go(); else schedule(); }
      else clearTimeout(timer);
    }, { threshold: 0.3 }).observe(svg);
  }
})();

/* ---------- Tip calculator (formula from final/FACTS.md) ----------
   base 10%; +1% per confirmed duty 4, 8 or 9 (max +5%);
   +2% first visit within 3 min; -2% first visit after 10 min; kept 5-20%. */
(() => {
  const grid = document.getElementById("duty-grid");
  if (!grid) return;
  const DUTIES = [
    [1, "Serve water"], [2, "Take order"], [3, "Serve food/drinks"],
    [4, "Refill drink"], [5, "Clear plates"], [6, "Clean/reset table"],
    [7, "Bring bill/payment"], [8, "Special request"], [9, "Fix a problem"],
  ];
  const EXTRA = new Set([4, 8, 9]);
  const DEFAULT = { on: new Set([1, 2, 3]), count: { 4: 1, 8: 0, 9: 0 }, first: 1 };
  const state = { on: new Set(DEFAULT.on), count: { ...DEFAULT.count } };
  const first = document.getElementById("first");
  const firstOut = document.getElementById("first-out");
  const pctEl = document.getElementById("tip-pct");
  const mathEl = document.getElementById("tip-math");
  const linesEl = document.getElementById("tip-lines");

  DUTIES.forEach(([n, name]) => {
    if (EXTRA.has(n)) {
      const box = document.createElement("div");
      box.className = "duty counter";
      box.innerHTML = `<span class="d-n">${n}</span><span>${name}</span>
        <span class="duty-count">
          <button type="button" aria-label="${name}: one less">−</button>
          <output aria-label="${name} count">0</output>
          <button type="button" aria-label="${name}: one more">+</button>
        </span>`;
      const [minus, plus] = box.querySelectorAll("button");
      minus.addEventListener("click", () => { state.count[n] = Math.max(0, state.count[n] - 1); update(); });
      plus.addEventListener("click", () => { state.count[n] = Math.min(5, state.count[n] + 1); update(); });
      box.dataset.n = n;
      grid.append(box);
    } else {
      const label = document.createElement("label");
      label.className = "duty";
      label.innerHTML = `<input type="checkbox" value="${n}"><span class="d-n">${n}</span><span>${name}</span>`;
      const input = label.querySelector("input");
      input.addEventListener("change", () => { input.checked ? state.on.add(n) : state.on.delete(n); update(); });
      label.dataset.n = n;
      grid.append(label);
    }
  });

  function update() {
    const t = Number(first.value);
    firstOut.textContent = `${t} min`;
    grid.querySelectorAll(".duty").forEach((el) => {
      const n = Number(el.dataset.n);
      if (EXTRA.has(n)) {
        el.querySelector("output").textContent = state.count[n];
        el.classList.toggle("checked", state.count[n] > 0);
      } else {
        const on = state.on.has(n);
        el.querySelector("input").checked = on;
        el.classList.toggle("checked", on);
      }
    });

    const extraCount = state.count[4] + state.count[8] + state.count[9];
    const anything = state.on.size + extraCount > 0;
    const extra = Math.min(5, extraCount);
    const speed = t <= 3 ? 2 : t > 10 ? -2 : 0;

    if (!anything) {
      pctEl.textContent = "10";
      mathEl.textContent = "Nothing logged: standard team tip";
      linesEl.innerHTML = `<li><span>No duties logged</span><b>10% to the team</b></li>`;
      return;
    }
    const raw = 10 + extra + speed;
    const pct = Math.max(5, Math.min(20, raw));
    pctEl.textContent = pct;
    const parts = ["10"];
    if (extra) parts.push(`+ ${extra}`);
    if (speed) parts.push(speed > 0 ? `+ ${speed}` : `− ${-speed}`);
    mathEl.textContent = `${parts.join(" ")} = ${pct}%`;
    const speedText = t <= 3 ? "within 3 min" : t > 10 ? "after 10 min" : "3 to 10 min";
    linesEl.innerHTML =
      `<li><span>Base</span><b>10%</b></li>` +
      `<li><span>Refills, requests, fixes (${extraCount}${extraCount > 5 ? ", capped" : ""})</span><b>+${extra}%</b></li>` +
      `<li><span>First visit ${speedText}</span><b>${speed > 0 ? "+" : speed < 0 ? "−" : "+"}${Math.abs(speed)}%</b></li>`;
  }

  first.addEventListener("input", update);
  document.getElementById("calc-reset").addEventListener("click", () => {
    state.on = new Set(DEFAULT.on); state.count = { ...DEFAULT.count }; first.value = DEFAULT.first; update();
  });
  update();
})();
