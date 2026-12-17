# Карта-корона: схема королевства (вид сверху).
# 6 зубцов (стартовые земли) -> Обод (кольцо, три части) -> Трон в центре.
# Выдаёт: crown_layout.png (плоские цвета, для GPT), crown_preview.png (с подписями),
#         crown_grid.txt (200x200 типов клеток), crown_zone.txt (200x200 зон).
import numpy as np, math, sys, json
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage

G = 200            # клеток по стороне
P = 1024           # пикселей схемы
S = P / G
OUT = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/mapgen/'

ys, xs = np.mgrid[0:P, 0:P]
X = (xs + .5) / S
Y = (ys + .5) / S
dx = (X - G / 2).astype(np.float32)
dy = (G / 2 - Y).astype(np.float32)        # y вверх
r = np.hypot(dx, dy)
th = np.degrees(np.arctan2(dy, dx)) % 360

def gnoise(sig, seed):
    n = ndimage.gaussian_filter(np.random.default_rng(seed).standard_normal((P, P)).astype(np.float32), sig, mode='wrap')
    return np.clip(n / (n.std() * 2.2), -1, 1)
def fract(seed, base=44):
    return np.clip(gnoise(base, seed) + .5 * gnoise(base / 2.4, seed + 1) + .25 * gnoise(base / 5.5, seed + 2), -1.4, 1.4) / 1.4
def angdiff(a, b):
    return (a - b + 180) % 360 - 180
def local(a):
    ca, sa = math.cos(math.radians(a)), math.sin(math.radians(a))
    return dx * ca + dy * sa, -dx * sa + dy * ca
def to_xy(a, u, v):
    ca, sa = math.cos(math.radians(a)), math.sin(math.radians(a))
    return u * ca - v * sa, u * sa + v * ca
def polar(rr, a):
    return rr * math.cos(math.radians(a)), rr * math.sin(math.radians(a))
def dist_poly(pts):
    D = np.full((P, P), 1e9, np.float32)
    for (x1, y1), (x2, y2) in zip(pts[:-1], pts[1:]):
        vx, vy = x2 - x1, y2 - y1
        L2 = vx * vx + vy * vy + 1e-9
        t = np.clip(((dx - x1) * vx + (dy - y1) * vy) / L2, 0, 1)
        D = np.minimum(D, np.hypot(dx - (x1 + t * vx), dy - (y1 + t * vy)))
    return D
def disc(cx, cy, rad):
    return np.hypot(dx - cx, dy - cy) <= rad
def smooth(pts, n=6):
    # сглаживание ломаной (Catmull-Rom)
    p = np.array(pts, float); out = []
    q = np.vstack([p[0], p, p[-1]])
    for i in range(1, len(q) - 2):
        p0, p1, p2, p3 = q[i - 1], q[i], q[i + 1], q[i + 2]
        for t in np.linspace(0, 1, n, endpoint=False):
            out.append(.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t ** 3))
    out.append(p[-1]); return [tuple(x) for x in out]

AX = [90, 150, 210, 270, 330, 30]          # оси зубцов
BAYS = [0, 60, 120, 180, 240, 300]         # заливы между зубцами
RIV = [0, 120, 240]                        # большие реки (делят Обод на 3 части)
TGATE = [60, 180, 300]                     # врата Трона
R3, RIN0, RIN1, ROB, RRG0, RRG1 = 15.0, 15.0, 20.5, 50.0, 50.0, 55.5
TW, TL, TU0 = 24.0, 45.5, 50.0             # зубец: полуширина у основания, длина, начало

# ---------- суша ----------
cn = fract(11) * 1.7                                   # неровность берега, клеток
bay = np.minimum.reduce([np.abs(angdiff(th, c)) for c in BAYS])
notch = np.where(bay < 5.5, 5.0 * np.cos(np.pi / 2 * bay / 5.5) ** 2, 0)
d = (52.0 - notch) - r
for a in AX:
    u, v = local(a)
    w = np.where(u < TU0, TW, TW * (1 - np.clip((u - TU0) / TL, 0, 1) ** 1.7))
    d = np.maximum(d, np.where((u >= 38) & (u <= TU0 + TL + .5), w - np.abs(v), -99))
