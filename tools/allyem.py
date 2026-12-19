"""Гербы альянсов: два листа от ChatGPT ally_emblems1.png и ally_emblems2.png (1536x1024, прозрачный фон, сетка 3x2 по 512 px)
-> docs/img/ui/ally_em_0…11.webp (128x128). Порядок гербов — как в запросе: лев, орёл, волк, дракон, медведь, олень;
корона, мечи, башня, якорь, солнце, дуб. Номер герба хранится в альянсе (alliances.emblem), поэтому порядок менять нельзя.

Запуск:  python3 -B tools/allyem.py <папка с листами> [docs/img/ui]
После замены поднять ?v= у ally_em_ в docs/index.html (функция alEm и выбор герба)."""
import os, sys, numpy as np
from PIL import Image
S = 128
def run(src, dst):
    n = 0
    for k in (1, 2):
        a = Image.open(os.path.join(src, f'ally_emblems{k}.png')).convert('RGBA'); assert a.size == (1536, 1024), a.size; A = np.asarray(a)
        for i in range(6):
            cx, cy = (i % 3) * 512, (i // 3) * 512; al = A[cy:cy + 512, cx:cx + 512, 3] > 12; assert al.any(), (k, i)
            ys = np.where(al.any(1))[0]; xs = np.where(al.any(0))[0]; q = a.crop((cx + xs[0], cy + ys[0], cx + xs[-1] + 1, cy + ys[-1] + 1))
            f = (S - 6) / max(q.size); q = q.resize((max(1, round(q.width * f)), max(1, round(q.height * f))), Image.LANCZOS)
            sq = Image.new('RGBA', (S, S)); sq.alpha_composite(q, ((S - q.width) // 2, (S - q.height) // 2)); sq.save(os.path.join(dst, f'ally_em_{(k - 1) * 6 + i}.webp'), quality=92, method=6); n += 1
    print('гербов записано:', n)
if __name__ == '__main__': run(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'docs', 'img', 'ui'))
