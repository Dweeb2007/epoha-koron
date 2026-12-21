#!/usr/bin/env python3
"""Новые движения для 3D-героя от ChatGPT (скелет с костями Root, Pelvis, Spine, Chest, Neck, Head,
Clavicle/UpperArm/Forearm/Hand, Thigh/Shin/Foot/Toe, Cape, Hair, Braid, Hammer, Pauldron, Skirt).

  python3 anim.py <in.glb> <out.glb>

У всех костей в покое поворот нулевой, оси костей совпадают с осями мира (Y вверх, лицо к +Z,
правая рука героя в сторону -X), поэтому движения задаются углами вокруг X, Y, Z прямо в градусах.
Старые клипы Idle/Walk/Attack заменяются клипами idle, walk, attack (такие имена ждёт игра).
Текстура цвета перекладывается в JPEG, карта металла убирается (игра всё равно делает материал матовым).
"""
import sys, json, struct, io, math
import numpy as np
from scipy.spatial.transform import Rotation as Rot
from PIL import Image

SRC, DST = sys.argv[1], sys.argv[2]
FPS = 30
S = math.sin; C = math.cos
def sn(x): return math.sin(x)
def pos(x): return max(0.0, x)
def ease(a, b, t):  # плавно от a к b, t 0..1
    t = min(1, max(0, t)); t = t * t * (3 - 2 * t); return a + (b - a) * t

def keys(t, kf):
    """kf: [(time, value)], плавная интерполяция (smoothstep) между ключами"""
    if t <= kf[0][0]: return kf[0][1]
    for (t0, v0), (t1, v1) in zip(kf, kf[1:]):
        if t <= t1:
            u = (t - t0) / (t1 - t0) if t1 > t0 else 1
            return ease(v0, v1, u)
    return kf[-1][1]

# ---------- поза покоя «живая»: руки ближе к телу, локоть чуть согнут ----------
def relaxed():
    return {
        'UpperArm.L': [-6, 0, -16], 'Forearm.L': [-16, 0, 0], 'Hand.L': [0, 0, -6],
        'UpperArm.R': [-2, 0, 6], 'Forearm.R': [-6, 0, 0], 'Hand.R': [6, 0, 0],
    }

def add(d, k, v):
    a = d.setdefault(k, [0, 0, 0])
    for i in range(3): a[i] += v[i]

