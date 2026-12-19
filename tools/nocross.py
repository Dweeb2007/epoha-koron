"""Убирает крестики и полумесяцы с крыш на перерисованных листах зданий.

Правило стиля: на крышах и башнях нет религиозных символов, навершие — простой золотой шпиль или шар.
В запросе к ChatGPT это написано, но он выполняет не всегда: крест остаётся или превращается в крест из шариков,
полумесяц остаётся или замыкается в кольцо.
Такие листы правятся здесь, до `citysheets.py apply`: у креста убирается перекладина, остаётся шпиль;
полумесяц срезается, остаётся шар, на котором он стоял, или на его место ставится копия соседнего навершия-шара.

    python3 -B tools/nocross.py <папка с city_<народ>_<здание>_new.png> <папка для исправленных листов>
    python3 -B tools/citysheets.py apply <папка для исправленных листов>

Исходные листы владельца не меняются: исправленные копии пишутся в отдельную папку (только те листы, что в таблице FIX).
Координаты в таблице — внутри клетки 512x512 (лист 1536x1024 — сетка 3x2, эпохи 1..5 слева направо, сверху вниз).

Шесть видов правки:
  ('roof', x0,y0,x1,y1)             золотой крестик стоит на фоне крыши: внутри рамки ищется золотое пятно, перекладина
                                     находится сама, её место закрашивается соседней черепицей;
  ('sky',  x0,x1, y0,y1, yref)      крест на фоне неба: строки y0..y1 в полосе x0..x1 заменяются строкой yref,
                                     где от навершия есть только стержень (получается стержень с шаром наверху);
  ('ball', x0,x1, y0,y1, cx,cy,rx,ry) крест из шаров на фоне неба: в строках y0..y1 остаётся только то, что внутри овала
                                     (средний шар), боковые шары стираются.
  ('cap',  x0,x1, ytop,ycut, cx,cy,rx,ry) полумесяц (или кольцо) стоит на шаре на фоне неба: строки ytop..ycut в полосе x0..x1
                                     стираются, верх шара под ними скругляется по овалу (центр cx,cy, полуоси rx,ry);
  ('cut',  x0,y0,x1,y1[, k,b])      стереть в рамке всё (или только то, что выше прямой y = k*x + b) — остатки рогов над коньком;
  ('swap', x0,y0,x1,y1, sx0,sy0,sx1,sy1, dx,dy) навершие целиком — полумесяц: рамка x0,y0..x1,y1 стирается (в ней должно быть только
                                     небо и само навершие), на его место кладётся копия соседнего навершия-шара из рамки
                                     sx0,sy0..sx1,sy1, сдвинутая на dx,dy.
После правки смотреть глазами: `python3 -B tools/nocross.py ... --view out.png` собирает «было / стало» крупно.
Трилистники (три шара или три лепестка на ножке), лилии и орлы — не кресты, их не трогаем.
Нужны numpy, Pillow и OpenCV (pip install opencv-python-headless).
"""
import sys, os
import numpy as np, cv2
from PIL import Image