land = (d + cn) > 0
# острова в углах (декор, позже — цели для кораблей)
isl = np.zeros_like(land)
for cx, cy, rad in [(-80, 82, 3.4), (-66, 91, 2.2), (82, 80, 3.0), (71, 90, 2.0), (-84, -78, 2.6), (-70, -90, 3.2), (80, -84, 3.5), (90, -68, 2.0), (-93, 6, 1.8), (93, -8, 1.8)]:
    isl |= (np.hypot(dx - cx, dy - cy) + cn * 1.2) <= rad
isl &= ~land

e1, e2, e3, e4 = (gnoise(9, sd) * .7 for sd in (31, 32, 33, 34))   # неровные края гор
rn = r
inner = (r >= RIN0 + e1) & (r <= RIN1 + e2)
ridge = (r >= RRG0 + e3) & (r <= RRG1 + e4) & land

# ---------- реки ----------
rivers = np.zeros_like(land); fords = np.zeros_like(land); ponds = np.zeros_like(land)
river_paths = []
for k, b in enumerate(RIV):
    pts = []
    for rr in np.arange(8.5, 56.1, 1.0):
        amp = 6.5 * math.sin(math.pi * (rr - 8.5) / (48 - 8.5)) if rr < 48 else 0
        pts.append(polar(rr, b + amp * math.sin(2 * math.pi * (rr - 8.5) / 15.0 + k * 2.1)))
    D = dist_poly(pts); river_paths.append(pts)
    m = D < 1.25
    rivers |= m
    fords |= (D < 1.7) & (np.abs(r - 35.0) <= 1.7)
    ponds |= disc(*pts[0], 2.2)
TRIV = [(45, 10.5), (50, 11.4), (55.5, 11.0), (60, 9.0), (64, 7.2), (68, 8.2), (72, 10.5), (75.5, 13.0), (79, 16.2), (82, 20.0)]
for a in AX:
    pts = smooth([to_xy(a, u, v) for u, v in TRIV])
    D = dist_poly(pts); river_paths.append(pts)
    rivers |= D < 1.0
    fu, fv = local(a)
    fords |= (D < 1.45) & (np.abs(fu - 64.5) <= 1.7)
    ponds |= disc(*to_xy(a, 45, 10.5), 1.9)
# ---------- озёра ----------
lakes = np.zeros_like(land)
ln = fract(51, 20) * 1.0
for a in AX:
    cx, cy = to_xy(a, 70, -10)
    lakes |= (np.hypot(dx - cx, dy - cy) + ln) <= 3.3
for a in TGATE:
    cx, cy = polar(40, a + 15)
    lakes |= (np.hypot(dx - cx, dy - cy) + ln) <= 3.5
water_in = (rivers | lakes | ponds) & land

# ---------- врата ----------
gates = np.zeros_like(land); gate_pts = []
for a in AX:
    u, v = local(a)
    gates |= (r >= RRG0 - 1.6) & (r <= RRG1 + 1.6) & (np.abs(v) <= 1.8) & (u > 0)
    gate_pts.append(('tooth', a, polar((RRG0 + RRG1) / 2, a)))
for a in TGATE:
    u, v = local(a)
    gates |= (r >= RIN0 - 1.6) & (r <= RIN1 + 1.6) & (np.abs(v) <= 1.7) & (u > 0)
    gate_pts.append(('throne', a, polar((RIN0 + RIN1) / 2, a)))

# ---------- площади: Трон и Самоцветы ----------
plaza = disc(0, 0, 4.2); sites = [('throne', (0.0, 0.0))]
for a in AX:
    c = to_xy(a, 86.5, 0); plaza |= disc(*c, 2.6); sites.append(('gem_tooth', c))
