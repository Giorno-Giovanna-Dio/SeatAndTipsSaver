#!/usr/bin/env node
// Drives the presentation website (present/) in headless Chrome through window.PRESENT.
//   node present.js shots <outdir> [id[@t] ...]         one JPG per slide (default: every slide at the end of its animation)
//   node present.js live                                key presses, buttons, receipts and the 3D drag in normal mode
//   node present.js clip <out.mp4> <id> <from> <dur>    frame-exact clip of one slide, or of a scene page if <id> ends in .html (30 fps, 1080p)
const path = require('path'), fs = require('fs'), http = require('http'), { spawn } = require('child_process');
const ROOT = path.resolve(__dirname, '../../..');
const { chromium } = require(process.env.PW || path.join(process.env.HOME, 'agent-office/node_modules/playwright-core'));
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.mp4': 'video/mp4', '.woff2': 'font/woff2' };
function serve() {
  return new Promise((ok) => {
    const s = http.createServer((q, r) => {
      const f = path.join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname));
      if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
      const size = fs.statSync(f).size, m = /bytes=(\d+)-(\d*)/.exec(q.headers.range || ''), h = { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream', 'accept-ranges': 'bytes' };
      if (m) { const a = +m[1], b = m[2] ? +m[2] : size - 1; r.writeHead(206, { ...h, 'content-range': `bytes ${a}-${b}/${size}`, 'content-length': b - a + 1 }); fs.createReadStream(f, { start: a, end: b }).pipe(r); }
      else { r.writeHead(200, { ...h, 'content-length': size }); fs.createReadStream(f).pipe(r); }
    }).listen(0, '127.0.0.1', () => ok(s));
  });
}
function chrome() {
  const base = path.join(process.env.HOME, 'Library/Caches/ms-playwright');
  for (const d of fs.readdirSync(base).filter((d) => /^chromium-\d+$/.test(d)).sort().reverse()) {
    const p = path.join(base, d, 'chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing'); if (fs.existsSync(p)) return p;
  }
}
(async () => {
  const [mode, ...a] = process.argv.slice(2);
  const srv = await serve(), base = process.env.BASE || `http://127.0.0.1:${srv.address().port}/present/index.html`;
  const br = await chromium.launch({ executablePath: chrome(), args: ['--use-angle=metal', '--enable-gpu', '--force-color-profile=srgb', '--font-render-hinting=none', '--autoplay-policy=no-user-gesture-required'] });
  const pg = await br.newPage({ viewport: { width: 1920, height: 1080 } });
  const bad = [];
  pg.on('console', (m) => !/favicon/.test(m.location().url) && ['error', 'warning'].includes(m.type()) && bad.push(m.text() + ' ' + (m.location().url || '')));
  pg.on('pageerror', (e) => bad.push('PAGE ERROR ' + e.message)); pg.on('response', (r) => r.status() >= 400 && !/favicon/.test(r.url()) && bad.push(r.status() + ' ' + r.url()));
  const scene = mode === 'clip' && a[1].endsWith('.html');
  if (scene) {
    await pg.goto(`http://127.0.0.1:${srv.address().port}/final/video/render/scenes/${a[1]}`);
    await pg.evaluate(() => document.fonts.ready);
    await pg.waitForFunction(() => window.SCENE && [...document.images].every((i) => i.complete));
  } else {
  await pg.goto(base + (mode === 'live' ? '?backend=off' : '?render=1')); await pg.waitForFunction(() => window.PRESENT, null, { timeout: 30000 });
  }
  const at = (id, t) => scene ? pg.evaluate((t) => window.SCENE.render(Math.min(t, window.SCENE.duration)), t) : pg.evaluate(([id, t]) => window.PRESENT.renderAt(id, t), [id, t]);
  if (mode === 'shots') {
    fs.mkdirSync(a[0], { recursive: true });
    const all = await pg.evaluate(() => window.PRESENT.slides.map((s) => [s.id, s.duration]));
    const want = a.length > 1 ? a.slice(1).map((x) => { const [id, t] = x.split('@'); return [id, t ? +t : all.find((s) => s[0] === id)[1] - 0.4]; }) : all.map(([id, d]) => [id, d - 0.4]);
    for (const [id, t] of want) { await at(id, t); await pg.screenshot({ path: path.join(a[0], `${String(all.findIndex((s) => s[0] === id) + 1).padStart(2, '0')}-${id}.jpg`), type: 'jpeg', quality: 88 }); }
    console.log(want.length, 'shots');
  } else if (mode === 'live') {
    const ok = (n, v) => console.log(v ? 'PASS' : 'FAIL', n);
    const cur = () => pg.evaluate(() => location.hash.slice(1)), jump = (id) => pg.evaluate((id) => { location.hash = id; }, id);
    const n = await pg.evaluate(() => window.PRESENT.slides.length);
    for (let i = 1; i < n; i++) { await pg.keyboard.press('ArrowRight'); await pg.waitForTimeout(150); }
    ok(`right arrow walks through all ${n} slides`, (await cur()) === 'thanks');
    for (let i = 1; i < n; i++) await pg.keyboard.press('ArrowLeft');
    ok('left arrow walks back to the title', (await cur()) === 'title');
    const px = () => pg.evaluate(() => document.querySelector('#gl').toDataURL().length);
    const p1 = await px(); await pg.mouse.move(1400, 500); await pg.mouse.down(); await pg.mouse.move(1700, 560, { steps: 8 }); await pg.waitForTimeout(100); const p2 = await px(); await pg.mouse.up();
    ok('3D device is drawn and turns', p1 > 20000 && p1 !== p2);
    await jump('seatlogic'); await pg.waitForTimeout(400); await pg.click('[data-a=reset]'); await pg.click('[data-a=sit]'); await pg.waitForTimeout(2000);
    ok('seat logic: person sits -> Occupied', /Occupied/.test(await pg.textContent('.sl-chip')));
    await pg.click('[data-a=leave]'); await pg.waitForTimeout(2600); ok('seat logic: leaves -> Away', /Away/.test(await pg.textContent('.sl-chip')));
    await pg.click('[data-a=back]'); await pg.waitForTimeout(300); ok('seat logic: comes back -> Occupied', /Occupied/.test(await pg.textContent('.sl-chip')));
    await jump('formula'); await pg.waitForTimeout(4500); ok('formula builds the 13% example', (await pg.textContent('.f-num')) === '13');
    await pg.click('.f-duty[data-n="8"] [data-d="1"]'); await pg.waitForTimeout(100); ok('formula: one special request -> 14%', (await pg.textContent('.f-num')) === '14');
    await jump('detection'); await pg.waitForTimeout(1500); ok('room-test video plays', await pg.evaluate(() => { const v = document.querySelector('.d-video video'); return !v.paused && v.currentTime > 5.5; }));
    await pg.keyboard.press('r'); await pg.waitForTimeout(500); ok('receipts drawer opens', (await pg.locator('#drawer.on .receipt').count()) > 0); await pg.keyboard.press('Escape');
    await jump('hook'); await pg.waitForTimeout(2500); ok('animation slide plays', await pg.evaluate(() => !!document.querySelector('.slide.active iframe').contentWindow.SCENE));
    await pg.keyboard.press('o'); await pg.waitForTimeout(200); ok('overview shows every slide', (await pg.locator('#overview.on .tile').count()) === n); await pg.keyboard.press('Escape');
    await jump('live'); await pg.waitForTimeout(800); ok('live slide falls back to the recording', /Offline/.test(await pg.textContent('.lv-text')));
  } else if (mode === 'clip') {
    const [out, id, from, dur] = [a[0], a[1], +a[2], +a[3]], n = Math.round(dur * 30);
    const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', '30', '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '16', '-pix_fmt', 'yuv420p', '-color_range', 'tv', '-vf', 'scale=in_range=full:out_range=tv', '-r', '30', out], { stdio: ['pipe', 'inherit', 'inherit'] });
    for (let f = 0; f < n; f++) { await at(id, from + f / 30); if (!ff.stdin.write(await pg.screenshot({ type: 'jpeg', quality: 97 }))) await new Promise((r) => ff.stdin.once('drain', r)); }
    ff.stdin.end(); await new Promise((r) => ff.on('close', r)); console.log('wrote', out, n, 'frames');
  }
  if (bad.length) console.log('PROBLEMS\n' + [...new Set(bad)].slice(0, 20).join('\n')); else console.log('no console errors');
  await br.close(); srv.close();
})().catch((e) => { console.error(e); process.exit(1); });
