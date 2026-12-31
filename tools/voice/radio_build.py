# The Helix FM announcer: every line in radio.json, one deep voice, with a broadcast sound, in a single Opus file + index.
# usage: python3 -I radio_build.py <model_dir> <out_dir>
import json, os, sys, io, subprocess
import numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
HERE = os.path.dirname(os.path.abspath(__file__)); MD, OUT = sys.argv[1], sys.argv[2]; os.makedirs(OUT, exist_ok=True)
K = Kokoro(MD + '/kokoro-v1.0.onnx', MD + '/voices-v1.0.bin'); SR = 48000
# mostly Onyx (the deepest American voice) with some Fenrir for bite
voice = K.get_voice_style('am_onyx') * .8 + K.get_voice_style('am_fenrir') * .2
def ff(a, chain):
    p = subprocess.run(['ffmpeg', '-loglevel', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-af', chain, '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-'], input=a.astype(np.float32).tobytes(), stdout=subprocess.PIPE, check=True)
    return np.frombuffer(p.stdout, np.float32)
# a little lower than life (same speed), close-mic warmth, presence, and the heavy compression of FM radio
CH = 'asetrate=%d,aresample=%d,atempo=%.4f,highpass=f=65,bass=g=5:f=130:w=0.7,equalizer=f=350:t=q:w=1:g=-2,equalizer=f=3200:t=q:w=1:g=3,acompressor=threshold=-22dB:ratio=5:attack=4:release=90:makeup=8dB,alimiter=limit=0.9' % (int(SR * .93), SR, 1 / .93)
idx = {}; pcm = []; pos = 0
for cat, lines in json.load(open(HERE + '/radio.json')).items():
    for t in lines:
        a, sr = K.create(t, voice=voice, speed=.98, lang='en-us')
        a = np.interp(np.arange(0, len(a) * SR / sr) * sr / SR, np.arange(len(a)), a).astype(np.float32); a = ff(a / max(1e-3, np.abs(a).max()) * .8, CH); a = a / max(1e-3, np.abs(a).max()) * .9
        idx.setdefault(cat, []).append({'t': t, 'o': round(pos / SR, 4), 'd': round(len(a) / SR, 4)}); gap = np.zeros(int(.3 * SR), np.float32); pcm += [a, gap]; pos += len(a) + len(gap)
buf = io.BytesIO(); sf.write(buf, np.concatenate(pcm), SR, format='WAV', subtype='PCM_16')
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', '-', '-ac', '1', '-c:a', 'libopus', '-b:a', '40k', OUT + '/radio.ogg'], input=buf.getvalue(), check=True)
json.dump(idx, open(OUT + '/radio.json', 'w')); print('lines', sum(map(len, idx.values())), 'seconds', round(pos / SR))
