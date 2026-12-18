# Города народов на карте: листы от ChatGPT world_map_cities1.png и world_map_cities2.png (1536x1024, прозрачный фон,
# сетка 3x2 по 512 px, в ячейке один городок) -> docs/img/map/city_<код народа>.webp (квадраты 384 px).
# Порядок народов на листах задан в запросах: лист 1 — vik eng fra hre mon abb, лист 2 — mal byz jap (нижний ряд пустой).
# На втором листе у византийской базилики ChatGPT поставил на купол крест; мы держим правило «без религиозных символов»
# (как в портретах войск), поэтому перед нарезкой крест убран, на куполе остался золотой шар (world_map_cities2_fix.png).
# Печатает для каждого города «землю» — середину его круглого основания (доля высоты квадрата): это таблица CTG в docs/index.html.
#   python3 cities.py world_map_cities1.png vik,eng,fra,hre,mon,abb [куда]
import sys, numpy as np
from PIL import Image
src, codes = sys.argv[1], sys.argv[2].split(','); out = sys.argv[3] if len(sys.argv) > 3 else '../../docs/img/map/'
S = 384; PAD = 6
a = Image.open(src).convert('RGBA'); A = np.asarray(a); assert a.size == (1536, 1024), a.size
res = []
for i, nm in enumerate(codes):
    if not nm: continue
    cx, cy = (i % 3) * 512, (i // 3) * 512; al = A[cy:cy + 512, cx:cx + 512, 3] > 12; ys = np.where(al.any(1))[0]; xs = np.where(al.any(0))[0]
    x0, x1, y0, y1 = cx + xs[0], cx + xs[-1] + 1, cy + ys[0], cy + ys[-1] + 1; w, h = x1 - x0, y1 - y0; k = (S - 2 * PAD) / max(w, h)
    q = a.crop((x0, y0, x1, y1)).resize((round(w * k), round(h * k)), Image.LANCZOS); sq = Image.new('RGBA', (S, S)); ox, oy = (S - q.width) // 2, (S - q.height) // 2; sq.alpha_composite(q, (ox, oy))
    sq.save(f'{out}city_{nm}.webp', quality=88, method=6)
    sa = np.asarray(sq)[..., 3] > 128; rows = np.where(sa.any(1))[0]; bot = rows[-1]; bw = sa.sum(1).max()      # основание — эллипс во всю ширину городка, высотой около 0,54 ширины
    g = (bot - .27 * bw) / S; res.append(f'{nm}:{g:.3f}'); print(f'{nm}: городок {w}x{h} -> {q.width}x{q.height}, низ {bot / S:.3f}, земля {g:.3f}')
print('CTG: ' + ','.join(res))