# ---------- стойка: дыхание, перенос веса, взгляд по сторонам, ветер в плаще и косах ----------
IDLE_T = 6.0
def idle(t):
    w = 2 * math.pi * t / IDLE_T
    b = 2 * math.pi * 3 * t / IDLE_T          # дыхание: 3 вдоха за цикл
    d = relaxed()
    # левая рука — кулак на бедре (уверенная стойка)
    d['UpperArm.L'] = [14, 0, 8]; d['Forearm.L'] = [-22, 0, -78]; d['Hand.L'] = [0, 0, -18]
    dx = 0.016 * sn(w)                         # вес с ноги на ногу
    tilt = 2.0 * sn(w)
    tr = {'Pelvis': [dx, 0.939 - 0.006 + 0.006 * C(b), 0]}
    add(d, 'Pelvis', [0, 3 * sn(w + .5), tilt])
    comp = tilt + math.degrees(math.asin(dx / .8))
    add(d, 'Thigh.R', [0, 0, -comp]); add(d, 'Thigh.L', [0, 0, -comp])
    add(d, 'Foot.R', [0, 0, comp]); add(d, 'Foot.L', [0, 0, comp])
    add(d, 'Thigh.R', [-2, 0, 0]); add(d, 'Shin.R', [3, 0, 0]); add(d, 'Foot.R', [-1, 0, 0])
    add(d, 'Spine', [-1.2 * sn(b), -3 * sn(w + .5), -1.4 * sn(w)])
    add(d, 'Chest', [-1.6 * sn(b), -1 * sn(w + .7), -0.9 * sn(w)])
    s = (sn(b) + 1) / 2
    add(d, 'Clavicle.R', [0, 0, -1.6 * s]); add(d, 'Clavicle.L', [0, 0, 1.6 * s])
    add(d, 'Pauldron.R', [0, 0, -2 * s]); add(d, 'Pauldron.L', [0, 0, 2 * s])
    look = 14 * sn(w + 1.3)
    add(d, 'Neck', [1.5 * sn(b + .4), 0.4 * look, 1.2 * sn(w + 1.3)])
    add(d, 'Head', [2.5 * sn(2 * w + .9) - 1, 0.6 * look, 2.0 * sn(w + 1.0)])
    add(d, 'UpperArm.L', [1.5 * sn(w + 2), 0, 1.5 * sn(b + .5)])
    add(d, 'Hand.L', [3 * sn(w + 2.6), 0, 0])
    add(d, 'UpperArm.R', [1.2 * sn(w), 0, 0.8 * sn(b)]); add(d, 'Hand.R', [-1.2 * sn(w), 0, 0])
    # ветер: плащ, волосы, косы — с запаздыванием
    add(d, 'Cape', [3 + 3 * sn(2 * w - .6), 2 * sn(w), 2.5 * sn(w - .8)])
    add(d, 'CapeTip', [5 + 6 * sn(2 * w - 1.5), 0, 4 * sn(w - 1.7)])
    add(d, 'Hair', [2 + 3 * sn(2 * w - .5), 0, 3 * sn(w - .7)])
    add(d, 'HairTip', [3 + 5 * sn(2 * w - 1.3), 0, 5 * sn(w - 1.5)])
    for sd, k in ((1, 'R'), (-1, 'L')):
        add(d, 'Braid.' + k, [2 + 3 * sn(2 * w - .7 + sd * .4), 0, sd * 2.5 * sn(w - .9)])
        add(d, 'BraidTip.' + k, [3 + 5 * sn(2 * w - 1.5 + sd * .4), 0, sd * 4 * sn(w - 1.7)])
    add(d, 'SkirtFront', [0, 0, -1.5 * sn(w - .4)]); add(d, 'SkirtBack', [0, 0, -1.5 * sn(w - .4)])
    return d, tr