FIX = {
    ('fra', 'hall', 3): [('roof', 272, 170, 293, 198), ('roof', 326, 154, 347, 182), ('roof', 379, 139, 400, 167)],
    ('fra', 'hall', 4): [('roof', 255, 192, 278, 218), ('roof', 308, 178, 330, 204), ('roof', 362, 167, 383, 192)],
    ('fra', 'hall', 5): [('roof', 252, 182, 274, 209), ('roof', 295, 171, 317, 197), ('roof', 336, 160, 358, 186),
                         ('roof', 378, 148, 399, 174)],
    ('hre', 'gate', 3): [('sky', 204, 241, 80, 93, 97)],
    ('hre', 'gate', 5): [('sky', 208, 236, 116, 128, 129)],
    ('hre', 'clan', 5): [('ball', 240, 288, 123, 140, 264.0, 131.5, 7.4, 10.0)],
    # 19.12: кольцо на куполе ворот аббасидов, полумесяцы на чертоге и воротах Мали
    ('abb', 'gate', 5): [('cap', 248, 278, 100, 126, 263.0, 130.5, 6.0, 4.0)],
    ('mal', 'hall', 4): [('cap', 290, 326, 56, 82, 308.0, 92.5, 11.5, 10.0), ('cap', 205, 238, 90, 115, 221.5, 124.5, 11.0, 9.0),
                         ('cap', 355, 388, 88, 112, 371.0, 120.5, 10.5, 8.0)],
    ('mal', 'hall', 5): [('cap', 289, 326, 50, 78, 307.5, 89.0, 12.0, 10.5), ('cap', 203, 237, 88, 112, 219.5, 122.0, 11.0, 9.5),
                         ('cap', 350, 383, 90, 112, 366.5, 121.5, 10.5, 9.0)],
    ('mal', 'gate', 4): [('cut', 276, 196, 290, 201, 0.42, 79.5), ('cut', 302, 196, 316, 200), ('cut', 305, 196, 316, 206),
                         ('swap', 276, 160, 316, 195, 222, 156, 243, 176, 62, 23)],
    ('mal', 'gate', 5): [('cut', 277, 150, 290, 158), ('cut', 280, 150, 290, 160, 0.45, 33.5), ('swap', 248, 114, 288, 155, 214, 136, 233, 154, 46, 5)],
}


def gold_mask(a):
    hsv = cv2.cvtColor(np.ascontiguousarray(a[..., :3]), cv2.COLOR_RGB2HSV)
    h, s, v = [hsv[..., i].astype(int) for i in range(3)]
    return ((h >= 12) & (h <= 28) & (s > 150) & (v > 150) & (a[..., 3] > 200)).astype(np.uint8)


def fix_roof(a, x0, y0, x1, y1):
    """золотой крестик на фоне крыши → шпиль"""
    g = gold_mask(a)[y0:y1 + 1, x0:x1 + 1]
    n, lab, st, _ = cv2.connectedComponentsWithStats(g, connectivity=8)
    if n < 2:
        raise SystemExit(f'в рамке {x0},{y0},{x1},{y1} нет золотого пятна')
    i = 1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA]))
    bx, by, bw, bh, _ = [int(v) for v in st[i]]
    m = lab == i
    ext = {}
    for r in range(by, by + bh):
        xs = np.where(m[r])[0]
        ext[r] = (int(xs.min()), int(xs.max()))
    wid = {r: e[1] - e[0] + 1 for r, e in ext.items()}
    up = [r for r in ext if r < by + bh * 0.7]
    mx = max(wid[r] for r in up)
    arms = [r for r in up if wid[r] >= 0.7 * mx]
    a0, a1 = arms[0], arms[-1]
    below = [r for r in range(a1 + 2, min(a1 + 7, by + bh))]
    ref = min(below, key=lambda r: (wid[r], r))          # самая узкая строка под перекладиной — чистый стержень
    sx0, sx1 = ext[ref]
    # 1) крыша без верхней части креста: закрасить всё пятно выше ref (с запасом на тёмную обводку)
    mask = np.zeros(a.shape[:2], np.uint8)
    big = cv2.dilate(m.astype(np.uint8), np.ones((5, 5), np.uint8))
    t0 = max(0, by - 2)
    mask[y0 + t0:y0 + ref, x0:x1 + 1] = big[t0:ref, :] * 255
    roof = cv2.inpaint(np.ascontiguousarray(a[..., :3]), mask, 3, cv2.INPAINT_TELEA)
    out = a.copy()
    # 2) в строках перекладины (с запасом в 2 строки сверху) — крыша, по центру — стержень из строки ref
    X0, X1 = x0 + max(0, bx - 3), x0 + min(g.shape[1] - 1, bx + bw + 2)
    for r in range(a0 - 2, ref):
        Y = y0 + r
        out[Y, X0:X1 + 1, :3] = roof[Y, X0:X1 + 1]
        out[Y, x0 + sx0 - 1:x0 + sx1 + 2] = a[y0 + ref, x0 + sx0 - 1:x0 + sx1 + 2]
    return out, f'перекладина y{y0 + a0}..{y0 + a1}, стержень x{x0 + sx0}..{x0 + sx1} (как в строке {y0 + ref})'


