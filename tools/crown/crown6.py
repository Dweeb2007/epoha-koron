# Карта-корона 1200x1200 (как королевство в RoK). Та же схема, что crown.py (200x200), в 6 раз подробнее:
# берега, хребты, озёра и леса — те же кривые (шум считается на прежнем растре 1024 и увеличивается), поэтому картина-«вид издалека» совпадает.
# Реки, врата, мосты и площади сделаны уже, чем «в 6 раз»: вблизи они должны быть соразмерны городам и отрядам.
# Выдаёт: big_grid.npy (типы клеток), big_zone.npy (зоны), big_meta.json (точки, врата, мосты — в новых клетках, y вниз).
import numpy as np, math, sys, json, cv2, time
from scipy import ndimage
t0 = time.time()
N = 1200; G0 = 200; P0 = 1024; K = N / G0
OUT = sys.argv[1] if len(sys.argv) > 1 else './'
ys, xs = np.mgrid[0:N, 0:N]
dx = ((xs + .5) / K - G0 / 2).astype(np.float32)          # в «старых» клетках (200 на сторону), y вверх
dy = (G0 / 2 - (ys + .5) / K).astype(np.float32)
r = np.hypot(dx, dy); th = np.degrees(np.arctan2(dy, dx)) % 360
def up(a): return cv2.resize(a.astype(np.float32), (N, N), interpolation=cv2.INTER_CUBIC)
def gnoise0(sig, seed):                                    # прежний шум на растре 1024
    n = ndimage.gaussian_filter(np.random.default_rng(seed).standard_normal((P0, P0)).astype(np.float32), sig, mode='wrap')
    return np.clip(n / (n.std() * 2.2), -1, 1)
def gnoise(sig, seed): return up(gnoise0(sig, seed))
def fract(seed, base=44): return up(np.clip(gnoise0(base, seed) + .5 * gnoise0(base / 2.4, seed + 1) + .25 * gnoise0(base / 5.5, seed + 2), -1.4, 1.4) / 1.4)
def detail(sig, seed):                                     # мелкий шум уже на новой сетке (сигма в новых клетках)
    n = ndimage.gaussian_filter(np.random.default_rng(seed).standard_normal((N, N)).astype(np.float32), sig, mode='wrap'); return np.clip(n / (n.std() * 2.2), -1, 1)
def angdiff(a, b): return (a - b + 180) % 360 - 180
def local(a):
    ca, sa = math.cos(math.radians(a)), math.sin(math.radians(a)); return dx * ca + dy * sa, -dx * sa + dy * ca
def to_xy(a, u, v):
    ca, sa = math.cos(math.radians(a)), math.sin(math.radians(a)); return u * ca - v * sa, u * sa + v * ca
def polar(rr, a): return rr * math.cos(math.radians(a)), rr * math.sin(math.radians(a))
def dist_poly(pts):
    D = np.full((N, N), 1e9, np.float32)
    for (x1, y1), (x2, y2) in zip(pts[:-1], pts[1:]):
        vx, vy = x2 - x1, y2 - y1; L2 = vx * vx + vy * vy + 1e-9
        t = np.clip(((dx - x1) * vx + (dy - y1) * vy) / L2, 0, 1)
        D = np.minimum(D, np.hypot(dx - (x1 + t * vx), dy - (y1 + t * vy)))
    return D
def disc(cx, cy, rad): return np.hypot(dx - cx, dy - cy) <= rad
def smooth(pts, n=6):
    p = np.array(pts, float); out = []; q = np.vstack([p[0], p, p[-1]])
    for i in range(1, len(q) - 2):
        p0, p1, p2, p3 = q[i - 1], q[i], q[i + 1], q[i + 2]
        for t in np.linspace(0, 1, n, endpoint=False):
            out.append(.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t ** 3))
    out.append(p[-1]); return [tuple(x) for x in out]
def near(mask, cells): return ndimage.distance_transform_edt(~mask) <= cells * K     # ближе стольких «старых» клеток

