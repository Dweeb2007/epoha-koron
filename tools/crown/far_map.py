# «Картина издалека» (docs/img/world_map.webp и world_map_lo.webp) — собирается из самой игры, без ChatGPT.
# Зачем: раньше это была картина от ChatGPT 1024x1024, растянутая вчетверо, — размытая и в старом стиле. Теперь картина сложена
# из тех же текстур и спрайтов, что и карта вблизи, поэтому стиль тот же, а берега, реки, леса и горы стоят ровно там, где в игре.
#
# Картин две:
#   world_map.webp (4096 px)    — «подробная»: видна, пока карта на экране крупнее ~1750 точек (регион, зубец);
#   world_map_lo.webp (1536 px) — «обзорная» (ключ --bold): вся корона целиком. На ней всё крупнее и жирнее — деревья, горы, реки,
#                                 мосты, светлая кайма берега, — иначе на маленькой картинке они сливаются в рябь.
#   Игра плавно меняет одну на другую (drawMap в docs/index.html).
#
# Три шага на каждую картину (из корня репозитория; для второго нужна папка с тестовой обвязкой bigbase.py):
#   1) python3 tools/crown/far_map.py --land /tmp/far_land.json [--bold]     сетка для картины: реки и озёра шире настоящих
#   2) python3 tools/crown/refs/clean_copy.py ;  FAR_LAND=/tmp/far_land.json FAR_OUT=/tmp/far_ground.png python3 far_ground.py
#                                                                             игра сама рисует землю всей карты (4800x4800, 4 px на клетку)
#   3) python3 tools/crown/far_map.py /tmp/far_ground.png [папка] [--bold]   поверх земли — спрайты, результат в docs/img/
#
# Что делает шаг 3: расставляет те же спрайты, что и вблизи, только крупнее и реже, чтобы издалека они читались:
#   деревья по клеткам леса, горы по хребтам (у края низкие валуны, в глубине высокие вершины, на снежных клетках — со снегом),
#   мосты вдвое крупнее настоящих. Спрайты не закрывают реки, озёра, долины врат и площади: рядом с ними они мельче.
#   Открытое море выровнено (вблизи на нём крупные пятна, издалека они рябят), вдоль берегов — светлая кайма.
# Крепостей врат, Трона и святилищ на картине нет: издалека игра рисует их значками.
import re, sys, math, os, json, numpy as np, cv2
from PIL import Image
from scipy import ndimage as ndi
Image.MAX_IMAGE_PIXELS = None
HERE = os.path.dirname(os.path.abspath(__file__)); DOCS = os.path.join(HERE, '..', '..', 'docs')
P = 4                                   # px на клетку на рабочем холсте
BOLD = '--bold' in sys.argv             # обзорная картина
RIVER_GROW = 4 if BOLD else 2           # на сколько клеток в каждую сторону расширяются реки и озёра
src = open(os.path.join(DOCS, 'map', 'crown.js'), encoding='utf-8').read()
N = int(re.search(r'MAPN=(\d+)', src).group(1))
rows = re.search(r'LANDZ="([^"]*)"', src).group(1).split('|')
LAND = np.array([list(''.join(ch * int(n or 1) for ch, n in re.findall(r'(\D)(\d*)', r))) for r in rows]); assert LAND.shape == (N, N)
MBR = eval(re.search(r'MBR=(\[\[.*?\]\])', src, re.S).group(1))
# сетка для картины: вода расширена кругом RIVER_GROW (только по лугу, лесу и горам — дороги, площади и море не трогаем)
yy, xx = np.ogrid[-RIVER_GROW:RIVER_GROW + 1, -RIVER_GROW:RIVER_GROW + 1]
grow = ndi.binary_dilation(np.isin(LAND, list('wb')), structure=(xx * xx + yy * yy <= RIVER_GROW * RIVER_GROW + 1)) & np.isin(LAND, list('.f^*'))
FAR = LAND.copy(); FAR[grow] = 'w'
if '--land' in sys.argv:
    dst = sys.argv[sys.argv.index('--land') + 1]; json.dump([''.join(r) for r in FAR], open(dst, 'w')); print('сетка для картины:', dst, 'клеток воды добавлено', int(grow.sum())); sys.exit()
