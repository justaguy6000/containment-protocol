# Cuts the forearms and hands out of the scanned character rp_nathan (Renderpeople, CC-BY 4.0) into assets/models/fp_arms.glb:
# two meshes (L, R) in the game's hand frame (metres; wrist at the origin, -z along the fingers, +y out of the back of the hand),
# 17 joints each (hand, forearm, 5 x 3 finger bones), a cropped skin texture and a skin normal map made from it.
#   python3 tests/tools/armcut.py
import json, struct, re, io, math, os, random, sys
from PIL import Image, ImageFilter, ImageChops
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); SRC = ROOT + '/assets/people/rp_nathan.glb'; OUT = ROOT + '/assets/models/fp_arms.glb'
b = open(SRC, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); B = b[28 + n:]
FM = {5121: 'B', 5123: 'H', 5125: 'I', 5126: 'f'}; NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
def acc(i):
    a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; o = v.get('byteOffset', 0) + a.get('byteOffset', 0); k = NC[a['type']]; f = '<%d%s' % (k, FM[a['componentType']]); st = v.get('byteStride') or struct.calcsize(f)
    return [struct.unpack_from(f, B, o + q * st) for q in range(a['count'])]
sub = lambda a, c: [a[i] - c[i] for i in range(3)]; dot = lambda a, c: sum(a[i] * c[i] for i in range(3)); cross = lambda a, c: [a[1] * c[2] - a[2] * c[1], a[2] * c[0] - a[0] * c[2], a[0] * c[1] - a[1] * c[0]]
def norm(a): l = math.sqrt(dot(a, a)) or 1; return [x / l for x in a]
p = j['meshes'][0]['primitives'][0]; A = p['attributes']; POS, NOR, UV, JO, WE = (acc(A[k]) for k in ('POSITION', 'NORMAL', 'TEXCOORD_0', 'JOINTS_0', 'WEIGHTS_0')); IX = [x[0] for x in acc(p['indices'])]
sk = j['skins'][0]; names = [re.sub(r'^rp_nathan_animated_003_walking_', '', j['nodes'][q]['name']) for q in sk['joints']]; names = [re.sub(r'_\d+$', '', x) for x in names]; IBM = acc(sk['inverseBindMatrices'])
def inv_origin(m):  # joint position in bind space from its inverse bind matrix (column major, possibly scaled)
    R = [[m[c * 4 + r] for c in range(3)] for r in range(3)]; t = [-m[12], -m[13], -m[14]]; d = dot(R[0], cross(R[1], R[2])); c0, c1, c2 = cross(R[1], R[2]), cross(R[2], R[0]), cross(R[0], R[1])
    return [(c0[i] * t[0] + c1[i] * t[1] + c2[i] * t[2]) / d for i in range(3)]