# ---------- ходьба: шаг с размахом, корпус вперёд, молот покачивается, плащ развевается ----------
WALK_T = 1.0
def walk(t):
    w = 2 * math.pi * t / WALK_T
    d = relaxed()
    A = 24
    aR, aL = -A * sn(w), A * sn(w)
    kR = 7 + 52 * pos(C(w)) ** 1.5
    kL = 7 + 52 * pos(-C(w)) ** 1.5
    tr = {'Pelvis': [0, 0.939 - 0.026 + 0.026 * C(2 * w), 0.0]}
    add(d, 'Pelvis', [0, 7 * sn(w), 3 * C(w)])
    add(d, 'Thigh.R', [aR, 0, -3 * C(w)]); add(d, 'Shin.R', [kR, 0, 0]); add(d, 'Foot.R', [-(aR + kR) + 14 * pos(C(w)), 0, 3 * C(w)])
    add(d, 'Thigh.L', [aL, 0, -3 * C(w)]); add(d, 'Shin.L', [kL, 0, 0]); add(d, 'Foot.L', [-(aL + kL) + 14 * pos(-C(w)), 0, 3 * C(w)])
    add(d, 'Toe.R', [-18 * pos(-sn(w)) * pos(C(w + .6)), 0, 0]); add(d, 'Toe.L', [-18 * pos(sn(w)) * pos(-C(w + .6)), 0, 0])
    add(d, 'Spine', [6 + 1.5 * C(2 * w), -8 * sn(w), -2 * C(w)])
    add(d, 'Chest', [2 + 2 * C(2 * w + .5), -5 * sn(w), -1.5 * C(w)])
    add(d, 'Neck', [-3, 4 * sn(w), 1 * C(w)])
    add(d, 'Head', [-3 - 2 * C(2 * w), 3 * sn(w), 1.5 * C(w)])
    # левая рука свободная: размах против левой ноги
    add(d, 'UpperArm.L', [-26 * sn(w), 0, 4])
    add(d, 'Forearm.L', [-10 - 22 * pos(sn(w)), 0, 0])
    add(d, 'Hand.L', [-6 * sn(w - .5), 0, 0])
    # правая рука несёт молот: локоть согнут, молот приподнят и качается с запаздыванием
    add(d, 'UpperArm.R', [-6 + 9 * sn(w), 0, 2])
    add(d, 'Forearm.R', [-44, 0, 0])
    add(d, 'Hand.R', [36 + 8 * sn(w - .7), 0, -4])
    add(d, 'Clavicle.R', [0, 0, -1.5 * C(2 * w)]); add(d, 'Clavicle.L', [0, 0, 1.5 * C(2 * w)])
    add(d, 'Pauldron.R', [4 * sn(2 * w), 0, 0]); add(d, 'Pauldron.L', [4 * sn(2 * w + .5), 0, 0])
    add(d, 'Cape', [8 + 3 * sn(2 * w - 1.0), 3 * sn(w - .8), 3 * sn(w - .8)])
    add(d, 'CapeTip', [5 + 6 * sn(2 * w - 1.9), 0, 5 * sn(w - 1.6)])
    add(d, 'Hair', [8 + 4 * sn(2 * w - .9), 0, 4 * sn(w - 1.0)])
    add(d, 'HairTip', [8 + 7 * sn(2 * w - 1.7), 0, 6 * sn(w - 1.8)])
    for sd, k in ((1, 'R'), (-1, 'L')):
        add(d, 'Braid.' + k, [8 + 7 * sn(2 * w - .8), 0, sd * 4 * sn(w - 1.0)])
        add(d, 'BraidTip.' + k, [8 + 10 * sn(2 * w - 1.7), 0, sd * 6 * sn(w - 1.8)])
    add(d, 'SkirtFront', [-14 * abs(sn(w)), 0, 0]); add(d, 'SkirtBack', [10 * abs(sn(w)), 0, 0])
    return d, tr

