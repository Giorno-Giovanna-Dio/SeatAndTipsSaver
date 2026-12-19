// Builds final/slides/Team03.pptx — SeatSaver final presentation.
// Facts come from final/FACTS.md. Run: node build.js
const pptxgen = require("pptxgenjs");
const sharp = require("sharp");
const fs = require("fs");
const path = require("path");
const { applyTheme } = require("./apply_theme.js");

const ROOT = path.resolve(__dirname, "../../..");
const A = (f) => path.join(ROOT, "final/slides/assets", f);
const APP = (f) => path.join(ROOT, "final/app-screenshots", f);
const NFC = (f) => path.join(ROOT, "final/video/footage", f);
const OUT = path.join(ROOT, "final/slides/Team03.pptx");
const LINKS = JSON.parse(fs.readFileSync(path.join(__dirname, "links.json"), "utf8"));

const THEME = {
  name: "SeatSaver Espresso",
  headFontFace: "Cambria",
  bodyFontFace: "Calibri",
  colors: {
    dk1: "2B1D14", lt1: "FFFFFF", dk2: "231812", lt2: "FAF6F1",
    accent1: "B0673A", accent2: "3E8E41", accent3: "D49A2A", accent4: "7A4A2A",
    accent5: "4A6FA5", accent6: "B5532F", hlink: "B0673A", folHlink: "7A4A2A",
  },
};
const HEX = { ink: "2B1D14", esp: "231812", copper: "B0673A", cream: "FAF6F1", card: "FFFFFF",
  line: "E6DCD0", muted: "6B5A4C", tan: "F1E6DA", free: "3E8E41", occ: "B5532F", away: "D49A2A",
  rel: "7A4A2A", res: "4A6FA5", espSoft: "3A2A20", creamText: "F3E9DE", copperLight: "E0A57A" };

const W = 13.333, H = 7.5, M = 0.6;
const dims = {};
async function dim(p) { if (!dims[p]) { const m = await sharp(p).metadata(); dims[p] = { w: m.width, h: m.height }; } return dims[p]; }
const exists = (p) => fs.existsSync(p);

