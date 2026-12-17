# ×4 Real-ESRGAN (realesr-general-x4v3) по плиткам с перекрытием
import torch, spandrel, numpy as np, sys, time
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
torch.set_num_threads(2)
src, dst = sys.argv[1], sys.argv[2]
m = spandrel.ModelLoader().load_from_file('x4v3.pth').model.eval()
im = np.asarray(Image.open(src).convert('RGB')).copy()
H, W, _ = im.shape; TS_, OV = 256, 16
out = np.zeros((H * 4, W * 4, 3), np.uint8)
t0 = time.time()
for y in range(0, H, TS_):
    for x in range(0, W, TS_):
        y0, x0, y1, x1 = max(0, y - OV), max(0, x - OV), min(H, y + TS_ + OV), min(W, x + TS_ + OV)
        t = torch.from_numpy(im[y0:y1, x0:x1]).permute(2, 0, 1)[None].float() / 255
        with torch.no_grad(): o = m(t)[0].permute(1, 2, 0).clamp(0, 1).numpy()
        o = (o * 255 + .5).astype(np.uint8)
        cy, cx = (y - y0) * 4, (x - x0) * 4
        hh, ww = min(TS_, H - y) * 4, min(TS_, W - x) * 4
        out[y * 4:y * 4 + hh, x * 4:x * 4 + ww] = o[cy:cy + hh, cx:cx + ww]
print('sec', round(time.time() - t0, 1), out.shape)
Image.fromarray(out).save(dst)