# ---------- удар: замах из-за головы, шаг вперёд, удар молотом в землю, возврат ----------
ATK_T = 1.6
def attack(t):
    d = relaxed()
    # ключи: 0 готовность, .42 замах, .60 удар, .82 удержание, 1.6 назад
    k = lambda kf: keys(t, kf)
    up = k([(0, 0), (.42, 1), (.56, .25), (.6, 0), (1.6, 0)])
    hit = k([(0, 0), (.42, 0), (.6, 1), (.9, 1), (1.45, 0), (1.6, 0)])
    tr = {'Pelvis': [0, 0.939 - 0.03 * up - 0.11 * hit, 0.05 * hit - 0.02 * up]}
    # ноги: правая (с молотом) делает шаг вперёд, левая отставлена
    add(d, 'Thigh.R', [-8 * up - 38 * hit, 0, 0]); add(d, 'Shin.R', [10 * up + 50 * hit, 0, 0]); add(d, 'Foot.R', [-2 * up - 12 * hit, 0, 0])
    add(d, 'Thigh.L', [10 * up + 22 * hit, 0, -3 * hit]); add(d, 'Shin.L', [8 * up + 32 * hit, 0, 0]); add(d, 'Foot.L', [-18 * up - 54 * hit, 0, 0])
    add(d, 'Toe.L', [20 * hit, 0, 0])
    # корпус: на замахе прогиб назад и поворот, на ударе наклон вперёд
    add(d, 'Pelvis', [0, 12 * up - 6 * hit, 0])
    add(d, 'Spine', [-10 * up + 22 * hit, 14 * up - 10 * hit, 4 * up])
    add(d, 'Chest', [-8 * up + 16 * hit, 12 * up - 8 * hit, 3 * up])
    add(d, 'Neck', [6 * up - 14 * hit, -10 * up + 6 * hit, 0])
    add(d, 'Head', [6 * up - 12 * hit, -12 * up + 8 * hit, 0])
    # правая рука с молотом: вверх и за голову, потом вниз-вперёд
    ua = k([(0, 0), (.42, -158), (.6, -70), (.9, -70), (1.45, 0), (1.6, 0)])
    fa = k([(0, 0), (.42, -48), (.6, -8), (.9, -8), (1.45, 0), (1.6, 0)])
    ha = k([(0, 0), (.42, -12), (.6, 28), (.9, 28), (1.45, 0), (1.6, 0)])
    add(d, 'UpperArm.R', [ua, 0, 22 * up - 8 * hit]); add(d, 'Forearm.R', [fa, 0, 0]); add(d, 'Hand.R', [ha, 0, 0])
    add(d, 'Clavicle.R', [0, 6 * up, -8 * up])
    # левая рука для равновесия: вперёд на замахе, назад на ударе
    add(d, 'UpperArm.L', [-35 * up + 30 * hit, 0, -10 * up + 12 * hit]); add(d, 'Forearm.L', [-40 * up - 10 * hit, 0, 0])
    add(d, 'Pauldron.R', [-14 * up, 0, -10 * up]); add(d, 'Pauldron.L', [-4 * up, 0, 4 * hit])
    # плащ и волосы отстают
    lag = k([(0, 0), (.5, 1), (.68, -.4), (1.0, .3), (1.3, 0), (1.6, 0)])
    lag2 = k([(0, 0), (.56, 1), (.76, -.6), (1.1, .4), (1.4, 0), (1.6, 0)])
    add(d, 'Cape', [6 - 8 * lag + 14 * hit, -8 * up, 0]); add(d, 'CapeTip', [6 - 12 * lag2 + 10 * hit, 0, 0])
    add(d, 'Hair', [3 + 10 * lag, 0, -6 * up]); add(d, 'HairTip', [4 + 14 * lag2, 0, -8 * up])
    for sd, kk in ((1, 'R'), (-1, 'L')):
        add(d, 'Braid.' + kk, [3 + 12 * lag - 10 * hit, 0, sd * 4 * up]); add(d, 'BraidTip.' + kk, [4 + 16 * lag2 - 8 * hit, 0, sd * 6 * up])
    add(d, 'SkirtFront', [-16 * hit, 0, 0]); add(d, 'SkirtBack', [10 * hit, 0, 0])
    return d, tr

CLIPS = [('idle', idle, IDLE_T), ('walk', walk, WALK_T), ('attack', attack, ATK_T)]

# ---------------- GLB ----------------
f = open(SRC, 'rb').read()
L = struct.unpack('<I', f[12:16])[0]; J = json.loads(f[20:20 + L]); BIN = f[20 + L + 8:]
names = {n.get('name'): i for i, n in enumerate(J['nodes'])}

def view_bytes(bvi):
    bv = J['bufferViews'][bvi]; o = bv.get('byteOffset', 0); return BIN[o:o + bv['byteLength']]

# что оставить: аксессоры мешей и скина, картинки
keep_acc = set()
for m in J['meshes']:
    for p in m['primitives']:
        keep_acc.update(p['attributes'].values())
        if 'indices' in p: keep_acc.add(p['indices'])
for s in J['skins']:
    if 'inverseBindMatrices' in s: keep_acc.add(s['inverseBindMatrices'])

out = bytearray(); views = []; accs = []
def push_view(data, target=None):
    while len(out) % 4: out.append(0)
    o = len(out); out.extend(data)
    v = {'buffer': 0, 'byteOffset': o, 'byteLength': len(data)}
    if target: v['target'] = target
    views.append(v); return len(views) - 1

acc_map = {}; view_map = {}
for ai in sorted(keep_acc):
    a = dict(J['accessors'][ai]); bvi = a['bufferView']
    if bvi not in view_map:
        bv = J['bufferViews'][bvi]
        view_map[bvi] = push_view(view_bytes(bvi), bv.get('target'))
        if 'byteStride' in bv: views[view_map[bvi]]['byteStride'] = bv['byteStride']
    a['bufferView'] = view_map[bvi]; accs.append(a); acc_map[ai] = len(accs) - 1

