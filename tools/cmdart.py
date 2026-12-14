#!/usr/bin/env python3
"""Арт командиров от ChatGPT -> картинки игры.

  python3 tools/cmdart.py <папка с cmd_<код>.png> docs/img/cmd

Из каждого full_<код>.png (герой в полный рост на прозрачном фоне; старое имя cmd_<код>.png тоже годится) получаются:
  full_<код>.webp — арт в полный рост для экрана командира (высота до 1100 px);
  <код>.webp      — квадратный портрет головы и плеч для списка и походов (256 px).
fon.png / bg.png в той же папке становится bg.webp — фон экрана командиров.
После запуска печатает строки для CPI / CPF в docs/index.html.
"""
import sys, os, re
from PIL import Image

src, dst = sys.argv[1], sys.argv[2]
os.makedirs(dst, exist_ok=True)
done = []
for f in sorted(os.listdir(src)):
    low = f.lower()
    if low in ('bg.png', 'fon.png', 'bg.jpg', 'fon.jpg', 'cmd_bg.png'):
        im = Image.open(os.path.join(src, f)).convert('RGB')
        im.thumbnail((1920, 1080))
        im.save(os.path.join(dst, 'bg.webp'), quality=82)
        print('фон ->', 'bg.webp', im.size)
        continue
    m = re.match(r'full_([a-z]+)\.(png|webp)$', low)
    if not m:
        continue
    k = m.group(1)
    im = Image.open(os.path.join(src, f)).convert('RGBA')
    bb = im.getchannel('A').point(lambda a: 255 if a > 24 else 0).getbbox()
    if not bb or (bb[2] - bb[0]) * (bb[3] - bb[1]) > .97 * im.width * im.height:
        print('!!', f, 'без прозрачного фона — нужен PNG с прозрачным фоном');
        continue
    fig = im.crop(bb)
    full = fig.copy()
    full.thumbnail((900, 1100))
    full.save(os.path.join(dst, f'full_{k}.webp'), quality=86)
    # портрет: верхняя часть фигуры, квадрат по центру головы
    w, h = fig.size
    top = fig.crop((0, 0, w, int(h * .3)))
    tb = top.getchannel('A').point(lambda a: 255 if a > 24 else 0).getbbox() or (0, 0, w, int(h * .3))
    cx = (tb[0] + tb[2]) // 2
    side = int(min(w, h) * .42) if w < h * .6 else int(h * .38)
    side = max(side, int(h * .28))
    x0 = max(0, min(w - side, cx - side // 2)) if side <= w else (w - side) // 2
    box = (x0, 0, x0 + side, side)
    por = Image.new('RGBA', (side, side), (0, 0, 0, 0))
    por.paste(fig.crop(box), (0, 0))
    por = por.resize((256, 256), Image.LANCZOS)
    if not os.path.exists(os.path.join(dst, f'{k}.webp')):  # портрет по плечи от ChatGPT важнее вырезанного
        por.save(os.path.join(dst, f'{k}.webp'), quality=88)
    done.append(k)
    print(k, '-> full', full.size, '+ портрет')
if done:
    print("CPI/CPF:", ','.join(repr(k) for k in done))