AX = [90, 150, 210, 270, 330, 30]; BAYS = [0, 60, 120, 180, 240, 300]; RIV = [0, 120, 240]; TGATE = [60, 180, 300]
R3, RIN0, RIN1, ROB, RRG0, RRG1 = 15.0, 15.0, 20.5, 50.0, 50.0, 55.5
TW, TL, TU0 = 24.0, 45.5, 50.0
# новые (узкие) размеры, в «старых» клетках: 1 старая = 6 новых
WR, WT = 0.62, 0.52            # полуширина больших рек и рек зубцов (7.4 и 6.2 новых клеток в ширину)
BW = 0.26                      # полуширина моста (3 новых клетки)
GW, GWT = 0.92, 0.85           # полуширина долины врат (11 и 10 новых клеток)
PG, PT = 1.25, 2.0             # радиус площади Самоцвета и Трона (7.5 и 12 новых клеток)

# ---------- суша ----------
cn = fract(11) * 1.7 + detail(3.5, 501) * .10
bay = np.minimum.reduce([np.abs(angdiff(th, c)) for c in BAYS])
notch = np.where(bay < 5.5, 5.0 * np.cos(np.pi / 2 * bay / 5.5) ** 2, 0)
d = (52.0 - notch) - r
for a in AX:
    u, v = local(a); w = np.where(u < TU0, TW, TW * (1 - np.clip((u - TU0) / TL, 0, 1) ** 1.7))
    d = np.maximum(d, np.where((u >= 38) & (u <= TU0 + TL + .5), w - np.abs(v), -99))
land = (d + cn) > 0
isl = np.zeros_like(land)
for cx, cy, rad in [(-80, 82, 3.4), (-66, 91, 2.2), (82, 80, 3.0), (71, 90, 2.0), (-84, -78, 2.6), (-70, -90, 3.2), (80, -84, 3.5), (90, -68, 2.0), (-93, 6, 1.8), (93, -8, 1.8)]:
    isl |= (np.hypot(dx - cx, dy - cy) + cn * 1.2) <= rad
isl &= ~land
e1, e2, e3, e4 = (gnoise(9, sd) * .7 + detail(3, 510 + sd) * .12 for sd in (31, 32, 33, 34))
inner = (r >= RIN0 + e1) & (r <= RIN1 + e2)
ridge = (r >= RRG0 + e3) & (r <= RRG1 + e4) & land

# ---------- реки и мосты ----------
rivers = np.zeros_like(land); bridges = np.zeros_like(land); ponds = np.zeros_like(land); river_paths = []; bridge_meta = []
def bridge_at(pts, i, hw):
    """Мост поперёк реки в точке pts[i]: полоса шириной 2*BW вдоль течения и длиной чуть больше ширины реки."""
    (x0, y0), (x1, y1) = pts[max(0, i - 2)], pts[min(len(pts) - 1, i + 2)]
    tx, ty = x1 - x0, y1 - y0; L = math.hypot(tx, ty); tx, ty = tx / L, ty / L          # вдоль реки
    cx, cy = pts[i]; al = (dx - cx) * tx + (dy - cy) * ty; ac = -(dx - cx) * ty + (dy - cy) * tx
    half = hw + .13                                        # мост как клетки — только над водой; берега остаются лугом
    m = (np.abs(al) <= BW) & (np.abs(ac) <= half)
    # направление моста в координатах игры (y вниз): поперёк реки
    bx, by = -ty, tx; ang = math.degrees(math.atan2(-by, bx)) % 180
    bridge_meta.append([round((cx + G0 / 2) * K, 2), round((G0 / 2 - cy) * K, 2), round(ang, 1), round(2 * half * K, 1), round(2 * BW * K, 1)])
    return m
for k, b in enumerate(RIV):
    pts = []
    for rr in np.arange(8.5, 56.1, 0.5):
        amp = 6.5 * math.sin(math.pi * (rr - 8.5) / (48 - 8.5)) if rr < 48 else 0
        pts.append(polar(rr, b + amp * math.sin(2 * math.pi * (rr - 8.5) / 15.0 + k * 2.1)))
    D = dist_poly(pts); river_paths.append(pts); rivers |= D < WR
    i = int(np.argmin([abs(math.hypot(*p) - 35.0) for p in pts])); bridges |= bridge_at(pts, i, WR)
    ponds |= disc(*pts[0], 1.3)
