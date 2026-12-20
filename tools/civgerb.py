#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Гербы народов: режет листы от ChatGPT на отдельные гербы.

Лист 1536×1024, прозрачный фон, сетка 3×2 по 512 px, в ячейке один щит.
Порядок: лист 1 (civ_gerb1_new.png) — vik, eng, fra, hre, mon, abb; лист 2 (civ_gerb2_new.png) — mal, byz, jap и три пустые ячейки.
Запуск:  python3 -B tools/civgerb.py <папка с листами>     (обрабатывает те листы, что есть в папке)
Результат: docs/img/civ/<народ>_gerb.webp, 256×256; щит высотой 224 px, верх на y=16, по ширине посередине — как у прежних гербов,
поэтому размеры на экранах не меняются. После замены поднять версию GV в docs/index.html (рядом с civImg).
"""
import sys, os
import numpy as np
from PIL import Image
ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
OUT = os.path.join(ROOT, 'docs', 'img', 'civ')
ORDER = {1: ['vik', 'eng', 'fra', 'hre', 'mon', 'abb'], 2: ['mal', 'byz', 'jap', None, None, None]}
C, S, HGT, TOP = 512, 256, 224, 16

def main(src):
    done = 0
    for n, civs in ORDER.items():
        p = os.path.join(src, f'civ_gerb{n}_new.png')
        if not os.path.exists(p):
            print(f'листа {n} нет: {p}'); continue
        im = Image.open(p).convert('RGBA')
        if im.size != (1536, 1024):
            sys.exit(f'{p}: размер {im.size}, нужен 1536×1024')
        A = np.asarray(im)
        for i, c in enumerate(civs):
            cx, cy = (i % 3) * C, (i // 3) * C
            m = A[cy:cy + C, cx:cx + C, 3] > 24
            if c is None:
                if m.mean() > .01: print(f'  лист {n}, ячейка {i + 1}: должна быть пустой, а в ней что-то нарисовано')
                continue
            if m.mean() < .1: sys.exit(f'{p}: ячейка {i + 1} ({c}) пустая')
            ys = np.where(m.any(1))[0]; xs = np.where(m.any(0))[0]
            if xs[0] < 4 or ys[0] < 4 or xs[-1] > C - 5 or ys[-1] > C - 5:
                sys.exit(f'{p}: герб {c} упирается в край ячейки — лист сдвинут')
            q = im.crop((cx + xs[0], cy + ys[0], cx + xs[-1] + 1, cy + ys[-1] + 1))
            a = np.asarray(q).copy(); a[a[..., 3] < 12] = 0; q = Image.fromarray(a, 'RGBA')   # слабую дымку вокруг щита убираем
            w = round(q.width * HGT / q.height)
            if w > S - 8: sys.exit(f'{p}: герб {c} слишком широкий ({q.width}×{q.height})')
            q = q.resize((w, HGT), Image.LANCZOS)
            sq = Image.new('RGBA', (S, S)); sq.alpha_composite(q, ((S - w) // 2, TOP))
            out = os.path.join(OUT, f'{c}_gerb.webp'); sq.save(out, 'WEBP', quality=92, method=6)
            print(f'  {c}: {w}×{HGT}, {os.path.getsize(out) // 1024} КБ'); done += 1
    print('гербов записано:', done)

if __name__ == '__main__':
    if len(sys.argv) != 2: sys.exit(__doc__)
    main(sys.argv[1])
