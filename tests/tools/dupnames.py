# Top-level const/let/class/function names declared in more than one script (they collide in the shared global scope).
import re, sys, glob, collections
seen = collections.defaultdict(list)
for f in sorted(glob.glob('js/*.js')):
    for i, line in enumerate(open(f, encoding='utf-8'), 1):
        m = re.match(r'(?:const|let|class|function|async function)\s+([A-Za-z_$][\w$]*)', line)
        if m: seen[m.group(1)].append(f'{f}:{i}')
        for n in re.findall(r'^(?:const|let)\s+(.*?)(?:;|$)', line):
            for d in re.findall(r'(?:^|,)\s*([A-Za-z_$][\w$]*)\s*=', n):
                if d != (m.group(1) if m else None): seen[d].append(f'{f}:{i}')
ALLOW = {'talkLines', 'posterTex'}  # deliberate overrides (talk.js replaces life.js's talkLines; annex.js's posterTex)
bad = {k: v for k, v in seen.items() if k not in ALLOW and len({x.split(':')[0] for x in v}) > 1}
for k, v in sorted(bad.items()): print('DUP', k, ' '.join(v))
sys.exit(1 if bad else 0)
