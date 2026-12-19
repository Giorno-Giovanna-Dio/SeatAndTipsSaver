// SeatSaver camera device built from three.js primitives (matches final/slides/assets/image10.png).
// Everything on screen is a pure function of time t (seconds) plus optional drag offsets,
// so the same t always gives the same picture (needed for the frame-by-frame video render).
import * as THREE from "three";
import { RoundedBoxGeometry } from "./vendor/RoundedBoxGeometry.js";
import { RoomEnvironment } from "./vendor/RoomEnvironment.js";

const COL = {
  beige: 0xd9cfbd, beigeDark: 0xbfb4a2, brown: 0x6c4329, brownDeep: 0x3b2416, copper: 0xb0673a,
  black: 0x151211, pcb: 0x1d2f27, gold: 0xc9a24a, silver: 0xb9bcc0,
};
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const easeInOut = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const smooth = (t, a, b) => easeInOut(clamp((t - a) / (b - a)));

// Deterministic pseudo-random numbers (same sequence every load).
function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let r = Math.imul(s ^ (s >>> 15), 1 | s); r ^= r + Math.imul(r ^ (r >>> 7), 61 | r); return ((r ^ (r >>> 14)) >>> 0) / 4294967296; };
}

// Camera framing per layout. cx, cy: where the device centre lands on the 1920x1080 stage.
export const LAYOUTS = {
  hero:    { cx: 1395, cy: 560, dist: 6.4, pitch: 0.16, fov: 30 },
  explode: { cx: 700,  cy: 600, dist: 8.6, pitch: 0.22, fov: 30 },
  outro:   { cx: 1450, cy: 560, dist: 6.9, pitch: 0.14, fov: 30 },
};

