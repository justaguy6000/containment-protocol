# Pulls every fixed line of spoken dialogue out of the game code into tools/voice/dialogue.json.
# Sources: the text argument of say()/dlg() calls, the option labels in dlg() calls (the player's lines),
# and the talk tables (TALK, TALK_REG, TALK_OPEN/SMALL/NEWS, PANIC_LINES, LOCKED_LINES …).
# Template strings with ${…} are skipped (the game falls back to the browser's voice for those).
import re, json, os, glob, sys
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
def strings(src):
    """yield (start, end, text) for every JS string literal"""
    i, n = 0, len(src)
    while i < n:
        c = src[i]
        if c == '/' and i + 1 < n and src[i+1] == '/': i = src.find('\n', i); i = n if i < 0 else i; continue
        if c == '/' and i + 1 < n and src[i+1] == '*': j = src.find('*/', i + 2); i = n if j < 0 else j + 2; continue
        if c in '\'"`':
            j = i + 1; buf = []
            while j < n and src[j] != c:
                if src[j] == '\\' and j + 1 < n: buf.append(src[j+1]); j += 2; continue
                if c == '`' and src[j] == '$' and j + 1 < n and src[j+1] == '{':
                    d = 1; j += 2
                    while j < n and d: d += (src[j] == '{') - (src[j] == '}'); j += 1
                    buf.append('\x00'); continue
                buf.append(src[j]); j += 1
            yield i, j + 1, ''.join(buf); i = j + 1; continue
        i += 1
def args_span(src, k):
    """end index of the call starting at src[k] == '('"""
    d = 0; j = k
    for s, e, _ in []: pass
    while j < len(src):
        ch = src[j]
        if ch in '\'"`':
            for s, e, _ in strings(src[j:j+4000]): j += e; break
            continue
        if ch in '([{': d += 1
        elif ch in ')]}':
            d -= 1
            if d == 0: return j
        j += 1
    return j
def spoken(t):
    t = t.strip()
    if '\x00' in t or len(t) < 2 or len(t) > 260 or not re.search(r'[A-Za-z]{2}', t): return None
    if re.search(r'[<>{}#=;]|^\w+$|\.(js|png|glb|ogg|jpg)\b|^[a-z_]+:', t) and not re.search(r'[.!?…]$', t): return None
    if re.fullmatch(r'[a-z0-9_\-\.]+', t): return None
    if not re.search(r'[.!?…,\'"]|\s', t): return None
    return t
lines = {}
def add(t, who, kind):
    t = spoken(t)
    if not t: return
    k = re.sub(r'\s+', ' ', t.lower()).strip(); e = lines.setdefault(k, {'t': t, 'who': set(), 'kind': set()}); e['who'].add(who or ''); e['kind'].add(kind)
TABLES = r'\b(TALK|TALK_REG|TALK_OPEN|TALK_SMALL|TALK_NEWS|PANIC_LINES|LOCKED_LINES|[A-Z_]*LINES|[A-Z_]*TALK[A-Z_]*)\s*=\s*'
for f in sorted(glob.glob(ROOT + '/js/*.js')):
    src = open(f).read()
    # say(who, text…) / dlg(name, text, opts)
    for m in re.finditer(r'\b(say|dlg)\(', src):
        a = m.end() - 1; b = args_span(src, a); seg = src[a+1:b]
        lits = list(strings(seg))
        who = lits[0][2] if lits and seg[:lits[0][0]].strip() == '' else ''
        if m.group(1) == 'say':
            for s, e, t in lits[1 if who else 0:]: add(t, who, 'say')
        else:
            # first literal = name, second = what they say; literals inside the options array = the player's lines
            opt0 = seg.find('[')
            for s, e, t in lits[1 if who else 0:]: add(t, who if (opt0 < 0 or s < opt0) else 'PLAYER', 'dlg' if (opt0 < 0 or s < opt0) else 'player')
    for m in re.finditer(TABLES, src):
        a = m.end()
        if a >= len(src) or src[a] not in '[{': continue
        b = args_span(src, a)
        for s, e, t in strings(src[a:b+1]): add(t, m.group(1), 'table')
out = [{'t': v['t'], 'who': sorted(x for x in v['who'] if x)[:3], 'kind': sorted(v['kind'])} for v in lines.values()]
json.dump(out, open(ROOT + '/tools/voice/dialogue.json', 'w'), indent=0)
print(len(out), 'lines;', sum(len(o['t']) for o in out), 'chars')
