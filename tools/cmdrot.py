#!/usr/bin/env python3
"""Разворот героя от ChatGPT -> кадры поворота на 360°.

  python3 tools/cmdrot.py <rot_<код>_a.png> [<rot_<код>_b.png> ...] docs/img/cmd

На входе одна или несколько картинок с прозрачным фоном, фигуры в ряд слева направо,
по порядку от вида спереди до вида сзади (5 видов = шаг 45°, 9 видов = шаг 22,5°;
9 видов ChatGPT рисует на двух листах: _a — 5 фигур от лица до бока, _b — 4 фигуры дальше до спины). Скрипт находит фигуры по пустым
(прозрачным) промежуткам, приводит их к одной высоте с выравниванием по ногам
и сохраняет rot_<код>_0..4.webp. Виды слева игра делает зеркалом.
Потом код добавить в набор CROT в docs/index.html.
"""
import sys, os, re
from PIL import Image

srcs, dst = sys.argv[1:-1], sys.argv[-1]
k = re.match(r'rot_([a-z]+)', os.path.basename(srcs[0]).lower()).group(1)

def split(src):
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
  print(os.path.basename(src), '- фигур:', len(merged))
  figs = []
  for s, e in merged:
      part = im.crop((s, 0, e, h))
      figs.append(part.crop(part.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox()))
  return figs

figs = [f for src in srcs for f in split(src)]
if len(figs) not in (5, 9):
    sys.exit(f'всего фигур {len(figs)}, нужно 5 или 9 — проверьте промежутки между фигурами')
H = 1100
os.makedirs(dst, exist_ok=True)
for i, f in enumerate(figs):
    f = f.resize((max(1, round(f.width * H / f.height)), H), Image.LANCZOS)
    f.save(os.path.join(dst, f'rot_{k}_{i}.webp'), quality=86)
    print(f'rot_{k}_{i}.webp', f.size)
print(f'в CROT: [{k!r},{len(figs)}]')
