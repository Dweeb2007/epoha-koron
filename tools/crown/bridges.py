# Мосты-спрайты: лист от ChatGPT (world_map_bridges.png: поперёк, вдоль, наискось; прозрачный фон) -> docs/img/map/br_h|v|d.webp
# Мосты на листе длинные (4 столба), а реки узкие, поэтому из каждого вырезается середина без искажений:
#   поперёк и вдоль — один пролёт между серединами 2-го и 3-го столбов (остаётся 3 столба);
#   наискось — поворачиваем осью по горизонтали, убираем середину кратно ширине доски (остаются 2 столба), возвращаем.
# Потом tools/crown/bridges_fit.py подгоняет место, поворот и размер каждого моста под нарисованный на карте (таблица MBR в docs/index.html).
import sys, numpy as np, cv2
from PIL import Image
from scipy import ndimage as ndi
src = sys.argv[1] if len(sys.argv) > 1 else 'world_map_bridges.png'; out = sys.argv[2] if len(sys.argv) > 2 else '../../docs/img/map/'
a = Image.open(src).convert('RGBA'); A = np.asarray(a); lab, n = ndi.label(A[..., 3] > 12)
objs = sorted([s for s in ndi.find_objects(lab) if (s[0].stop - s[0].start) * (s[1].stop - s[1].start) >= 20000], key=lambda s: s[1].start)
def cut(s, pad=8): return np.asarray(a.crop((max(0, s[1].start - pad), max(0, s[0].start - pad), min(a.width, s[1].stop + pad), min(a.height, s[0].stop + pad)))).astype(np.float32) / 255
def premul(x): y = x.copy(); y[..., :3] *= y[..., 3:4]; return y
def unpre(x): y = x.copy(); al = np.clip(y[..., 3:4], 1e-4, 1); y[..., :3] = np.clip(y[..., :3] / al, 0, 1); y[..., 3] = np.clip(y[..., 3], 0, 1); return y
def rot(x, deg):
    h, w = x.shape[:2]; c = (w / 2, h / 2); M = cv2.getRotationMatrix2D(c, deg, 1); cs, sn = abs(M[0, 0]), abs(M[0, 1]); W = int(h * sn + w * cs) + 4; H = int(h * cs + w * sn) + 4
    M[0, 2] += W / 2 - c[0]; M[1, 2] += H / 2 - c[1]; return cv2.warpAffine(x, M, (W, H), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_CONSTANT, borderValue=0)
def trim(x, pad=6):
    al = x[..., 3] > .03; ys = np.where(al.any(1))[0]; xs = np.where(al.any(0))[0]; return x[max(0, ys[0] - pad):ys[-1] + pad + 1, max(0, xs[0] - pad):xs[-1] + pad + 1]
def posts(profile, lim):
    p = np.where(profile < lim)[0]; return [int(g.mean()) for g in np.split(p, np.where(np.diff(p) > 10)[0] + 1)]
def save(x, name): Image.fromarray((np.clip(x, 0, 1) * 255 + .5).astype(np.uint8), 'RGBA').save(out + name, quality=88, method=6)
h = cut(objs[0]); pc = posts(np.array([np.argmax(h[:, x, 3] > .8) if (h[:, x, 3] > .8).any() else 999 for x in range(h.shape[1])]), 20)
save(trim(np.concatenate([h[:, :pc[1]], h[:, pc[2]:]], 1)), 'br_h.webp')
v = cut(objs[1]); pc = posts(np.array([np.argmax(v[y, :, 3] > .8) if (v[y, :, 3] > .8).any() else 999 for y in range(v.shape[0])]), 16)
save(trim(np.concatenate([v[:pc[1]], v[pc[2]:]], 0)), 'br_v.webp')
ANG = 59.4; r = rot(premul(cut(objs[2])), ANG); c1, c2, sh = 268, 577, -6      # швы и сдвиг подобраны перебором по совпадению досок
j = np.concatenate([r[:, :c1], np.roll(r, sh, axis=0)[:, c2:]], 1); j[:, c1 - 4:c1 + 4] = cv2.blur(j[:, c1 - 4:c1 + 4].copy(), (3, 1))
save(trim(unpre(rot(j, -ANG))), 'br_d.webp')
