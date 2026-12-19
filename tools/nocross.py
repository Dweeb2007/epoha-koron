"""Убирает крестики и полумесяцы с крыш на перерисованных листах зданий.

Правило стиля: на крышах и башнях нет религиозных символов, навершие — простой золотой шпиль или шар.
В запросе к ChatGPT это написано, но он выполняет не всегда: крест остаётся или превращается в крест из шариков,
полумесяц остаётся или замыкается в кольцо.
Такие листы правятся здесь, до `citysheets.py apply`: у креста убирается перекладина, остаётся шпиль;
полумесяц срезается, остаётся шар, на котором он стоял, или на его место ставится копия соседнего навершия-шара.

    python3 -B tools/nocross.py <папка с city_<народ>_<здание>_new.png> <папка для исправленных листов>
    python3 -B tools/citysheets.py apply <папка для исправленных листов>

Исходные листы владельца не меняются: исправленные копии пишутся в отдельную папку (только те листы, что в таблице FIX).
Координаты в таблице — внутри клетки 512x512 (лист 1536x1024 — сетка 3x2, эпохи 1..5 слева направо, сверху вниз).

Восемь видов правки:
  ('roof', x0,y0,x1,y1)             золотой крестик стоит на фоне крыши: внутри рамки ищется золотое пятно, перекладина
                                     находится сама, её место закрашивается соседней черепицей;
  ('sky',  x0,x1, y0,y1, yref)      крест на фоне неба: строки y0..y1 в полосе x0..x1 заменяются строкой yref,
                                     где от навершия есть только стержень (получается стержень с шаром наверху);
  ('ball', x0,x1, y0,y1, cx,cy,rx,ry) крест из шаров на фоне неба: в строках y0..y1 остаётся только то, что внутри овала
                                     (средний шар), боковые шары стираются.
  ('cap',  x0,x1, ytop,ycut, cx,cy,rx,ry) полумесяц (или кольцо) стоит на шаре на фоне неба: строки ytop..ycut в полосе x0..x1
                                     стираются, верх шара под ними скругляется по овалу (центр cx,cy, полуоси rx,ry);
  ('cut',  x0,y0,x1,y1[, k,b])      стереть в рамке всё (или только то, что выше прямой y = k*x + b) — остатки рогов над коньком;
  ('orb', x0,x1,yref[,r,sl,sr,k,b]) крест на фоне неба → гладкий шар на коротком стержне (основной способ с 19.12):
                                    всё в рамке выше строки yref стирается и рисуется шар цветами самого навершия;
  ('disc', cx,cy,rx,ry)             золотой диск с прорезным крестом: тёмные прорези внутри овала заливаются золотом;
  ('swap', x0,y0,x1,y1, sx0,sy0,sx1,sy1, dx,dy) навершие целиком — полумесяц: рамка x0,y0..x1,y1 стирается (в ней должно быть только
                                     небо и само навершие), на его место кладётся копия соседнего навершия-шара из рамки
                                     sx0,sy0..sx1,sy1, сдвинутая на dx,dy.
Найти кресты-навершия на фоне неба помогает `python3 -B tools/nocross.py --find <папка с листами> <лист.jpg>`:
печатает готовые строки 'sky' для таблицы FIX и собирает увеличенные вырезки найденного (решать, что из них крест, — глазами).
После правки смотреть глазами: `python3 -B tools/nocross.py ... --view out.png` собирает «было / стало» крупно.
Трилистники (три шара или три лепестка на ножке), лилии и орлы — не кресты, их не трогаем.
Нужны numpy, Pillow и OpenCV (pip install opencv-python-headless).
"""
import sys, os
import numpy as np, cv2
from PIL import Image

