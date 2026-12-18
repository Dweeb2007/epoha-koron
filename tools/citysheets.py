"""Листы старых зданий для перерисовки в ChatGPT и разбор перерисованных листов обратно.

Зачем: ChatGPT хорошо перерисовывает лист «в новом стиле, ничего не сдвигая» (мосты совпали по прозрачности до пикселя),
поэтому здания народов можно перерисовать без новой подгонки: пять эпох одного здания ставятся на лист 1536x1024
(сетка 3x2 по 512 px, исходник 1024x1024 уменьшен вдвое, шестая ячейка пустая), а после перерисовки лист режется
на те же пять файлов 1024x1024 с прежней точкой привязки (512,912). Дальше — обычные tools/citybuildings.py и citywalls.py.

  python3 tools/citysheets.py make  <папка город> <куда листы> [народы через запятую] [типы через запятую]
        -> <куда>/city_<народ>_<тип>.png
  python3 tools/citysheets.py split <папка с листами *_new.png> <куда здания>
        -> <куда>/<народ>/<тип>_<эпоха>.png  (1024x1024)
"""
import os, sys, glob, re
from PIL import Image
TYPES = ['hall', 'farm', 'lumber', 'quarry', 'mine', 'store', 'barracks', 'range', 'stable', 'siege', 'hospital', 'warhall', 'academy', 'tavern', 'trade', 'clan', 'watch', 'wall', 'wtower', 'gate']
def make(src, dst, civs=None, types=None):
    os.makedirs(dst, exist_ok=True)
    for c in civs or sorted(d for d in os.listdir(src) if os.path.isdir(os.path.join(src, d))):
        for t in types or TYPES:
            sh = Image.new('RGBA', (1536, 1024)); n = 0
            for e in range(1, 6):
                p = os.path.join(src, c, f'{t}_{e}.png')
                if not os.path.exists(p): continue
                im = Image.open(p).convert('RGBA'); assert im.size == (1024, 1024), (p, im.size)
                sh.alpha_composite(im.resize((512, 512), Image.LANCZOS), (((e - 1) % 3) * 512, ((e - 1) // 3) * 512)); n += 1
            if n: sh.save(os.path.join(dst, f'city_{c}_{t}.png')); print(f'city_{c}_{t}.png', n)
def split(src, dst):
    for p in sorted(glob.glob(os.path.join(src, 'city_*_new.png'))):
        m = re.match(r'city_([a-z]+)_([a-z]+)_new\.png$', os.path.basename(p)); c, t = m.group(1), m.group(2)
        sh = Image.open(p).convert('RGBA')
        if sh.size != (1536, 1024): print('  размер', sh.size, '-> привожу к 1536x1024:', os.path.basename(p)); sh = sh.resize((1536, 1024), Image.LANCZOS)
        os.makedirs(os.path.join(dst, c), exist_ok=True)
        for e in range(1, 6):
            cell = sh.crop((((e - 1) % 3) * 512, ((e - 1) // 3) * 512, ((e - 1) % 3) * 512 + 512, ((e - 1) // 3) * 512 + 512))
            if cell.getbbox() is None: continue
            cell.resize((1024, 1024), Image.LANCZOS).save(os.path.join(dst, c, f'{t}_{e}.png'))
        print(c, t, 'готово')
if __name__ == '__main__':
    a = sys.argv
    if a[1] == 'make': make(a[2], a[3], a[4].split(',') if len(a) > 4 and a[4] else None, a[5].split(',') if len(a) > 5 else None)
    else: split(a[2], a[3])
