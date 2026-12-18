"""Фон поселения под новый стиль зданий: луг перекрашивается в цвет травы на основаниях новых зданий.

Зачем: у перерисованных зданий ярко-зелёная «игрушечная» плитка травы (в среднем RGB 138,165,17), а луг на картине
владельца был оливковым (160,142,20) с живописной фактурой — плитки выглядели заплатками. Скрипт берёт исходную
картину (settlement_background.png, 4096x2048), находит луг по цвету (жёлто-зелёный, насыщенный, светлый),
сдвигает его оттенок к траве оснований, сглаживает мазки и ослабляет светотень. Лес, скалы, берег и море — по желанию
слегка светлее и чище (--tone), форма не меняется.

  python3 tools/citybg.py <settlement_background.png> [--tone] [--out docs/img]
        -> city_bg.webp (3072x1536) и city_bg_lo.webp (1024x512). После замены поднять ?v= у обоих в docs/index.html (CBG).
Если исходника нет под рукой, годится прежний фон из истории: git show 5074c7e:docs/img/city_bg.webp > old.webp
"""
import sys, os
import numpy as np, cv2
TH, TS, TV = 71.0, 0.90, 0.655          # трава оснований новых зданий (138,165,17) в HSV
KEEP = 0.45                             # доля крупной светотени луга, которая остаётся
def ss(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def build(src_path, tone=False):
    src = cv2.imread(src_path); assert src is not None, src_path
    src = cv2.resize(src, (3072, 1536), interpolation=cv2.INTER_AREA)
    hsv = cv2.cvtColor(src, cv2.COLOR_BGR2HSV).astype(np.float32)
    H, S, V = hsv[..., 0] * 2, hsv[..., 1] / 255, hsv[..., 2] / 255
    m = ss(H, 38, 46) * (1 - ss(H, 74, 88)) * ss(S, .55, .72) * ss(V, .36, .50)        # луг
    m = cv2.GaussianBlur(m.astype(np.float32), (0, 0), 2.5)
    Vb = cv2.GaussianBlur(V, (0, 0), 7); Vm = float((V * m).sum() / m.sum())
    V2 = TV + (Vb - Vm) * KEEP + (V - Vb) * 0.25
    H2 = TH + (H - 52) * 0.25
    S2 = np.clip(TS + (S - .87) * 0.3, 0, 1)
    Hn, Sn, Vn = H * (1 - m) + H2 * m, S * (1 - m) + S2 * m, V * (1 - m) + V2 * m
    if tone:
        r = 1 - m
        sea = ss(Hn, 150, 170) * (1 - ss(Hn, 215, 235)) * r                           # море: светлее и синее
        Hn = Hn + (198 - Hn) * 0.35 * sea; Vn = Vn * (1 + 0.38 * sea); Sn = np.clip(Sn * (1 + 0.06 * sea), 0, 1)
        shal = ss(Hn, 95, 115) * (1 - ss(Hn, 150, 170)) * ss(Sn, .3, .45) * r * ss(Vn, .3, .4)   # мелководье
        Vn = Vn * (1 + 0.22 * shal)
        wood = ss(Hn, 70, 84) * (1 - ss(Hn, 150, 165)) * (1 - ss(Vn, .5, .62)) * r * (1 - shal)   # лес и кусты
        Vn = Vn * (1 + 0.30 * wood); Sn = np.clip(Sn * (1 + 0.12 * wood), 0, 1)
        rock = (1 - ss(Sn, .42, .55)) * r * (1 - sea)                                  # скалы и камни
        Vn = Vn * (1 + 0.16 * rock)
    out = cv2.cvtColor(np.dstack([Hn / 2, np.clip(Sn, 0, 1) * 255, np.clip(Vn, 0, 1) * 255]).astype(np.uint8), cv2.COLOR_HSV2BGR)
    print('луг: %.1f%% картины; цвет в центре (RGB) %s' % (m.mean() * 100, out[789:869, 1680:1760].reshape(-1, 3).mean(0)[::-1].round()))
    return out
if __name__ == '__main__':
    a = [x for x in sys.argv[1:] if not x.startswith('--')]; tone = '--tone' in sys.argv
    out_dir = sys.argv[sys.argv.index('--out') + 1] if '--out' in sys.argv else os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'docs', 'img')
    if '--out' in sys.argv: a = [x for x in a if x != out_dir]
    img = build(a[0], tone)
    from PIL import Image
    im = Image.fromarray(cv2.cvtColor(img, cv2.COLOR_BGR2RGB))
    im.save(os.path.join(out_dir, 'city_bg.webp'), quality=82, method=6)
    im.resize((1024, 512), Image.LANCZOS).save(os.path.join(out_dir, 'city_bg_lo.webp'), quality=78, method=6)
    print('city_bg.webp', os.path.getsize(os.path.join(out_dir, 'city_bg.webp')), 'city_bg_lo.webp', os.path.getsize(os.path.join(out_dir, 'city_bg_lo.webp')))