def fix_sky(a, x0, x1, y0, y1, yref):
    """крест на фоне неба → стержень с шаром: строки перекладины заменить строкой, где только стержень"""
    out = a.copy()
    out[y0:y1 + 1, x0:x1 + 1] = a[yref, x0:x1 + 1][None, :, :]
    return out, f'строки y{y0}..{y1} ← строка {yref}'


def fix_ball(a, x0, x1, y0, y1, cx, cy, rx, ry):
    """крест из шаров на фоне неба → два шара друг над другом: боковые шары стереть"""
    out = a.copy()
    ys, xs = np.mgrid[y0:y1 + 1, x0:x1 + 1]
    d = ((xs - cx) / rx) ** 2 + ((ys - cy) / ry) ** 2
    k = np.clip((1.15 - d) / 0.3, 0, 1)                   # мягкий край овала
    out[y0:y1 + 1, x0:x1 + 1, 3] = (a[y0:y1 + 1, x0:x1 + 1, 3] * k).astype(np.uint8)
    return out, f'строки y{y0}..{y1}: оставлен овал ({cx},{cy}) {rx}x{ry}'


def fix_cap(a, x0, x1, ytop, ycut, cx, cy, rx, ry):
    """полумесяц или кольцо на шаре (фон — небо) → просто шар: срезать всё выше шара и скруглить его верх"""
    out = a.copy()
    out[ytop:ycut + 1, x0:x1 + 1, 3] = 0
    for r in range(ycut + 1, int(cy - ry * 0.35) + 1):
        t = 1 - ((r - cy) / ry) ** 2
        half = rx * (t ** 0.5) if t > 0 else 0.0
        xs = np.arange(x0, x1 + 1)
        k = np.clip(half - np.abs(xs - cx) + 0.5, 0, 1)
        out[r, x0:x1 + 1, 3] = (out[r, x0:x1 + 1, 3] * k).astype(np.uint8)
    # след от ножки полумесяца на макушке шара: две верхние строки красим цветом третьей
    for r in (ycut + 2, ycut + 1):
        out[r, x0:x1 + 1, :3] = out[ycut + 3, x0:x1 + 1, :3]
    return out, f'срезано y{ytop}..{ycut}, верх шара скруглён'


def fix_swap(a, x0, y0, x1, y1, sx0, sy0, sx1, sy1, dx, dy):
    """навершие-полумесяц (фон — небо) → копия соседнего навершия-шара из той же картинки"""
    out = a.copy()
    out[y0:y1 + 1, x0:x1 + 1, 3] = 0
    src = a[sy0:sy1 + 1, sx0:sx1 + 1].astype(np.float32)
    dst = out[sy0 + dy:sy1 + dy + 1, sx0 + dx:sx1 + dx + 1].astype(np.float32)
    sa = src[..., 3:4] / 255.0
    da = dst[..., 3:4] / 255.0
    oa = sa + da * (1 - sa)
    rgb = np.where(oa > 0, (src[..., :3] * sa + dst[..., :3] * da * (1 - sa)) / np.maximum(oa, 1e-6), 0)
    out[sy0 + dy:sy1 + dy + 1, sx0 + dx:sx1 + dx + 1, :3] = np.clip(rgb, 0, 255).astype(np.uint8)
    out[sy0 + dy:sy1 + dy + 1, sx0 + dx:sx1 + dx + 1, 3] = np.clip(oa[..., 0] * 255, 0, 255).astype(np.uint8)
    return out, f'стёрто x{x0}..{x1} y{y0}..{y1}, поставлена копия навершия со сдвигом {dx},{dy}'


