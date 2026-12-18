"""Значки интерфейса в стиле героев: листы от ChatGPT ui_icons1…6.png (1536x1024, прозрачный фон, сетка 3x2 по 512 px)
-> docs/img/ui/<имя>.webp тех же размеров, что были у прежних значков. Какой значок в какой ячейке — задано запросом
(страница «Очередь для ChatGPT»), порядок: слева направо, сначала верхний ряд.

Запуск:  python3 tools/uiicons.py <папка с листами> [docs/img/ui]
Берёт те листы, что есть в папке; пишет, каких значков ещё нет. После замены поднять ?v= у значков в docs/index.html.
"""
import os, sys, numpy as np
from PIL import Image
SHEETS = {1: ['res_food', 'res_wood', 'res_stone', 'res_gold', 'res_gems', 'chest_wood'],
          2: ['nav_army', 'nav_heroes', 'nav_science', 'nav_bag', 'nav_mail', 'nav_menu'],
          3: ['nav_map', 'nav_build', 'btn_gift', 'btn_shop', 'btn_voyage', 'btn_battle'],
          4: ['btn_quests', 'btn_info', 'it_speed', 'it_prod', 'it_gath', 'it_atk'],
          5: ['it_def', 'it_scroll', 'it_book', 'it_wind', 'it_chest', 'chest_gold'],
          6: ['dq_chest1', 'dq_chest2', 'dq_chest3', 'dq_chest4', 'dq_chest5', None]}
SIZE = lambda n: 200 if n.startswith('chest_') else 128 if n[:4] in ('nav_', 'btn_') else 160
def run(src, dst):
    miss = []
    for k, names in SHEETS.items():
        p = os.path.join(src, f'ui_icons{k}.png')
        if not os.path.exists(p): miss += [n for n in names if n]; continue
        a = Image.open(p).convert('RGBA'); assert a.size == (1536, 1024), (p, a.size); A = np.asarray(a)
        for i, n in enumerate(names):
            if not n: continue
            cx, cy = (i % 3) * 512, (i // 3) * 512; al = A[cy:cy + 512, cx:cx + 512, 3] > 12
            if not al.any(): print('  пустая ячейка:', p, i + 1, n); miss.append(n); continue
            ys = np.where(al.any(1))[0]; xs = np.where(al.any(0))[0]; q = a.crop((cx + xs[0], cy + ys[0], cx + xs[-1] + 1, cy + ys[-1] + 1))
            s = SIZE(n); pad = max(2, round(s * .03)); k2 = (s - 2 * pad) / max(q.size); q = q.resize((max(1, round(q.width * k2)), max(1, round(q.height * k2))), Image.LANCZOS)
            sq = Image.new('RGBA', (s, s)); sq.alpha_composite(q, ((s - q.width) // 2, (s - q.height) // 2)); sq.save(os.path.join(dst, n + '.webp'), quality=92, method=6)
        print(f'ui_icons{k}.png: готово')
    if miss: print('ещё нет:', ', '.join(miss))
if __name__ == '__main__': run(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'docs', 'img', 'ui'))