# текстура цвета -> JPEG 2048, карта металла убрана
mat = J['materials'][0]; pbr = mat['pbrMetallicRoughness']
ci = J['textures'][pbr['baseColorTexture']['index']]['source']
img = Image.open(io.BytesIO(view_bytes(J['images'][ci]['bufferView']))).convert('RGB')
if img.width > 2048: img = img.resize((2048, 2048), Image.LANCZOS)
bio = io.BytesIO(); img.save(bio, 'JPEG', quality=88); jb = bio.getvalue()
img_view = push_view(jb)
J['images'] = [{'name': 'AEL_Color', 'mimeType': 'image/jpeg', 'bufferView': img_view}]
J['textures'] = [{'sampler': 0, 'source': 0}]
pbr['baseColorTexture'] = {'index': 0}; pbr.pop('metallicRoughnessTexture', None)
pbr['metallicFactor'] = 0.0; pbr['roughnessFactor'] = 0.85

for m in J['meshes']:
    for p in m['primitives']:
        p['attributes'] = {k: acc_map[v] for k, v in p['attributes'].items()}
        if 'indices' in p: p['indices'] = acc_map[p['indices']]
for s in J['skins']:
    if 'inverseBindMatrices' in s: s['inverseBindMatrices'] = acc_map[s['inverseBindMatrices']]

def push_acc(arr, typ):
    arr = np.ascontiguousarray(arr, dtype=np.float32)
    v = push_view(arr.tobytes())
    a = {'bufferView': v, 'componentType': 5126, 'count': int(arr.shape[0]), 'type': typ}
    if typ == 'SCALAR': a['min'] = [float(arr.min())]; a['max'] = [float(arr.max())]
    accs.append(a); return len(accs) - 1

anims = []
for nm, fn, T in CLIPS:
    n = int(round(T * FPS)) + 1
    ts = np.linspace(0, T, n)
    rot = {}; trs = {}
    for i, t in enumerate(ts):
        d, tr = fn(float(t))
        for b, e in d.items(): rot.setdefault(b, [None] * n)[i] = e
        for b, e in tr.items(): trs.setdefault(b, [None] * n)[i] = e
    tacc = push_acc(ts, 'SCALAR')
    ch = []; sm = []
    for b, seq in rot.items():
        if b not in names: print('нет кости', b); continue
        seq = [s if s is not None else [0, 0, 0] for s in seq]
        q = Rot.from_euler('zxy', [[e[2], e[0], e[1]] for e in seq], degrees=True).as_quat()  # x,y,z,w
        for i in range(1, len(q)):
            if np.dot(q[i], q[i - 1]) < 0: q[i] = -q[i]
        sm.append({'input': tacc, 'output': push_acc(q, 'VEC4'), 'interpolation': 'LINEAR'})
        ch.append({'sampler': len(sm) - 1, 'target': {'node': names[b], 'path': 'rotation'}})
    for b, seq in trs.items():
        base = J['nodes'][names[b]].get('translation', [0, 0, 0])
        seq = [s if s is not None else base for s in seq]
        sm.append({'input': tacc, 'output': push_acc(np.array(seq), 'VEC3'), 'interpolation': 'LINEAR'})
        ch.append({'sampler': len(sm) - 1, 'target': {'node': names[b], 'path': 'translation'}})
    anims.append({'name': nm, 'channels': ch, 'samplers': sm})
    print(nm, T, 's', n, 'кадров', len(ch), 'каналов')

J['animations'] = anims; J['accessors'] = accs; J['bufferViews'] = views
while len(out) % 4: out.append(0)
J['buffers'] = [{'byteLength': len(out)}]
J['asset'] = {'version': '2.0', 'generator': 'Эпоха корон: модель ChatGPT, движения anim.py'}
js = json.dumps(J, separators=(',', ':'), ensure_ascii=False).encode('utf-8')
while len(js) % 4: js += b' '
glb = struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(out)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(out), 0x004E4942) + bytes(out)
open(DST, 'wb').write(glb)
print('->', DST, len(glb), 'байт')