FIX = {
    ('fra', 'hall', 3): [('roof', 272, 170, 293, 198), ('roof', 326, 154, 347, 182), ('roof', 379, 139, 400, 167)],
    ('fra', 'hall', 4): [('roof', 255, 192, 278, 218), ('roof', 308, 178, 330, 204), ('roof', 362, 167, 383, 192)],
    ('fra', 'hall', 5): [('roof', 252, 182, 274, 209), ('roof', 295, 171, 317, 197), ('roof', 336, 160, 358, 186),
                         ('roof', 378, 148, 399, 174)],
    ('hre', 'gate', 3): [('sky', 204, 241, 80, 93, 97)],
    ('hre', 'gate', 5): [('sky', 208, 236, 116, 128, 129)],
    ('hre', 'clan', 5): [('ball', 240, 288, 123, 140, 264.0, 131.5, 7.4, 10.0)],
    # 19.12: кольцо на куполе ворот аббасидов, полумесяцы на чертоге и воротах Мали
    ('abb', 'gate', 5): [('cap', 248, 278, 100, 126, 263.0, 130.5, 6.0, 4.0)],
    ('mal', 'hall', 4): [('cap', 290, 326, 56, 82, 308.0, 92.5, 11.5, 10.0), ('cap', 205, 238, 90, 115, 221.5, 124.5, 11.0, 9.0),
                         ('cap', 355, 388, 88, 112, 371.0, 120.5, 10.5, 8.0)],
    ('mal', 'hall', 5): [('cap', 289, 326, 50, 78, 307.5, 89.0, 12.0, 10.5), ('cap', 203, 237, 88, 112, 219.5, 122.0, 11.0, 9.5),
                         ('cap', 350, 383, 90, 112, 366.5, 121.5, 10.5, 9.0)],
    ('mal', 'gate', 4): [('cut', 276, 196, 290, 201, 0.42, 79.5), ('cut', 302, 196, 316, 200), ('cut', 305, 196, 316, 206),
                         ('swap', 276, 160, 316, 195, 222, 156, 243, 176, 62, 23)],
    ('mal', 'gate', 5): [('cut', 277, 150, 290, 158), ('cut', 280, 150, 290, 160, 0.45, 33.5), ('swap', 248, 114, 288, 155, 214, 136, 233, 154, 46, 5)],
    # 19.12, Византия: кресты-навершия → шар на стержне (рамки напечатаны режимом --find и проверены глазами)
    ('byz', 'academy', 4): [('orb', 253, 283, 124)],
    ('byz', 'clan', 4): [('orb', 240, 280, 183)],
    ('byz', 'clan', 5): [('orb', 246, 286, 129)],
    ('byz', 'farm', 5): [('orb', 276, 301, 134)],
    ('byz', 'gate', 2): [('orb', 269, 302, 187)],
    ('byz', 'gate', 3): [('orb', 270, 301, 158)],
    ('byz', 'gate', 4): [('orb', 252, 286, 126)],
    ('byz', 'gate', 5): [('orb', 254, 286, 101)],
    ('byz', 'siege', 5): [('orb', 279, 303, 136)],
    ('byz', 'stable', 4): [('orb', 212, 242, 173), ('orb', 341, 370, 140)],
    ('byz', 'stable', 5): [('orb', 284, 310, 154)],
    ('byz', 'tavern', 4): [('orb', 298, 329, 146)],
    ('byz', 'trade', 3): [('orb', 255, 279, 153)],
    ('byz', 'trade', 5): [('orb', 259, 286, 137)],
    ('byz', 'wall', 3): [('orb', 63, 87, 221), ('orb', 256, 280, 294)],
    ('byz', 'wall', 5): [('orb', 61, 85, 202), ('orb', 260, 285, 277)],
    ('byz', 'watch', 2): [('orb', 236, 275, 82)],
    ('byz', 'watch', 4): [('orb', 237, 272, 80)],
    # кресты из шаров на коньке фермы и каменный крест на щипце рудника стоят вплотную к крыше:
    # стержень задан явно (sl, sr), а линия (k, b) бережёт черепицу справа
    ('byz', 'farm', 4): [('orb', 194, 224, 192, 6.0, 200, 212, -0.35, 264.2),
                         ('orb', 254, 291, 176, 6.0, 267, 279, -0.43, 294.1),
                         ('orb', 317, 349, 162, 6.0, 329, 339, -0.5, 333.0)],
    ('byz', 'mine', 2): [('orb', 178, 222, 193, 8.5, 189, 202, -0.235, 238.2)],
    # золотые диски с прорезным крестом на коньке лесопилки: прорези заливаются золотом
    ('byz', 'lumber', 4): [('disc', 191.8, 183.3, 9.5, 11.0), ('disc', 323.2, 146.0, 9.5, 11.0)],
}


