#!/usr/bin/env node
// Frame-exact renderer: opens a scene HTML page in headless Chrome, steps time frame by frame
// (window.SCENE.render(t)), screenshots each frame and pipes PNGs into ffmpeg -> H.264 1080p.
// No wall-clock animation is used, so output is identical every run and never drops frames.
//
// Usage: node render/render.js render/scenes/06-timers.html out.mp4 [--fps 30] [--from 0] [--to <s>] [--still 7.5 still.png]
// Needs: Playwright (env PW = path to playwright or playwright-core) and a Chromium (env CHROME, optional).
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');

function loadPlaywright() {
  const tries = [process.env.PW, 'playwright-core', 'playwright',
    path.join(process.env.HOME, 'agent-office/node_modules/playwright-core')].filter(Boolean);
  for (const t of tries) { try { return require(t); } catch (e) {} }
  throw new Error('Playwright not found: npm i playwright-core (in final/video/render) or set PW=/path/to/playwright-core');
}
function findChrome() {
  if (process.env.CHROME) return process.env.CHROME;
  const base = path.join(process.env.HOME, 'Library/Caches/ms-playwright');
  if (!fs.existsSync(base)) return undefined;
  const dirs = fs.readdirSync(base).filter(d => /^chromium-\d+$/.test(d)).sort().reverse();
  for (const d of dirs) {
    const p = path.join(base, d, 'chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing');
    if (fs.existsSync(p)) return p;
  }
  return undefined; // let Playwright use its own
}

(async () => {
  const args = process.argv.slice(2);
  const opt = (name, dflt) => { const i = args.indexOf('--' + name); return i >= 0 ? args[i + 1] : dflt; };
  const scene = path.resolve(args[0]);
  const out = path.resolve(args[1] || scene.replace(/\.html$/, '.mp4'));
  const fps = Number(opt('fps', 30));
  const { chromium } = loadPlaywright();
  const browser = await chromium.launch({ executablePath: findChrome(), args: ['--allow-file-access-from-files', '--force-color-profile=srgb', '--font-render-hinting=none'] });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  await page.goto('file://' + scene);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForFunction(() => window.SCENE && [...document.images].every(i => i.complete));
  const duration = await page.evaluate(() => window.SCENE.duration);

  const still = args.indexOf('--still');
  if (still >= 0) { // single frame preview
    await page.evaluate(t => window.SCENE.render(t), Number(args[still + 1]));
    await page.screenshot({ path: path.resolve(args[still + 2]) });
    await browser.close(); return;
  }
  const from = Number(opt('from', 0)), to = Number(opt('to', duration));
  const n = Math.round((to - from) * fps);
  const ff = spawn('/opt/homebrew/bin/ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'png', '-i', '-',
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '16', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-r', String(fps), out], { stdio: ['pipe', 'inherit', 'inherit'] });
  const t0 = Date.now();
  for (let f = 0; f < n; f++) {
    await page.evaluate(t => window.SCENE.render(t), from + f / fps);
    const buf = await page.screenshot({ type: 'png' });
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    if (f % fps === 0) process.stdout.write(`\r${path.basename(scene)} ${(f / fps).toFixed(0)}s / ${(n / fps).toFixed(0)}s`);
  }
  ff.stdin.end();
  await new Promise(r => ff.on('close', r));
  await browser.close();
  console.log(`\nwrote ${out} (${n} frames, ${((Date.now() - t0) / 1000).toFixed(1)} s render)`);
})().catch(e => { console.error(e); process.exit(1); });
