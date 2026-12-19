#!/usr/bin/env python3
"""Original lo-fi cafe track for the concept video: electric piano, bass, soft drums and a small melody.
Everything is synthesized here (no samples, no downloads), so there is no copyright to clear.
  python3 final/video/render/music.py      needs numpy + ffmpeg; length comes from timeline.json -> music/cafe-lofi.wav
One bar is 21.5 s / 7, so the drums enter exactly when the title scene starts."""
import json, os, subprocess, wave
import numpy as np
V = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
TOTAL = json.load(open(f'{V}/timeline.json'))['total']
SR, BAR = 48000, 21.5 / 7; BEAT = BAR / 4; rng = np.random.default_rng(3)
N = int(TOTAL * SR); BARS = int(np.ceil(TOTAL / BAR))
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
bus = {k: np.zeros((N + SR * 8, 2)) for k in ('keys', 'bass', 'drum', 'lead')}
def put(b, t, x, gain=1., pan=0.):
    i = int(t * SR); bus[b][i:i + len(x)] += x[:, None] * gain * np.array([np.sqrt((1 - pan) / 2), np.sqrt((1 + pan) / 2)]) * 1.414
def tm(d): return np.arange(int(d * SR)) / SR
def edge(x, r=.04):
    n = int(r * SR); x[-n:] *= np.linspace(1, 0, n); return x
def epiano(m, d, v=1.):                      # soft FM electric piano
    t = tm(d); f = hz(m)
    return edge(np.sin(2*np.pi*f*t + 1.1*v*np.exp(-t*3.2)*np.sin(2*np.pi*f*t) + .25*np.exp(-t*14)*np.sin(2*np.pi*7*f*t)) * np.exp(-t*1.1) * (1 - np.exp(-t*220)) * v, .12)
def bell(m, d, v=1.):                        # melody
    t = tm(d); f = hz(m) * (1 + .003*np.sin(2*np.pi*4.8*t)*np.minimum(t*2, 1)); p = 2*np.pi*np.cumsum(f)/SR
    return edge((np.sin(p) + .28*np.sin(2*p)*np.exp(-t*4)) * np.exp(-t*1.9) * (1 - np.exp(-t*120)) * v, .1)
def bass(m, d):
    t = tm(d); f = hz(m); return edge(np.tanh(1.5*(np.sin(2*np.pi*f*t) + .3*np.sin(4*np.pi*f*t))) * np.exp(-t*.9) * (1 - np.exp(-t*150)), .05)
def hp(x): return np.diff(x, prepend=0)
def kick():
    t = tm(.32); return np.sin(2*np.pi*(48*t + 70/28*(1 - np.exp(-28*t)))) * np.exp(-t*11) * (1 - np.exp(-t*900))
def rim():
    t = tm(.2); return .5*np.sin(2*np.pi*190*t)*np.exp(-t*30) + .55*hp(rng.standard_normal(len(t)))*np.exp(-t*24)
