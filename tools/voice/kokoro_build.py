# Kokoro TTS voice packs. One pack (Opus .ogg) per street category and 8 packs for the dialogue lines, with an index.
# usage: python3 -I kokoro_build.py <model_dir> <out_dir> <shard> <nshards>   (shard -1 = merge the shards' indexes)
import json, os, sys, hashlib, subprocess, re, io
HERE = os.path.dirname(os.path.abspath(__file__))
MD, OUT, SH, NS = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]); os.makedirs(OUT, exist_ok=True)
MALE = ['am_michael', 'am_adam', 'am_eric', 'am_liam', 'am_onyx', 'am_puck', 'am_echo', 'am_fenrir']
FEM = ['af_heart', 'af_bella', 'af_sarah', 'af_nicole', 'af_jessica', 'af_river', 'af_kore', 'af_nova']
COP = ['am_onyx', 'am_fenrir', 'am_michael']
FEMALE_NAMES = set('nair chen pike dispatch resident clerk woman nurse receptionist mary sarah anna lisa maria emma olivia sofia grace chloe ava mia ella amy kate rose priya ming'.split())
def h(s): return int(hashlib.md5(s.encode()).hexdigest(), 16)
def norm(t): return re.sub(r'\s+', ' ', t.lower()).strip()
# ---- jobs: (pack, key, text, voice, gender-tag)
jobs = []
street = json.load(open(HERE + '/lines.json'))
for cat, lines in street.items():
    for i, t in enumerate(lines):
        vs = [('c', v) for v in COP] if cat == 'police' else [('m', MALE[h(t + 'm') % len(MALE)]), ('f', FEM[h(t + 'f') % len(FEM)])]
        for g, v in vs: jobs.append(('pack_' + cat, f'{cat}|{i}|{g}{v}', t, v, g))
dia = json.load(open(HERE + '/dialogue.json'))
for o in dia:
    t = o['t']; who = (o['who'] or [''])[0]; kinds = o['kind']
    if kinds == ["player"] and not re.match(r"^[\"“]", t): continue  # menu actions, not speech
    t2 = t.strip('"“”')
    pk = 'dlg_' + str(h(norm(t2)) % 8)
    if 'PLAYER' in (o['who'] or []) and kinds in (['player'], ['dlg', 'player']): jobs.append((pk, norm(t2) + '|p', t2, 'am_liam', 'p')); continue
    w = who.lower().split(' ')[0] if who else ''
    if w in ('dispatch',): jobs.append((pk, norm(t2) + '|x', t2, 'af_sarah', 'x')); continue
    if w in ('whitfield', 'haynes', 'bishop', 'manager', 'sgt.', 'desk', 'officer'): jobs.append((pk, norm(t2) + '|x', t2, MALE[h(w) % len(MALE)], 'x')); continue
    if w and w in FEMALE_NAMES: jobs.append((pk, norm(t2) + '|x', t2, FEM[h(w) % len(FEM)], 'x')); continue
    if w and w not in ('talk', 'talk_reg', 'talk_open', 'talk_small', 'talk_news', 'panic_lines', 'locked_lines', 'annex_talk', 'resident', 'driver', 'man', 'shopper', 'pedestrian', 'vehicle', 'voice', ''): jobs.append((pk, norm(t2) + '|x', t2, MALE[h(w) % len(MALE)], 'x')); continue
    jobs.append((pk, norm(t2) + '|m', t2, MALE[h(t2) % len(MALE)], 'm')); jobs.append((pk, norm(t2) + '|f', t2, FEM[h(t2) % len(FEM)], 'f'))
packs = sorted(set(j[0] for j in jobs))
if SH >= 0:
    import numpy as np, soundfile as sf
    from kokoro_onnx import Kokoro
    K = Kokoro(MD + '/kokoro-v1.0.onnx', MD + '/voices-v1.0.bin'); SR = 48000
    mine = [p for i, p in enumerate(packs) if i % NS == SH]; index = {}
    for pk in mine:
        pcm = []; pos = 0
        for (p, key, t, v, g) in jobs:
            if p != pk: continue
            spd = 1.12 if pk.startswith('pack_') and any(c in t for c in '!') else 1.03
            a, sr = K.create(t, voice=v, speed=spd, lang='en-us')
            a = np.interp(np.arange(0, len(a) * SR / sr) * sr / SR, np.arange(len(a)), a).astype(np.float32)  # → 48 kHz
            a = a / max(1e-3, np.abs(a).max()) * .9
            index[key] = {'p': pk, 'o': round(pos / SR, 4), 'd': round(len(a) / SR, 4), 't': t, 'g': g}
            pcm.append(a); gap = np.zeros(int(.3 * SR), np.float32); pcm.append(gap); pos += len(a) + len(gap)
        buf = io.BytesIO(); sf.write(buf, np.concatenate(pcm), SR, format='WAV', subtype='PCM_16')
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', '-', '-ac', '1', '-c:a', 'libopus', '-b:a', '32k', f'{OUT}/{pk}.ogg'], input=buf.getvalue(), check=True)
        print('pack', pk, sum(1 for j in jobs if j[0] == pk), 'clips', flush=True)
    json.dump(index, open(f'{OUT}/index_{SH}.json', 'w'))
else:
    idx = {}
    for f in os.listdir(OUT):
        if f.startswith('index_'): idx.update(json.load(open(OUT + '/' + f)))
    street_out = {}; dlg_out = {}
    for key, e in idx.items():
        if e['p'].startswith('pack_'): cat, i, gv = key.split('|'); street_out.setdefault(cat, []).append({'f': key, 't': e['t'], 'g': gv[0], 'p': e['p'], 'o': e['o'], 'd': e['d']})
        else: k, g = key.rsplit('|', 1); dlg_out.setdefault(k, {})[g] = [e['p'], e['o'], e['d']]
    json.dump(street_out, open(OUT + '/voices.json', 'w')); json.dump(dlg_out, open(OUT + '/dialogue.json', 'w'))
    print('street cats', len(street_out), 'dialogue lines', len(dlg_out), 'packs', len(packs))
print('jobs', len(jobs), 'packs', len(packs))