for a in TGATE:
    c = polar(33, a); plaza |= disc(*c, 2.6); sites.append(('gem_ring', c))

# ---------- леса и холмы ----------
fn = fract(71, 30)
zone3 = r < R3
ringz = (r > RIN1) & (r < ROB)
teethz = r > RRG1
thr = np.where(ringz, .24, np.where(teethz, .34, .55))
forest = land & (fn > thr)
hn = fract(91, 16)
hills = land & (hn > .62) & ~zone3
# расчистка подходов: у врат, бродов, площадей, вдоль рек
def near(mask, cells):
    return ndimage.binary_dilation(mask, iterations=int(round(cells * S)))
clear = near(gates, 4.5) | near(fords, 3.5) | near(plaza, 2.5)
forest &= ~clear
hills &= ~(clear | near(rivers | lakes | ponds, 2.2) | near(inner | ridge, 2.5))
for a in AX:                                           # кончики зубцов — без холмов
    u, v = local(a); hills &= ~(u > 80)
hills = ndimage.binary_opening(hills, iterations=3)
isl_forest = isl & (fn > .1)

# ---------- сборка типов ----------
# 0 море, 1 луг, 2 лес, 3 горы, 4 снег, 5 вода (река/озеро), 6 брод/мост, 7 врата, 8 площадь, 9 остров
T = np.zeros((P, P), np.uint8)
T[isl] = 9
T[land] = 1
T[forest] = 2
T[hills] = 3
T[inner | ridge] = 3
sn = gnoise(10, 131)
T[inner & (np.abs(r - (RIN0 + RIN1) / 2) < 1.35 + sn * .5)] = 4
T[ridge & (np.abs(r - (RRG0 + RRG1) / 2) < .9 + sn * .9) & (gnoise(22, 77) > -.15)] = 4
T[plaza] = 8
T[water_in] = 5
T[gates & land & (inner | ridge | (T == 3) | (T == 4) | (T == 1) | (T == 2))] = 7
T[fords & land] = 6
T[plaza & (r < 5)] = 8

# ---------- сетка 200x200 и зоны ----------
ci = ((np.arange(G) + .5) * S).astype(int)
GT = T[np.ix_(ci, ci)]
gr = r[np.ix_(ci, ci)]; gth = th[np.ix_(ci, ci)]
Z = np.zeros((G, G), np.uint8)                          # 0 нет, 1..6 зубцы, 7..9 части Обода, 10 Трон
walk = np.isin(GT, [1, 2, 6, 7, 8])
gdx = (np.arange(G) + .5 - G / 2)[None, :] * np.ones((G, 1)); gdy = (G / 2 - (np.arange(G) + .5))[:, None] * np.ones((1, G))
def comps(mask):
    return ndimage.label(mask, structure=np.ones((3, 3)))       # 8-связность (с шагами по диагонали)