TRIV = [(45, 10.5), (50, 11.4), (55.5, 11.0), (60, 9.0), (64, 7.2), (68, 8.2), (72, 10.5), (75.5, 13.0), (79, 16.2), (82, 20.0)]
for a in AX:
    pts = smooth([to_xy(a, u, v) for u, v in TRIV], 10)
    D = dist_poly(pts); river_paths.append(pts); rivers |= D < WT
    ca, sa = math.cos(math.radians(a)), math.sin(math.radians(a))
    i = int(np.argmin([abs(p[0] * ca + p[1] * sa - 64.5) for p in pts])); bridges |= bridge_at(pts, i, WT)
    ponds |= disc(*to_xy(a, 45, 10.5), 1.15)
lakes = np.zeros_like(land); ln = fract(51, 20) * 1.0 + detail(3, 520) * .12
for a in AX:
    cx, cy = to_xy(a, 70, -10); lakes |= (np.hypot(dx - cx, dy - cy) + ln) <= 3.3
for a in TGATE:
    cx, cy = polar(40, a + 15); lakes |= (np.hypot(dx - cx, dy - cy) + ln) <= 3.5
water_in = (rivers | lakes | ponds) & land

# ---------- врата ----------
gates = np.zeros_like(land); gate_meta = []
for a in AX:
    u, v = local(a); gates |= (r >= RRG0 - 1.6) & (r <= RRG1 + 1.6) & (np.abs(v) <= GW) & (u > 0)
    c = polar((RRG0 + RRG1) / 2, a); gate_meta.append([0, a, round((c[0] + G0 / 2) * K, 2), round((G0 / 2 - c[1]) * K, 2), round((RRG1 - RRG0 + 3.2) * K, 1), round(2 * GW * K, 1)])
for a in TGATE:
    u, v = local(a); gates |= (r >= RIN0 - 1.6) & (r <= RIN1 + 1.6) & (np.abs(v) <= GWT) & (u > 0)
    c = polar((RIN0 + RIN1) / 2, a); gate_meta.append([1, a, round((c[0] + G0 / 2) * K, 2), round((G0 / 2 - c[1]) * K, 2), round((RIN1 - RIN0 + 3.2) * K, 1), round(2 * GWT * K, 1)])

# ---------- площади ----------
plaza = disc(0, 0, PT); sites = [('throne', (0.0, 0.0), PT)]
for a in AX: c = to_xy(a, 86.5, 0); plaza |= disc(*c, PG); sites.append(('gem_tooth', c, PG))
for a in TGATE: c = polar(33, a); plaza |= disc(*c, PG); sites.append(('gem_ring', c, PG))

# ---------- леса и скалы ----------
fn = fract(71, 30) + detail(6, 531) * .16 + detail(2.2, 532) * .07
zone3 = r < R3; ringz = (r > RIN1) & (r < ROB); teethz = r > RRG1
thr = np.where(ringz, .24, np.where(teethz, .34, .55))
forest = land & (fn > thr)
hn = fract(91, 16) + detail(4, 541) * .05
hills = land & (hn > .62) & ~zone3
clear = near(gates, 2.2) | near(bridges, 2.2) | near(plaza, 2.0)
forest &= ~clear
hills &= ~(clear | near(rivers | lakes | ponds, 1.6) | near(inner | ridge, 2.5))
for a in AX: u, v = local(a); hills &= ~(u > 80)
hills = ndimage.binary_opening(hills, iterations=4)
# мелкие камни — отдельные валуны среди лугов (только вблизи видны)
rocks = land & (detail(1.6, 551) > .86) & ~forest & ~near(gates | bridges | plaza, 1.2) & ~near(rivers | lakes | ponds, .5) & ~zone3
rocks = ndimage.binary_opening(rocks, iterations=1)
isl_forest = isl & (fn > .1)

# ---------- типы: 0 море, 1 луг, 2 лес, 3 горы, 4 снег, 5 вода, 6 мост, 7 врата, 8 площадь, 9 остров ----------
T = np.zeros((N, N), np.uint8)
T[isl] = 9; T[land] = 1; T[forest] = 2; T[hills | rocks] = 3; T[inner | ridge] = 3
sn = gnoise(10, 131)
T[inner & (np.abs(r - (RIN0 + RIN1) / 2) < 1.35 + sn * .5)] = 4
T[ridge & (np.abs(r - (RRG0 + RRG1) / 2) < .9 + sn * .9) & (gnoise(22, 77) > -.15)] = 4
T[plaza] = 8
T[water_in] = 5
T[gates & land & (T != 5)] = 7
T[bridges & land] = 6
T[plaza & (r < PT + .2)] = 8
print('типы', {int(k): int((T == k).sum()) for k in np.unique(T)}, round(time.time() - t0, 1), 'c')

