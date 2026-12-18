# Трон и святилища Самоцветов: лист от ChatGPT (world_map_sites.png, прозрачный фон: слева Трон, справа святилище с РОЗОВЫМ кристаллом)
#   -> docs/img/map/site_throne.webp, site_gem0..8.webp (кристалл перекрашен в 9 цветов Самоцветов), site_icons.webp (значки для вида издалека)
# Запуск: python3 sites.py [лист.png] [папка docs/img/map/]
import sys, colorsys
from PIL import Image, ImageFilter
import numpy as np
from scipy import ndimage as ndi
src = sys.argv[1] if len(sys.argv) > 1 else 'world_map_sites.png'
out = sys.argv[2] if len(sys.argv) > 2 else '../../docs/img/map/'
GEMC = ['#e2283c', '#28be5a', '#3278f0', '#fac828', '#aa50e6', '#ff821e', '#3cd2dc', '#f0f0fa', '#ff69b4']   # как GEMC в docs/index.html
a = Image.open(src).convert('RGBA'); A = np.asarray(a)
lab, n = ndi.label(A[..., 3] > 12)
objs = sorted([(int((lab[s] == i + 1).sum()), s) for i, s in enumerate(ndi.find_objects(lab))], key=lambda t: -t[0])[:2]
objs.sort(key=lambda t: t[1][1].start)                                   # слева направо: Трон, святилище
def crop(s, pad=8):
    return a.crop((max(0, s[1].start - pad), max(0, s[0].start - pad), min(a.width, s[1].stop + pad), min(a.height, s[0].stop + pad)))
throne, gem = crop(objs[0][1]), crop(objs[1][1])
def recolor(im, hexc):
    """Цвет точки = основа (камень, тень, блик) + розовый свет кристалла. Розовый свет заменяем светом нужного цвета:
       так перекрашивается и сам кристалл, и его отсвет на камнях, а серый камень, мох и руны не меняются.
       Основа — «обычный» камень этого листа: красного в нём до 1.27 от зелёного, синего — до 0.88 от зелёного; всё, что сверх, — свет кристалла."""
    P = np.asarray(im).astype(np.float32) / 255; R, G, B = P[..., 0], P[..., 1], P[..., 2]
    tb = np.clip(B - .88 * G - .02, 0, 1); tr = np.clip(R - 1.27 * G - .02, 0, 1)
    m = np.maximum(tr, tb); base = np.stack([R - tr, G, B - tb], -1)
    T = np.array([int(hexc[i:i + 2], 16) / 255 for i in (1, 3, 5)], np.float32)
    h, s, v = colorsys.rgb_to_hsv(*T)
    # оттенок света на гранях слегка гуляет (в исходнике от розового к лиловому) — переносим часть этого разброса
    dh = np.clip(np.where(m > 1e-4, (tr - tb) / np.maximum(m, 1e-4), 0) * 60 - 26, -40, 34)   # отклонение от среднего оттенка кристалла, градусы
    hh = (h + dh * .4 / 360) % 1.0
    i = np.floor(hh * 6).astype(int) % 6; f = hh * 6 - np.floor(hh * 6); p = v * (1 - s); q = v * (1 - s * f); t = v * (1 - s * (1 - f)); V = np.full_like(hh, v)
    TR = np.choose(i, [V, q, np.full_like(hh, p), np.full_like(hh, p), t, V]); TG = np.choose(i, [t, V, V, q, np.full_like(hh, p), np.full_like(hh, p)]); TB = np.choose(i, [np.full_like(hh, p), np.full_like(hh, p), t, V, V, q])
    k = m / .88                                                                               # в самом ярком месте кристалл = заданный цвет
    o = base + np.stack([TR, TG, TB], -1) * k[..., None]
    o = np.clip(o, 0, 1); res = np.concatenate([o, P[..., 3:4]], -1)
    return Image.fromarray((res * 255 + .5).astype(np.uint8), 'RGBA')
def fit(im, w): return im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
fit(throne, 1100).save(out + 'site_throne.webp', quality=88, method=6)
gems = [recolor(gem, c) for c in GEMC]
for i, g in enumerate(gems): fit(g, 640).save(f'{out}site_gem{i}.webp', quality=86, method=6)
# значки для вида издалека: уменьшенные постройки с тёмной обводкой (чтобы читались на белом тумане), лист 10 x 160
C = 160; sheet = Image.new('RGBA', (C * 10, C), (0, 0, 0, 0))
for i, im in enumerate([throne] + gems):
    k = min((C - 20) / im.width, (C - 20) / im.height); s = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    al = np.asarray(s)[..., 3]; solid = Image.fromarray(((al > 150) * 255).astype(np.uint8))
    s.putalpha(Image.fromarray(np.where(al > 150, al, (al * (al > 150))).astype(np.uint8)))       # мягкую тень под постройкой на значке убираем
    ring = solid.filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(1.4))
    cell = Image.new('RGBA', (C, C), (0, 0, 0, 0)); ox, oy = (C - s.width) // 2, (C - s.height) // 2
    dark = Image.new('RGBA', s.size, (34, 22, 12, 255)); dark.putalpha(ring.point(lambda v: int(v * .9)))
    cell.alpha_composite(dark, (ox, oy)); cell.alpha_composite(s, (ox, oy)); sheet.alpha_composite(cell, (C * i, 0))
sheet.save(out + 'site_icons.webp', quality=90, method=6)
for nm, im in (('throne', throne), ('gem', gem)):
    al = np.asarray(im)[..., 3] > 200; wid = al.sum(1); print(nm, im.size, 'самая широкая строка', int(np.argmax(wid)), 'из', im.height)