def gold_mask(a):
    hsv = cv2.cvtColor(np.ascontiguousarray(a[..., :3]), cv2.COLOR_RGB2HSV)
    h, s, v = [hsv[..., i].astype(int) for i in range(3)]
    return ((h >= 12) & (h <= 28) & (s > 150) & (v > 150) & (a[..., 3] > 200)).astype(np.uint8)


def fix_roof(a, x0, y0, x1, y1):
    """золотой крестик на фоне крыши → шпиль"""
    g = gold_mask(a)[y0:y1 + 1, x0:x1 + 1]
    n, lab, st, _ = cv2.connectedComponentsWithStats(g, connectivity=8)
    if n < 2:
        raise SystemExit(f'в рамке {x0},{y0},{x1},{y1} нет золотого пятна')
    i = 1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA]))
    bx, by, bw, bh, _ = [int(v) for v in st[i]]
    m = lab == i
    ext = {}
    for r in range(by, by + bh):
        xs = np.where(m[r])[0]
        ext[r] = (int(xs.min()), int(xs.max()))
    wid = {r: e[1] - e[0] + 1 for r, e in ext.items()}
    up = [r for r in ext if r < by + bh * 0.7]
    mx = max(wid[r] for r in up)
    arms = [r for r in up if wid[r] >= 0.7 * mx]
    a0, a1 = arms[0], arms[-1]
    below = [r for r in range(a1 + 2, min(a1 + 7, by + bh))]
    ref = min(below, key=lambda r: (wid[r], r))          # самая узкая строка под перекладиной — чистый стержень
    sx0, sx1 = ext[ref]
    # 1) крыша без верхней части креста: закрасить всё пятно выше ref (с запасом на тёмную обводку)
    mask = np.zeros(a.shape[:2], np.uint8)
    big = cv2.dilate(m.astype(np.uint8), np.ones((5, 5), np.uint8))
    t0 = max(0, by - 2)
    mask[y0 + t0:y0 + ref, x0:x1 + 1] = big[t0:ref, :] * 255
    roof = cv2.inpaint(np.ascontiguousarray(a[..., :3]), mask, 3, cv2.INPAINT_TELEA)
    out = a.copy()
    # 2) в строках перекладины (с запасом в 2 строки сверху) — крыша, по центру — стержень из строки ref
    X0, X1 = x0 + max(0, bx - 3), x0 + min(g.shape[1] - 1, bx + bw + 2)
    for r in range(a0 - 2, ref):
        Y = y0 + r
        out[Y, X0:X1 + 1, :3] = roof[Y, X0:X1 + 1]
        out[Y, x0 + sx0 - 1:x0 + sx1 + 2] = a[y0 + ref, x0 + sx0 - 1:x0 + sx1 + 2]
    return out, f'перекладина y{y0 + a0}..{y0 + a1}, стержень x{x0 + sx0}..{x0 + sx1} (как в строке {y0 + ref})'


def fix_sky(a, x0, x1, y0, y1, yref):
    """крест на фоне неба → стержень с шаром: строки перекладины заменить строкой, где только стержень"""
    out = a.copy()
    out[y0:y1 + 1, x0:x1 + 1] = a[yref, x0:x1 + 1][None, :, :]
    return out, f'строки y{y0}..{y1} ← строка {yref}'


