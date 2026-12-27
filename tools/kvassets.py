#!/usr/bin/env python3
"""«Небесный караван»: картинки из набора ChatGPT (папка uii у владельца) -> игра.

  python3 -B tools/kvassets.py <папка uii> [docs]

Что делает:
- здания порта: docs/img/b/kv/<тип>_<эпоха>.webp, 384x384, как у народов: передний угол основания
  в точке (512,915) холста 1024, ширина основания 695 (Зал порта — 854). У Зала порта и Дока эскортов
  пять эпох (town_hall_t1..t5, shipyard_t1..t5), у остальных одна картинка (_1). Печатает строку BTC.kv
  (верх здания на холсте 1024 — для подписей) в порядке BTT.
- фон порта: 01_backgrounds/kv_port_bg.png -> img/city_bg.webp (3072x1536) и city_bg_lo.webp (1024x512);
  с холста 1536x1024 берутся строки 128..895 (так была положена основа port_base.png).
- значки ресурсов: res_food (эфир), res_wood, res_stone (слитки), res_gold (кристаллы), res_gems (звёзды), chest_wood.
- фон входа: 01_backgrounds/kv_loading_art.webp -> img/main_bg2.webp (1672x941).
- значок приложения: 01_backgrounds/kv_app_icon.webp -> icons/icon-180/192/512, icon-maskable-512.
"""
import sys, os
import numpy as np
from PIL import Image

SRC = sys.argv[1]
DOCS = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'docs')
BT = os.path.join(SRC, '02_buildings')

MULTI = {'hall': 'town_hall_levels/town_hall_t%d', 'barracks': 'shipyard_levels/shipyard_t%d'}
ONE = {'farm': 'aether_generator', 'lumber': 'sawmill', 'quarry': 'repair_workshop', 'mine': 'crystal_mine',
       'range': 'stone_quarry', 'stable': 'post_office', 'siege': 'shipyard', 'academy': 'academy',
       'tavern': 'captain_tavern', 'hospital': 'infirmary', 'store': 'warehouse', 'clan': 'alliance_hall',
       'trade': 'market', 'warhall': 'fleet_command', 'watch': 'watchtower'}
BTT = ['hall', 'farm', 'lumber', 'quarry', 'mine', 'barracks', 'range', 'stable', 'academy', 'tavern', 'hospital', 'store', 'clan', 'trade', 'siege', 'warhall', 'watch']


def norm(path, hall):
    """спрайт набора -> холст 1024 по правилам игры; возвращает (картинка 384, верх на холсте 1024)"""
    im = Image.open(path).convert('RGBA')
    a = np.asarray(im)[..., 3] > 40
    ys = np.where(a.any(1))[0]; y0, y1 = ys[0], ys[-1]
    h = y1 - y0
    # основание: самая широкая строка в нижней трети картинки
    best = 0; bx0 = bx1 = 0
    for y in range(int(y1 - h * .34), y1 + 1):
        xs = np.where(a[y])[0]
        if len(xs) and xs[-1] - xs[0] > best: best = xs[-1] - xs[0]; bx0, bx1 = xs[0], xs[-1]
    fx = (bx0 + bx1) / 2  # передний угол — по середине основания
    tw = 854 if hall else 695
    k = min(tw / best, 900 / max(1, h))  # высокие здания уменьшаются, чтобы верх не вылезал за холст
    W = round(im.width * k); H = round(im.height * k)
    big = im.resize((W, H), Image.LANCZOS)
    can = Image.new('RGBA', (1024, 1024))
    ox = round(512 - fx * k); oy = round(915 - y1 * k)
    can.alpha_composite(big, (max(0, ox), max(0, oy)), (max(0, -ox), max(0, -oy)))
    top = int(oy + y0 * k)
    return can.resize((384, 384), Image.LANCZOS), max(0, top)


def buildings():
    out = os.path.join(DOCS, 'img', 'b', 'kv'); os.makedirs(out, exist_ok=True)
    tops = {}
    for t, pat in MULTI.items():
        for e in range(1, 6):
            q, top = norm(os.path.join(BT, pat % e + '.webp'), t == 'hall')
            q.save(os.path.join(out, f'{t}_{e}.webp'), quality=90, method=6); tops[(t, e)] = top
    for t, f in ONE.items():
        q, top = norm(os.path.join(BT, f + '.webp'), False)
        q.save(os.path.join(out, f'{t}_1.webp'), quality=90, method=6)
        for e in range(1, 6): tops[(t, e)] = top
    print('BTC.kv:', ','.join(str(tops[(t, e)]) for t in BTT for e in range(1, 6)))


def port_bg():
    im = Image.open(os.path.join(SRC, '01_backgrounds', 'kv_port_bg.png')).convert('RGB')
    assert im.size == (1536, 1024), im.size
    c = im.crop((0, 128, 1536, 896))
    c.resize((3072, 1536), Image.LANCZOS).save(os.path.join(DOCS, 'img', 'city_bg.webp'), quality=86, method=6)
    c.resize((1024, 512), Image.LANCZOS).save(os.path.join(DOCS, 'img', 'city_bg_lo.webp'), quality=80, method=6)


def icons():
    m = {'res_food': 'resource_aether', 'res_wood': 'resource_wood', 'res_stone': 'resource_metal',
         'res_gold': 'resource_crystal', 'res_gems': 'item_star', 'chest_wood': 'item_chest'}
    for n, f in m.items():
        im = Image.open(os.path.join(SRC, '08_ui', 'icons', f + '.webp')).convert('RGBA')
        q = im.crop(im.getchannel('A').point(lambda v: 255 if v > 12 else 0).getbbox())
        s = 200 if n.startswith('chest') else 160; pad = max(2, round(s * .03)); k = (s - 2 * pad) / max(q.size)
        q = q.resize((max(1, round(q.width * k)), max(1, round(q.height * k))), Image.LANCZOS)
        sq = Image.new('RGBA', (s, s)); sq.alpha_composite(q, ((s - q.width) // 2, (s - q.height) // 2))
        sq.save(os.path.join(DOCS, 'img', 'ui', n + '.webp'), quality=92, method=6)


def login_bg():
    im = Image.open(os.path.join(SRC, '01_backgrounds', 'kv_loading_art.webp')).convert('RGB')
    w, h = im.size; ch = round(w * 941 / 1672); y = (h - ch) // 2
    im.crop((0, y, w, y + ch)).resize((1672, 941), Image.LANCZOS).save(os.path.join(DOCS, 'img', 'main_bg2.webp'), quality=86, method=6)


def app_icon():
    im = Image.open(os.path.join(SRC, '01_backgrounds', 'kv_app_icon.webp')).convert('RGB')
    d = os.path.join(DOCS, 'icons')
    for s in (180, 192, 512): im.resize((s, s), Image.LANCZOS).save(os.path.join(d, f'icon-{s}.png'))
    # маскируемый: картинка в безопасной зоне 80% на цвете неба
    bg = Image.new('RGB', (512, 512), tuple(int(v) for v in np.asarray(im)[:40, :40].reshape(-1, 3).mean(0)))
    bg.paste(im.resize((410, 410), Image.LANCZOS), (51, 51)); bg.save(os.path.join(d, 'icon-maskable-512.png'))


if __name__ == '__main__':
    buildings(); port_bg(); icons(); login_bg(); app_icon(); print('готово')
