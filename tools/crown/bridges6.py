# Мосты-спрайты для карты 1200x1200: лист от ChatGPT (2048x1024, прозрачный фон; слева направо: поперёк, вдоль, наискось)
# -> docs/img/map/br_h|v|d.webp. Мосты берутся целиком: рамка каждого + 8 px полей.
# С 18.12.2026 лист world_map_bridges2.png — в стиле наших героев (светлый камень с сине-золотой полосой, золотые навершия столбов,
# гладкие доски). Он перерисован со старого world_map_bridges.png без сдвигов: прозрачность совпадает до пикселя,
# поэтому числа MBW (ширина настила на картинке) и MBA (где середина настила) в docs/index.html менять не нужно.
# Если придёт лист с другой разметкой, скрипт предупредит: тогда MBW и MBA надо мерить заново.
import sys, numpy as np
from PIL import Image
from scipy import ndimage as ndi
src = sys.argv[1] if len(sys.argv) > 1 else 'world_map_bridges2.png'; out = sys.argv[2] if len(sys.argv) > 2 else '../../docs/img/map/'
WANT = [(627, 276), (276, 647), (546, 680)]          # размеры картинок, под которые подобраны MBW и MBA
a = Image.open(src).convert('RGBA'); A = np.asarray(a); lab, n = ndi.label(A[..., 3] > 12)
objs = sorted([s for s in ndi.find_objects(lab) if (s[0].stop - s[0].start) * (s[1].stop - s[1].start) >= 20000], key=lambda s: s[1].start)
assert len(objs) == 3, f'на листе должно быть три моста, найдено {len(objs)}'
for s, k, want in zip(objs, 'hvd', WANT):
    c = a.crop((max(0, s[1].start - 8), max(0, s[0].start - 8), min(a.width, s[1].stop + 8), min(a.height, s[0].stop + 8)))
    q = np.asarray(c).copy(); q[q[..., 3] == 0] = 0     # под прозрачным — чёрный: файл меньше и нет цветной каймы
    Image.fromarray(q, 'RGBA').save(f'{out}br_{k}.webp', quality=90, method=6)
    print(k, c.size, 'ок' if c.size == want else f'ВНИМАНИЕ: ждали {want} — разметка листа другая, перемерить MBW и MBA')
