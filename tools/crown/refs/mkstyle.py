# Образец стиля для ChatGPT: наши герои (рендеры их 3D-моделей) на спокойном фоне -> ref_style_heroes.png
from PIL import Image, ImageDraw, ImageFilter
import numpy as np
D = '/home/claude/epoha-koron/docs/img/cmd/'
KS = ['ael', 'isa', 'sun', 'khan', 'bor', 'mei']
W, H = 2016, 1344
bg = Image.new('RGB', (W, H), (214, 220, 228)); d = ImageDraw.Draw(bg)
for y in range(H):                                   # мягкий переход сверху вниз
    k = y / H; d.line((0, y, W, y), fill=(int(224 - 26 * k), int(229 - 26 * k), int(236 - 24 * k)))
ims = []
for k in KS:
    im = Image.open(D + f'full_{k}.webp').convert('RGBA'); a = np.asarray(im)[..., 3]; ys, xs = np.where(a > 20)
    ims.append(im.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1)))
TH = 596                                              # два ряда по три героя, все одного роста (всадник — по высоте с конём)
sc = [im.resize((round(im.width * TH / im.height), TH), Image.LANCZOS) for im in ims]
out = bg.convert('RGBA')
for r in range(2):
    row = sc[r * 3:r * 3 + 3]; tot = sum(s.width for s in row); gap = (W - tot) // 4; x = gap; base = 648 + r * 660
    for s in row:
        sh = Image.new('RGBA', (W, H), (0, 0, 0, 0)); ds = ImageDraw.Draw(sh); cx = x + s.width // 2
        ds.ellipse((cx - s.width * .42, base - 22, cx + s.width * .42, base + 22), fill=(40, 50, 70, 90)); out.alpha_composite(sh.filter(ImageFilter.GaussianBlur(12)))
        out.alpha_composite(s, (x, base - s.height)); x += s.width + gap
out.convert('RGB').save('ref_style_heroes.png'); out.convert('RGB').resize((1008, 672), Image.LANCZOS).save('/tmp/ref_style_small.png'); print('ok', [q.size for q in sc])
