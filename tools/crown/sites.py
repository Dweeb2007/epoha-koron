# Трон и святилища Самоцветов: лист от ChatGPT (прозрачный фон: слева Трон, справа святилище с РОЗОВЫМ кристаллом)
#   -> docs/img/map/site_throne.webp, site_gem0..8.webp (кристалл перекрашен в 9 цветов Самоцветов), site_icons.webp (значки для вида издалека)
# С 18.12.2026 лист world_map_sites2.png — «храм короны» в стиле наших героев (до этого world_map_sites.png, рисованная цитадель и круг камней).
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
    """Перекрашивает розовый кристалл и его розовый отсвет на камне в нужный цвет. Трогает только розово-лиловые оттенки
       (от 262° до 16° по цветовому кругу): сине-золотой пояс, золото и светлый камень остаются как есть.
       Яркость и рисунок граней сохраняются: меняются оттенок и насыщенность."""
    P = np.asarray(im).astype(np.float32) / 255; R, G, B = P[..., 0], P[..., 1], P[..., 2]
    mx = P[..., :3].max(-1); mn = P[..., :3].min(-1); d = np.maximum(mx - mn, 1e-6); S = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1e-6), 0)
    Hh = np.where(mx == R, ((G - B) / d) % 6, np.where(mx == G, (B - R) / d + 2, (R - G) / d + 4)) * 60
    dist = np.abs(((Hh - 318 + 180) % 360) - 180)                          # насколько оттенок далёк от розового кристалла
    w = np.clip((58 - dist) / 20, 0, 1) * np.clip((S - .05) / .1, 0, 1); w = w * w * (3 - 2 * w)
    T = [int(hexc[i:i + 2], 16) / 255 for i in (1, 3, 5)]; ht, st, vt = colorsys.rgb_to_hsv(*T)
    warm = 1 if 20 / 360 < ht < 70 / 360 else 0                             # у жёлтого и оранжевого тёмные грани уводим в янтарь, а не в болотный
    h2 = (ht * 360 + np.clip(((Hh - 305 + 180) % 360) - 180, -30, 30) * .3 - warm * (1 - mx) * 26) % 360
    s2 = np.clip(S * st / .9, 0, 1); v2 = mx * (.62 + .38 * vt) + (1 - st) * (1 - mx) * .35      # белый кристалл светлее
    hh = h2 / 60; i = np.floor(hh).astype(int) % 6; f = hh - np.floor(hh); p = v2 * (1 - s2); q = v2 * (1 - s2 * f); t = v2 * (1 - s2 * (1 - f))
    NR = np.choose(i, [v2, q, p, p, t, v2]); NG = np.choose(i, [t, v2, v2, q, p, p]); NB = np.choose(i, [p, p, t, v2, v2, q])
    o = P[..., :3] * (1 - w[..., None]) + np.stack([NR, NG, NB], -1) * w[..., None]
    res = np.concatenate([np.clip(o, 0, 1), P[..., 3:4]], -1)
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