(async () => {
  // preload image sizes
  const all = fs.readdirSync(path.join(ROOT, "final/slides/assets")).filter((f) => /\.(png|jpe?g)$/i.test(f)).map(A);
  for (const f of ["nfc-4.5.jpg", "nfc-7.5.jpg", "nfc-10.5.jpg"]) if (exists(NFC(f))) all.push(NFC(f));
  if (exists(path.join(ROOT, "final/app-screenshots")))
    for (const f of fs.readdirSync(path.join(ROOT, "final/app-screenshots"))) if (/\.png$/i.test(f)) all.push(APP(f));
  for (const p of all) await dim(p);

  const pres = new pptxgen();
  pres.layout = "LAYOUT_WIDE";
  pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
  pres.title = "SeatSaver — Team 03 Final Presentation";
  pres.author = "Team 03";
  const C = pres.SchemeColor;

  // ---------- layouts ----------
  pres.defineSlideMaster({
    title: "CONTENT", background: { color: HEX.cream },
    objects: [
      { text: { text: "SeatSaver · Team 03 · CSC9017 IoT Applications and Practice", options: { x: M, y: H - 0.45, w: 8, h: 0.3, fontSize: 10, color: HEX.muted, isTextBox: true, margin: 0 } } },
      { placeholder: { options: { name: "kicker", type: "body", x: M, y: 0.42, w: W - 2 * M, h: 0.32, fontSize: 12, bold: true, color: HEX.copper, charSpacing: 3, margin: 0 }, text: "" } },
      { placeholder: { options: { name: "title", type: "title", x: M, y: 0.74, w: W - 2 * M, h: 0.8, fontSize: 32, bold: true, color: HEX.ink, fontFace: "Cambria", margin: 0, valign: "top", align: "left" }, text: "" } },
    ],
    slideNumber: { x: W - M - 0.6, y: H - 0.45, w: 0.6, h: 0.3, fontSize: 10, color: HEX.muted, align: "right" },
  });
  pres.defineSlideMaster({
    title: "DARK", background: { color: HEX.esp },
    objects: [
      { placeholder: { options: { name: "kicker", type: "body", x: M, y: 0.42, w: W - 2 * M, h: 0.32, fontSize: 12, bold: true, color: HEX.copperLight, charSpacing: 3, margin: 0 }, text: "" } },
      { placeholder: { options: { name: "title", type: "title", x: M, y: 0.74, w: W - 2 * M, h: 0.8, fontSize: 32, bold: true, color: "FFFFFF", fontFace: "Cambria", margin: 0, valign: "top", align: "left" }, text: "" } },
    ],
    slideNumber: { x: W - M - 0.6, y: H - 0.45, w: 0.6, h: 0.3, fontSize: 10, color: HEX.copperLight, align: "right" },
  });

  // ---------- helpers ----------
  let sec = "";
  function slide(master, kicker, title, section) {
    if (section && section !== sec) { pres.addSection({ title: section }); sec = section; }
    const s = pres.addSlide({ masterName: master, sectionTitle: sec });
    if (kicker) s.addText(kicker.toUpperCase(), { placeholder: "kicker" });
    if (title) s.addText(title, { placeholder: "title" });
    return s;
  }
  const T = (s, text, o) => s.addText(text, Object.assign({ isTextBox: true, margin: 0, fontFace: "Calibri", color: HEX.ink, fontSize: 15, valign: "top" }, o));
  function card(s, x, y, w, h, opt = {}) {
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: 0.08, fill: { color: opt.fill || HEX.card },
      line: { color: opt.line || HEX.line, width: 0.75 }, shadow: opt.noShadow ? undefined : { type: "outer", color: "000000", opacity: 0.08, blur: 6, offset: 2, angle: 90 } });
  }
  function icon(s, file, x, y, d = 0.62, bg = HEX.copper) {
    s.addShape(pres.shapes.OVAL, { x, y, w: d, h: d, fill: { color: bg }, line: { color: bg } });
    const p = d * 0.26;
    s.addImage({ path: A(file), x: x + p, y: y + p, w: d - 2 * p, h: d - 2 * p, altText: "" });
  }
  // fit image inside box (contain), optional align
  function img(s, p, x, y, w, h, o = {}) {
    const d = dims[p]; let iw = w, ih = (w * d.h) / d.w;
    if (ih > h) { ih = h; iw = (h * d.w) / d.h; }
    const ix = o.align === "left" ? x : o.align === "right" ? x + w - iw : x + (w - iw) / 2;
    const iy = o.valign === "top" ? y : y + (h - ih) / 2;
    if (o.frame) s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: ix - 0.06, y: iy - 0.06, w: iw + 0.12, h: ih + 0.12, rectRadius: 0.1, fill: { color: o.frame }, line: { color: o.frame } });
    s.addImage({ path: p, x: ix, y: iy, w: iw, h: ih, altText: o.alt || "" });
    return { x: ix, y: iy, w: iw, h: ih };
  }
  function phone(s, p, x, y, h, caption, alt) {
    const d = dims[p]; const w = (h * d.w) / d.h;
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: x - 0.09, y: y - 0.09, w: w + 0.18, h: h + 0.18, rectRadius: 0.16, fill: { color: HEX.esp }, line: { color: HEX.esp },
      shadow: { type: "outer", color: "000000", opacity: 0.18, blur: 8, offset: 3, angle: 90 } });
    s.addImage({ path: p, x, y, w, h, altText: alt || caption || "" });
    if (caption) T(s, caption, { x: x - 0.4, y: y + h + 0.16, w: w + 0.8, h: 0.3, fontSize: 12, color: HEX.muted, align: "center" });
    return w;
  }
  function pendingPhone(s, x, y, h, label) {
    const w = h * 0.4615;
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: 0.16, fill: { color: HEX.tan }, line: { color: HEX.copper, width: 1, dashType: "dash" } });
    T(s, label, { x, y: y + h / 2 - 0.3, w, h: 0.6, fontSize: 12, color: HEX.muted, align: "center", valign: "middle" });
    return w;
  }
  function iconRows(s, items, x, y, w, gap = 1.05, d = 0.55) {
    items.forEach(([ic, head, body], i) => {
      const yy = y + i * gap;
      icon(s, ic, x, yy, d);
      T(s, head, { x: x + d + 0.25, y: yy - 0.02, w: w - d - 0.25, h: 0.34, fontSize: 16, bold: true });
      T(s, body, { x: x + d + 0.25, y: yy + 0.32, w: w - d - 0.25, h: gap - 0.36, fontSize: 14, color: HEX.muted });
    });
  }
  const notes = (s, t) => s.addNotes(t);

  // ===== 1. Title =====
  {
    pres.addSection({ title: "Opening" }); sec = "Opening"; const s = pres.addSlide({ masterName: "DARK", sectionTitle: "Opening" });
    T(s, "CSC9017 IOT APPLICATIONS AND PRACTICE · FINAL PROJECT · TEAM 03", { x: M, y: 1.0, w: 8.2, h: 0.35, fontSize: 13, bold: true, color: HEX.copperLight, charSpacing: 3 });
    T(s, "SeatSaver", { x: M, y: 1.55, w: 8, h: 1.3, fontSize: 66, bold: true, color: "FFFFFF", fontFace: "Cambria" });
    T(s, "Human-Centered Smart Seating for Cafés, plus a Tip Recommendation System", { x: M, y: 2.9, w: 7.6, h: 0.9, fontSize: 21, color: HEX.creamText });
    T(s, "Fair seats for everyone.", { x: M, y: 3.85, w: 7, h: 0.45, fontSize: 18, italic: true, color: HEX.copperLight, fontFace: "Cambria" });
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: M, y: 4.75, w: 7.6, h: 1.85, rectRadius: 0.08, fill: { color: HEX.espSoft }, line: { color: "4A372A", width: 0.75 } });
    T(s, "TEAM MEMBERS", { x: M + 0.3, y: 4.95, w: 4, h: 0.3, fontSize: 11, bold: true, color: HEX.copperLight, charSpacing: 3 });
    const team = [["楊子葶", "41447031S"], ["陳柔蓁", "41371125H"], ["鍾岳熹", "41370034H"], ["古立雄", "61447093S"]];
    team.forEach(([n, id], i) => {
      const cx = M + 0.3 + (i % 2) * 3.6, cy = 5.38 + Math.floor(i / 2) * 0.55;
      T(s, [{ text: n + "  ", options: { bold: true, color: "FFFFFF", fontFace: "Heiti TC" } }, { text: id, options: { color: HEX.creamText } }], { x: cx, y: cy, w: 3.4, h: 0.4, fontSize: 17 });
    });
    img(s, A("image10.png"), 8.9, 0.9, 3.8, 5.8, { alt: "Render of the SeatSaver camera device" });
    notes(s, "SeatSaver is our smart seating system for cafés. One AI camera sees which tables are really in use, and a phone website and app show customers and staff live seats, check-in, booking and rewards. On top of that we built a tip recommendation system based on the service actually given. Today: the problem, how it works, the product, the tip system, our results, and what is next.");
  }

  // ===== 2. Agenda =====
  {
    const s = slide("CONTENT", "Agenda", "What we will cover", "Opening");
    const items = [["01", "Problem and idea", "Why café seats need fairness; how we differ"], ["02", "How it works", "Architecture, device, detection, seat timers"],
      ["03", "The product", "Phone website, Expo app, staff view"], ["04", "Tip system", "Service-based tips; camera check to NFC tap"],
      ["05", "Results", "700 simulated runs and the real room test"], ["06", "Market, status, next", "Who it is for, what is done, what comes next"]];
    items.forEach(([n, h, b], i) => {
      const x = M + (i % 2) * 6.17, y = 1.85 + Math.floor(i / 2) * 1.68, w = 5.9, hh = 1.42;
      card(s, x, y, w, hh, i === 3 ? { fill: HEX.esp, line: HEX.esp } : {});
      T(s, n, { x: x + 0.35, y: y + 0.3, w: 1.1, h: 0.8, fontSize: 40, bold: true, color: i === 3 ? HEX.copperLight : HEX.copper, fontFace: "Cambria", valign: "middle" });
      T(s, h, { x: x + 1.55, y: y + 0.3, w: 4.1, h: 0.42, fontSize: 20, bold: true, color: i === 3 ? "FFFFFF" : HEX.ink, fontFace: "Cambria" });
      T(s, b, { x: x + 1.55, y: y + 0.78, w: 4.1, h: 0.5, fontSize: 15, color: i === 3 ? HEX.creamText : HEX.muted });
    });
    notes(s, "Six parts. The tip system is highlighted because it changed the most since checkpoint 2: we moved the waiter check from the camera to an NFC tap.");
  }

  // ===== 3. Problem =====
  {
    const s = slide("CONTENT", "The problem", "Café seats are shared, but nobody can see them", "Problem and idea");
    const p = [["image14.png", "Seat hogging", "A bag or laptop keeps a seat for hours while its owner is away."],
      ["image13.png", "Away, or gone?", "A restroom break looks the same as leaving. Releasing too early is unfair; too late wastes seats."],
      ["image1.png", "No live info", "Customers walk in without knowing which tables are free, held, or about to free up."]];
    p.forEach(([ic, h, b], i) => {
      const x = M + i * 2.95, y = 1.9, w = 2.7, hh = 4.3;
      card(s, x, y, w, hh); icon(s, ic, x + 0.3, y + 0.35, 0.72);
      T(s, h, { x: x + 0.3, y: y + 1.35, w: w - 0.5, h: 0.45, fontSize: 19, bold: true, fontFace: "Cambria" });
      T(s, b, { x: x + 0.3, y: y + 1.9, w: w - 0.55, h: 2.2, fontSize: 15, color: HEX.muted });
    });
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 9.55, y: 1.9, w: W - M - 9.55, h: 4.3, rectRadius: 0.08, fill: { color: HEX.tan }, line: { color: HEX.tan } });
    T(s, "Design question", { x: 9.85, y: 2.2, w: 2.9, h: 0.35, fontSize: 14, italic: true, color: HEX.copper });
    T(s, "How can technology help people share limited café seating more fairly, without nagging them?", { x: 9.85, y: 2.65, w: 2.85, h: 3.3, fontSize: 21, bold: true, fontFace: "Cambria" });
    notes(s, "Three everyday pains. Seat hogging, the away-or-gone problem, and no live information. Our design question: help people share seats fairly without nagging them.");
  }

  // ===== 4. Novelty =====
  {
    const s = slide("CONTENT", "How we differ", "Existing approaches each solve one piece", "Problem and idea");
    const head = ["", "Knows someone is really there", "Tells away from gone", "Hardware", "Customer can act"];
    const rows = [["Reservation apps", "No", "No", "None", "Book only"],
      ["Per-seat sensors", "Yes", "Partly", "One sensor per seat", "No"],
      ["People-counting cameras", "Yes (counts)", "No", "One camera per room", "No"],
      ["SeatSaver", "Yes, per table", "Yes: timers + bags", "One board per table group", "Check in, extend, leave, book, tip"]];
    const hdr = head.map((t, i) => ({ text: t, options: { bold: true, color: "FFFFFF", fill: { color: HEX.esp }, fontSize: 14, align: i ? "center" : "left", valign: "middle" } }));
    const body = rows.map((r, ri) => r.map((t, i) => ({ text: t, options: { fontSize: 14, bold: ri === 3 || i === 0, color: ri === 3 ? HEX.copper : HEX.ink, fill: { color: ri === 3 ? HEX.tan : HEX.card }, align: i ? "center" : "left", valign: "middle" } })));
    s.addTable([hdr, ...body], { x: M, y: 1.85, w: W - 2 * M, colW: [2.9, 2.35, 2.2, 2.35, 2.33], rowH: [0.62, 0.72, 0.72, 0.72, 0.85], border: { type: "solid", color: HEX.line, pt: 0.75 }, fontFace: "Calibri", margin: [4, 8, 4, 8] });
    card(s, M, 5.75, W - 2 * M, 0.95, { fill: HEX.card });
    icon(s, "image2.png", M + 0.25, 5.92, 0.6);
    T(s, [{ text: "Our novelty: ", options: { bold: true } }, { text: "one low-cost camera board runs detection and seat timers on the device itself, tells a restroom break from leaving, and turns the result into actions people can take on their phone, with rewards instead of fines." }],
      { x: M + 1.1, y: 5.9, w: W - 2 * M - 1.4, h: 0.7, fontSize: 15, valign: "middle" });
    notes(s, "Reservation apps do not know if anyone is really sitting there. Per-seat sensors need hardware on every chair. People-counting cameras give a number but no away-versus-gone logic and nothing customers can do. SeatSaver combines on-device detection, fair timers and customer actions.");
  }

  // ===== 5. Solution =====
  {
    const s = slide("CONTENT", "Our solution", "One camera, one app, fair seats", "Problem and idea");
    const st = [["image3.png", "Sense", "An AI camera over the table finds people and bags on the board itself."],
      ["image2.png", "Understand", "Seat timers decide: occupied, away, or released."],
      ["image16.png", "Show", "Live seat map on any phone; staff view with the camera."],
      ["image9.png", "Act", "Scan the table QR to check in, extend, leave or book ahead."],
      ["image11.png", "Reward", "Seat points for leaving on time. No fines, ever."]];
    const w = 2.2, g = (W - 2 * M - 5 * w) / 4;
    st.forEach(([ic, h, b], i) => {
      const x = M + i * (w + g), y = 1.95;
      card(s, x, y, w, 3.5); icon(s, ic, x + (w - 0.8) / 2, y + 0.35, 0.8);
      T(s, h, { x: x + 0.15, y: y + 1.35, w: w - 0.3, h: 0.45, fontSize: 20, bold: true, align: "center", fontFace: "Cambria" });
      T(s, b, { x: x + 0.22, y: y + 1.9, w: w - 0.44, h: 1.5, fontSize: 14, color: HEX.muted, align: "center" });
      if (i < 4) s.addShape(pres.shapes.RIGHT_TRIANGLE ? pres.shapes.ISOSCELES_TRIANGLE : pres.shapes.ISOSCELES_TRIANGLE, { x: x + w + g / 2 - 0.09, y: y + 0.66, w: 0.18, h: 0.18, rotate: 90, fill: { color: HEX.copper }, line: { color: HEX.copper } });
    });
    T(s, [{ text: "One camera over the table, no per-seat sensors. ", options: { bold: true } }, { text: "Customers use any phone browser or the SeatSaver app; staff use the same server." }], { x: M, y: 5.85, w: W - 2 * M, h: 0.6, fontSize: 16 });
    notes(s, "Sense, understand, show, act, reward. The key choice is one camera per table group instead of sensors on every seat, and rewards instead of fines.");
  }

  // ===== 6. Use case =====
  {
    const s = slide("CONTENT", "Use case", "One visit with SeatSaver", "Problem and idea");
    const steps = [["image16.png", "Before arriving", "Mia sees Table 1 is free soon and books it: held 10 min."],
      ["image9.png", "Arrive", "She scans the table QR; the camera confirms she sat down. 120 min starts."],
      ["image13.png", "Restroom break", "Nobody for 30 s: Away. She comes back: Occupied again. Seat kept."],
      ["image34.png", "Waiter visit", "The waiter taps the table's NFC sticker and logs duties 1 2 3 4."],
      ["image49.png", "Checkout", "Mia sees who served her and a 13% suggested tip; she leaves a review."],
      ["image11.png", "Leave on time", "+10 seat points (+5 more after a reminder). The table frees up for the next guest."]];
    const w = 1.88, g = (W - 2 * M - 6 * w) / 5;
    s.addShape(pres.shapes.LINE, { x: M + w / 2, y: 2.35, w: W - 2 * M - w, h: 0, line: { color: HEX.copper, width: 2 } });
    steps.forEach(([ic, h, b], i) => {
      const x = M + i * (w + g);
      icon(s, ic, x + (w - 0.8) / 2, 1.95, 0.8);
      T(s, String(i + 1), { x: x, y: 2.9, w, h: 0.35, fontSize: 13, bold: true, color: HEX.copper, align: "center" });
      card(s, x, 3.3, w, 2.85);
      T(s, h, { x: x + 0.15, y: 3.45, w: w - 0.3, h: 0.7, fontSize: 16, bold: true, align: "center", fontFace: "Cambria", valign: "middle" });
      T(s, b, { x: x + 0.17, y: 4.2, w: w - 0.34, h: 1.85, fontSize: 14, color: HEX.muted, align: "center" });
    });
    T(s, "Staff side: if a bag is left with nobody for 10 min, the table is Released and shows under Needs attention in the staff view.", { x: M, y: 6.35, w: W - 2 * M, h: 0.45, fontSize: 14, italic: true, color: HEX.muted });
    notes(s, "Here is one visit end to end, so every feature has a place in a real story. Mia books, checks in, takes a restroom break without losing the seat, the waiter taps the NFC sticker and logs duties, Mia gets a fair tip suggestion, and leaving on time earns points.");
  }

  // ===== 7. Architecture =====
  {
    const s = slide("CONTENT", "System architecture", "Three IoT layers, one server", "How it works");
    const layers = [["PERCEPTION", 1.85], ["NETWORK", 3.55], ["APPLICATION", 5.0]];
    // perception boxes
    const box = (x, y, w, h, ic, head, sub, lines, dark) => {
      card(s, x, y, w, h, dark ? { fill: HEX.esp, line: HEX.esp } : {});
      icon(s, ic, x + 0.22, y + 0.22, 0.55);
      T(s, head, { x: x + 0.92, y: y + 0.18, w: w - 1.05, h: 0.34, fontSize: 16, bold: true, color: dark ? "FFFFFF" : HEX.ink });
      T(s, sub, { x: x + 0.92, y: y + 0.5, w: w - 1.05, h: 0.3, fontSize: 12, color: dark ? HEX.copperLight : HEX.copper });
      if (lines) T(s, lines.map((t, i) => ({ text: t, options: { bullet: true, breakLine: i < lines.length - 1 } })), { x: x + 0.25, y: y + 0.95, w: w - 0.4, h: h - 1.05, fontSize: 13, color: dark ? HEX.creamText : HEX.muted, paraSpaceAfter: 3 });
    };
    T(s, "PERCEPTION", { x: M, y: 1.72, w: 2, h: 0.3, fontSize: 11, bold: true, color: HEX.muted, charSpacing: 3 });
    box(M, 2.05, 3.7, 2.3, "image3.png", "Camera board", "Realtek AMB82-mini", ["YOLO person + bag detection on the NPU", "Seat timers run on the board", "microSD buffers events offline"]);
    box(M, 4.55, 3.7, 1.75, "image34.png", "NFC table sticker", "One per table", ["Waiter's phone tap opens the table's page"]);
    T(s, "NETWORK", { x: 4.75, y: 1.72, w: 2, h: 0.3, fontSize: 11, bold: true, color: HEX.muted, charSpacing: 3 });
    box(4.75, 2.05, 3.75, 4.25, "image12.png", "Server", "Python · FastAPI · SQLite", ["Wi-Fi + HTTP seat events from the board", "Board finds the server itself on the Wi-Fi", "Seat states, check-ins, bookings, points, tips", "Live updates to every page", "Fixed https address (Tailscale Funnel) for phones on mobile data"], true);
    T(s, "APPLICATION", { x: 8.9, y: 1.72, w: 2, h: 0.3, fontSize: 11, bold: true, color: HEX.muted, charSpacing: 3 });
    box(8.9, 2.05, W - M - 8.9, 1.3, "image16.png", "Phone website", "Customers, waiters, staff", null);
    box(8.9, 3.5, W - M - 8.9, 1.3, "image15.png", "SeatSaver app (Expo)", "iOS and Android, same API", null);
    box(8.9, 4.95, W - M - 8.9, 1.35, "image37.png", "Staff view", "Live camera, tables, Record", null);
    const arrow = (x, y) => s.addShape(pres.shapes.ISOSCELES_TRIANGLE, { x, y, w: 0.2, h: 0.2, rotate: 90, fill: { color: HEX.copper }, line: { color: HEX.copper } });
    arrow(4.43, 3.1); arrow(4.43, 5.3); arrow(8.6, 4.07);
    T(s, "Seat events and NFC-opened logs travel to the server; every phone reads the same live state.", { x: M, y: 6.45, w: W - 2 * M, h: 0.35, fontSize: 13, italic: true, color: HEX.muted });
    notes(s, "We map the system to the three IoT layers from the course. Perception: the camera board and the NFC stickers. Network: Wi-Fi and HTTP into one FastAPI server, which the board finds by itself, with a microSD buffer when Wi-Fi drops. Application: the phone website, the new Expo app and the staff view, all on the same API.");
  }

  // ===== 8. Hardware =====
  {
    const s = slide("CONTENT", "Hardware", "One small device watches the table", "How it works");
    img(s, A("image10.png"), M, 1.7, 3.3, 5.0, { alt: "SeatSaver device render" });
    const specs = [["image15.png", "AMB82-mini (RTL8735B)", "500 MHz MCU + 0.4 TOPS NPU runs detection on the board"],
      ["image19.png", "JXF37 camera", "1080p, 130° wide-angle lens sees the table and both benches"],
      ["image5.png", "Dual-band Wi-Fi", "Built in; sends seat events and live video"],
      ["image6.png", "Real-time clock", "Seat and away timers; set from the internet"],
      ["image7.png", "microSD card", "Holds seat events while Wi-Fi is down"],
      ["image4.png", "5 V USB power", "Phone charger or power bank; nothing else to wire"]];
    specs.forEach(([ic, h, b], i) => {
      const x = 4.35 + (i % 2) * 4.2, y = 1.8 + Math.floor(i / 2) * 1.62, w = 3.95, hh = 1.42;
      card(s, x, y, w, hh); icon(s, ic, x + 0.25, y + 0.28, 0.6);
      T(s, h, { x: x + 1.05, y: y + 0.22, w: w - 1.2, h: 0.36, fontSize: 16, bold: true });
      T(s, b, { x: x + 1.05, y: y + 0.6, w: w - 1.2, h: 0.75, fontSize: 13, color: HEX.muted });
    });
    notes(s, "The whole device is a Realtek AMB82-mini with a wide-angle camera. The 0.4 TOPS NPU means detection runs on the board, so no video has to leave it. Power is plain 5 volt USB.");
  }

  // ===== 9. Detection =====
  {
    const s = slide("CONTENT", "On-device detection", "The board sees people, bags and the table", "How it works");
    const r = img(s, A("image27.png"), M, 1.8, 7.4, 4.5, { align: "left", frame: HEX.esp, alt: "Board's camera view: two customers at table T1 with person boxes and the T1 zone" });
    T(s, "Room test, Nov 21: two customers at T1. Boxes and the T1 zone are drawn by the board.", { x: M, y: r.y + r.h + 0.15, w: 7.4, h: 0.3, fontSize: 12, color: HEX.muted });
    const stats = [["5.2", "frames / s", "YOLOv4-tiny on the NPU (65 ms per frame)"], ["1 ID", "per person", "kept across frames; a person counts for a table after 5 s"], ["Bags", "and laptops", "seen too, so a 'saved' seat is told apart from an empty one"]];
    stats.forEach(([big, unit, b], i) => {
      const y = 1.85 + i * 1.5;
      T(s, [{ text: big + " ", options: { fontSize: 40, bold: true, color: HEX.copper, fontFace: "Cambria" } }, { text: unit, options: { fontSize: 18, bold: true } }], { x: 8.5, y, w: 4.3, h: 0.7, valign: "bottom" });
      T(s, b, { x: 8.5, y: y + 0.72, w: 4.2, h: 0.65, fontSize: 14, color: HEX.muted });
    });
    notes(s, "YOLOv4-tiny runs on the NPU at about 5 frames per second. Each person gets an anonymous ID, and a person only counts for a table after 5 seconds, which stops people walking past from flipping the table. Bags and laptops are detected too.");
  }

  // ===== 10. Seat logic =====
  {
    const s = slide("CONTENT", "Seat logic", "Away is not gone: timers decide fairly", "How it works");
    const st = [["Free", HEX.free], ["Occupied", HEX.occ], ["Away", HEX.away], ["Released", HEX.rel]];
    const lbl = ["person 5 s", "nobody 30 s", "5 min, nothing left\n10 min with a bag"];
    const bw = 2.35, g = (W - 2 * M - 4 * bw) / 3, y = 2.6;
    st.forEach(([n, c], i) => {
      const x = M + i * (bw + g);
      s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w: bw, h: 1.0, rectRadius: 0.12, fill: { color: c }, line: { color: c } });
      T(s, n, { x, y, w: bw, h: 1.0, fontSize: 22, bold: true, color: "FFFFFF", align: "center", valign: "middle", fontFace: "Cambria" });
      if (i < 3) {
        s.addShape(pres.shapes.LINE, { x: x + bw + 0.08, y: y + 0.5, w: g - 0.16, h: 0, line: { color: HEX.ink, width: 1.5, endArrowType: "triangle" } });
        T(s, lbl[i], { x: x + bw - 0.55, y: y - 0.75, w: g + 1.1, h: 0.65, fontSize: 13, align: "center", valign: "bottom", color: HEX.ink });
      }
    });
    // return arrow
    const x0 = M + bw / 2, x3 = M + 3 * (bw + g) + bw / 2;
    s.addShape(pres.shapes.LINE, { x: x3, y: y + 1.0, w: 0, h: 0.55, line: { color: HEX.ink, width: 1.5 } });
    s.addShape(pres.shapes.LINE, { x: x0, y: y + 1.55, w: x3 - x0, h: 0, line: { color: HEX.ink, width: 1.5 } });
    s.addShape(pres.shapes.LINE, { x: x0, y: y + 1.05, w: 0, h: 0.5, flipV: true, line: { color: HEX.ink, width: 1.5, endArrowType: "triangle" } });
    T(s, "empty 10 s → free again", { x: (x0 + x3) / 2 - 1.5, y: y + 1.62, w: 3, h: 0.3, fontSize: 13, align: "center" });
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: M, y: 5.05, w: W - 2 * M, h: 1.45, rectRadius: 0.08, fill: { color: HEX.tan }, line: { color: HEX.tan } });
    T(s, [{ text: "Comes back while Away → Occupied again, ", options: { bold: true } }, { text: "so a short restroom break keeps the seat.", options: { breakLine: true } },
      { text: "Checked-in customers keep a 10-minute grace; ", options: { bold: true } }, { text: "checking out on the phone frees the table as soon as the camera sees it empty." }],
      { x: M + 0.35, y: 5.2, w: W - 2 * M - 0.7, h: 1.15, fontSize: 16, valign: "middle", paraSpaceAfter: 6 });
    notes(s, "Four states. A person for 5 seconds makes the table occupied. Nobody for 30 seconds makes it away, not free. Only after 5 minutes with nothing left, or 10 minutes with a bag, is it released. Coming back while away restores occupied, so a short restroom break keeps the seat.");
  }

  // ===== 11. Room setup =====
  {
    const s = slide("CONTENT", "Room setup", "Any room, no tape measure", "How it works");
    const st = [["image8.png", "Mount the camera", "High, looking down at the tables."], ["image26.png", "Scan room", "The laptop runs YOLO11n on ~15 frames and finds the table and benches."],
      ["image30.png", "Check and save", "Staff fix the proposed boxes and seat counts in the staff view."], ["image24.png", "Board updates", "It downloads the new layout over Wi-Fi: no firmware upload."]];
    st.forEach(([ic, h, b], i) => {
      const x = M, y = 1.75 + i * 1.22;
      card(s, x, y, 6.3, 1.08);
      T(s, String(i + 1), { x: x + 0.2, y: y + 0.2, w: 0.6, h: 0.68, fontSize: 28, bold: true, color: HEX.copper, fontFace: "Cambria", valign: "middle", align: "center" });
      s.addImage({ path: A(ic), x: x + 5.6, y: y + 0.3, w: 0.48, h: 0.48, altText: "" });
      T(s, h, { x: x + 1.0, y: y + 0.14, w: 4.4, h: 0.36, fontSize: 16, bold: true });
      T(s, b, { x: x + 1.0, y: y + 0.5, w: 4.5, h: 0.55, fontSize: 13, color: HEX.muted });
    });
    const a = img(s, A("image17.jpg"), 7.25, 1.75, 2.75, 4.55, { frame: HEX.esp, alt: "Indoor test room with camera mounted high" });
    const b = img(s, A("image38.jpg"), 10.2, 1.75, W - M - 10.2, 4.55, { frame: HEX.esp, alt: "Camera taped above the outdoor test table" });
    T(s, "Indoor room", { x: a.x, y: 6.42, w: a.w, h: 0.3, fontSize: 12, color: HEX.muted, align: "center" });
    T(s, "Outdoor test table", { x: b.x - 0.3, y: 6.42, w: b.w + 0.6, h: 0.3, fontSize: 12, color: HEX.muted, align: "center" });
    notes(s, "Setting up a new room takes four steps and no measuring. Mount the camera high, let the laptop scan about 15 frames with YOLO11n to propose table boxes, let staff correct them, and the board downloads the layout over Wi-Fi. We set up both an indoor room and the outdoor test table this way.");
  }

  // ===== 12. Reliability & privacy =====
  {
    const s = slide("CONTENT", "Reliability and privacy", "Keeps working when the network doesn't", "How it works");
    const t = [["image34.png", "Finds the server itself", "The board connects to whichever laptop runs SeatSaver on the same Wi-Fi; no IP to type."],
      ["image7.png", "Offline buffer", "Seat events wait on the microSD and are sent on reconnect, without duplicates. Tested Oct 19: 3 events kept through a restart."],
      ["image46.png", "Detection never waits", "Wi-Fi runs in a background task, so a slow network can't freeze seat tracking."],
      ["image33.png", "Phones on any network", "A fixed https address (Tailscale Funnel) for customers on mobile data. Staff login and video stay local."]];
    t.forEach(([ic, h, b], i) => {
      const x = M + (i % 2) * 6.17, y = 1.8 + Math.floor(i / 2) * 1.75, w = 5.9, hh = 1.55;
      card(s, x, y, w, hh); icon(s, ic, x + 0.3, y + 0.3, 0.65);
      T(s, h, { x: x + 1.2, y: y + 0.25, w: w - 1.45, h: 0.38, fontSize: 17, bold: true });
      T(s, b, { x: x + 1.2, y: y + 0.66, w: w - 1.45, h: 0.85, fontSize: 14, color: HEX.muted });
    });
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: M, y: 5.45, w: W - 2 * M, h: 1.15, rectRadius: 0.08, fill: { color: HEX.esp }, line: { color: HEX.esp } });
    icon(s, "image41.png", M + 0.3, 5.7, 0.65);
    T(s, [{ text: "Privacy by design: ", options: { bold: true, color: HEX.copperLight } }, { text: "IDs are anonymous. From the camera, only table states, counts and times are stored; video is saved only when staff press Record.", options: { color: "FFFFFF" } }],
      { x: M + 1.2, y: 5.55, w: W - 2 * M - 1.5, h: 0.95, fontSize: 16, valign: "middle" });
    notes(s, "Café Wi-Fi is unreliable, so the board buffers events on microSD and replays them without duplicates; we tested this on October 19. Privacy: the system never recognizes faces. From the camera we store only table states and times; video is saved only when staff press Record. By default the laptop also looks at live frames for the orange-shirt check and throws them away.");
  }

  // ===== 13. Customers =====
  {
    const s = slide("CONTENT", "For customers", "Live seats, QR check-in, gentle reminders", "The product");
    phone(s, A("image28.png"), M + 0.15, 1.85, 4.3, "Live seat map", "Phone screen: live seat map");
    phone(s, A("image18.png"), M + 3.15, 1.85, 4.3, "My table", "Phone screen: my table with 120 minutes left");
    iconRows(s, [["image31.png", "Seat map updates live", "The table's state (free, occupied, away, reserved), straight from the camera."],
      ["image9.png", "Scan the table's QR card", "Check in for 120 min; buy something to extend +60 min."],
      ["image6.png", "Friendly reminders", "Before time runs out; leave on time and earn seat points."],
      ["image41.png", "Own account", "Email + a password the customer chooses (stored hashed)."]], 6.9, 1.85, W - M - 6.9, 1.15);
    notes(s, "Customers see live seats, scan the table QR to check in for 120 minutes, extend by 60 with a purchase, and get a friendly reminder before time runs out.");
  }

  // ===== 14. Booking =====
  {
    const s = slide("CONTENT", "Booking and rewards", "Book ahead; get rewarded for sharing", "The product");
    iconRows(s, [["image6.png", "Free-soon prediction", "When the table will be free, from the session timer and typical stays."],
      ["image31.png", "Hold, then check in", "Held 10 min; the camera confirms arrival; no-shows are released."],
      ["image11.png", "Seat points, no fines", "+10 for leaving on time, +5 more after a reminder."],
      ["image50.png", "Streaks unlock perks", "Booking further ahead and longer holds for people who share well."]], M, 1.85, 6.0, 1.15);
    phone(s, A("image21.png"), 7.4, 1.85, 4.3, "Book a table", "Phone screen: find and book a table");
    phone(s, A("image25.png"), 10.35, 1.85, 4.3, "Seat points", "Phone screen: seat points and streak");
    notes(s, "Booking uses a free-soon prediction and holds the table for 10 minutes; the camera confirms arrival. Points reward good sharing; there are never fines.");
  }

  // ===== 15. Staff =====
  {
    const s = slide("CONTENT", "For staff", "The staff view: camera, tables and recording", "The product");
    const r = img(s, A("manager-overview.png"), M, 1.8, 6.6, 4.5, { align: "left", frame: HEX.esp, alt: "Manager app overview: table states, the live camera with the board's drawing, and the Record button" });
    T(s, "Manager app, playing our Nov 21 room-test recording", { x: M, y: r.y + r.h + 0.15, w: 6.6, h: 0.3, fontSize: 12, color: HEX.muted });
    iconRows(s, [["image3.png", "Live camera", "Café network only; never over the public address."], ["image22.png", "Record button", "Saves an .mp4 with table states; nothing is saved otherwise."],
      ["image37.png", "Table tools", "Mark a table free, end a session, see who needs attention."], ["image9.png", "Phone address + QR cards", "Shows the address phones use and the printable table cards."]], 7.75, 1.85, W - M - 7.75, 1.15);
    notes(s, "Staff see the live camera with the board's drawing, can record a clip, mark tables free or end sessions, and print table QR cards.");
  }

  // ===== 16. Expo app =====
  {
    const s = slide("CONTENT", "New for the final", "SeatSaver in your pocket: the Expo app", "The product");
    const shots = [["02-seats-changed.png", "Guest: live seats"], ["05-my-table.png", "Guest: my table"], ["09-checkout.png", "Guest: checkout and tip"],
      ["15-role-drawer.png", "Switch role"], ["18-staff-log.png", "Staff: log service"], ["20-admin-overview.png", "Admin: overview"]];
    const pw = (3.5 * 390) / 844, step = (W - 2 * M - 0.18 - pw) / 5;
    shots.forEach(([f, cap], i) => phone(s, APP(f), M + 0.09 + i * step, 1.85, 3.5, cap, "SeatSaver app, " + cap));
    [["image12.png", "One app, three roles", "Guests, staff and admin all share one live server."],
      ["image16.png", "iOS, Android and web", "Built with Expo. Web build: 23 of 23 end-to-end checks passed."],
      ["image45.png", "Works for demos anywhere", "If the café server is out of reach, it shows clearly labelled demo data."]]
      .forEach((r, i) => iconRows(s, [r], M + i * 4.16, 6.0, 3.8, 1.0));
    notes(s, "New since checkpoint 2: a native mobile app built with Expo. One app has three roles. Guests find a seat, check in and tip. Staff log what they did by number. The admin sees the tables, orders and tips. Tap the name at the top left to switch. It uses the same API as the website, and a table QR code or NFC sticker can open it at that table. It opens from a QR code in Expo Go.");
  }

  // ===== 17. Tip why =====
  {
    const s = slide("CONTENT", "Tip recommendation system", "Tips based on the service actually given", "Tip system");
    card(s, M, 1.85, 5.9, 4.6, { fill: HEX.esp, line: HEX.esp });
    T(s, "WHY", { x: M + 0.35, y: 2.1, w: 3, h: 0.3, fontSize: 12, bold: true, color: HEX.copperLight, charSpacing: 3 });
    T(s, "Service quality only weakly predicts how much people tip.", { x: M + 0.35, y: 2.5, w: 5.2, h: 1.3, fontSize: 24, bold: true, color: "FFFFFF", fontFace: "Cambria" });
    T(s, "A meta-analysis of the service–tipping relationship found only a small link between service ratings and tip size (Lynn & McCall, 2000). So tips can reward the wrong things. SeatSaver already watches the tables, so it can log real effort instead.", { x: M + 0.35, y: 3.95, w: 5.2, h: 2.2, fontSize: 15, color: HEX.creamText });
    const ins = [["image40.png", "Duty numbers", "Waiters tap 1–9 on their phone instead of typing."], ["image34.png", "Verified visit", "The camera (v1) checks that a waiter was at the table; an NFC tap (v2) is next."],
      ["image49.png", "Suggested tip", "Customer sees who served them, what was done, and a tip %."], ["image50.png", "Learning", "Stars, tags, a comment and the tip itself teach the formula."]];
    iconRows(s, ins, 6.95, 1.9, W - M - 6.95, 1.15);
    notes(s, "Research shows service quality only weakly predicts tips. Our system gives customers facts instead: who served them, what they did, verified by a tap or the camera, and a suggested tip.");
  }

  // ===== 18. Tip workflow =====
  {
    const s = slide("CONTENT", "Tip system · workflow", "From the waiter's tap to the customer's tip", "Tip system");
    const st = [["image34.png", "1 · Waiter taps", "Taps the table's NFC sticker; the waiter page opens at that table."], ["image40.png", "2 · Logs duties", "Taps duty numbers, e.g. 1 2 3 4."],
      ["image52.png", "3 · Match", "Log and verified visit at the same table within ±3 min."], ["image56.png", "4 · Suggest", "Formula turns confirmed duties into a tip %."],
      ["image39.png", "5 · Checkout", "Customer sees duties, picks a tip, leaves a review."]];
    const w = 2.2, g = (W - 2 * M - 5 * w) / 4;
    st.forEach(([ic, h, b], i) => {
      const x = M + i * (w + g), y = 1.85;
      card(s, x, y, w, 2.9); icon(s, ic, x + (w - 0.7) / 2, y + 0.3, 0.7);
      T(s, h, { x: x + 0.1, y: y + 1.15, w: w - 0.2, h: 0.4, fontSize: 16, bold: true, align: "center" });
      T(s, b, { x: x + 0.2, y: y + 1.6, w: w - 0.4, h: 1.2, fontSize: 13, color: HEX.muted, align: "center" });
      if (i < 4) s.addShape(pres.shapes.ISOSCELES_TRIANGLE, { x: x + w + g / 2 - 0.09, y: y + 0.56, w: 0.18, h: 0.18, rotate: 90, fill: { color: HEX.copper }, line: { color: HEX.copper } });
    });
    T(s, "6 · Learning: every checkout (suggested vs chosen tip, stars, tags) becomes training data for the formula.", { x: M, y: 4.95, w: W - 2 * M, h: 0.35, fontSize: 15, bold: true, color: HEX.copper });
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: M, y: 5.5, w: W - 2 * M, h: 1.0, rectRadius: 0.08, fill: { color: HEX.tan }, line: { color: HEX.tan } });
    T(s, [{ text: "No match: ", options: { bold: true } }, { text: "a log with no verified visit is flagged for the admin (count it or dismiss).   " }, { text: "Nothing logged: ", options: { bold: true } }, { text: "the customer can still tip the standard 10% to the team. Tipping is always optional." }],
      { x: M + 0.3, y: 5.55, w: W - 2 * M - 0.6, h: 0.9, fontSize: 15, valign: "middle" });
    notes(s, "The waiter taps the sticker, logs duty numbers, the server matches the log with a verified visit within 3 minutes, the formula suggests a tip, and the customer decides. Anything that does not match is flagged instead of counted.");
  }

  // ===== 19. Formula =====
  {
    const s = slide("CONTENT", "Tip system · duties and formula", "Nine duty numbers, one simple formula", "Tip system");
    const duties = ["Serve water", "Take order", "Serve food / drinks", "Refill drink", "Clear plates", "Clean / reset table", "Bring bill / payment", "Special request", "Fix a problem"];
    duties.forEach((d, i) => {
      const x = M + (i % 3) * 2.05, y = 1.85 + Math.floor(i / 3) * 1.45, ex = [3, 7, 8].includes(i);
      card(s, x, y, 1.9, 1.3, ex ? { fill: HEX.copper, line: HEX.copper } : {});
      T(s, String(i + 1), { x, y: y + 0.12, w: 1.9, h: 0.6, fontSize: 30, bold: true, align: "center", fontFace: "Cambria", color: ex ? "FFFFFF" : HEX.ink });
      T(s, d, { x: x + 0.1, y: y + 0.75, w: 1.7, h: 0.45, fontSize: 13, align: "center", color: ex ? "FFFFFF" : HEX.muted });
    });
    T(s, "Copper = extra effort (+1% each)", { x: M, y: 6.25, w: 6, h: 0.3, fontSize: 12, color: HEX.copper });
    card(s, 7.0, 1.85, W - M - 7.0, 4.65);
    const rows = [["Base", "10%"], ["Each confirmed 4, 8 or 9", "+1% (max +5%)"], ["First visit within 3 min", "+2%"], ["First visit after 10 min", "−2%"], ["Always kept between", "5–20%"]];
    rows.forEach(([a, b], i) => {
      const y = 2.05 + i * 0.52;
      T(s, a, { x: 7.3, y, w: 3.4, h: 0.42, fontSize: 16, valign: "middle" });
      T(s, b, { x: 10.3, y, w: 2.1, h: 0.42, fontSize: 16, bold: true, color: HEX.copper, align: "right", valign: "middle" });
      if (i < 4) s.addShape(pres.shapes.LINE, { x: 7.3, y: y + 0.47, w: 5.1, h: 0, line: { color: HEX.line, width: 0.75 } });
    });
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 7.3, y: 4.85, w: 5.1, h: 1.4, rectRadius: 0.06, fill: { color: HEX.tan }, line: { color: HEX.tan } });
    T(s, [{ text: "Example: ", options: { bold: true } }, { text: "water, order, food, one refill, first visit after 1 min → 10 + 1 + 2 = " }, { text: "13%", options: { bold: true, color: HEX.copper } }],
      { x: 7.5, y: 4.95, w: 4.7, h: 1.2, fontSize: 16, valign: "middle" });
    notes(s, "Nine duties. Duties 1 to 3 and 5 to 7 are the normal job and sit in the 10 percent base. Refills, special requests and fixing problems add 1 percent each. A fast first visit adds 2, a slow one takes 2 away. The result always stays between 5 and 20 percent.");
  }

  // ===== 20. Camera -> NFC =====
  {
    const s = slide("CONTENT", "Tip system · verifying the waiter", "From orange shirt to NFC tap", "Tip system");
    // v1
    card(s, M, 1.85, 4.15, 4.65);
    T(s, "v1 · CAMERA", { x: M + 0.3, y: 2.05, w: 3.5, h: 0.3, fontSize: 12, bold: true, color: HEX.muted, charSpacing: 3 });
    icon(s, "image54.png", M + 0.3, 2.5, 0.65, HEX.rel);
    T(s, "Orange-shirt check", { x: M + 1.15, y: 2.55, w: 2.9, h: 0.5, fontSize: 18, bold: true });
    T(s, [{ text: "Server checks the shoulder area: ≥40% orange pixels = waiter; ≥10 s at a table = a visit.", options: { breakLine: true } }, { text: " ", options: { breakLine: true } },
      { text: "Room test, Nov 21: ", options: { bold: true, color: HEX.occ } }, { text: "the waiter wore no orange shirt, so they were tracked as a customer and no tip was suggested." }],
      { x: M + 0.3, y: 3.4, w: 3.6, h: 2.9, fontSize: 14, color: HEX.muted });
    s.addShape(pres.shapes.ISOSCELES_TRIANGLE, { x: 4.98, y: 4.05, w: 0.28, h: 0.28, rotate: 90, fill: { color: HEX.copper }, line: { color: HEX.copper } });
    // v2
    card(s, 5.45, 1.85, 4.15, 4.65, { fill: HEX.esp, line: HEX.esp });
    T(s, "v2 · NFC STICKER", { x: 5.75, y: 2.05, w: 3.5, h: 0.3, fontSize: 12, bold: true, color: HEX.copperLight, charSpacing: 3 });
    icon(s, "image34.png", 5.75, 2.5, 0.65, HEX.free);
    T(s, "Tap the table", { x: 6.6, y: 2.55, w: 2.9, h: 0.5, fontSize: 18, bold: true, color: "FFFFFF" });
    T(s, [{ text: "A sticker on each table. The waiter taps their phone, the link pops up, and the waiter page opens with the table already filled in.", options: { breakLine: true } }, { text: " ", options: { breakLine: true } },
      { text: "Tested: ", options: { bold: true, color: HEX.copperLight } }, { text: "works on an iPhone with a real sticker. No shirt or camera angle needed; one cheap sticker per table." }],
      { x: 5.75, y: 3.4, w: 3.6, h: 2.9, fontSize: 14, color: HEX.creamText });
    // frames
    const f1 = NFC("nfc-4.5.jpg"), f2 = NFC("nfc-10.5.jpg");
    if (exists(f1)) { img(s, f1, 9.85, 1.85, 1.35, 2.4, { frame: HEX.esp, alt: "Phone tapping the NFC sticker on the table" }); }
    if (exists(f2)) { img(s, f2, 11.4, 1.85, 1.35, 2.4, { frame: HEX.esp, alt: "Waiter page opened with table T1 filled in" }); }
    T(s, "Tap → link pops up → waiter page at T1", { x: 9.8, y: 4.4, w: 3.0, h: 0.5, fontSize: 12, color: HEX.muted, align: "center" });
    T(s, [{ text: "Honest scope: ", options: { bold: true } }, { text: "today the NFC page is a standalone web demo; next it sends the log to the server's tip matching, with a signed tag link so it can't be copied." }],
      { x: 9.85, y: 4.95, w: W - M - 9.85, h: 1.55, fontSize: 12, color: HEX.muted });
    notes(s, "Version 1 used the camera to spot an orange shirt. In the room test the waiter did not wear one, so nothing was confirmed. Version 2 is a cheap NFC sticker on each table: a tap opens the waiter page at that table. We tested it with a real sticker on an iPhone. Next step is to send that tap to the server's tip matching.");
  }

  // ===== 21. Three phones =====
  {
    const s = slide("CONTENT", "Tip system · screens", "Three phones, one flow", "Tip system");
    const p = [["image42.png", "Waiter: T1, then duties 1 2"], ["image44.png", "Customer: bill, suggested 13%"], ["image43.png", "Admin: duties, suggested 13%"]];
    let x = 1.75;
    for (const [f, c] of p) { const w = phone(s, A(f), x, 1.8, 4.35, c, c); x += w + 1.5; }
    notes(s, "The waiter logs duties, the customer sees who served them and a 13 percent suggestion, and the admin sees each table's suggestion and a card per waiter, plus any flagged logs.");
  }

  // ===== 22. Simulation results =====
  {
    const s = slide("CONTENT", "Results · simulation", "700 noisy runs, zero wrong releases", "Results");
    const labels = ["Normal stay", "Restroom break", "Bag left", "Bag-only seat", "Group of 3", "Lights dimmed", "False detections"];
    const vals = [100.0, 99.9, 99.9, 98.5, 100.0, 99.9, 98.3];
    s.addChart(pres.charts.BAR, [{ name: "State accuracy (%)", labels, values: vals }], {
      x: M, y: 1.75, w: 7.6, h: 4.8, barDir: "bar", chartColors: [HEX.copper], showValue: true, dataLabelPosition: "outEnd", dataLabelFormatCode: "0.0", dataLabelFontSize: 12, dataLabelColor: HEX.ink, dataLabelFontFace: "+mn-lt",
      valAxisMinVal: 95, valAxisMaxVal: 100, valAxisLabelFontSize: 11, catAxisLabelFontSize: 13, valAxisLabelColor: HEX.muted, catAxisLabelColor: HEX.ink, valAxisLabelFontFace: "+mn-lt", catAxisLabelFontFace: "+mn-lt",
      valGridLine: { color: HEX.line, size: 0.5 }, catGridLine: { style: "none" }, showLegend: false, showTitle: true, title: "State accuracy by scenario (%)", titleFontSize: 14, titleColor: HEX.ink, titleFontFace: "+mn-lt", catAxisOrientation: "maxMin", barGapWidthPct: 60,
    });
    const st = [["700", "simulated runs", "100 per scenario, with missed detections, jitter and false boxes"], ["0", "wrong releases", "no seat was released while someone still had it"], ["~30 s", "to notice leaving", "from the person leaving to the table showing Away"]];
    st.forEach(([big, u, b], i) => {
      const y = 1.85 + i * 1.55;
      T(s, [{ text: big + " ", options: { fontSize: 38, bold: true, color: HEX.copper, fontFace: "Cambria" } }, { text: u, options: { fontSize: 17, bold: true } }], { x: 8.6, y, w: 4.2, h: 0.7, valign: "bottom" });
      T(s, b, { x: 8.6, y: y + 0.72, w: 4.1, h: 0.7, fontSize: 13, color: HEX.muted });
    });
    T(s, "Tuning: occupied-after 3 s let 59% of walk-pasts mark a table; 5 s cut it to 3%.", { x: 8.6, y: 6.3, w: 4.2, h: 0.5, fontSize: 12, italic: true, color: HEX.muted });
    notes(s, "Before the real room, we ran the real seat logic on 700 noisy simulated runs. Accuracy stayed above 98 percent in every scenario, even with lights dimmed, and no seat was wrongly released in these seven scenarios. In a later, harder test with trips of 1 to 10 minutes, guests who left a bag always kept the table, but 51 percent of guests who left nothing lost it, so they should check in by QR to get the full 10 minutes. The simulation also told us to raise the occupied delay from 3 to 5 seconds.");
  }

  // ===== 23. Room test =====
  {
    const s = slide("CONTENT", "Results · real room test, Nov 21", "In the room, the timers worked as designed", "Results");
    const fr = [["image27.png", "13:56 · two customers, T1 occupied"], ["image35.png", "13:56 · waiter at T1 (no orange shirt)"], ["image47.png", "13:59 · they left: T1 away"]];
    fr.forEach(([f, c], i) => {
      const x = M + i * 4.1, r = img(s, A(f), x, 1.75, 3.9, 2.4, { frame: HEX.esp, alt: c });
      T(s, c, { x, y: r.y + r.h + 0.12, w: 3.9, h: 0.3, fontSize: 12, color: HEX.muted, align: "center" });
    });
    card(s, M, 4.7, W - 2 * M, 1.85);
    const tl = [["13:55:51", "Occupied", "they sat down", HEX.occ], ["13:57:27", "Away", "≈30 s after leaving", HEX.away], ["14:02:27", "Released", "5 min later", HEX.rel], ["14:02:38", "Free", "11 s later", HEX.free]];
    s.addShape(pres.shapes.LINE, { x: M + 0.6, y: 5.12, w: W - 2 * M - 3.6, h: 0, line: { color: HEX.line, width: 2 } });
    tl.forEach(([t, n, d, c], i) => {
      const x = M + 0.45 + i * 3.0;
      s.addShape(pres.shapes.OVAL, { x, y: 4.95, w: 0.34, h: 0.34, fill: { color: c }, line: { color: c } });
      T(s, t, { x, y: 5.4, w: 2.7, h: 0.35, fontSize: 16, bold: true });
      T(s, n + " · " + d, { x, y: 5.75, w: 2.8, h: 0.35, fontSize: 14, color: HEX.muted });
    });
    T(s, "4 people (1 admin, 2 customers, 1 waiter) · both customers left a 5-star review · 6:38 of video recorded", { x: M + 0.45, y: 6.13, w: W - 2 * M - 0.9, h: 0.35, fontSize: 12, italic: true, color: HEX.copper });
    notes(s, "On November 21 we tested at an outdoor table with four people. The event log shows occupied when they sat down, away about 30 seconds after leaving, released 5 minutes later, and free 11 seconds after that.");
  }

  // ===== 24. Lessons =====
  {
    const s = slide("CONTENT", "Results · lessons", "What the room test taught us, and what we fixed", "Results");
    const L = [["image36.png", "Zone too small", "T1's box covered only the tabletop, so a backpack on the bench was missed.", "Redo Room setup with both benches inside the zone."],
      ["image54.png", "No orange shirt, no logs", "The waiter was tracked as a customer, so no tip was suggested.", "Standard 10% team tip + waiter reminder; then NFC tap (v2)."],
      ["image9.png", "QR card for the wrong address", "Cards were made before the laptop had Wi-Fi, so they pointed to 127.0.0.1.", "Cards are never made for 127.0.0.1; the server re-checks."],
      ["image24.png", "Layout re-saved mid-test", "The board restarted T1 at free without telling the server.", "The server now resets its tables when the board reloads."]];
    L.forEach(([ic, h, p, f], i) => {
      const x = M + (i % 2) * 6.17, y = 1.8 + Math.floor(i / 2) * 2.4, w = 5.9, hh = 2.2;
      card(s, x, y, w, hh); icon(s, ic, x + 0.3, y + 0.3, 0.62);
      T(s, h, { x: x + 1.15, y: y + 0.3, w: w - 1.4, h: 0.4, fontSize: 17, bold: true });
      T(s, p, { x: x + 1.15, y: y + 0.75, w: w - 1.4, h: 0.7, fontSize: 14, color: HEX.muted });
      T(s, [{ text: "Fix: ", options: { bold: true, color: HEX.free } }, { text: f }], { x: x + 1.15, y: y + 1.45, w: w - 1.4, h: 0.65, fontSize: 14 });
    });
    notes(s, "Four lessons, each turned into a fix. The biggest one, the missing orange shirt, led directly to the NFC sticker.");
  }

  // ===== 25. Market =====
  {
    const s = slide("CONTENT", "Target market", "Built for places where people stay and work", "Market, status, next");
    const seg = [["image31.png", "Study and work cafés", "Long stays, laptops, few seats: hogging hurts most here."], ["image32.png", "Campus cafés and libraries", "Students need to know where a free seat is before walking over."],
      ["image12.png", "Co-working lounges", "Shared desks with drop-in users and booking."]];
    seg.forEach(([ic, h, b], i) => {
      const x = M + i * 4.1, w = 3.85;
      card(s, x, 1.85, w, 2.15); icon(s, ic, x + 0.3, 2.1, 0.62);
      T(s, h, { x: x + 0.3, y: 2.85, w: w - 0.5, h: 0.4, fontSize: 17, bold: true });
      T(s, b, { x: x + 0.3, y: 3.27, w: w - 0.5, h: 0.7, fontSize: 14, color: HEX.muted });
    });
    const val = [["For customers", "See free seats before walking in; keep your seat on a short restroom break; fair, transparent tips."],
      ["For café owners", "More guests per table without policing anyone; staff see problems at a glance."],
      ["For waiters", "Tips that follow the work they actually did, not guesswork."]];
    val.forEach(([h, b], i) => {
      const y = 4.3 + i * 0.75;
      T(s, h, { x: M, y, w: 2.6, h: 0.6, fontSize: 16, bold: true, color: HEX.copper, valign: "middle" });
      T(s, b, { x: M + 2.7, y, w: 6.0, h: 0.6, fontSize: 15, valign: "middle" });
    });
    card(s, 9.55, 4.3, W - M - 9.55, 2.2, { fill: HEX.esp, line: HEX.esp });
    T(s, "PER ROOM", { x: 9.85, y: 4.48, w: 2.8, h: 0.3, fontSize: 11, bold: true, color: HEX.copperLight, charSpacing: 3 });
    T(s, [{ text: "1 camera board per table group", options: { bullet: true, breakLine: true } }, { text: "1 laptop or mini PC server", options: { bullet: true, breakLine: true } }, { text: "Printed QR cards", options: { bullet: true, breakLine: true } }, { text: "1 NFC sticker per table", options: { bullet: true } }],
      { x: 9.85, y: 4.85, w: 2.85, h: 1.55, fontSize: 14, color: "FFFFFF", paraSpaceAfter: 3 });
    notes(s, "Our market is anywhere people stay and work: study cafés, campus cafés and libraries, and co-working lounges. Customers, owners and waiters each get something. A room needs only a camera board per table group, a small server, QR cards and NFC stickers.");
  }

  // ===== 26. Timeline =====
  {
    const s = slide("CONTENT", "Timeline", "From survey to working system in one semester", "Market, status, next");
    const ev = [["Oct 5", "Survey of related projects"], ["Oct 14", "Firmware compiles; 700-run simulation"], ["Oct 19", "Offline buffer tested"], ["Nov 2", "Checkpoint 1: prototype"],
      ["Nov 5", "Tip system added"], ["Nov 21", "Real room test at T1"], ["Nov 23", "Checkpoint 2"], ["Dec", "NFC sticker tap tested"], ["Dec 21", "Expo app, website, concept video"]];
    const x0 = M + 0.2, x1 = W - M - 0.2, y = 3.75, step = (x1 - x0) / (ev.length - 1);
    s.addShape(pres.shapes.LINE, { x: x0, y, w: x1 - x0, h: 0, line: { color: HEX.copper, width: 2.5 } });
    ev.forEach(([d, t], i) => {
      const x = x0 + i * step, up = i % 2 === 0, last = i === ev.length - 1;
      s.addShape(pres.shapes.OVAL, { x: x - 0.13, y: y - 0.13, w: 0.26, h: 0.26, fill: { color: last ? HEX.esp : HEX.copper }, line: { color: "FFFFFF", width: 1.5 } });
      const ty = up ? y - 1.55 : y + 0.35;
      T(s, d, { x: x - 0.75, y: ty, w: 1.5, h: 0.4, fontSize: 16, bold: true, align: "center", color: last ? HEX.copper : HEX.ink, fontFace: "Cambria" });
      T(s, t, { x: x - 0.8, y: ty + 0.42, w: 1.6, h: 0.75, fontSize: 13, align: "center", color: HEX.muted });
    });
    notes(s, "Our semester in one line: the survey in October, simulation and the offline buffer by mid-October, the tip system in November, the real room test on November 21, the NFC tap in December, and the app, website and concept video for the final.");
  }

  // ===== 27. Status & next =====
  {
    const s = slide("CONTENT", "Status and next steps", "What is tested, and what comes next", "Market, status, next");
    const cols = [["Tested with real hardware", HEX.free, ["Camera detection and seat timers", "Website and staff view", "Offline buffer (microSD)", "NFC sticker tap (iPhone)"]],
      ["Built, tested in simulation", HEX.away, ["Booking and holds", "Seat points and streaks", "Tip formula and checkout", "Expo app on the same API"]],
      ["Next", HEX.copper, ["Multi-table room test, scored runs", "Send NFC taps to the server's tip matching", "Signed tag links that can't be copied", "Pilot at one or two real cafés"]]];
    cols.forEach(([h, c, items], i) => {
      const x = M + i * 4.1, w = 3.85;
      card(s, x, 1.85, w, 3.6);
      s.addShape(pres.shapes.OVAL, { x: x + 0.3, y: 2.15, w: 0.3, h: 0.3, fill: { color: c }, line: { color: c } });
      T(s, h, { x: x + 0.75, y: 2.08, w: w - 0.95, h: 0.45, fontSize: 17, bold: true, fontFace: "Cambria" });
      T(s, items.map((t, j) => ({ text: t, options: { bullet: true, breakLine: j < items.length - 1 } })), { x: x + 0.3, y: 2.75, w: w - 0.55, h: 2.6, fontSize: 15, paraSpaceAfter: 10 });
    });
    notes(s, "We are honest about what is tested. The camera, timers, website, offline buffer and the NFC tap were tested for real. Booking, points, the tip formula and the app were tested in simulation and rehearsal scripts. Next: a multi-table test, wiring NFC into tip matching, and a pilot at a real café.");
  }

  // ===== 28. Receipts =====
  {
    const s = slide("CONTENT", "Receipts", "We ran our own claims again", "Market, status, next");
    const shots = [["proof-sim.png", "700 simulated runs: 0 wrong releases"], ["proof-tests.png", "129 server tests pass"], ["proof-tips.png", "Tip system, start to finish: 14/14"], ["proof-firmware.png", "Firmware compiles: 9.58 of 16 MB"]];
    shots.forEach(([f, c], i) => {
      const x = M + (i % 2) * 3.95, y = 1.8 + Math.floor(i / 2) * 2.45;
      s.addImage({ path: path.join(__dirname, f), x, y, w: 3.75, h: 1.95, altText: c });
      T(s, c, { x, y: y + 2.0, w: 3.75, h: 0.3, fontSize: 12, color: HEX.muted });
    });
    [["20", "proven", HEX.free], ["3", "partly proven", HEX.away], ["1", "needs the camera board", HEX.muted]].forEach(([n, t, c], i) => {
      T(s, [{ text: n, options: { fontSize: 44, bold: true, color: c, fontFace: "Cambria" } }, { text: "  " + t, options: { fontSize: 17, bold: true } }], { x: 8.75, y: 1.75 + i * 0.85, w: 3.9, h: 0.75, valign: "middle" });
    });
    card(s, 8.75, 4.45, 3.95, 1.95);
    T(s, "The re-run caught a real bug: after a QR scan, Save moved the waiter back to the wrong table. We fixed it and the test now passes.", { x: 8.98, y: 4.55, w: 3.5, h: 1.75, fontSize: 15, valign: "middle" });
    notes(s, "We did not want to only claim things, so on December 19 we ran our own claims again on one laptop. Twenty are proven. Three are partly proven: the offline buffer, because its microSD part needs the board; the room scan, which found no table in our old low-resolution clip; and the room-test video, which shows only part of the timeline. The detection speed needs the camera board to run again. The re-run also found a bug in the waiter page, and we fixed it. The full list is in final/proof/RECEIPTS.md.");
  }

  // ===== 29. Thank you =====
  {
    const s = slide("DARK", "", "", "Market, status, next");
    T(s, "Thank you", { x: M, y: 1.3, w: 7.5, h: 1.2, fontSize: 60, bold: true, color: "FFFFFF", fontFace: "Cambria" });
    T(s, "Questions welcome.", { x: M, y: 2.5, w: 7, h: 0.5, fontSize: 22, italic: true, color: HEX.copperLight, fontFace: "Cambria" });
    const links = [["Website", LINKS.site], ["Live slides", LINKS.live], ["Expo app", LINKS.app], ["Concept video", LINKS.video], ["Code", LINKS.github]];
    links.forEach(([k, v], i) => {
      T(s, [{ text: k + "   ", options: { bold: true, color: HEX.copperLight } }, { text: v, options: { color: "FFFFFF" } }], { x: M, y: 3.4 + i * 0.5, w: 8, h: 0.42, fontSize: 16 });
    });
    T(s, "Team 03 · 楊子葶 · 陳柔蓁 · 鍾岳熹 · 古立雄", { x: M, y: 6.3, w: 8.5, h: 0.4, fontSize: 15, color: HEX.creamText, fontFace: "Heiti TC" });
    img(s, A("image10.png"), 9.2, 1.0, 3.4, 5.4, { alt: "SeatSaver device" });
    notes(s, "Thank you. The website, app, video and code are all linked here. We are happy to take questions.");
  }

  await pres.writeFile({ fileName: OUT });
  await applyTheme(OUT, THEME);
  // Theme has no East Asian font, so Chinese names vanish in some renderers: set one.
  const JSZip = require(require.resolve("jszip", { paths: [path.dirname(require.resolve("pptxgenjs"))] }));
  const zip = await JSZip.loadAsync(fs.readFileSync(OUT));
  const tp = "ppt/theme/theme1.xml";
  zip.file(tp, (await zip.file(tp).async("string")).replace(/<a:ea typeface=""\/>/g, '<a:ea typeface="Heiti TC"/>'));
  fs.writeFileSync(OUT, await zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" }));
  console.log("wrote", OUT);
})().catch((e) => { console.error(e); process.exit(1); });
