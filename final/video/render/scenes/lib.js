// Tiny timeline helpers shared by scenes. Everything is a pure function of t (seconds).
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, k) => a + (b - a) * k;
// progress of t through [t0, t1], eased
const ease = {
  linear: k => k,
  out: k => 1 - Math.pow(1 - k, 3),
  inOut: k => (k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2),
  back: k => { const c = 1.6; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); },
};
const prog = (t, t0, t1, e = ease.inOut) => e(clamp((t - t0) / (t1 - t0)));
// fade in at a, out at b (each over d seconds)
const window_ = (t, a, b, d = .35) => Math.min(prog(t, a, a + d, ease.out), 1 - prog(t, b - d, b, ease.inOut));
const $ = s => document.querySelector(s);
const hexMix = (h1, h2, k) => {
  const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const a = p(h1), b = p(h2);
  return '#' + a.map((v, i) => Math.round(lerp(v, b[i], k)).toString(16).padStart(2, '0')).join('');
};
