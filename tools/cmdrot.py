#!/usr/bin/env python3
"""Разворот героя от ChatGPT -> кадры поворота на 360°.

  python3 tools/cmdrot.py <rot_<код>.png> docs/img/cmd

На входе одна картинка с прозрачным фоном: 5 фигур в ряд слева направо —
спереди, 3/4 вправо, правый бок, 3/4 сзади, сзади. Скрипт находит фигуры по пустым
(прозрачным) промежуткам, приводит их к одной высоте с выравниванием по ногам
и сохраняет rot_<код>_0..4.webp. Виды слева игра делает зеркалом.
Потом код добавить в набор CROT в docs/index.html.
"""
import sys, os, re
from PIL import Image

src, dst = sys.argv[1], sys.argv[2]
k = re.match(r'rot_([a-z]+)', os.path.basename(src).lower()).group(1)
im = Image.open(src).convert('RGBA')
a = im.getchannel('A').point(lambda v: 255 if v > 24 else 0)
w, h = im.size
cols = [sum(1 for y in range(0, h, 2) if a.getpixel((x, y))) * 2 > h * .008 for x in range(w)]  # почти пустой столбец = промежуток
segs, x = [], 0
while x < w:
    if cols[x]:
        s = x
        while x < w and cols[x]:
            x += 1
        segs.append([s, x])
    else:
        x += 1
# склеить куски одной фигуры, разделённые узкой щелью (оружие, плащ)
merged = []
for s in segs:
    if merged and s[0] - merged[-1][1] < w * .004:
        merged[-1][1] = s[1]
    else:
        merged.append(s)
merged = [s for s in merged if s[1] - s[0] > w * .03]
if len(merged) != 5:
    sys.exit(f'нашлось фигур: {len(merged)}, нужно 5 — проверьте, что между фигурами есть прозрачные промежутки')
figs = []
for s, e in merged:
    part = im.crop((s, 0, e, h))
    figs.append(part.crop(part.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox()))
H = 1100
os.makedirs(dst, exist_ok=True)
for i, f in enumerate(figs):
    f = f.resize((max(1, round(f.width * H / f.height)), H), Image.LANCZOS)
    f.save(os.path.join(dst, f'rot_{k}_{i}.webp'), quality=86)
    print(f'rot_{k}_{i}.webp', f.size)
print('добавьте', repr(k), 'в CROT')
