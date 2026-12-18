"""Листы старых зданий для перерисовки в ChatGPT и возврат перерисованных листов в игру.

Зачем: ChatGPT хорошо перерисовывает лист «в новом стиле, ничего не сдвигая» (проба 18.12.2026: чертог викингов встал
на прежнее место с точностью до 3 px), поэтому здания народов перерисовываются без новой подгонки. Пять эпох одного
здания ставятся на лист 1536x1024 (сетка 3x2 по 512 px, шестая ячейка пустая); ChatGPT возвращает лист с именем *_new.png.

  python3 tools/citysheets.py game  <куда листы> [народы через запятую] [типы через запятую]
        листы из картинок самой игры docs/img/b/<народ>/<тип>_<эпоха>.webp (384 или 512 px -> ячейка 512 px)
        -> <куда>/<народ>/city_<народ>_<тип>.png. Стены, башни и ворота в игре уже приведены к общей геометрии
        (tools/citywalls.py), так что после перерисовки их не нужно выравнивать заново.
  python3 tools/citysheets.py apply <папка с листами *_new.png (ищет и в подпапках)> [docs/img/b]
        режет перерисованные листы и заменяет картинки игры: размер файла прежний, передний угол основания
        (нижняя точка картинки) ставится туда же, где был у старой картинки. Печатает сдвиги.
        После замены поднять ?v= у картинок зданий в docs/index.html (функция bspr и thumbSrc).
  python3 tools/citysheets.py make  <папка город с PNG 1024> <куда листы> [народы] [типы]
        то же, что game, но из исходников владельца 1024x1024 (так сделаны три пробных листа викингов).
"""
import os, sys, glob, re
import numpy as np
from PIL import Image
GAME = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'docs', 'img', 'b')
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
def game(dst, civs=None, types=None):
    for c in civs or ['vik', 'eng', 'fra', 'hre', 'mon', 'abb', 'mal', 'byz', 'jap']:
        os.makedirs(os.path.join(dst, c), exist_ok=True)
        for t in types or TYPES:
            sh = Image.new('RGBA', (1536, 1024)); n = 0
            for e in range(1, 6):
                p = os.path.join(GAME, c, f'{t}_{e}.webp')
                if not os.path.exists(p): continue
                sh.alpha_composite(Image.open(p).convert('RGBA').resize((512, 512), Image.LANCZOS), (((e - 1) % 3) * 512, ((e - 1) // 3) * 512)); n += 1
            if n: sh.save(os.path.join(dst, c, f'city_{c}_{t}.png'))
        print(c, 'листы готовы')
def corner(im):
    """Нижняя точка картинки (передний угол основания): x середины нижней строки и её y."""
    a = np.asarray(im)[..., 3] > 128; ys = np.where(a.any(1))[0]
    if not len(ys): return None
    return float(np.where(a[ys[-1]])[0].mean()), int(ys[-1])
def apply(src, dst=GAME):
    files = sorted(glob.glob(os.path.join(src, '**', 'city_*_new.png'), recursive=True)); done = []
    for p in files:
        m = re.match(r'city_([a-z]+)_([a-z]+)_new\.png$', os.path.basename(p))
        if not m: continue
        c, t = m.group(1), m.group(2); sh = Image.open(p).convert('RGBA')
        if sh.size != (1536, 1024): print('  размер', sh.size, '-> привожу к 1536x1024:', os.path.basename(p)); sh = sh.resize((1536, 1024), Image.LANCZOS)
        sh_ = []
        for e in range(1, 6):
            old_p = os.path.join(dst, c, f'{t}_{e}.webp')
            if not os.path.exists(old_p): continue
            old = Image.open(old_p).convert('RGBA'); S = old.size[0]
            cell = sh.crop((((e - 1) % 3) * 512, ((e - 1) // 3) * 512, ((e - 1) % 3) * 512 + 512, ((e - 1) // 3) * 512 + 512))
            if cell.getbbox() is None: print('  пустая ячейка', c, t, e); continue
            new = cell.resize((S, S), Image.LANCZOS); co, cn = corner(old), corner(new); dx = dy = 0
            if co and cn:
                dx, dy = round(co[0] - cn[0]), co[1] - cn[1]
                if abs(dx) > S * .04 or abs(dy) > S * .04: print(f'  !! {c}/{t}_{e}: угол основания уехал на ({dx},{dy}) px — проверить глазами'); dx = dy = 0
            out = Image.new('RGBA', (S, S)); out.alpha_composite(new, (dx, dy)) if dx >= 0 and dy >= 0 else out.paste(new, (dx, dy), new)
            out.save(old_p, quality=82, method=6); sh_.append(f'{e}:({dx},{dy})')
        done.append(f'{c}/{t}'); print(c, t, 'сдвиги', ' '.join(sh_))
    print('заменено зданий:', len(done), '(листов)')
if __name__ == '__main__':
    a = sys.argv; L = lambda i: a[i].split(',') if len(a) > i and a[i] else None
    if a[1] == 'make': make(a[2], a[3], L(4), L(5))
    elif a[1] == 'game': game(a[2], L(3), L(4))
    elif a[1] == 'apply': apply(a[2], a[3] if len(a) > 3 else GAME)
