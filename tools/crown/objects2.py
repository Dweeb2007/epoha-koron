# Второй лист объектов от ChatGPT: world_map_objects2.png (1536x1024, прозрачный фон, сетка 3x2 по 512 px):
# лагерь Вожака, деревянная крепость, каменная крепость / лагерь тёмного костра, боевой рог, ожерелье из клыков.
# Первые четыре -> docs/img/map/obj_boss|fort1|fort2|dark.webp (квадрат 384x384, как у objects.py: те же файлы идут и на карту,
# и в карточки). Рог и клыки -> docs/img/ui/ev_horn.webp, ev_fang.webp (значки 160x160).
# Скрипт печатает «землю» каждого объекта (доля высоты квадрата; числа OBG в docs/index.html) и место костра (OBF).
import sys, numpy as np
from PIL import Image
src = sys.argv[1] if len(sys.argv) > 1 else 'world_map_objects2.png'; root = sys.argv[2] if len(sys.argv) > 2 else '../../docs/img/'
MAP = ['boss', 'fort1', 'fort2', 'dark']; UI = {4: 'ev_horn', 5: 'ev_fang'}; S = 384; PAD = 7; SI = 160; PADI = 6
a = Image.open(src).convert('RGBA'); A = np.asarray(a).astype(int); assert a.size == (1536, 1024), a.size
def cell(i):
    cx, cy = (i % 3) * 512, (i // 3) * 512; al = A[cy:cy + 512, cx:cx + 512, 3] > 12; ys = np.where(al.any(1))[0]; xs = np.where(al.any(0))[0]
    return cx + xs[0], cx + xs[-1] + 1, cy + ys[0], cy + ys[-1] + 1
def fit(i, size, pad):
    x0, x1, y0, y1 = cell(i); w, h = x1 - x0, y1 - y0; k = (size - 2 * pad) / max(w, h)
    q = a.crop((x0, y0, x1, y1)).resize((round(w * k), round(h * k)), Image.LANCZOS); sq = Image.new('RGBA', (size, size)); ox, oy = (size - q.width) // 2, (size - q.height) // 2; sq.alpha_composite(q, (ox, oy))
    return sq, (x0, y0, k, ox, oy, w, h, q)
def fire(i, kind):
    # костёр: самое большое пятно «огня» в ячейке (жёлто-оранжевое у лагеря, сине-фиолетовое у тёмного костра) — его центр
    cx, cy = (i % 3) * 512, (i // 3) * 512; c = A[cy:cy + 512, cx:cx + 512]; R, G, B, AL = c[..., 0], c[..., 1], c[..., 2], c[..., 3]
    m = (AL > 200) & ((R > 235) & (G > 150) & (B < 110) if kind == 'warm' else (B > 215) & (R < 150) & (G > 120))
    if kind == 'warm': m[:290] = False; m[:, 310:] = False      # у лагеря Вожака костёр внизу слева; жёлтая кайма шатра и щиты — не огонь
    ys, xs = np.where(m)
    if not len(xs): return None
    # берём пятно вокруг медианы: факелы и блики поменьше отсекаются
    mx, my = np.median(xs), np.median(ys); near = (abs(xs - mx) < 70) & (abs(ys - my) < 80); return cx + xs[near].mean(), cy + ys[near].mean()
for i, nm in enumerate(MAP):
    sq, (x0, y0, k, ox, oy, w, h, q) = fit(i, S, PAD); sq.save(f'{root}map/obj_{nm}.webp', quality=88, method=6)
    sa = np.asarray(sq)[..., 3] > 128; wid = sa.sum(1); bot = np.where(wid > 0)[0][-1]; rows = [r for r in range(S // 2, bot + 1) if wid[r] > .55 * wid.max()]; top = rows[0] if rows else S // 2
    msg = f'{nm}: объект {w}x{h} -> {q.width}x{q.height}, низ {bot / S:.3f}, земля {((top + bot) / 2) / S:.3f}'
    f = fire(i, 'cold' if nm == 'dark' else 'warm') if nm in ('boss', 'dark') else None
    if f: msg += f', костёр ({(ox + (f[0] - x0) * k) / S:.3f}, {(oy + (f[1] - y0) * k) / S:.3f})'
    print(msg)
for i, nm in UI.items():
    sq, (x0, y0, k, ox, oy, w, h, q) = fit(i, SI, PADI); sq.save(f'{root}ui/{nm}.webp', quality=90, method=6); print(f'{nm}: {w}x{h} -> {q.width}x{q.height}')