JP = {names[i]: inv_origin(IBM[i]) for i in range(len(names))}
H = abs(JP['head'][1] - JP['foot_l'][1]), abs(JP['head'][2] - JP['foot_l'][2]); S = 1.57 / max(H)
print('scale', S, 'heights', H)
im = j['images'][0]; v = j['bufferViews'][im['bufferView']]; TEX = Image.open(io.BytesIO(B[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']])).convert('RGB'); TW = TEX.size[0]
FN = ['thumb', 'index', 'middle', 'ring', 'pinky']; out = []
for s in 'lr':
    W, M, I, K, E = (JP[x + '_' + s] for x in ('hand', 'middle_01', 'index_01', 'pinky_01', 'lowerarm'))
    f = norm(sub([(M[i] + JP['ring_01_' + s][i]) / 2 for i in range(3)], W)); ac = sub(I, K); up = cross(ac, f) if s == 'l' else cross(f, ac)
    # thumb on +x for the left hand, -x for the right; x = forward x up
    up = norm(up); x = norm(cross(f, up)); up = cross(x, f)
    if (dot(ac, x) > 0) != (s == 'l'): print('frame flipped', s); up = [-q for q in up]; x = [-q for q in x]
    T = lambda q: [dot(q, x), dot(q, up), -dot(q, f)]; P = lambda q: [c * S for c in T(sub(q, W))]
    bones = ['hand', 'lowerarm'] + ['%s_0%d' % (a, k) for a in FN for k in (1, 2, 3)]; rest = [P(JP[x_ + '_' + s]) for x_ in bones]; tips = [P(JP['%s_end_%s' % (a, s)]) for a in FN]
    mp = {}
    for i, nm in enumerate(names):
        if not nm.endswith('_' + s): continue
        q = nm[:-2]
        if q in bones: mp[i] = bones.index(q)
        elif q.endswith('_end') and q[:-4] in FN: mp[i] = bones.index(q[:-4] + '_03')
        elif q in ('lowerarm_twist', 'upperarm', 'upperarm_twist'): mp[i] = 1
    core = {i for i in mp if names[i][:-2] not in ('upperarm', 'upperarm_twist')}
    ok = [sum(w for q, w in zip(JO[i], WE[i]) if q in core) > .45 for i in range(len(POS))]
    tri = [IX[i:i + 3] for i in range(0, len(IX), 3)]; tri = [t for t in tri if all(ok[q] for q in t)]; ids = sorted({q for t in tri for q in t}); re_ = {q: i for i, q in enumerate(ids)}
    vj, vw = [], []
    for i in ids:
        acw = {}
        for q, w in zip(JO[i], WE[i]):
            if q in mp and w > 0: acw[mp[q]] = acw.get(mp[q], 0) + w
        l = sorted(acw.items(), key=lambda e: -e[1])[:4]; t = sum(w for _, w in l) or 1; l += [(0, 0)] * (4 - len(l)); vj.append([e[0] for e in l]); vw.append([e[1] / t for e in l])
    d = dict(side=s, pos=[P(POS[i]) for i in ids], nor=[T(NOR[i]) for i in ids], uv=[UV[i] for i in ids], j=vj, w=vw, ix=[re_[q] for t in tri for q in t], rest=rest, tips=tips)
    u0, u1, v0, v1 = min(q[0] for q in d['uv']), max(q[0] for q in d['uv']), min(q[1] for q in d['uv']), max(q[1] for q in d['uv']); d['bb'] = [u0, v0, u1, v1]
    print(s, 'verts', len(ids), 'tris', len(tri), 'uv px', [round(q * TW) for q in d['bb']], 'zmax', round(max(q[2] for q in d['pos']), 3), 'elbow', [round(q, 3) for q in rest[1]]); print('  joints', {k: [round(c, 3) for c in r] for k, r in zip(bones, rest)}); print('  tips', [[round(c, 3) for c in t] for t in tips]); out.append(d)
for d in out:  # finger tips: the furthest skin of each last finger bone
    for k in range(5):
        c = d['rest'][4 + k * 3]; best = max((q for q, J, w in zip(d['pos'], d['j'], d['w']) if J[0] == 4 + k * 3 and w[0] > .5), key=lambda q: dot(sub(q, c), sub(c, d['rest'][3 + k * 3]))); a = norm(sub(c, d['rest'][3 + k * 3])); L = dot(sub(best, c), a); d['tips'][k] = [c[i] + a[i] * L for i in range(3)]
# ---- texture: each skin island gets its own 512 px tile (2048 x 1024 in all), then fine skin grain is added at that size
from PIL import ImageDraw
SW, SH, T_ = 2048, 1024, 512; sheet = Image.new('RGB', (SW, SH), (150, 105, 82)); mask = Image.new('L', (SW, SH)); tile = 0
for d in out:
    par = list(range(len(d['uv'])))
    def find(q):
        while par[q] != q: par[q] = par[par[q]]; q = par[q]
        return q
    key = {}
    for i, q in enumerate(d['uv']): k_ = (round(q[0], 5), round(q[1], 5)); par[find(i)] = find(key.setdefault(k_, i))
    for t in range(0, len(d['ix']), 3): par[find(d['ix'][t])] = find(d['ix'][t + 1]); par[find(d['ix'][t + 1])] = find(d['ix'][t + 2])
    isl = {}
    for i in range(len(d['uv'])): isl.setdefault(find(i), []).append(i)
    isl = sorted(isl.values(), key=lambda l: -len(l)); nuv = list(d['uv']); print(d['side'], 'islands', [len(l) for l in isl])
    for l in isl:
        u0, u1, v0, v1 = min(d['uv'][q][0] for q in l), max(d['uv'][q][0] for q in l), min(d['uv'][q][1] for q in l), max(d['uv'][q][1] for q in l); w = max(u1 - u0, v1 - v0) * T_ / (T_ - 24); cu, cv = (u0 + u1) / 2 - w / 2, (v0 + v1) / 2 - w / 2; tx, ty = tile % 4 * T_, tile // 4 * T_; tile += 1
        sheet.paste(TEX.transform((T_, T_), Image.AFFINE, (w * TW / T_, 0, cu * TW, 0, w * TW / T_, cv * TW), Image.BICUBIC), (tx, ty))
        for q in l: nuv[q] = ((tx + (d['uv'][q][0] - cu) / w * T_) / SW, (ty + (d['uv'][q][1] - cv) / w * T_) / SH)
    d['uv'] = nuv; dr = ImageDraw.Draw(mask)
    for t in range(0, len(d['ix']), 3): dr.polygon([(nuv[q][0] * SW, nuv[q][1] * SH) for q in d['ix'][t:t + 3]], fill=255)
inner = mask.filter(ImageFilter.MinFilter(5)); soft = sheet  # bleed the skin outwards so no dark background shows at the seams
fill = Image.composite(sheet, Image.new('RGB', (SW, SH), (0, 0, 0)), inner); wgt = inner.convert('L')
for r in (2, 5, 12):
    f2, w2 = fill.filter(ImageFilter.GaussianBlur(r)), wgt.filter(ImageFilter.GaussianBlur(r)); px = ImageChops.multiply(f2, Image.new('RGB', f2.size, (255, 255, 255))); wl = w2.load(); pl = px.load(); m2 = wgt.load(); fl = fill.load()
    for y in range(SH):
        for x_ in range(SW):
            if m2[x_, y] == 0 and wl[x_, y] > 6: k_ = 255 / wl[x_, y]; c = pl[x_, y]; fl[x_, y] = tuple(min(255, int(q * k_)) for q in c); m2[x_, y] = 255
sheet = Image.composite(fill, Image.new('RGB', (SW, SH), (150, 105, 82)), wgt)
noise = lambda sd: Image.frombytes('L', (SW, SH), random.Random(sd).randbytes(SW * SH)); ex = lambda im, k: im.point([max(0, min(255, int(128 + (i - 128) * k))) for i in range(256)])
pores = Image.blend(ex(noise(4).filter(ImageFilter.GaussianBlur(1.2)), 4), ex(noise(5).filter(ImageFilter.GaussianBlur(2.6)), 8), .5)
lum = sheet.convert('L'); crease = ImageChops.subtract(lum.filter(ImageFilter.GaussianBlur(1.5)), lum.filter(ImageFilter.GaussianBlur(14)), 1, 128)  # dark lines = creases, light = ridges and tendons
height = Image.blend(ex(crease, 2.6), pores, .22)
dx = ImageChops.subtract(ImageChops.offset(height, 1, 0), ImageChops.offset(height, -1, 0), 1, 128); dy = ImageChops.subtract(ImageChops.offset(height, 0, -1), ImageChops.offset(height, 0, 1), 1, 128)
nrm = Image.merge('RGB', (ex(dx, 1.5), ex(dy, 1.5), Image.new('L', (SW, SH), 245)))
base = ImageChops.multiply(sheet, ex(pores, .16).point([min(255, i + 120) for i in range(256)]).convert('RGB'))
def jpg(im, q): f = io.BytesIO(); im.save(f, 'JPEG', quality=q, optimize=True); return f.getvalue()
# ---- write the glb
bin_ = bytearray(); views = []; accs = []
def view(data, target=None):
    while len(bin_) % 4: bin_.append(0)
    views.append(dict(buffer=0, byteOffset=len(bin_), byteLength=len(data), **({'target': target} if target else {}))); bin_.extend(data); return len(views) - 1
def add(rows, fmt, typ, ct, target, **k): accs.append(dict(bufferView=view(b''.join(struct.pack('<' + fmt, *r) for r in rows), target), componentType=ct, count=len(rows), type=typ, **k)); return len(accs) - 1
meshes, nodes = [], []
for d in out:
    r5 = lambda q: [round(c, 5) for c in q]; lo = [min(q[i] for q in d['pos']) for i in range(3)]; hi = [max(q[i] for q in d['pos']) for i in range(3)]
    at = dict(POSITION=add(d['pos'], '3f', 'VEC3', 5126, 34962, min=lo, max=hi), NORMAL=add(d['nor'], '3f', 'VEC3', 5126, 34962), TEXCOORD_0=add(d['uv'], '2f', 'VEC2', 5126, 34962), JOINTS_0=add(d['j'], '4B', 'VEC4', 5121, 34962), WEIGHTS_0=add(d['w'], '4f', 'VEC4', 5126, 34962))
    meshes.append(dict(name='arm_' + d['side'], primitives=[dict(attributes=at, indices=add([(q,) for q in d['ix']], 'H', 'SCALAR', 5123, 34963), material=0)])); nodes.append(dict(name='arm_' + d['side'], mesh=len(meshes) - 1, extras=dict(rest=[r5(q) for q in d['rest']], tips=[r5(q) for q in d['tips']])))
imgs = [dict(bufferView=view(jpg(base, 86)), mimeType='image/jpeg'), dict(bufferView=view(jpg(nrm, 80)), mimeType='image/jpeg')]
G = dict(asset=dict(version='2.0', generator='armcut.py', copyright='Hands from "Nathan Animated 003 - Walking 3D Man" by Renderpeople, CC-BY 4.0'), scene=0, scenes=[dict(nodes=[0, 1])], nodes=nodes, meshes=meshes, accessors=accs, bufferViews=views, images=imgs, samplers=[{}], textures=[dict(source=0, sampler=0), dict(source=1, sampler=0)],
  materials=[dict(name='skin', pbrMetallicRoughness=dict(baseColorTexture=dict(index=0), metallicFactor=0, roughnessFactor=.55), normalTexture=dict(index=1))])
while len(bin_) % 4: bin_.append(0)
G['buffers'] = [dict(byteLength=len(bin_))]; js = json.dumps(G, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4); os.makedirs(os.path.dirname(OUT), exist_ok=True)
open(OUT, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(js) + len(bin_)) + struct.pack('<I4s', len(js), b'JSON') + js + struct.pack('<I4s', len(bin_), b'BIN\0') + bytes(bin_)); print('wrote', OUT, os.path.getsize(OUT), 'tips', [d['tips'] for d in out][0])
if '-p' in sys.argv: P_ = Image.new('RGB', (2048, 2048)); P_.paste(base, (0, 0)); P_.paste(nrm, (0, 1024)); P_.save(sys.argv[-1])
