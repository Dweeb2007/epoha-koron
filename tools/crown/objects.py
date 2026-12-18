# Объекты на карте: лист от ChatGPT world_map_objects.png (1536x1024, прозрачный фон, сетка 3x2 по 512 px:
# лагерь разбойников, ферма, лесозаготовка / каменоломня, золотой рудник, пусто) -> docs/img/map/obj_barb|food|wood|stone|gold.webp.
# Каждый объект вписывается в квадрат 384x384 по центру (те же файлы идут и на карту, и в карточки объектов).
# Скрипт печатает для каждого: где у картинки «земля» (доля высоты квадрата) — это числа OBS в docs/index.html.
import sys, numpy as np
from PIL import Image
src = sys.argv[1] if len(sys.argv) > 1 else 'world_map_objects.png'; out = sys.argv[2] if len(sys.argv) > 2 else '../../docs/img/map/'
NAMES = ['barb', 'food', 'wood', 'stone', 'gold']; S = 384; PAD = 7
FIRE = (207, 372)                        # костёр лагеря на листе: над ним игра рисует мерцающий отсвет
a = Image.open(src).convert('RGBA'); A = np.asarray(a); assert a.size == (1536, 1024), a.size
for i, nm in enumerate(NAMES):
    cx, cy = (i % 3) * 512, (i // 3) * 512; al = A[cy:cy + 512, cx:cx + 512, 3] > 12; ys = np.where(al.any(1))[0]; xs = np.where(al.any(0))[0]
    x0, x1, y0, y1 = cx + xs[0], cx + xs[-1] + 1, cy + ys[0], cy + ys[-1] + 1; w, h = x1 - x0, y1 - y0; k = (S - 2 * PAD) / max(w, h)
    q = a.crop((x0, y0, x1, y1)).resize((round(w * k), round(h * k)), Image.LANCZOS); sq = Image.new('RGBA', (S, S)); ox, oy = (S - q.width) // 2, (S - q.height) // 2; sq.alpha_composite(q, (ox, oy))
    sq.save(f'{out}obj_{nm}.webp', quality=88, method=6)
    # «земля»: середина между нижним краем и верхом опоры. Верх опоры — самая верхняя строка нижней половины, где объект шире 55% своей ширины
    sa = np.asarray(sq)[..., 3] > 128; wid = sa.sum(1); bot = np.where(wid > 0)[0][-1]; rows = [r for r in range(S // 2, bot + 1) if wid[r] > .55 * wid.max()]; top = rows[0] if rows else S // 2
    msg = f'{nm}: объект {w}x{h} -> {q.width}x{q.height}, низ {bot / S:.3f}, земля {((top + bot) / 2) / S:.3f}'
    if nm == 'barb': msg += f', костёр ({(ox + (FIRE[0] - x0) * k) / S:.3f}, {(oy + (FIRE[1] - y0) * k) / S:.3f})'
    print(msg)
