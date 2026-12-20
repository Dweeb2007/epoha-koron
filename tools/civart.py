#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Картинки народов для экрана выбора: режет листы от ChatGPT на карточки.

Лист 1536×1024: три карточки 512×640 подряд, верх на y=192 (сверху и снизу пустые полосы).
Порядок: лист 1 — vik, eng, fra; лист 2 — hre, mon, abb; лист 3 — mal, byz, jap.
Запуск:  python3 tools/civart.py <папка с civ_art1_new.png … civ_art3_new.png>
Результат: docs/img/civ/<народ>_art.webp, 400×500. После замены поднять ?v= у адреса картинки в index.html.
"""
import sys, os
from PIL import Image
ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
OUT = os.path.join(ROOT, 'docs', 'img', 'civ')
ORDER = [['vik', 'eng', 'fra'], ['hre', 'mon', 'abb'], ['mal', 'byz', 'jap']]
W, H, TOP = 512, 640, 192

def main(src):
    for n, civs in enumerate(ORDER, 1):
        p = os.path.join(src, f'civ_art{n}_new.png')
        im = Image.open(p).convert('RGBA')
        if im.size != (1536, 1024):
            sys.exit(f'{p}: размер {im.size}, нужен 1536×1024')
        for i, c in enumerate(civs):
            card = im.crop((i * W, TOP, (i + 1) * W, TOP + H))
            if card.getchannel('A').getextrema()[0] < 250:
                sys.exit(f'{p}: в карточке {c} есть прозрачные точки — лист сдвинут')
            card = card.convert('RGB').resize((400, 500), Image.LANCZOS)
            out = os.path.join(OUT, f'{c}_art.webp')
            card.save(out, 'WEBP', quality=86, method=6)
            print(c, os.path.getsize(out) // 1024, 'КБ')

if __name__ == '__main__':
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    main(sys.argv[1])
