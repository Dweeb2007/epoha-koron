# Плитки земли 448x448 (8x8 клеток, 56 px на клетку) из картины 4096x4096: второй проход Real-ESRGAN по кускам.
import torch, spandrel, numpy as np, sys, os, time
from PIL import Image
torch.set_num_threads(2)
OUT = '/home/claude/epoha-koron/docs/img/map/t/'; os.makedirs(OUT, exist_ok=True)
m = spandrel.ModelLoader().load_from_file('x4v3.pth').model.eval()
im = Image.open('cw4096.png').convert('RGB'); A = np.asarray(im)
K = 4096 / 25                                        # px картины на кусок
g = np.array([[int(c) for c in l.strip()] for l in open('crown_grid.txt')])
land = (g != 0).reshape(25, 8, 25, 8).sum(axis=(1, 3))
order = sorted(((cx, cy) for cy in range(25) for cx in range(25)), key=lambda p: (0 if land[p[1], p[0]] > 0 else 1, (p[0] - 12) ** 2 + (p[1] - 12) ** 2))
PAD = 16; t0 = time.time(); n = 0
for cx, cy in order:
    fn = f'{OUT}{cx}_{cy}.webp'
    if os.path.exists(fn): continue
    x0, y0, x1, y1 = cx * K, cy * K, (cx + 1) * K, (cy + 1) * K
    ix0, iy0, ix1, iy1 = max(0, int(x0) - PAD), max(0, int(y0) - PAD), min(4096, int(np.ceil(x1)) + PAD), min(4096, int(np.ceil(y1)) + PAD)
    t = torch.from_numpy(A[iy0:iy1, ix0:ix1].copy()).permute(2, 0, 1)[None].float() / 255
    with torch.no_grad(): o = m(t)[0].permute(1, 2, 0).clamp(0, 1).numpy()
    o = Image.fromarray((o * 255 + .5).astype(np.uint8))
    box = ((x0 - ix0) * 4, (y0 - iy0) * 4, (x1 - ix0) * 4, (y1 - iy0) * 4)
    o.resize((448, 448), Image.LANCZOS, box=box).save(fn, quality=80, method=4)
    n += 1
    if n % 20 == 0: print(n, round(time.time() - t0), 's', flush=True)
print('DONE', n, round(time.time() - t0), flush=True)