def fix_cut(a, x0, y0, x1, y1, k=0.0, b=1e9):
    """стереть в рамке всё, что выше прямой y = k*x + b (без k и b — всю рамку): остатки рогов полумесяца над коньком"""
    out = a.copy()
    ys, xs = np.mgrid[y0:y1 + 1, x0:x1 + 1]
    m = ys < k * xs + b
    al = out[y0:y1 + 1, x0:x1 + 1, 3]
    al[m] = 0
    return out, f'стёрто в рамке x{x0}..{x1} y{y0}..{y1}'


KIND = {'roof': fix_roof, 'sky': fix_sky, 'ball': fix_ball, 'cap': fix_cap, 'swap': fix_swap, 'cut': fix_cut}


def zoom(a, box, z=8):
    x0, y0, x1, y1 = box
    c = Image.fromarray(a[y0:y1, x0:x1])
    bg = Image.new('RGBA', c.size, (74, 80, 100, 255))
    bg.alpha_composite(c)
    return bg.resize((c.width * z, c.height * z), Image.NEAREST).convert('RGB')


def main():
    args = [x for x in sys.argv[1:] if not x.startswith('--')]
    view = None
    if '--view' in sys.argv:
        view = sys.argv[sys.argv.index('--view') + 1]
        args.remove(view)
    src, dst = args[0], args[1]
    os.makedirs(dst, exist_ok=True)
    sheets, shots = {}, []
    for (civ, t, e), ops in FIX.items():
        name = f'city_{civ}_{t}_new.png'
        p = os.path.join(src, name)
        if not os.path.exists(p):
            continue
        if name not in sheets:
            sheets[name] = np.array(Image.open(p).convert('RGBA'))
        im = sheets[name]
        cx, cy = ((e - 1) % 3) * 512, ((e - 1) // 3) * 512
        a = im[cy:cy + 512, cx:cx + 512].copy()
        before = a.copy()
        for op in ops:
            a, msg = KIND[op[0]](a, *op[1:])
            print(f'{civ} {t} {e} {op[0]}: {msg}')
            if op[0] == 'roof':
                box = (op[1] - 6, op[2] - 6, op[3] + 7, op[4] + 7)
            elif op[0] == 'cap':
                box = (op[1] - 6, op[3] - 4, op[2] + 7, op[4] + 34)
            elif op[0] == 'cut':
                box = (op[1] - 30, op[2] - 40, op[3] + 30, op[4] + 14)
            elif op[0] == 'swap':
                box = (min(op[1], op[5]) - 6, min(op[2], op[6]) - 6, max(op[3], op[7]) + 7, max(op[4], op[8] + op[10]) + 16)
            else:
                box = (op[1] - 4, op[3] - 16, op[2] + 5, op[4] + 14)
            shots.append((f'{civ} {t} {e}', box, before, None))
        for k in range(len(shots)):
            if shots[k][3] is None and shots[k][0] == f'{civ} {t} {e}':
                shots[k] = (shots[k][0], shots[k][1], before, a)
        im[cy:cy + 512, cx:cx + 512] = a
    for name, im in sheets.items():
        Image.fromarray(im).save(os.path.join(dst, name))
        print('записан', os.path.join(dst, name))
    if view and shots:
        from PIL import ImageDraw, ImageFont
        try:
            font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 13)
        except OSError:
            font = ImageFont.load_default()
        tiles = []
        for title, box, b, a in shots:
            zb, za = zoom(b, box), zoom(a, box)
            t = Image.new('RGB', (zb.width * 2 + 12, zb.height + 18), (30, 30, 36))
            t.paste(zb, (0, 18)); t.paste(za, (zb.width + 12, 18))
            ImageDraw.Draw(t).text((4, 1), title + '   было / стало', font=font, fill=(255, 255, 255))
            tiles.append(t)
        cols = 3
        W = max(t.width for t in tiles) + 10
        H = max(t.height for t in tiles) + 10
        o = Image.new('RGB', (cols * W, ((len(tiles) + cols - 1) // cols) * H), (30, 30, 36))
        for k, t in enumerate(tiles):
            o.paste(t, ((k % cols) * W, (k // cols) * H))
        o.save(view)
        print('просмотр', view, o.size)


if __name__ == '__main__':
    main()