def fix_ball(a, x0, x1, y0, y1, cx, cy, rx, ry):
    """крест из шаров на фоне неба → два шара друг над другом: боковые шары стереть"""
    out = a.copy()
    ys, xs = np.mgrid[y0:y1 + 1, x0:x1 + 1]
    d = ((xs - cx) / rx) ** 2 + ((ys - cy) / ry) ** 2
    k = np.clip((1.15 - d) / 0.3, 0, 1)                   # мягкий край овала
    out[y0:y1 + 1, x0:x1 + 1, 3] = (a[y0:y1 + 1, x0:x1 + 1, 3] * k).astype(np.uint8)
    return out, f'строки y{y0}..{y1}: оставлен овал ({cx},{cy}) {rx}x{ry}'


def fix_cap(a, x0, x1, ytop, ycut, cx, cy, rx, ry):
    """полумесяц или кольцо на шаре (фон — небо) → просто шар: срезать всё выше шара и скруглить его верх"""
    out = a.copy()
    out[ytop:ycut + 1, x0:x1 + 1, 3] = 0
    for r in range(ycut + 1, int(cy - ry * 0.35) + 1):
        t = 1 - ((r - cy) / ry) ** 2
        half = rx * (t ** 0.5) if t > 0 else 0.0
        xs = np.arange(x0, x1 + 1)
        k = np.clip(half - np.abs(xs - cx) + 0.5, 0, 1)
        out[r, x0:x1 + 1, 3] = (out[r, x0:x1 + 1, 3] * k).astype(np.uint8)
    # след от ножки полумесяца на макушке шара: две верхние строки красим цветом третьей
    for r in (ycut + 2, ycut + 1):
        out[r, x0:x1 + 1, :3] = out[ycut + 3, x0:x1 + 1, :3]
    return out, f'срезано y{ytop}..{ycut}, верх шара скруглён'


def fix_swap(a, x0, y0, x1, y1, sx0, sy0, sx1, sy1, dx, dy):
    """навершие-полумесяц (фон — небо) → копия соседнего навершия-шара из той же картинки"""
    out = a.copy()
    out[y0:y1 + 1, x0:x1 + 1, 3] = 0
    src = a[sy0:sy1 + 1, sx0:sx1 + 1].astype(np.float32)
    dst = out[sy0 + dy:sy1 + dy + 1, sx0 + dx:sx1 + dx + 1].astype(np.float32)
    sa = src[..., 3:4] / 255.0
    da = dst[..., 3:4] / 255.0
    oa = sa + da * (1 - sa)
    rgb = np.where(oa > 0, (src[..., :3] * sa + dst[..., :3] * da * (1 - sa)) / np.maximum(oa, 1e-6), 0)
    out[sy0 + dy:sy1 + dy + 1, sx0 + dx:sx1 + dx + 1, :3] = np.clip(rgb, 0, 255).astype(np.uint8)
    out[sy0 + dy:sy1 + dy + 1, sx0 + dx:sx1 + dx + 1, 3] = np.clip(oa[..., 0] * 255, 0, 255).astype(np.uint8)
    return out, f'стёрто x{x0}..{x1} y{y0}..{y1}, поставлена копия навершия со сдвигом {dx},{dy}'


def fix_cut(a, x0, y0, x1, y1, k=0.0, b=1e9):
    """стереть в рамке всё, что выше прямой y = k*x + b (без k и b — всю рамку): остатки рогов полумесяца над коньком"""
    out = a.copy()
    ys, xs = np.mgrid[y0:y1 + 1, x0:x1 + 1]
    m = ys < k * xs + b
    al = out[y0:y1 + 1, x0:x1 + 1, 3]
    al[m] = 0
    return out, f'стёрто в рамке x{x0}..{x1} y{y0}..{y1}'


