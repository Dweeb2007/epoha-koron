# Деревья для карты: лист от ChatGPT (3x2, прозрачный фон: три лиственных, две ели, куст) -> docs/img/map/tree0..5.webp
# С 18.12.2026 лист world_map_trees2.png — в стиле наших героев (до этого world_map_trees_2048x1365.png, «рисованные»).
# Спрайт ставится на карту серединой нижнего края, поэтому вырезка — ровно по контуру.
# Запуск: python3 trees.py [лист.png] [папка docs/img/map/]
import sys
from PIL import Image
import numpy as np
from scipy import ndimage as ndi
src = sys.argv[1] if len(sys.argv) > 1 else 'world_map_trees2.png'
out = sys.argv[2] if len(sys.argv) > 2 else '../../docs/img/map/'
a = Image.open(src).convert('RGBA'); A = np.asarray(a)
lab, n = ndi.label(A[..., 3] > 12)
objs = [(s[0].start, s[1].start, s[0].stop, s[1].stop) for s in ndi.find_objects(lab) if (s[0].stop - s[0].start) * (s[1].stop - s[1].start) >= 8000]
objs.sort(key=lambda b: (0 if (b[0] + b[2]) / 2 < a.height / 2 else 1, b[1]))      # по рядам, слева направо
assert len(objs) == 6, len(objs)
for i, (y0, x0, y1, x1) in enumerate(objs):
    c = a.crop((x0, y0, x1, y1)); W = 96 if i == 5 else 128
    c.resize((W, round(c.height * W / c.width)), Image.LANCZOS).save(f'{out}tree{i}.webp', quality=88, method=6)
    print(i, c.size, '->', W, round(c.height * W / c.width))
