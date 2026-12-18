# Врата (как перевалы в RoK): листы от ChatGPT — створки закрыты и створки открыты; на обоих слева крепость «лицом»
# (стена поперёк экрана), справа — «боком» (стена сверху вниз). Места совпадают с образцом ref_gates*.png.
# С 18.12.2026 листы world_map_gates2.png и world_map_gates2_open.png — «храм короны» в стиле наших героев
# (до этого world_map_gates.png и world_map_gates_open.png, рисованная крепость).
#   -> docs/img/map/gate_f.webp, gate_s.webp       — крепость без створок (в арке дырка: сквозь неё видно дорогу)
#      gate_f_c.webp, gate_f_o.webp, gate_s_c.webp, gate_s_o.webp — вырезки с закрытыми и открытыми створками (кладутся поверх)
#      gate_icon.webp                              — значок для вида издалека
# Открытые створки торчат за контур закрытой крепости, поэтому вырезка берётся по общему контуру двух листов.
# Печатает числа для GTS в docs/index.html. Запуск: python3 gates.py [закрытые.png] [открытые.png] [папка docs/img/map/]
import sys
from PIL import Image, ImageFilter
import numpy as np
from scipy import ndimage as ndi
srcC = sys.argv[1] if len(sys.argv) > 1 else 'world_map_gates.png'
srcO = sys.argv[2] if len(sys.argv) > 2 else 'world_map_gates_open.png'
out = sys.argv[3] if len(sys.argv) > 3 else '../../docs/img/map/'
C = Image.open(srcC).convert('RGBA'); O = Image.open(srcO).convert('RGBA'); assert C.size == O.size
def two(im):
    A = np.asarray(im); lab, n = ndi.label(A[..., 3] > 12)
    o = sorted([(int((lab[s] == i + 1).sum()), s) for i, s in enumerate(ndi.find_objects(lab))], key=lambda t: -t[0])[:2]
    return [t[1] for t in sorted(o, key=lambda t: t[1][1].start)]         # слева «лицом», справа «боком»
objs = [(min(a[1].start, b[1].start), min(a[0].start, b[0].start), max(a[1].stop, b[1].stop), max(a[0].stop, b[0].stop)) for a, b in zip(two(C), two(O))]
K = C.width / 2016                                                        # образец был 2016 px в ширину
# линии-подсказки образца (см. tools/crown/refs/mkrefs.py): середина стены и сколько пикселей листа в одной клетке карты
GUIDE = [((112 + 1232) / 2 * K, 597.33 * K, 74.667 * K), (1680 * K, 705.6 * K, 67.2 * K)]
PAD = 10
for bb, nm, (gx, gy, ppc) in zip(objs, 'fs', GUIDE):
    box = (bb[0] - PAD, bb[1] - PAD, bb[2] + PAD, bb[3] + PAD)
    c = C.crop(box); o = O.crop(box); ca = np.asarray(c).astype(np.int16); oa = np.asarray(o).astype(np.int16)
    diff = (np.abs(ca[..., :3] - oa[..., :3]).max(-1) > 46) & ((ca[..., 3] > 40) | (oa[..., 3] > 40)) | (np.abs(ca[..., 3] - oa[..., 3]) > 60)
    diff = ndi.binary_opening(diff, iterations=2); l2, k2 = ndi.label(diff)
    ar = ndi.sum(diff, l2, range(1, k2 + 1)); keep = np.isin(l2, [i + 1 for i, v in enumerate(ar) if v >= .03 * ar.max()])        # створки: все заметные пятна отличий
    ys, xs = np.where(ndi.binary_dilation(keep, iterations=6))
    r = (max(0, xs.min() - 6), max(0, ys.min() - 6), min(c.width, xs.max() + 7), min(c.height, ys.max() + 7))
    base = ca.copy(); sub = base[r[1]:r[3], r[0]:r[2]]; sub[..., 3] = np.minimum(sub[..., 3], oa[r[1]:r[3], r[0]:r[2], 3])   # в проёме основа прозрачна
    Image.fromarray(base.astype(np.uint8), 'RGBA').save(f'{out}gate_{nm}.webp', quality=88, method=6)
    c.crop(r).save(f'{out}gate_{nm}_c.webp', quality=88, method=6); o.crop(r).save(f'{out}gate_{nm}_o.webp', quality=88, method=6)
    print(f"{nm}: w {c.width} h {c.height} ppc {ppc:.2f} линия-подсказка ax {gx - box[0]:.1f} ay {gy - box[1]:.1f} | створки x {r[0]} y {r[1]} w {r[2] - r[0]} h {r[3] - r[1]}")
    hole = (np.asarray(c)[..., 3] > 200) & (np.asarray(o)[..., 3] < 40); hy, hx = np.where(hole)
    print(f"   проём: x {hx.min()}..{hx.max()} (середина {(hx.min() + hx.max()) / 2:.0f}), y {hy.min()}..{hy.max()} (середина {(hy.min() + hy.max()) / 2:.0f})")
    if nm == 'f':                                                         # значок: середина крепости, от башни до башни
        al = np.asarray(c)[..., 3] > 200; cols = np.where(al[: c.height // 3].any(0))[0]      # где крыши башен
        ic = c.crop((max(0, cols.min() - 26), 0, min(c.width, cols.max() + 27), c.height)); k = 150 / ic.width
        s2 = ic.resize((150, round(ic.height * k)), Image.LANCZOS); a2 = np.asarray(s2)[..., 3]
        s2.putalpha(Image.fromarray((a2 * (a2 > 150)).astype(np.uint8)))
        ring = Image.fromarray(((a2 > 150) * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(1.4))
        cell = Image.new('RGBA', (160, s2.height + 10), (0, 0, 0, 0)); dark = Image.new('RGBA', s2.size, (34, 22, 12, 255)); dark.putalpha(ring.point(lambda v: int(v * .9)))
        cell.alpha_composite(dark, (5, 5)); cell.alpha_composite(s2, (5, 5)); cell.save(out + 'gate_icon.webp', quality=90, method=6); print('icon', cell.size)
