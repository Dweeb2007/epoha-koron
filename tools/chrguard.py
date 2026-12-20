#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Картинка главы летописи «Стража Трона»: золотой лев со ступеней Трона (вырезка из docs/img/map/site_throne.webp),
скруглённые углы, золотая кайма. Своей картинки стражи в игре ещё нет — до шага «стража Трона» стоит эта.
Запуск:  python3 -B tools/chrguard.py   → docs/img/ui/chr_guard.webp (256×256)."""
import os
from PIL import Image, ImageDraw
ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
BOX = (138, 838, 418, 1118)   # левый лев и верх его постамента
S, R, B = 256, 44, 7          # размер, радиус углов, толщина каймы

def main():
    im = Image.open(os.path.join(ROOT, 'docs', 'img', 'map', 'site_throne.webp')).convert('RGBA')
    bg = Image.new('RGBA', im.size, (62, 39, 23, 255)); bg.alpha_composite(im)   # прозрачное вокруг — тёмно-коричневым, как плашки окна
    q = bg.crop(BOX).resize((S * 2, S * 2), Image.LANCZOS)
    m = Image.new('L', (S * 2, S * 2), 0); d = ImageDraw.Draw(m); d.rounded_rectangle((0, 0, S * 2 - 1, S * 2 - 1), R * 2, fill=255)
    fr = ImageDraw.Draw(q); fr.rounded_rectangle((B, B, S * 2 - 1 - B, S * 2 - 1 - B), R * 2 - B, outline=(232, 169, 30, 255), width=B * 2)
    q.putalpha(m); q = q.resize((S, S), Image.LANCZOS)
    out = os.path.join(ROOT, 'docs', 'img', 'ui', 'chr_guard.webp'); q.save(out, 'WEBP', quality=90, method=6); print(out, os.path.getsize(out) // 1024, 'КБ')

if __name__ == '__main__':
    main()