def fix_disc(a, cx, cy, rx, ry, gmax=140):
    """золотой диск с прорезным крестом → гладкий диск: тёмные прорези внутри овала заливаются соседним золотом"""
    out = a.copy()
    ys, xs = np.mgrid[0:a.shape[0], 0:a.shape[1]]
    inside = ((xs - cx) / rx) ** 2 + ((ys - cy) / ry) ** 2 <= 1.0
    dark = inside & (a[..., 1] < gmax) & (a[..., 3] > 200)
    mask = cv2.dilate(dark.astype(np.uint8), np.ones((3, 3), np.uint8)) * 255
    mask[~inside] = 0
    fill = cv2.inpaint(np.ascontiguousarray(a[..., :3]), mask, 3, cv2.INPAINT_TELEA)
    out[..., :3][mask > 0] = fill[mask > 0]
    return out, f'в овале ({cx},{cy}) залито {int((mask > 0).sum())} точек'


def fix_orb(a, x0, x1, yref, r=None, sl=None, sr=None, k=0.0, b=1e9):
    """крест-навершие на фоне неба → гладкий шар на коротком стержне.
    Всё в рамке x0..x1 выше строки yref стирается (с k, b — только выше линии y = k·x + b, чтобы не задеть крышу рядом),
    стержень — повтор строки yref (кусок sl..sr; без них берётся сплошной кусок у оси рамки), шар рисуется цветами
    самого навершия (тёмный, средний, светлый — из его же точек), свет слева сверху, как на всех картинках."""
    out = a.copy()
    H, W = a.shape[:2]
    Y, X = np.mgrid[0:H, 0:W]
    above = Y < k * X + b
    al = (a[..., 3] > 110) & above
    auto = sl is None
    if auto:
        xc0 = (x0 + x1) // 2
        row = al[yref]
        cand = [x for x in range(x0, x1 + 1) if row[x]]
        if not cand:
            return out, f'в строке {yref} нет стержня — пропущено'
        sl = sr = min(cand, key=lambda x: abs(x - xc0))
        while sl > x0 and row[sl - 1]:
            sl -= 1
        while sr < x1 and row[sr + 1]:
            sr += 1
    yt = yref
    while yt > 2 and al[yt - 1, x0:x1 + 1].any():
        yt -= 1
    reg = (X >= x0) & (X <= x1) & (Y >= yt - 3) & (Y < yref) & above
    px = a[reg & (a[..., 3] > 200)][:, :3].astype(np.float32)
    if len(px) < 12:
        return out, 'навершие не найдено — пропущено'
    order = np.argsort(px @ np.array([0.3, 0.59, 0.11], np.float32))
    n = len(order)
    dark = px[order[:max(1, n // 5)]].mean(0)
    mid = px[order[int(n * .40):max(int(n * .40) + 1, int(n * .65))]].mean(0)
    light = px[order[int(n * .9):]].mean(0)
    out[reg] = 0
    if r is None:
        r = float(np.clip((x1 - x0 - 3) * 0.24, 4.0, 8.5))
    xc = (sl + sr + 1) / 2.0
    yc = yref - r * 0.78                                   # шар садится прямо на остаток стержня над воротником
    L = np.array([-0.50, -0.58, 0.64]); L /= np.linalg.norm(L)

    def shade(u, v, z, gloss=0.5):
        t = 0.16 + 0.84 * max(0.0, u * L[0] + v * L[1] + z * L[2])
        c = dark + (mid - dark) * (t * 2) if t < .5 else mid + (light - mid) * ((t - .5) * 2)
        sp = max(0.0, u * Hh[0] + v * Hh[1] + z * Hh[2]) ** 28
        return c + (255 - c) * gloss * sp

    Hh = L + np.array([0, 0, 1.0]); Hh /= np.linalg.norm(Hh)
    m = 1 if auto else 0                                   # у найденного стержня берём и сглаженные края
    for y in range(int(np.floor(yc)), yref):               # шейка под шаром — повтор строки стержня
        out[y, sl - m:sr + 1 + m] = a[yref, sl - m:sr + 1 + m]
    N = 4
    for y in range(int(yc - r - 1), int(yc + r + 2)):
        for x in range(int(xc - r - 1), int(xc + r + 2)):
            cov, col = 0, np.zeros(3)
            for j in range(N):
                for i in range(N):
                    u, v = (x + (i + .5) / N - xc) / r, (y + (j + .5) / N - yc) / r
                    d2 = u * u + v * v
                    if d2 > 1:
                        continue
                    col += shade(u, v, (1 - d2) ** .5)
                    cov += 1
            if cov:
                A = cov / N ** 2
                c = col / cov
                d = out[y, x].astype(np.float32)
                da = d[3] / 255.0
                oa = A + da * (1 - A)
                out[y, x, :3] = np.clip((c * A + d[:3] * da * (1 - A)) / oa, 0, 255)
                out[y, x, 3] = int(round(oa * 255))
    # обрывки перекладины в строках у основания: всё, что в рамке не примыкает к стержню
    gone = 0
    for y in range(yref, min(H, yref + 5)):
        row = (out[y, :, 3] > 40) & above[y]
        l = rr = int(xc)
        if not row[l]:
            continue
        while l > x0 and row[l - 1]:
            l -= 1
        while rr < x1 and row[rr + 1]:
            rr += 1
        for x in list(range(x0, l - 1)) + list(range(rr + 2, x1 + 1)):
            if out[y, x, 3] and above[y, x]:
                out[y, x] = 0
                gone += 1
    # заусенцы: точки сбоку от стержня, под которыми пусто (у воротника под точкой всегда есть опора)
    for y in range(min(H - 3, yref + 4), yref - 1, -1):
        for x in list(range(x0, sl - 1)) + list(range(sr + 2, x1 + 1)):
            if out[y, x, 3] and above[y, x] and out[y + 1, x, 3] <= 40 and out[y + 2, x, 3] <= 40:
                out[y, x] = 0
                gone += 1
    # и обрывки, повисшие в воздухе рядом с навершием
    wx0, wy0, wx1, wy1 = max(0, x0 - 4), max(0, yt - 4), min(W, x1 + 5), min(H, yref + 7)
    n, lab, st, _ = cv2.connectedComponentsWithStats((out[..., 3] > 40).astype(np.uint8), connectivity=4)
    main = 1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA])) if n > 1 else 0
    for i in range(1, n):
        x, y, w, h, ar = [int(v) for v in st[i]]
        if i != main and x >= wx0 and y >= wy0 and x + w <= wx1 and y + h <= wy1:
            isl = (lab == i).astype(np.uint8)
            halo = (cv2.dilate(isl, np.ones((3, 3), np.uint8)) > 0) & (out[..., 3] <= 40)
            out[(isl > 0) | halo] = 0
            gone += ar
    return out, f'шар r={r:.1f} в ({xc:.1f},{yc:.1f}), стержень x{sl}..{sr}, стёрто y{yt - 3}..{yref - 1}, обрывков {gone} т.'


