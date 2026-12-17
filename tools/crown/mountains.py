# Горы-спрайты для карты: лист от ChatGPT (world_map_mountains.png, 3x2, прозрачный фон) -> docs/img/map/mt0..5.webp
# Печатает точки привязки (ax, ay — где у спрайта середина подножия) для MTA в docs/index.html.
import sys
from PIL import Image
import numpy as np
from scipy import ndimage as ndi
src = sys.argv[1] if len(sys.argv) > 1 else 'world_map_mountains.png'
out = sys.argv[2] if len(sys.argv) > 2 else '../../docs/img/map/'
a = Image.open(src).convert('RGBA'); A = np.asarray(a)
lab, n = ndi.label(A[..., 3] > 12)
objs = [(s[0].start, s[1].start, s[0].stop, s[1].stop) for s in ndi.find_objects(lab) if (s[0].stop - s[0].start) * (s[1].stop - s[1].start) >= 20000]
objs.sort(key=lambda b: (0 if (b[0] + b[2]) / 2 < a.height / 2 else 1, b[1]))      # по рядам, слева направо
for i, (y0, x0, y1, x1) in enumerate(objs):
    pad = 6; c = a.crop((max(0, x0 - pad), max(0, y0 - pad), min(a.width, x1 + pad), min(a.height, y1 + pad)))
    solid = np.asarray(c)[..., 3] > 200; rows = np.where(solid.any(1))[0]; base = rows.max()
    cols = np.where(solid[max(0, base - int(c.height * .12)):base + 1].any(0))[0]
    W = 256 if i == 2 else 320
    c.resize((W, round(c.height * W / c.width)), Image.LANCZOS).save(f'{out}mt{i}.webp', quality=86, method=6)
    print(i, c.size, 'ax', round((cols.min() + cols.max()) / 2 / c.width, 3), 'ay', round((base + 1) / c.height, 3))