def zone_of(cx, cy):
    rr = math.hypot(cx, cy); aa = math.degrees(math.atan2(cy, cx)) % 360
    if rr > (RRG0 + RRG1) / 2: return int(np.argmin([abs(angdiff(aa, a)) for a in AX])) + 1
    if rr > (RIN0 + RIN1) / 2: return int(aa // 120) % 3 + 7
    return 10
lab, n = comps(walk & (GT != 6) & (GT != 7))
okz = True
for i in range(1, n + 1):
    m = lab == i
    cx, cy = gdx[m].mean(), gdy[m].mean()
    z = zone_of(cx, cy); Z[m] = z
    if 7 <= z <= 9 and m.sum() > 30:                    # часть Обода не должна «обтекать» реку
        ca = math.degrees(math.atan2(cy, cx))
        if np.abs(angdiff(np.degrees(np.arctan2(gdy[m], gdx[m])), ca)).max() > 75: okz = False; print('УТЕЧКА: часть Обода', z, 'шире 150° — река не держит')
for yy, xx in zip(*np.where(walk & ((GT == 6) | (GT == 7)))): Z[yy, xx] = zone_of(gdx[yy, xx], gdy[yy, xx])
def report():
    ok = okz
    lab, n = comps(walk)
    main = np.bincount(lab[walk]).argmax()
    print('суша (ходить):', int(walk.sum()), '| вне главной области:', int((walk & (lab != main)).sum()))
    cls = lambda z: 'ring' if 7 <= z <= 9 else z
    lab, n = comps(walk & (GT != 7))                     # врата закрыты, броды открыты
    for i in range(1, n + 1):
        m = (lab == i)
        kinds = {cls(z) for z in np.unique(Z[m]) if z}
        if len(kinds) > 1: ok = False; print('УТЕЧКА в обход врат:', kinds, int(m.sum()))
    print(' областей при закрытых вратах:', n, '(ждём 8: 6 зубцов, Обод, Трон)')
    lab, n = comps(walk & (GT != 7) & (GT != 6))
    big = [int((lab == i).sum()) for i in range(1, n + 1)]
    print(' областей при закрытых вратах и бродах:', n, sorted(big, reverse=True))
    for z in range(1, 11): print(' зона', z, 'клеток', int((Z == z).sum()))
    print('ПРОВЕРКА:', 'OK' if ok else 'ЕСТЬ УТЕЧКИ')
    return ok
ok = report()

# ---------- картинки ----------
COL = {0: (28, 104, 176), 1: (160, 208, 92), 2: (44, 122, 52), 3: (140, 122, 104), 4: (246, 248, 252), 5: (86, 184, 244), 6: (178, 124, 62), 7: (216, 206, 172), 8: (224, 217, 200), 9: (160, 208, 92)}
img = np.zeros((P, P, 3), np.uint8)
for k, c in COL.items(): img[T == k] = c
img[isl_forest] = COL[2]
anyland = land | isl
shallow = near(anyland, 2.6) & ~anyland
img[shallow] = (58, 142, 206)
im = Image.fromarray(img)
dr = ImageDraw.Draw(im)
def px(c): return ((c[0] + G / 2) * S, (G / 2 - c[1]) * S)
for kind, c in sites:                                   # каменные круги
    rad = (4.2 if kind == 'throne' else 2.6) * S; x, y = px(c)
    dr.ellipse([x - rad, y - rad, x + rad, y + rad], outline=(150, 140, 120), width=3)
im.save(OUT + 'crown_layout.png')
np.savetxt(OUT + 'crown_grid.txt', GT, fmt='%d', delimiter='')
np.savetxt(OUT + 'crown_zone.txt', Z, fmt='%d', delimiter=' ')
json.dump({'sites': [(k, [round(c[0] + G / 2, 1), round(G / 2 - c[1], 1)]) for k, c in sites], 'gates': [(k, a, [round(c[0] + G / 2, 1), round(G / 2 - c[1], 1)]) for k, a, c in gate_pts]}, open(OUT + 'crown_meta.json', 'w'))

# ---------- схема с подписями ----------
K = 1500 / P
pv = im.resize((1500, 1500), Image.LANCZOS).convert('RGBA')
ov = Image.new('RGBA', pv.size, (0, 0, 0, 0)); d2 = ImageDraw.Draw(ov)
FB = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
f1, f2, f3 = ImageFont.truetype(FB, 30), ImageFont.truetype(FB, 22), ImageFont.truetype(FB, 18)
def P2(c): x, y = px(c); return x * K, y * K
def label(c, text, font, fill=(255, 255, 255), dy_=0):
    x, y = P2(c); bb = d2.textbbox((0, 0), text, font=font); w, h = bb[2] - bb[0], bb[3] - bb[1]
    d2.rounded_rectangle([x - w / 2 - 8, y + dy_ - h / 2 - 6, x + w / 2 + 8, y + dy_ + h / 2 + 8], 8, fill=(20, 24, 30, 190))
    d2.text((x - w / 2, y + dy_ - h / 2 - bb[1]), text, font=font, fill=fill)
def gem(c, col, rad=13):
    x, y = P2(c); d2.polygon([(x, y - rad), (x + rad * .8, y), (x, y + rad), (x - rad * .8, y)], fill=col, outline=(255, 255, 255), width=2)
GEMC = [(226, 44, 60), (40, 190, 90), (50, 120, 240), (250, 200, 40), (170, 80, 230), (255, 130, 30), (60, 210, 220), (240, 240, 250), (255, 105, 180)]
gi = 0
for kind, c in sites:
    if kind == 'throne':
        x, y = P2(c); R_ = 16
        d2.polygon([(x - R_, y + R_ * .7), (x - R_, y - R_ * .3), (x - R_ * .5, y + R_ * .1), (x, y - R_ * .8), (x + R_ * .5, y + R_ * .1), (x + R_, y - R_ * .3), (x + R_, y + R_ * .7)], fill=(255, 205, 60), outline=(120, 80, 0), width=2)
    else:
        gem(c, GEMC[gi % 9]); gi += 1
for kind, a, c in gate_pts:                              # врата — красные скобки
    x, y = P2(c); d2.ellipse([x - 15, y - 15, x + 15, y + 15], outline=(230, 40, 40), width=4)
for i, a in enumerate(AX): label(to_xy(a, 71, 2), f'Зубец {i + 1}', f2)
for a in TGATE: label(polar(40, a - 22), 'Обод', f2)
label((0, 0), 'ТРОН', f2, (255, 220, 90), dy_=36)
mp = Image.alpha_composite(pv, ov).convert('RGB')
full = Image.new('RGB', (1500 + 430, 1500), (22, 27, 36)); full.paste(mp, (0, 0))
d3 = ImageDraw.Draw(full); lx = 1500 + 28
fT = ImageFont.truetype(FB, 38); fS = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 21)
d3.text((lx, 40), 'Карта-корона', font=fT, fill=(255, 215, 90))
d3.text((lx, 96), 'схема королевства', font=fS, fill=(200, 205, 215))
rows = [((160, 208, 92), 'луга: города, марши'), ((44, 122, 52), 'лес'), ((140, 122, 104), 'горы: прохода нет'), ((86, 184, 244), 'реки и озёра'), ((178, 124, 62), 'мост через реку'), ('gate', 'врата в горах'), ('gem', 'Самоцвет короны'), ('crown', 'Трон')]
for i, (c, t) in enumerate(rows):
    y = 170 + i * 52
    if c == 'gate': d3.ellipse([lx + 3, y + 1, lx + 31, y + 29], outline=(230, 40, 40), width=5)
    elif c == 'gem': d3.polygon([(lx + 17, y - 2), (lx + 30, y + 15), (lx + 17, y + 32), (lx + 4, y + 15)], fill=(226, 44, 60), outline=(255, 255, 255))
    elif c == 'crown': d3.polygon([(lx + 1, y + 28), (lx + 1, y + 8), (lx + 9, y + 17), (lx + 17, y + 1), (lx + 25, y + 17), (lx + 33, y + 8), (lx + 33, y + 28)], fill=(255, 205, 60))
    else: d3.rounded_rectangle([lx, y, lx + 34, y + 30], 6, fill=c, outline=(255, 255, 255))
    d3.text((lx + 52, y + 2), t, font=fS, fill=(255, 255, 255))
notes = ['6 зубцов: стартовые земли', '', 'Обод: 3 части,', 'между ними реки', '', 'Трон: в центре,', 'за кольцом снежных гор', '', '9 врат · 9 мостов', '9 Самоцветов']
for i, t in enumerate(notes): d3.text((lx, 640 + i * 34), t, font=fS, fill=(220, 225, 235))
full.save(OUT + 'crown_preview.png')
print('saved', ok)
