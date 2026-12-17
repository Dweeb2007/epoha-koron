# Сетка 1200x1200 -> docs/map/crown.js: строки сжаты по длинам серий («~523.14f3» = 523 клетки моря, 14 луга, 3 леса); игра разворачивает их при запуске.
import numpy as np, json, math
T = np.load('big_grid.npy'); Z = np.load('big_zone.npy'); meta = json.load(open('big_meta.json')); N = T.shape[0]
CH = '~.f^*wbgpi'; ZC = '0123456789a'
def rle(row, abc):
    out = []; i = 0; n = len(row)
    while i < n:
        j = i
        while j < n and row[j] == row[i]: j += 1
        out.append(abc[row[i]] + (str(j - i) if j - i > 1 else '')); i = j
    return ''.join(out)
land = '|'.join(rle(r, CH) for r in T); zone = '|'.join(rle(r, 'ABCDEFGHIJK') for r in Z)
# запасное место для города: луг в зубце 1
home0 = None
for y in range(120, 240):
    for x in range(540, 660):
        if (T[y - 2:y + 3, x - 2:x + 3] == 1).all() and (Z[y - 2:y + 3, x - 2:x + 3] == 1).all(): home0 = [x, y]; break
    if home0: break
# мосты: вид (0 поперёк экрана, 1 вдоль, 2 наискось), зеркально, поворот
def bridge(b):
    x, y, ang, L, W = b; best = None
    for t, mir, nat in ((0, 0, 0.2), (0, 0, 180.2), (1, 0, 89.4), (2, 0, 59.4), (2, 1, 120.6)):
        d = (ang - nat + 90) % 180 - 90
        if best is None or abs(d) < abs(best[2]): best = (t, mir, d)
    return [best[0], x, y, best[1], round(best[2], 1), 4.0, round(L, 1)]
js = '/* Карта-корона 1200×1200 (как королевство в RoK). Собирают tools/crown/crown6.py и export6.py — руками не править.\n'
js += '   LANDZ: клетки по строкам, сжато сериями: ~ море, . луг, f лес, ^ горы, * снег, w река/озеро, b мост, g врата (долина), p площадь, i островок.\n'
js += '   ZONEZ: зоны A нет, B–G зубцы 1–6, H–J части Обода, K тронные земли. */\n'
js += 'const MAPN=%d,LANDZ="%s",ZONEZ="%s";\n' % (N, land, zone)
js += '/* Трон и Самоцветы: вид, центр, радиус площади */\nconst SITES=' + json.dumps([[k, x, y, r] for k, x, y, r in meta['sites']], separators=(',', ':')) + ',HOME0=' + json.dumps(home0) + ';\n'
js += '/* врата: 1 — к Трону, угол (как на схеме, против часовой), центр, длина и ширина долины */\nconst GATES=' + json.dumps([[g[1], g[2], g[3], g[0], g[4], g[5]] for g in meta['gates']], separators=(',', ':')) + ';\n'
js += '/* мосты: вид спрайта, центр, зеркально, поворот°, ширина настила, длина переправы */\nconst MBR=' + json.dumps([bridge(b) for b in meta['bridges']], separators=(',', ':')) + ';\n'
open('/home/claude/epoha-koron/docs/map/crown.js', 'w').write(js)
print('crown.js', len(js), 'байт | land', len(land), 'zone', len(zone), '| home0', home0)
print([bridge(b) for b in meta['bridges']])