export class Device3D {
  constructor(canvas) {
    this.canvas = canvas;
    const r = (this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true, powerPreference: "high-performance" }));
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 0.78;
    r.setClearColor(0x000000, 0);
    this.scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(r);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();
    this.camera = new THREE.PerspectiveCamera(30, 1920 / 1080, 0.1, 60);

    this.scene.add(new THREE.HemisphereLight(0xfff3e6, 0x2a1a10, 0.55));
    const key = new THREE.DirectionalLight(0xfff6ee, 1.5); key.position.set(3, 5, 6); this.scene.add(key);
    const rim = new THREE.DirectionalLight(0xe0a57a, 1.4); rim.position.set(-5, 2.5, -4); this.scene.add(rim);

    this.root = new THREE.Group();
    this.scene.add(this.root);
    this.device = new THREE.Group();
    this.root.add(this.device);
    this.parts = {};
    this.anchors = {};
    this._build();
    this._buildShadow();
    this._buildSprinkles();
    this.ready = this._buildFace();
    this.setSize(1920, 1080, 1);
  }

  setSize(w, h, pixelRatio) {
    this.renderer.setPixelRatio(pixelRatio);
    this.renderer.setSize(w, h, false);
  }

  _mat(color, o = {}) { return new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.55, metalness: 0 }, o)); }

  _build() {
    const P = this.parts;
    const beige = this._mat(COL.beige, { roughness: 0.5 });
    const brown = this._mat(COL.brown, { roughness: 0.62 });
    const dark = this._mat(COL.brownDeep, { roughness: 0.8 });
    const black = this._mat(COL.black, { roughness: 0.38 });
    const copper = this._mat(COL.copper, { roughness: 0.32, metalness: 0.75 });
    const pcb = this._mat(COL.pcb, { roughness: 0.6 });
    const gold = this._mat(COL.gold, { roughness: 0.3, metalness: 0.9 });
    const silver = this._mat(COL.silver, { roughness: 0.25, metalness: 0.95 });
    const add = (g, m, parent, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); parent.add(o); return o; };

    // Front shell (beige): z from 0.06 to 0.5
    const front = (P.front = new THREE.Group());
    add(new RoundedBoxGeometry(1.0, 1.5, 0.44, 5, 0.085), beige, front, 0, 0, 0.28);
    add(new RoundedBoxGeometry(0.62, 0.16, 0.3, 4, 0.07), beige, front, 0.06, 0.73, 0.2);          // top hump
    // copper arcs beside the lens
    const arcG = new THREE.TorusGeometry(0.3, 0.032, 10, 40, 1.15);
    const a1 = add(arcG, copper, front, -0.2, 0.42, 0.5); a1.rotation.z = -0.55;
    const a2 = add(arcG, copper, front, -0.2, 0.42, 0.5); a2.rotation.z = Math.PI + 0.25;
    // ports on the bottom
    const slot = new RoundedBoxGeometry(0.3, 0.04, 0.13, 2, 0.015);
    add(slot, dark, front, -0.2, -0.745, 0.3); add(slot, dark, front, 0.2, -0.745, 0.3);
    this.device.add(front);

    // Back shell (brown): z from -0.5 to 0.06, vent slots both sides
    const back = (P.back = new THREE.Group());
    add(new RoundedBoxGeometry(1.0, 1.5, 0.56, 5, 0.1), brown, back, 0, 0, -0.22);
    const vents = new THREE.InstancedMesh(new THREE.BoxGeometry(0.03, 0.095, 0.05), dark, 28);
    const m4 = new THREE.Matrix4(); let k = 0;
    for (const sx of [-0.497, 0.497]) for (const vz of [-0.1, -0.32]) for (let i = 0; i < 7; i++) {
      m4.makeTranslation(sx, 0.46 - i * 0.135, vz); vents.setMatrixAt(k++, m4);
    }
    back.add(vents);
    add(new RoundedBoxGeometry(0.18, 0.04, 0.07, 2, 0.012), black, back, 0, -0.745, -0.2);       // USB-C opening
    add(new RoundedBoxGeometry(0.06, 0.12, 0.2, 2, 0.02), dark, back, 0.5, -0.5, 0.0);            // side clip
    this.device.add(back);

    // Camera module (JXF37): lens barrel, copper ring, glass, small sensor board behind
    const cam = (P.cam = new THREE.Group());
    cam.position.set(-0.2, 0.42, 0.5);
    const barrel = add(new THREE.CylinderGeometry(0.2, 0.215, 0.2, 40), black, cam, 0, 0, 0.1); barrel.rotation.x = Math.PI / 2;
    const ring = add(new THREE.TorusGeometry(0.2, 0.022, 12, 48), copper, cam, 0, 0, 0.2);
    const glass = new THREE.MeshPhysicalMaterial({ color: 0x0b0e13, roughness: 0.06, metalness: 0.3, clearcoat: 1, clearcoatRoughness: 0.05 });
    add(new THREE.CircleGeometry(0.17, 40), glass, cam, 0, 0, 0.201);
    add(new THREE.CircleGeometry(0.075, 32), this._mat(0x1d2d46, { roughness: 0.15, metalness: 0.4 }), cam, 0, 0, 0.203);
    add(new THREE.CircleGeometry(0.025, 16), new THREE.MeshBasicMaterial({ color: 0x9fb4d0, transparent: true, opacity: 0.55 }), cam, 0.05, 0.05, 0.204);
    add(new THREE.BoxGeometry(0.34, 0.34, 0.03), pcb, cam, 0, 0, -0.05);
    add(new THREE.BoxGeometry(0.12, 0.3, 0.008), this._mat(0xb8862f, { roughness: 0.5 }), cam, 0.12, -0.3, -0.05); // ribbon
    void ring;
    this.anchors.cam = { obj: cam, pos: new THREE.Vector3(0.16, 0.12, 0.2) };
    this.device.add(cam);

    // Main board (AMB82-mini, RTL8735B)
    const board = (P.board = new THREE.Group());
    board.position.set(0, -0.02, 0.0);
    add(new THREE.BoxGeometry(0.78, 1.18, 0.035), pcb, board);
    add(new THREE.BoxGeometry(0.24, 0.24, 0.035), this._mat(0x0f0f10, { roughness: 0.4 }), board, 0.08, 0.12, 0.033);
    const pins = new THREE.InstancedMesh(new THREE.BoxGeometry(0.035, 0.035, 0.05), gold, 30);
    k = 0;
    for (const px of [-0.35, 0.35]) for (let i = 0; i < 15; i++) { m4.makeTranslation(px, 0.5 - i * 0.07, 0.035); pins.setMatrixAt(k++, m4); }
    board.add(pins);
    add(new THREE.BoxGeometry(0.1, 0.06, 0.03), silver, board, -0.18, -0.25, 0.03);
    // real-time clock: coin cell
    const coin = add(new THREE.CylinderGeometry(0.07, 0.07, 0.025, 28), silver, board, -0.15, -0.42, 0.03); coin.rotation.x = Math.PI / 2;
    this.anchors.board = { obj: board, pos: new THREE.Vector3(0.2, 0.18, 0.05) };
    this.anchors.rtc = { obj: board, pos: new THREE.Vector3(-0.22, -0.46, 0.05) };
    this.device.add(board);

    // microSD card
    const sd = (P.sd = new THREE.Group());
    sd.position.set(0.2, -0.36, 0.04);
    add(new THREE.BoxGeometry(0.13, 0.17, 0.014), this._mat(0x1c1c1e, { roughness: 0.4 }), sd);
    add(new THREE.BoxGeometry(0.11, 0.07, 0.002), this._mat(COL.copper, { roughness: 0.6 }), sd, 0, 0.035, 0.008);
    this.anchors.sd = { obj: sd, pos: new THREE.Vector3(-0.07, 0.02, 0.01) };
    this.device.add(sd);

    // Wi-Fi antenna (flat PCB antenna on a thin lead)
    const wifi = (P.wifi = new THREE.Group());
    wifi.position.set(-0.08, 0.6, 0.03);
    add(new THREE.BoxGeometry(0.36, 0.08, 0.012), gold, wifi);
    add(new THREE.BoxGeometry(0.3, 0.03, 0.014), this._mat(0x222222), wifi, 0, 0, 0.002);
    this.anchors.wifi = { obj: wifi, pos: new THREE.Vector3(0.16, 0.03, 0) };
    this.device.add(wifi);

    // USB 5 V plug (only visible when exploded)
    const usb = (P.usb = new THREE.Group());
    usb.position.set(0, -0.86, -0.2);
    add(new THREE.BoxGeometry(0.13, 0.12, 0.05), silver, usb, 0, 0.1, 0);
    add(new RoundedBoxGeometry(0.22, 0.24, 0.11, 3, 0.04), this._mat(0x2b2a29, { roughness: 0.5 }), usb, 0, -0.08, 0);
    const cable = add(new THREE.CylinderGeometry(0.03, 0.03, 0.5, 12), this._mat(0x2b2a29, { roughness: 0.6 }), usb, 0, -0.45, 0);
    void cable;
    this.anchors.usb = { obj: usb, pos: new THREE.Vector3(0.11, -0.05, 0) };
    this.device.add(usb);

    this.base = {};
    for (const [n, o] of Object.entries(P)) this.base[n] = o.position.clone();
  }

  // Logo + "SeatSaver" on the front face, drawn on a canvas once fonts are ready.
  async _buildFace() {
    try { await Promise.race([document.fonts.load('600 96px "Fraunces"'), new Promise((r) => setTimeout(r, 1500))]); } catch (e) { /* fall back to Georgia */ }
    const c = document.createElement("canvas"); c.width = 512; c.height = 768;
    const g = c.getContext("2d");
    const ink = "#6a3d22";
    g.fillStyle = ink; g.strokeStyle = ink;
    // cup
    g.save(); g.translate(256, 400);
    g.beginPath(); g.moveTo(-58, -30); g.lineTo(46, -30); g.lineTo(40, 34); g.quadraticCurveTo(36, 52, 16, 54); g.lineTo(-32, 58); g.quadraticCurveTo(-52, 58, -54, 38); g.closePath(); g.fill();
    g.lineWidth = 13; g.beginPath(); g.arc(54, 4, 22, -Math.PI / 2, Math.PI / 2); g.stroke();
    g.lineWidth = 9; g.lineCap = "round";
    g.beginPath(); g.moveTo(-26, -52); g.lineTo(-14, -96); g.stroke();
    g.beginPath(); g.moveTo(2, -52); g.lineTo(14, -96); g.stroke();
    g.restore();
    // wordmark
    g.save(); g.translate(256, 650); g.rotate(-0.06);
    g.font = '600 96px "Fraunces", Georgia, serif'; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText("SeatSaver", 0, 0); g.restore();
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const face = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.5), new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2 }));
    face.position.set(0, 0, 0.503);
    this.parts.front.add(face);
  }

  _buildShadow() {
    const c = document.createElement("canvas"); c.width = c.height = 256;
    const g = c.getContext("2d");
    const grd = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    grd.addColorStop(0, "rgba(0,0,0,0.55)"); grd.addColorStop(0.45, "rgba(0,0,0,0.25)"); grd.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = grd; g.fillRect(0, 0, 256, 256);
    const tex = new THREE.CanvasTexture(c);
    this.shadow = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
    this.shadow.rotation.x = -Math.PI / 2;
    this.shadow.position.y = -0.8;
    this.root.add(this.shadow);
  }

  // "Sprinkles": slow copper dust and a few coffee beans drifting around the device.
  _buildSprinkles() {
    const R = rng(21);
    const N = 170;
    this.dust = { base: [], speed: [], phase: [] };
    const pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
    const cA = new THREE.Color(0xe0a57a), cB = new THREE.Color(0xfaf6f1);
    for (let i = 0; i < N; i++) {
      const rad = 1.4 + R() * 2.4, ang = R() * Math.PI * 2, y = (R() - 0.5) * 3.2;
      this.dust.base.push([rad, ang, y]); this.dust.speed.push(0.03 + R() * 0.08); this.dust.phase.push(R() * 6.28);
      const c = cA.clone().lerp(cB, R() * 0.6); col.set([c.r, c.g, c.b], i * 3);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
    const sc = document.createElement("canvas"); sc.width = sc.height = 64;
    const sg = sc.getContext("2d"); const rg = sg.createRadialGradient(32, 32, 0, 32, 32, 32);
    rg.addColorStop(0, "rgba(255,255,255,1)"); rg.addColorStop(0.35, "rgba(255,255,255,.6)"); rg.addColorStop(1, "rgba(255,255,255,0)");
    sg.fillStyle = rg; sg.fillRect(0, 0, 64, 64);
    this.dustPts = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.07, map: new THREE.CanvasTexture(sc), vertexColors: true, transparent: true, opacity: 0.75, depthWrite: false, blending: THREE.AdditiveBlending }));
    this.root.add(this.dustPts);

    this.beans = [];
    const beanG = new THREE.SphereGeometry(0.075, 14, 10); beanG.scale(1, 0.62, 1.35);
    const beanM = this._mat(0x4a2a17, { roughness: 0.45 });
    const grooveM = this._mat(0x24130a, { roughness: 0.7 });
    const grooveG = new THREE.TorusGeometry(0.07, 0.008, 6, 20, Math.PI); grooveG.scale(1, 1, 1.3);
    for (let i = 0; i < 9; i++) {
      const b = new THREE.Group();
      b.add(new THREE.Mesh(beanG, beanM));
      const gr = new THREE.Mesh(grooveG, grooveM); gr.rotation.x = Math.PI / 2; gr.position.y = 0.04; b.add(gr);
      this.root.add(b);
      this.beans.push({ obj: b, rad: 1.7 + R() * 1.3, ang: R() * 6.28, y: (R() - 0.5) * 2.2, sp: 0.05 + R() * 0.06, spin: R() * 6.28, spinSp: 0.2 + R() * 0.5 });
    }
  }

  // Put everything into its state for time t. opts: {layout, userYaw, userPitch, explode (0..1 override), still}
  render(t, opts = {}) {
    const L = LAYOUTS[opts.layout || "hero"];
    const cam = this.camera;
    cam.fov = L.fov;
    const pitch = L.pitch + (opts.userPitch || 0);
    cam.position.set(0, Math.sin(pitch) * L.dist, Math.cos(pitch) * L.dist);
    cam.lookAt(0, 0, 0);
    cam.setViewOffset(1920, 1080, -(L.cx - 960), -(L.cy - 540), 1920, 1080);
    cam.updateProjectionMatrix();

    let yaw, explode = 0;
    const still = !!opts.still;
    if (opts.layout === "explode") {
      yaw = -0.95 + (still ? 0 : 0.28 * Math.sin(t * 0.45));
      explode = opts.explode != null ? opts.explode : smooth(t, 0.5, 2.1);
    } else {
      // one full turn every 12 s, then a gentle sway with the face and lens towards the audience
      yaw = -0.45 + (still ? 0 : 0.4 * Math.sin(t * 0.55) + Math.PI * 2 * (Math.floor(t / 12) + smooth(t % 12, 0, 3.2)));
    }
    this.device.rotation.y = yaw + (opts.userYaw || 0);
    this.device.position.y = still ? 0 : Math.sin(t * 0.9) * 0.03;

    const P = this.parts, B = this.base, e = explode;
    P.front.position.set(0, 0, 1.15 * e);
    P.back.position.set(0, 0, -0.9 * e);
    P.cam.position.set(B.cam.x, B.cam.y + 0.05 * e, B.cam.z + 0.32 * e);
    P.board.position.copy(B.board);
    P.sd.position.set(B.sd.x + 0.85 * e, B.sd.y - 0.1 * e, B.sd.z + 0.12 * e);
    P.wifi.position.set(B.wifi.x, B.wifi.y + 0.62 * e, B.wifi.z + 0.1 * e);
    P.usb.position.set(B.usb.x, B.usb.y - 0.62 * e, B.usb.z);
    P.usb.visible = e > 0.02;
    this.shadow.position.y = -0.8 - 0.85 * e;
    this.shadow.scale.setScalar(1 + 0.5 * e);
    this.shadow.material.opacity = 1 - 0.35 * e;

    // dust + beans
    const pos = this.dustPts.geometry.attributes.position;
    const d = this.dust;
    for (let i = 0; i < d.base.length; i++) {
      const [rad, ang, y] = d.base[i];
      const a = ang + t * d.speed[i];
      pos.setXYZ(i, Math.cos(a) * rad, y + Math.sin(t * 0.5 + d.phase[i]) * 0.12, Math.sin(a) * rad);
    }
    pos.needsUpdate = true;
    this.dustPts.visible = opts.layout !== "explode";
    for (const b of this.beans) {
      const a = b.ang + t * b.sp;
      b.obj.position.set(Math.cos(a) * b.rad, b.y + Math.sin(t * 0.7 + b.spin) * 0.1, Math.sin(a) * b.rad);
      b.obj.rotation.set(b.spin + t * b.spinSp, b.spin * 0.7 + t * b.spinSp * 0.6, 0);
      b.obj.visible = opts.layout !== "explode";
      // shrink beans away before they drift over the text on the left
      const sx = (b.obj.getWorldPosition(this._v || (this._v = new THREE.Vector3())).project(cam).x + 1) * 960;
      b.obj.scale.setScalar(clamp((sx - 1080) / 160, 0.001, 1));
    }
    this.renderer.render(this.scene, cam);
  }

  // Stage-pixel position of a named anchor (after the last render).
  project(name) {
    const a = this.anchors[name];
    if (!a) return null;
    const v = a.obj.localToWorld(a.pos.clone()).project(this.camera);
    return { x: (v.x + 1) / 2 * 1920, y: (1 - v.y) / 2 * 1080 };
  }
}
