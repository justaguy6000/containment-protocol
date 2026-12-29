# Builds the street voice bank: Piper TTS (libritts_r) clips per line, then one Opus pack per category.
# usage: python3 -I build.py <piper_dir_with_piper_and_onnx> <work_dir>
# Reuses a clip from assets_src/voice when its text hasn't changed.
import json, subprocess, random, sys, os
PD, T = sys.argv[1], sys.argv[2]; os.makedirs(T, exist_ok=True)
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SRC, OUT = ROOT + '/assets_src/voice', ROOT + '/assets/voice'
LINES = json.load(open(os.path.dirname(os.path.abspath(__file__)) + '/lines.json'))
MALE = [435, 615, 135, 870, 375, 660]; FEM = [75, 255, 555, 420, 195, 765]; COP = [90, 105, 240]
old = json.load(open(SRC + '/voices.json')) if os.path.exists(SRC + '/voices.json') else {}
have = {(c, v['t'], v['g'], v['f'].rsplit('_', 1)[1]): v['f'] for c, l in old.items() for v in l}
random.seed(7); man = {}; SR = 48000; GAP = int(.3 * SR)
def tts(text, sp, name):
    wav = T + '/tmp.wav'
    subprocess.run([PD + '/piper/piper', '--model', PD + '/en_US-libritts_r-medium.onnx', '--speaker', str(sp), '--output_file', wav], input=text.encode(), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True)
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', wav, '-ac', '1', '-c:a', 'libopus', '-b:a', '24k', f'{SRC}/{name}.ogg'], check=True)
made = reused = 0
for cat, lines in LINES.items():
    man[cat] = []
    for i, t in enumerate(lines):
        voices = [('c', s) for s in COP] if cat == 'police' else [('m', random.choice(MALE)), ('f', random.choice(FEM))]
        for g, sp in voices:
            prev = [f for (c, tt, gg, _), f in have.items() if c == cat and tt == t and gg == g]
            if prev and os.path.exists(f'{SRC}/{prev[0]}.ogg'): name = prev[0]; reused += 1
            else: name = f'{cat}_{i}_{g}{sp}'; n = 0
            if not prev or not os.path.exists(f'{SRC}/{name}.ogg'):
                while os.path.exists(f'{SRC}/{name}.ogg'): n += 1; name = f'{cat}_{i}v{n}_{g}{sp}'
                tts(t, sp, name); made += 1
            man[cat].append({'f': name, 't': t, 'g': g})
# drop clips no longer used
used = {v['f'] for l in man.values() for v in l}
for f in os.listdir(SRC):
    if f.endswith('.ogg') and f[:-4] not in used: os.remove(f'{SRC}/{f}')
json.dump(man, open(SRC + '/voices.json', 'w'), indent=0)
# packs
for f in os.listdir(OUT):
    if f.startswith('pack_'): os.remove(f'{OUT}/{f}')
for cat, lst in man.items():
    pcm = b''
    for v in lst:
        raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', f"{SRC}/{v['f']}.ogg", '-ac', '1', '-ar', str(SR), '-f', 's16le', '-'], capture_output=True, check=True).stdout
        v['o'] = round(len(pcm) / 2 / SR, 4); v['d'] = round(len(raw) / 2 / SR, 4); v['p'] = 'pack_' + cat; pcm += raw + b'\0\0' * GAP
    open(T + '/p.raw', 'wb').write(pcm)
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', T + '/p.raw', '-c:a', 'libopus', '-b:a', '24k', f'{OUT}/pack_{cat}.ogg'], check=True)
json.dump(man, open(OUT + '/voices.json', 'w'), indent=0)
print('made', made, 'reused', reused, 'cats', len(man), 'clips', sum(len(l) for l in man.values()))
