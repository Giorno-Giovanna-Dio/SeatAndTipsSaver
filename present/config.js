/* SeatSaver live presentation: settings you may want to change.
   This file is a plain script (not a module) so it is easy to edit. */
window.PRESENT_CONFIG = {
  // Live demo slide: where the SeatSaver FastAPI server runs. The slide calls GET <url>/api/tables.
  // The server must allow this page's origin, e.g. start it with CORS_ORIGINS=http://localhost:5190
  // Override without editing: open index.html?backend=http://192.168.1.20:8000  (or ?backend=off)
  BACKEND_URL: "http://localhost:8000",

  // Folder that holds the concept-video scenes (each scene page sets window.SCENE = {duration, render(t)}).
  // Relative to present/index.html. Works when the repo root is served (see start.sh).
  SCENE_BASE: "../final/video/render/scenes/",

  // Scene slides: each row inserts one full-screen scene right after the slide named in `after`.
  // Add or remove rows freely. `duration` is only a fallback; the scene's own SCENE.duration wins.
  // Slide ids: title problem novelty solution usecase architecture hardware detection seatlogic roomsetup
  //   reliability customers staff app tipwhy tipflow formula nfc simresults roomtest lessons market
  //   timeline status live receipts thanks
  // Other scenes in the folder you could add: 02-problem 03-meet 04-device 05-detect 08-staff 10-nfc
  //   12-reliable 14-vision 15-team 16-cta
  SCENE_SLIDES: [
    { id: "hook",          scene: "01-hook.html",     after: "title",      title: "Coming back, or gone?",       duration: 10 },
    { id: "timers-film",   scene: "06-timers.html",   after: "detection",  title: "Away is not gone (animation)", duration: 16 },
    { id: "customer-film", scene: "07-customer.html", after: "customers",  title: "Customer journey (animation)", duration: 19 },
    { id: "tips-film",     scene: "09-tips.html",     after: "tipflow",    title: "Tip system (animation)",       duration: 21 },
    { id: "results-film",  scene: "13-results.html",  after: "roomtest",   title: "Does it work? (animation)",    duration: 23 },
  ],

  // Receipts: present/data/receipts.json is a list of {id, claim, file, caption, slide?}.
  // A slide shows a "Receipts" button when a receipt's `slide` equals the slide id, or the receipt id
  // starts with one of the prefixes below. Refresh from final/proof with:  node present/tools/sync-receipts.mjs
  RECEIPT_MATCH: {
    hardware:    ["firmware", "hardware", "device"],
    detection:   ["detect", "room-1", "room-2", "fps", "yolo"],
    seatlogic:   ["seat-logic", "seatlogic", "timer", "state"],
    reliability: ["offline", "buffer", "sd", "reliab"],
    customers:   ["e2e", "phone", "customer", "booking", "points"],
    app:         ["expo", "app"],
    formula:     ["tip", "formula"],
    nfc:         ["nfc"],
    simresults:  ["sim", "tuning"],
    roomtest:    ["room", "detlog"],
    status:      ["backend", "pytest", "test"],
  },

  // Links on the last slide ("" shows "link coming").
  LINKS: {
    github: "github.com/Giorno-Giovanna-Dio/SeatAndTipsSaver",
    site: "",
    app: "",
    video: "",
  },
};
