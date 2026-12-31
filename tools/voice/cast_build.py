# Voices for the Aftermath cast: every line in js/cast.js, one voice per person, in a single Opus file + an index by text.
# usage: python3 -I cast_build.py <model_dir> <out_dir>
import json, os, sys, io, re, subprocess, hashlib
import numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
HERE = os.path.dirname(os.path.abspath(__file__)); MD, OUT = sys.argv[1], sys.argv[2]; os.makedirs(OUT, exist_ok=True)
src = open(HERE + '/../../js/cast.js').read(); cast = json.loads(src[src.index('const AFT_CAST = ') + 17:].strip().rstrip(';'))
MALE = ['am_michael', 'am_adam', 'am_eric', 'am_liam', 'am_onyx', 'am_puck', 'am_echo', 'am_fenrir'] # as in kokoro_build.py: Okafor keeps the voice he already has
same = MALE[int(hashlib.md5(b'sgt.').hexdigest(), 16) % len(MALE)]
key = lambda t: re.sub(r'\s+', ' ', re.sub(r'[“”"]', '', t.lower())).strip() # speechKey() in speech.js
K = Kokoro(MD + '/kokoro-v1.0.onnx', MD + '/voices-v1.0.bin'); SR = 48000; have = set(K.get_voices()); idx = {}; pcm = []; pos = 0
for who, c in cast.items():
    v = same if c['voice'] == 'same' else c['voice']
    if v not in have: sys.exit('no such voice: ' + v)
    lines = [(t, 1.0) for k in ('pre', 'out', 'bitten', 'vial') for t in c[k]] + [(q[1], 1.0) for q in c['q']] + [(t, 1.18) for t in c.get('shoot', [])]
    for t, sp in lines:
        a, sr = K.create(t, voice=v, speed=sp, lang='en-gb' if v[0] == 'b' else 'en-us')
        a = np.interp(np.arange(0, len(a) * SR / sr) * sr / SR, np.arange(len(a)), a).astype(np.float32); a = a / max(1e-3, np.abs(a).max()) * .9
        if key(t) in idx: sys.exit('said twice: ' + t)
        idx[key(t)] = [round(pos / SR, 4), round(len(a) / SR, 4)]; gap = np.zeros(int(.25 * SR), np.float32); pcm += [a, gap]; pos += len(a) + len(gap)
buf = io.BytesIO(); sf.write(buf, np.concatenate(pcm), SR, format='WAV', subtype='PCM_16')
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', '-', '-ac', '1', '-c:a', 'libopus', '-b:a', '32k', OUT + '/cast.ogg'], input=buf.getvalue(), check=True)
json.dump(idx, open(OUT + '/cast.json', 'w')); print('people', len(cast), 'lines', len(idx), 'seconds', round(pos / SR), 'okafor', same)