args = [a for a in sys.argv[1:] if not a.startswith('--')]
GROUND = args[0] if args else '/tmp/far_ground.png'; OUT = args[1] if len(args) > 1 else os.path.join(DOCS, 'img') + '/'
rng = np.random.default_rng(20261218)
SPR = {k: Image.open(os.path.join(DOCS, 'img', 'map', k + '.webp')).convert('RGBA') for k in [f'tree{i}' for i in range(6)] + [f'mt{i}' for i in range(6)] + ['br_h', 'br_v', 'br_d']}
_cache = {}
def spr(k, w):                           # спрайт нужной ширины (px)
    w = max(4, int(round(w))); key = (k, w)
    if key not in _cache:
        im = SPR[k]; _cache[key] = im.resize((w, max(2, round(w * im.height / im.width))), Image.LANCZOS)
    return _cache[key]
G = np.asarray(Image.open(GROUND).convert('RGB')).copy(); assert G.shape[:2] == (N * P, N * P)

# ---- море: вдали от берега ровное, у берега светлая кайма ----
sea = FAR == '~'; dout = cv2.resize(ndi.distance_transform_edt(sea).astype(np.float32), (N * P, N * P), interpolation=cv2.INTER_LINEAR)      # клеток от берега вглубь моря
def sstep(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
DEEP = np.array([0, 76, 153], np.float32)                                          # тот же цвет, которым игра красит море за краем карты
GLOW = np.array([38, 150, 222], np.float32)
inl = cv2.resize(cv2.GaussianBlur(np.isin(FAR, list('wb')).astype(np.float32), (0, 0), .8), (N * P, N * P), interpolation=cv2.INTER_LINEAR)   # реки и озёра
RIVER = np.array([30, 124, 226], np.float32)                                       # расширенные реки игра рисует «глубокими» и тёмными — возвращаем им цвет рек вблизи
for y0 in range(0, N * P, 600):                                                    # полосами, чтобы не держать всё во float
    d = dout[y0:y0 + 600]; a = G[y0:y0 + 600].astype(np.float32)
    wf = (sstep(3, 12, d) * .82)[..., None]; a += (DEEP - a) * wf
    wg = (np.where(d > .6, (1 - sstep(.6, 30 if BOLD else 17, d)) ** 1.5, 0) * (.72 if BOLD else .42))[..., None]; a += (GLOW - a) * wg
    if BOLD: ws = (np.where(d > .2, 1 - sstep(.2, 9, d), 0) * .78)[..., None]; a += (np.array([165, 236, 242], np.float32) - a) * ws      # светлая полоса у самого берега
    a += ((np.array([44, 156, 238], np.float32) if BOLD else RIVER) - a) * (inl[y0:y0 + 600] * (.66 if BOLD else .42))[..., None]
    G[y0:y0 + 600] = np.clip(a, 0, 255).astype(np.uint8)
cv = Image.fromarray(G).convert('RGBA'); del G

# ---- где спрайтам нельзя закрывать землю: вода, мосты, долины врат, площади ----
clear = np.isin(FAR, list('wbgp')); dk = ndi.distance_transform_edt(~clear)        # клеток до ближайшей такой клетки
dsea = ndi.distance_transform_edt(~sea)
items = []                               # (нижний край y в px, ключ спрайта, ширина px, x центра px)
def put(k, xc, yc, w, lift):             # xc, yc — середина в клетках; lift — какая доля высоты ниже середины
    im = SPR[k]; h = w * im.height / im.width; items.append(((yc + h * lift) * P, k, w * P, xc * P))

# ---- деревья: неровная сетка по клеткам леса; середина кроны стоит на «своей» клетке, чтобы лес на картине не съезжал вверх ----
TW, TSTEP = (15.0, 7.5) if BOLD else (8.0, 4.0)
TMIN = 6.5 if BOLD else 3.2
for gy in range(int(N / TSTEP)):
    for gx in range(int(N / TSTEP)):
        x = (gx + rng.random()) * TSTEP; y = (gy + rng.random()) * TSTEP; iy, ix = int(y), int(x); c = FAR[iy, ix]; r = rng.random(); u = rng.random(); t = int(rng.integers(0, 5))
        if c == 'f' or (c == 'i' and dsea[iy, ix] > 3.5 and r < .55):
            w = min(TW * (.82 + .36 * u), max(0, dk[iy, ix] - 1.2) * 1.5)
            if w >= TMIN: put(f'tree{t}', x, y, w, .42)
        elif c == '.' and r < (.02 if BOLD else .012) and dk[iy, ix] > (10 if BOLD else 6) and dsea[iy, ix] > (7 if BOLD else 4):      # на лугах изредка одинокое дерево или куст
            if BOLD: put(f'tree{t}', x, y, 10, .42)
            else: put('tree5' if u < .5 else f'tree{t}', x, y, 4.2 if u < .5 else 5.6, .42)

# ---- горы ----
mnt = np.isin(FAR, list('^*')); depth = ndi.distance_transform_edt(mnt); lab, n = ndi.label(mnt); area = ndi.sum(mnt, lab, range(1, n + 1)); small = np.zeros(n + 1, bool); small[1:] = area < 70
cen = ndi.center_of_mass(mnt, lab, range(1, n + 1))
for i in np.where(small)[0]:             # отдельные камни и скалы на лугах — по одному валуну; самые мелкие издалека не видны
    if area[i - 1] < (22 if BOLD else 4): continue
    cy, cx = cen[i - 1]; w = float(np.clip((3.4 if BOLD else 2.1) * math.sqrt(area[i - 1]), 9 if BOLD else 4.2, 20 if BOLD else 10)); w = min(w, max(0, dk[int(cy), int(cx)] - 1) * 1.6)
    if w >= (8 if BOLD else 3.5): put('mt2', cx + .5, cy + .5, w, .3)
MSTEP = 9.0 if BOLD else 5.5
MA, MB, MLO, MHI, MMIN = (10, 3.6, 12, 44, 7) if BOLD else (6, 2.3, 7, 24, 4)
for gy in range(int(N / MSTEP)):
    for gx in range(int(N / MSTEP)):
        x = (gx + rng.random()) * MSTEP; y = (gy + rng.random()) * MSTEP; iy, ix = int(y), int(x); u = rng.random(); t = int(rng.integers(0, 3))
        if not mnt[iy, ix] or small[lab[iy, ix]]: continue
        d = depth[iy, ix]; snow = FAR[iy, ix] == '*'; w = float(np.clip(MA + MB * d, MLO, MHI)) * (.88 + .24 * u)
        w = min(w, max(0, dk[iy, ix] - 1.5) * 1.25)
        if w < MMIN: continue
        low = d < 3.2 or w < (14 if BOLD else 9)
        k = ('mt5' if snow else 'mt2') if low else (('mt3', 'mt4', 'mt3')[t] if snow else ('mt0', 'mt1', 'mt0')[t])
        put(k, x, y, w, .38)

# ---- мосты (плоские, под деревьями и горами): крупнее настоящих, чтобы переправы были видны ----
MBW = [247, 238, 232]; MBA = [[.494, .484], [.475, .493], [.495, .495]]; BE = 3.6 if BOLD else 2.0
for t, bx, by, mir, rot, wc, ln in MBR:
    im = SPR['br_' + 'hvd'[t]]; k = wc * BE * P / MBW[t]; q = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS); ax, ay = MBA[t][0] * q.width, MBA[t][1] * q.height
    if mir: q = q.transpose(Image.FLIP_LEFT_RIGHT); ax = q.width - ax
    if rot:
        big = Image.new('RGBA', (q.width * 2, q.height * 2)); big.alpha_composite(q, (round(q.width - ax), round(q.height - ay)))      # опорная точка — в центре холста
        q = big.rotate(-rot, Image.BICUBIC); ax, ay = q.width / 2, q.height / 2
    cv.alpha_composite(q, (round(bx * P - ax), round(by * P - ay)))

# ---- всё объёмное — сверху вниз: кто ниже, тот ближе к зрителю ----
items.sort(key=lambda a: a[0])
for yb, k, w, xc in items:
    q = spr(k, w); x0, y0 = round(xc - q.width / 2), round(yb - q.height)
    if x0 < 0 or y0 < 0 or x0 + q.width > cv.width or y0 + q.height > cv.height: continue
    cv.alpha_composite(q, (x0, y0))
print('спрайтов', len(items))
cv = cv.convert('RGB')
if '--keep' in sys.argv: cv.save(OUT + ('far_bold_4800.png' if BOLD else 'far_4800.png'))
if BOLD: cv.resize((1536, 1536), Image.LANCZOS).save(OUT + 'world_map_lo.webp', quality=84, method=6)
else: cv.resize((4096, 4096), Image.LANCZOS).save(OUT + 'world_map.webp', quality=80, method=6)
print('ок', OUT, 'обзорная' if BOLD else 'подробная')