KIND = {'orb': fix_orb, 'roof': fix_roof, 'sky': fix_sky, 'ball': fix_ball, 'cap': fix_cap, 'swap': fix_swap, 'cut': fix_cut, 'disc': fix_disc}


def zoom(a, box, z=8):
    x0, y0, x1, y1 = box
    c = Image.fromarray(a[y0:y1, x0:x1])
    bg = Image.new('RGBA', c.size, (74, 80, 100, 255))
    bg.alpha_composite(c)
    return bg.resize((c.width * z, c.height * z), Image.NEAREST).convert('RGB')


def find(src, out):
    """Ищет навершия-кресты на фоне неба: узкие выступы верхнего края силуэта с профилем «узко — широко — узко».
    Печатает рамки для таблицы FIX (в строке 'sky' первые два числа и последнее — это x0, x1, yref правки 'orb') и собирает увеличенный лист, чтобы решить глазами,
    что из найденного действительно крест (шпиль с шаром на кольце тоже попадается). Кресты на фоне крыши не находит."""
    import glob, re
    from PIL import ImageDraw, ImageFont
    try:
        font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 13)
    except OSError:
        font = ImageFont.load_default()
    found = []
    for p in sorted(glob.glob(os.path.join(src, 'city_*_new.png'))):
        m = re.match(r'city_([a-z]+)_([a-z]+)_new', os.path.basename(p))
        civ, t = m.group(1), m.group(2)
        im = np.array(Image.open(p).convert('RGBA'))
        for e in range(1, 6):
            cx, cy = ((e - 1) % 3) * 512, ((e - 1) // 3) * 512
            a = im[cy:cy + 512, cx:cx + 512]
            A = a[..., 3] > 110
            top = np.where(A.any(0), A.argmax(0), 512)          # верхний край силуэта по столбцам
            x = 3
            while x < 509:
                yt = int(top[x])
                if yt >= 500 or yt > top[max(0, x - 10):x + 11].min():
                    x += 1
                    continue
                x1 = x
                while x1 < 508 and top[x1 + 1] == yt:           # плоская макушка выступа
                    x1 += 1
                xc = (x + x1) // 2
                wid, ext = [], []
                for r in range(yt, min(512, yt + 46)):          # ширина сплошного куска вокруг оси выступа
                    cols = [c for c in (xc, xc - 1, xc + 1, xc - 2, xc + 2) if 0 <= c < 512 and A[r, c]]
                    if not cols:
                        wid.append(0); ext.append((xc, xc)); continue
                    l = rr = cols[0]
                    while l > 0 and A[r, l - 1] and xc - l < 45:
                        l -= 1
                    while rr < 511 and A[r, rr + 1] and rr - xc < 45:
                        rr += 1
                    wid.append(rr - l + 1); ext.append((l, rr))
                wid = np.array(wid)
                best = None
                for r0 in range(2, len(wid) - 3):               # перекладина: самая верхняя широкая и невысокая полоса
                    wm = wid[r0]
                    if wm < 9 or wm > 60:
                        continue
                    b0 = r0
                    while b0 > 0 and wid[b0 - 1] >= 0.72 * wm:
                        b0 -= 1
                    b1 = r0
                    while b1 < len(wid) - 1 and wid[b1 + 1] >= 0.72 * wm:
                        b1 += 1
                    if wid[b0:b1 + 1].max() > wm:
                        continue
                    above, below = wid[:b0], wid[b1 + 1:b1 + 7]
                    if len(above) < 2 or len(below) < 2 or above.mean() > 0.62 * wm or below.min() > 0.6 * wm:
                        continue
                    if not (2 <= b1 - b0 + 1 <= 0.66 * wm):
                        continue
                    l = min(q[0] for q in ext[b0:b1 + 1]); rr = max(q[1] for q in ext[b0:b1 + 1])
                    best = (yt + b0, yt + b1, yt + b1 + 1 + int(np.argmin(below)), l, rr)
                    break
                if best:
                    b0, b1, ref, l, rr = best
                    found.append((civ, t, e, l, rr, yt, b0, b1, ref, a.copy()))
                x = x1 + 1
    print(len(found), 'кандидатов (проверить глазами, нужные строки перенести в FIX):')
    C = 190
    cols = 8
    o = Image.new('RGB', (cols * C, max(1, (len(found) + cols - 1) // cols) * C), (30, 30, 36))
    d = ImageDraw.Draw(o)
    for k, (civ, t, e, l, rr, yt, b0, b1, ref, a) in enumerate(found):
        print(f"  #{k:<3} ('{civ}', '{t}', {e}): ('sky', {l - 2}, {rr + 2}, {b0 - 1}, {b1 + 1}, {ref}),")
        X0, Y0, X1, Y1 = max(0, l - 9), max(0, yt - 6), min(512, rr + 10), min(512, ref + 14)
        z = max(2, min(8, (C - 8) // max(X1 - X0, Y1 - Y0 + 3)))
        o.paste(zoom(a, (X0, Y0, X1, Y1), z), ((k % cols) * C + 3, (k // cols) * C + 18))
        d.text(((k % cols) * C + 3, (k // cols) * C + 2), f'#{k} {t} {e}', font=font, fill=(255, 255, 255))
    o.save(out, quality=90)
    print('лист', out, o.size)


def main():
    if '--find' in sys.argv:
        rest = [x for x in sys.argv[1:] if x != '--find']
        return find(rest[0], rest[1])
    args = [x for x in sys.argv[1:] if not x.startswith('--')]
    view = None
    if '--view' in sys.argv:
        view = sys.argv[sys.argv.index('--view') + 1]
        args.remove(view)
    src, dst = args[0], args[1]
    os.makedirs(dst, exist_ok=True)
    sheets, shots = {}, []
    for (civ, t, e), ops in FIX.items():
        name = f'city_{civ}_{t}_new.png'
        p = os.path.join(src, name)
        if not os.path.exists(p):
            continue
        if name not in sheets:
            sheets[name] = np.array(Image.open(p).convert('RGBA'))
        im = sheets[name]
        cx, cy = ((e - 1) % 3) * 512, ((e - 1) // 3) * 512
        a = im[cy:cy + 512, cx:cx + 512].copy()
        before = a.copy()
        for op in ops:
            a, msg = KIND[op[0]](a, *op[1:])
            print(f'{civ} {t} {e} {op[0]}: {msg}')
            if op[0] == 'roof':
                box = (op[1] - 6, op[2] - 6, op[3] + 7, op[4] + 7)
            elif op[0] == 'cap':
                box = (op[1] - 6, op[3] - 4, op[2] + 7, op[4] + 34)
            elif op[0] == 'cut':
                box = (op[1] - 30, op[2] - 40, op[3] + 30, op[4] + 14)
            elif op[0] == 'orb':
                box = (op[1] - 8, op[3] - 46, op[2] + 9, op[3] + 14)
            elif op[0] == 'disc':
                box = (int(op[1] - op[3]) - 10, int(op[2] - op[4]) - 10, int(op[1] + op[3]) + 12, int(op[2] + op[4]) + 12)
            elif op[0] == 'swap':
                box = (min(op[1], op[5]) - 6, min(op[2], op[6]) - 6, max(op[3], op[7]) + 7, max(op[4], op[8] + op[10]) + 16)
            else:
                box = (op[1] - 4, op[3] - 16, op[2] + 5, op[4] + 14)
            shots.append((f'{civ} {t} {e}', box, before, None))
        for k in range(len(shots)):
            if shots[k][3] is None and shots[k][0] == f'{civ} {t} {e}':
                shots[k] = (shots[k][0], shots[k][1], before, a)
        im[cy:cy + 512, cx:cx + 512] = a
    for name, im in sheets.items():
        Image.fromarray(im).save(os.path.join(dst, name))
        print('записан', os.path.join(dst, name))
    if view and shots:
        from PIL import ImageDraw, ImageFont
        try:
            font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 13)
        except OSError:
            font = ImageFont.load_default()
        tiles = []
        for title, box, b, a in shots:
            zb, za = zoom(b, box), zoom(a, box)
            t = Image.new('RGB', (zb.width * 2 + 12, zb.height + 18), (30, 30, 36))
            t.paste(zb, (0, 18)); t.paste(za, (zb.width + 12, 18))
            ImageDraw.Draw(t).text((4, 1), title + '   было / стало', font=font, fill=(255, 255, 255))
            tiles.append(t)
        cols = 3
        W = max(t.width for t in tiles) + 10
        H = max(t.height for t in tiles) + 10
        o = Image.new('RGB', (cols * W, ((len(tiles) + cols - 1) // cols) * H), (30, 30, 36))
        for k, t in enumerate(tiles):
            o.paste(t, ((k % cols) * W, (k // cols) * H))
        o.save(view)
        print('просмотр', view, o.size)


if __name__ == '__main__':
    main()