def hat(d=.06): t = tm(d); return hp(hp(rng.standard_normal(len(t)))) * np.exp(-t*70)
# chords: Dmaj9 Bm9 Gmaj9 A13 | Dmaj9 F#m7 Gmaj9 A7sus ; notes are MIDI numbers
A = [(38, [54, 57, 61, 64]), (35, [50, 54, 57, 61]), (31, [50, 54, 57, 59]), (33, [49, 54, 55, 59])]
B = [(38, [54, 57, 61, 64]), (30, [52, 57, 61, 64]), (31, [50, 54, 57, 59]), (33, [50, 52, 55, 59])]
# melody phrases over four bars: (beat, midi, length in beats)
P1 = [(0, 78, 1), (1, 76, .5), (1.5, 74, 1.5), (4.5, 73, .5), (5, 74, 1), (6, 69, 2), (8.5, 71, .5), (9, 74, 1), (10, 78, 1.5), (12, 76, 1), (13, 73, 1), (14, 69, 2)]
P2 = [(.5, 69, .5), (1, 74, 1), (2, 76, 2), (5, 73, 1), (6, 69, 1), (7, 73, 1), (8, 74, 1.5), (9.5, 71, .5), (10, 69, 2), (12.5, 71, .5), (13, 74, .5), (13.5, 76, 2.5)]
P3 = [(0, 81, 1.5), (1.5, 78, .5), (2, 76, 2), (4, 78, 1), (5, 74, 2), (8, 76, .5), (8.5, 78, .5), (9, 74, 1), (10, 71, 2), (12, 69, 1), (13, 71, 1), (14, 74, 2)]
def part(b):                                 # (drums, bass, melody phrase)
    if b < 3: return 0, 0, None
    if b < 7: return 0, 0, P2                # problem scene
    if b < 23: return 1, 1, [None, P1, None, P2][(b - 7)//4]
    if b < 39: return 2, 1, [P1, None, P3, P2][(b - 23)//4]
    if b < 51: return 2, 1, [None, P1, P3][(b - 39)//4]
    if b < 57: return 0, 1, None             # quiet: reliability, then the results start
    if b < 72: return 2, 1, [P1, P3, P2, P3][(b - 57)//4]
    return 0, b < 75, None                   # team and closing
sec0 = [0, 3, 7, 23, 39, 51, 57, 72]
swing = lambda s: s*BEAT/4 + (.055*BEAT if s % 4 == 2 else .03*BEAT if s % 2 else 0)
for b in range(BARS):
    start = max(x for x in sec0 if x <= b); k = b - start; t0 = b*BAR; dr, bs, ph = part(b)
    root, ch = (B if (k//4) % 2 else A)[k % 4]
    if b == BARS - 1 or b >= 75: root, ch = A[0]
    hits = [(0, 1.0, 3.4)] if not dr else [(0, 1.0, 1.4), (6, .62, 1.1), (10, .78, 1.5)]
    if b >= 75: hits = [(0, 1.0, 4)] if b == 75 else []
    for s, v, d in hits:
        for j, m in enumerate(ch): put('keys', t0 + swing(s) + j*.014 + rng.uniform(0, .006), epiano(m, d*BEAT*1.15, v*rng.uniform(.85, 1)), .11, (j - 1.5)*.22)
    if not dr and b < 75:
        for j, s in enumerate((4, 6, 8, 10, 12)): put('keys', t0 + swing(s), epiano(ch[[1, 2, 3, 2, 1][j]] + 12, BEAT*1.6, .6), .06, [-.4, .3, -.2, .4, 0][j])
    if bs:
        for s, m, d in ([(0, root, 1.4), (6, root, .5), (8, root + 7 if root < 36 else root, 1), (14, root + 12, .45)] if dr else [(0, root, 3.2)]): put('bass', t0 + swing(s), bass(m, d*BEAT), .23)
    if dr:
        for s in ((0, 7, 10) if k % 2 else (0, 10)): put('drum', t0 + swing(s), kick(), .5)
        for s in (4, 12): put('drum', t0 + swing(s) + .008, rim(), .3 if dr == 2 else .2)
        for s in range(0, 16, 2 if dr == 2 else 4): put('drum', t0 + swing(s), hat(), (.085 if s % 4 else .05)*rng.uniform(.7, 1), .25)
        if k % 8 == 7: put('drum', t0 + swing(14), rim(), .14); put('drum', t0 + swing(15), rim(), .18)
    if ph:
        for bt, m, d in ph:
            if int(bt//4) == k % 4: put('lead', t0 + swing(int((bt % 4)*4)) + rng.uniform(0, .01), bell(m, d*BEAT + .5, rng.uniform(.8, 1)), .115, .12)
def conv(x, ir): n = 1 << int(np.ceil(np.log2(len(x) + len(ir)))); return np.fft.irfft(np.fft.rfft(x, n)*np.fft.rfft(ir, n), n)[:len(x)]
def lowpass(x, fc): f = np.fft.rfftfreq(len(x), 1/SR); return np.fft.irfft(np.fft.rfft(x, axis=0)/np.sqrt(1 + (f/fc)**6)[:, None], len(x), axis=0)
tr = tm(1.9); send = bus['keys']*.35 + bus['lead']*.6 + bus['drum']*.1
wet = np.stack([conv(send[:, c], rng.standard_normal(len(tr))*np.exp(-tr*3.6)*(1 - np.exp(-tr*60))) for c in (0, 1)], 1)*.028
d8 = int(.75*BEAT*SR); echo = np.zeros_like(bus['lead'])
for i, g in ((1, .28), (2, .13)): echo[i*d8:] += bus['lead'][:-i*d8, ::-1]*g
mix = lowpass(bus['keys'], 3200) + lowpass(bus['bass'], 900) + lowpass(bus['drum'], 8500) + lowpass(bus['lead'] + echo, 5000) + lowpass(wet, 4500)
mix = mix[:N]; mix /= np.abs(mix).max(); mix = np.tanh(1.5*mix)/np.tanh(1.5)*.8
g = np.ones(N); a = int(.6*SR); z = int(4*SR); g[:a] = np.linspace(0, 1, a); g[-z:] = np.cos(np.linspace(0, np.pi/2, z))**1.2
raw, out = f'{V}/music/_raw.wav', f'{V}/music/cafe-lofi.wav'; os.makedirs(f'{V}/music', exist_ok=True)
with wave.open(raw, 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix*g[:, None]*32767).astype('<i2').tobytes())
ff = ['ffmpeg', '-nostdin', '-hide_banner', '-y', '-i', raw]; T = 'loudnorm=I=-17:TP=-1.5:LRA=11'
m = subprocess.run(ff + ['-af', T + ':print_format=json', '-f', 'null', '-'], capture_output=True, text=True).stderr; m = json.loads(m[m.rindex('{'):m.rindex('}') + 1])
subprocess.run(ff[:2] + ['-v', 'error'] + ff[2:] + ['-af', T + f":linear=true:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}", '-ar', str(SR), out], check=True)
os.remove(raw); print('wrote', os.path.abspath(out), f'{TOTAL} s')
