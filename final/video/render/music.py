#!/usr/bin/env python3
"""Generate an original, license-free ambient music bed with ffmpeg synthesis (no samples, no downloads).
Warm pad (Dmaj7 - Bm7 - Gmaj7 - A6sus, 4 s each) + soft plucked arpeggio + echo 'room'.
Usage: python3 render/music.py [seconds] [out.wav]   default 215 s -> music/ambient-bed.wav
"""
import subprocess, sys, os
dur = float(sys.argv[1]) if len(sys.argv) > 1 else 215
out = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(__file__), '..', 'music', 'ambient-bed.wav')
chords = [[146.83, 185.00, 220.00, 277.18],   # Dmaj7
          [123.47, 146.83, 185.00, 220.00],   # Bm7
          [98.00, 123.47, 146.83, 185.00],    # Gmaj7
          [110.00, 146.83, 164.81, 185.00]]   # A6sus
C = 'floor(mod(t,16)/4)'
def pick(i):
    a, b, c, d = (ch[i] for ch in chords)
    return f'if(eq({C},0),{a},if(eq({C},1),{b},if(eq({C},2),{c},{d})))'
env = 'pow(sin(PI*mod(t,4)/4),0.7)'
pad = '+'.join(f'0.07*(sin(2*PI*{pick(i)}*t)+0.6*sin(2*PI*{pick(i)}*1.004*t))' for i in range(4))
# arpeggio: 8 plucks per chord, chord tones one octave up, up-down pattern
n = 'floor(mod(t,4)*2)'
idx = f'if(lt(mod({n},8),4),mod({n},4),3-mod({n},4))'
note = '+'.join(f'eq({idx},{i})*{pick(i)}' for i in range(4))
u = 'mod(t,0.5)'
pluck = f'0.05*sin(2*PI*2*({note})*t)*exp(-5*{u})*(1-exp(-300*{u}))'
expr = f'({pad})*{env}+{pluck}'
af = ('lowpass=f=2200,aecho=0.8:0.6:350|620:0.30|0.20,'
      'highpass=f=60,volume=0.9,'
      f'afade=t=in:st=0:d=3,afade=t=out:st={dur-5}:d=5,loudnorm=I=-24:TP=-3:LRA=11')
subprocess.run(['/opt/homebrew/bin/ffmpeg', '-nostdin', '-v', 'error', '-y', '-f', 'lavfi',
                '-i', f"aevalsrc='{expr}':s=48000:d={dur}", '-af', af, '-ac', '2', '-ar', '48000', out], check=True)
print('wrote', os.path.abspath(out))