# ---------- зоны и проверка связности ----------
Z = np.zeros((N, N), np.uint8); walk = np.isin(T, [1, 2, 6, 7, 8])
st8 = np.ones((3, 3))
def zone_of(cx, cy):
    rr = math.hypot(cx, cy); aa = math.degrees(math.atan2(cy, cx)) % 360
    if rr > (RRG0 + RRG1) / 2: return int(np.argmin([abs(angdiff(aa, a)) for a in AX])) + 1
    if rr > (RIN0 + RIN1) / 2: return int(aa // 120) % 3 + 7
    return 10
lab, n = ndimage.label(walk & (T != 6) & (T != 7), structure=st8)
cxs = ndimage.mean(dx, lab, range(1, n + 1)); cys = ndimage.mean(dy, lab, range(1, n + 1)); zs = np.array([0] + [zone_of(a, b) for a, b in zip(cxs, cys)], np.uint8)
Z = zs[lab]
m = walk & ((T == 6) | (T == 7)); rr_ = r[m]; aa_ = th[m]
zz = np.where(rr_ > (RRG0 + RRG1) / 2, np.argmin(np.abs(angdiff(aa_[:, None], np.array(AX)[None, :])), 1) + 1, np.where(rr_ > (RIN0 + RIN1) / 2, (aa_ // 120).astype(int) % 3 + 7, 10))
Z[m] = zz
ok = True
lab, n = ndimage.label(walk, structure=st8); cnt = np.bincount(lab[walk]); main = cnt.argmax()
print('проходимых клеток', int(walk.sum()), '| вне главной области', int((walk & (lab != main)).sum()), '| кусков', n)
stray = walk & (lab != main)
if stray.any(): T[stray] = 3; walk = np.isin(T, [1, 2, 6, 7, 8]); Z[stray] = 0; print(' отрезанные клетки превращены в камни:', int(stray.sum())); stray = np.zeros_like(stray)
lab2, n2 = ndimage.label(walk & (T != 7), structure=st8); cls = lambda z: 'ring' if 7 <= z <= 9 else int(z)
big = []
for i in range(1, n2 + 1):
    mm = lab2 == i; s = int(mm.sum())
    if s < 50: continue
    kinds = {cls(z) for z in np.unique(Z[mm]) if z}; big.append((s, kinds))
    if len(kinds) > 1: ok = False; print('УТЕЧКА в обход врат:', kinds, s)
print('областей при закрытых вратах (крупных):', len(big), sorted([b[0] for b in big], reverse=True))
lab3, n3 = ndimage.label(walk & (T != 7) & (T != 6), structure=st8); sz = np.bincount(lab3.ravel())[1:]
print('областей при закрытых вратах и мостах (крупных):', int((sz >= 50).sum()), sorted([int(s) for s in sz if s >= 50], reverse=True))
for z in range(1, 11): print(' зона', z, 'проходимых', int((walk & (Z == z)).sum()), 'луг', int(((T == 1) & (Z == z)).sum()))
print('ПРОВЕРКА:', 'OK' if ok and int(stray.sum()) == 0 else 'ЕСТЬ ЗАМЕЧАНИЯ (утечки или острова проходимых клеток)')
np.save(OUT + 'big_grid.npy', T); np.save(OUT + 'big_zone.npy', Z); np.save(OUT + 'big_stray.npy', stray)
meta = {'sites': [[k, round((c[0] + G0 / 2) * K, 2), round((G0 / 2 - c[1]) * K, 2), round(rad * K, 1)] for k, c, rad in sites], 'gates': gate_meta, 'bridges': bridge_meta,
        'rivers': [[[round((p[0] + G0 / 2) * K, 1), round((G0 / 2 - p[1]) * K, 1)] for p in pts] for pts in river_paths]}
json.dump(meta, open(OUT + 'big_meta.json', 'w'))
print('готово', round(time.time() - t0, 1), 'c')
