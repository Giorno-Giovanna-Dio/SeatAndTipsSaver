#!/usr/bin/env python3
"""Lay every VO line at its scene start (+lead) on one timeline, add the ducked music bed,
and write vo/full-vo-with-music.wav plus timeline.json (scene start/end times for the edit).
Scene length rule: VO + 1.2 s, rounded up to 0.5 s (S01 +1.5 s, S06 fixed 16 s, S16 +3 s end hold)."""
import json, math, os, re, subprocess
here = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
FF, FP = '/opt/homebrew/bin/ffmpeg', '/opt/homebrew/bin/ffprobe'
ids = [l.split('|')[0] for l in open(f'{here}/vo/lines.txt').read().strip().split('\n')]
dur = lambda f: float(subprocess.check_output([FP, '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]))
t, scenes = 0.0, []
for i in ids:
    v = dur(f'{here}/vo/{i}.wav')
    d = 16.0 if i == '06-timers' else math.ceil((v + (1.5 if i == '01-hook' else 3.0 if i == '16-cta' else 1.2)) * 2) / 2
    lead = 0.5 if i == '06-timers' else 0.4
    scenes.append({'id': i, 'start': round(t, 2), 'end': round(t + d, 2), 'vo_start': round(t + lead, 2), 'vo_len': round(v, 2)})
    t += d
json.dump({'fps': 30, 'size': [1920, 1080], 'total': t, 'scenes': scenes}, open(f'{here}/timeline.json', 'w'), indent=1)
inputs, parts = [], []
for k, s in enumerate(scenes):
    inputs += ['-i', f'{here}/vo/{s["id"]}.wav']
    parts.append(f'[{k}:a]adelay={int(s["vo_start"]*1000)}:all=1[v{k}]')
n = len(scenes)
inputs += ['-i', f'{here}/music/ambient-bed.wav']
fc = ';'.join(parts) + ';' + ''.join(f'[v{k}]' for k in range(n)) + \
     f'amix=inputs={n}:normalize=0,apad,atrim=0:{t},aformat=channel_layouts=stereo,asplit=2[vo][key];' + \
     f'[{n}:a]atrim=0:{t},volume=0.55,afade=t=out:st={t-3}:d=3[mu];[mu][key]sidechaincompress=threshold=0.03:ratio=6:attack=20:release=400[duck];' + \
     '[vo][duck]amix=inputs=2:normalize=0,alimiter=limit=0.9[a]'
out = f'{here}/vo/full-vo-with-music.wav'
subprocess.run([FF, '-nostdin', '-v', 'error', '-y', *inputs, '-filter_complex', fc, '-map', '[a]', '-ar', '48000', out], check=True)
print(f'total {t:.1f} s ({int(t//60)}:{t%60:04.1f}); wrote timeline.json and {os.path.relpath(out, here)}')
