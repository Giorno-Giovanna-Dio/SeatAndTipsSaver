#!/usr/bin/env python3
"""Build the concept video from the presentation website (present/) plus a few full-screen scenes.
  python3 final/video/render/build_video.py [--only id,id] [--join]
Sound is music only (no voice-over): music/cafe-lofi.wav, made by music.py. Scene times come from timeline.json.
Each part is rendered 8 frames longer than its slot, and those 8 frames are the crossfade into the next part,
so every part still starts exactly where its voice line expects it."""
import json, os, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
HERE = os.path.dirname(os.path.abspath(__file__)); V = os.path.dirname(HERE); PARTS = f'{V}/out/parts'; os.makedirs(PARTS, exist_ok=True)
X = 8 / 30
# voice line -> presentation slide id, or a scene page
SRC = {'01-hook': 'hook', '02-problem': 'problem', '03-meet': 'title', '04-device': 'hardware', '05-detect': 'detection',
       '06-timers': 'timers-film', '06b-system': 'architecture', '07-customer': 'customer-film', '08-staff': 'staff', '09-tips': 'tips-film',
       '10-nfc': '10-nfc.html', '11-app': 'app', '12-reliable': 'reliability', '13-results': 'results-film', '13b-proof': 'receipts',
       '14-vision': 'status', '15-team': '15-team.html', '16-cta': '16-cta.html'}
TL = json.load(open(f'{V}/timeline.json')); S = TL['scenes']
def render(k):
    s = S[k]; d = s['end'] - s['start'] + (X if k < len(S) - 1 else 0)
    r = subprocess.run(['node', f'{HERE}/present.js', 'clip', f'{PARTS}/{s["id"]}.mp4', SRC[s['id']], '0', f'{d:.4f}'], capture_output=True, text=True)
    print(s['id'], r.returncode, r.stdout.strip().replace('\n', ' | '), r.stderr[-400:], flush=True)
    return r.returncode == 0 and 'PROBLEMS' not in r.stdout
only = sys.argv[sys.argv.index('--only') + 1].split(',') if '--only' in sys.argv else None
if '--join' not in sys.argv or only:
    with ThreadPoolExecutor(3) as ex:
        ok = list(ex.map(render, [k for k, s in enumerate(S) if not only or s['id'] in only]))
    if not all(ok): sys.exit('some parts had problems')
inp, fc, prev = [], [], '[0:v]'
for k, s in enumerate(S):
    inp += ['-i', f'{PARTS}/{s["id"]}.mp4']
    if k: fc.append(f'{prev}[{k}:v]xfade=transition=fade:duration={X:.5f}:offset={s["start"]:.5f}[x{k}]'); prev = f'[x{k}]'
fc.append(f'{prev}fade=t=in:d=0.4,fade=t=out:st={TL["total"] - 0.8}:d=0.8,format=yuv420p[v]')
out = f'{V}/SeatSaver-concept-video.mp4'
subprocess.run(['ffmpeg', '-v', 'error', '-y', *inp, '-i', f'{V}/music/cafe-lofi.wav', '-filter_complex', ';'.join(fc), '-map', '[v]', '-map', f'{len(S)}:a',
                '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-r', '30', '-t', str(TL['total']), '-ar', '48000', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', out], check=True)
# subtitles: the old voice-over script, kept as optional on-screen explanations
import re
def tc(x): return f'{int(x//3600):02}:{int(x%3600//60):02}:{int(x%60):02},{int(x%1*1000):03}'
text = dict(l.split('|', 1) for l in open(f'{V}/vo/lines.txt').read().strip().split('\n')); n = 0; srt = []
for s in S:
    parts = re.split(r'(?<=[.?!])\s+', text[s['id']]); total = sum(map(len, parts)); t = s['vo_start']
    for p in parts: d = s['vo_len'] * len(p) / total; n += 1; srt.append(f'{n}\n{tc(t)} --> {tc(t + d - 0.04)}\n{p}\n'); t += d
open(f'{V}/SeatSaver-concept-video.srt', 'w').write('\n'.join(srt))
print('wrote', out)
