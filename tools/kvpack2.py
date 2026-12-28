#!/usr/bin/env python3
"""«Небесный караван»: расширение набора картинок (SkyCaravan_PNG_Expansion, 391 PNG) -> docs/kv/x.

  python3 -B tools/kvpack2.py <папка SkyCaravan_PNG_Expansion> [docs]

В игру попадает только то, что она показывает сейчас (списки ниже). Чтобы подключить ещё картинку — добавить имя в список
и запустить заново. Остальное из набора (навыки, исследования, награды, достижения, события, облики кораблей, реклама,
кнопки и рамки интерфейса) ждёт своих этапов: по CLAUDE.md набора новая картинка не означает новую механику.

  b/      07_buildings   все 90: снимки тех же 3D-моделей по уровням I–V — карточки в окнах зданий
  story/  09_story       иллюстрации глав; показываются только с началом своей главы
  item/   04_inventory   все 60 предметов таблицы баланса: значки писем, заданий, мастерской, журнала
  face/   08_portraits   лица шестерых с «Кромки» — места на борту в рейсе
  ui/     01_ui          замок для закрытых глав
"""
import sys, os, re, glob, json, shutil
from PIL import Image

SRC = sys.argv[1]
DOCS = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'docs')
OUT = os.path.join(DOCS, 'kv', 'x')
STORY = 21                                                   # сколько глав уже есть в игре (CHPIC в docs/js/app.js)
# предметы: все 60 из таблицы баланса (shared/balance/.../items.json, поле icon_id) — значки писем, заданий, мастерской и журнала
BAL = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'shared', 'balance', 'v1_0_0_beta_1')
ITEMS = sorted(x['icon_id'].split('/')[-1] for x in json.load(open(os.path.join(BAL, 'items.json'), encoding='utf-8')))
CAPS = []   # портреты Леи, Марен и Яры из дополнения — снимки 3D-фигурок; с версии 0.8 их заменили рисованные (shared/art-extra, tools/artextra.py)
FACES = ['lea', 'passenger_m', 'passenger_f', 'dockworker']
UI = ['icon_button_lock']


def trim(im, pad=3):   # пустые поля вокруг рисунка убираем
    bb = im.getchannel('A').point(lambda v: 255 if v > 20 else 0).getbbox()
    return im.crop((max(0, bb[0] - pad), max(0, bb[1] - pad), min(im.width, bb[2] + pad), min(im.height, bb[3] + pad))) if bb else im


def save(im, group, name, side=None, q=86):
    if side and max(im.size) > side: im.thumbnail((side, side), Image.LANCZOS)
    o = os.path.join(OUT, group, name + '.webp'); os.makedirs(os.path.dirname(o), exist_ok=True); im.save(o, quality=q, method=4)
    return name


def main():
    miss, done = [], {}
    def src(folder, name):
        p = os.path.join(SRC, folder, name + '.png')
        if not os.path.exists(p): miss.append(folder + '/' + name + '.png'); return None
        return Image.open(p)
    shutil.rmtree(OUT, ignore_errors=True)
    done['b'] = [save(trim(Image.open(p).convert('RGBA')), 'b', os.path.basename(p)[:-4], 320) for p in sorted(glob.glob(os.path.join(SRC, '07_buildings', '*_t[1-5].png')))]
    for p in sorted(glob.glob(os.path.join(SRC, '09_story', 'chapter_*.png'))):
        n = int(re.match(r'chapter_(\d\d)_', os.path.basename(p)).group(1))
        if n <= STORY: done.setdefault('story', []).append(save(Image.open(p).convert('RGB'), 'story', 'ch%02d' % n))
    for n in ITEMS:
        im = src('04_inventory', n)
        if im: done.setdefault('item', []).append(save(trim(im.convert('RGBA')), 'item', n, 192))
    for n in sorted(set(CAPS + FACES)):
        im = src('08_portraits', n)
        if not im: continue
        im = trim(im.convert('RGBA'))
        if n in FACES:   # лицо: верх фигуры (голова) в квадрате
            side = int(min(im.width, im.height * 0.5)); x0 = (im.width - side) // 2
            done.setdefault('face', []).append(save(im.crop((x0, 0, x0 + side, side)).resize((112, 112), Image.LANCZOS), 'face', n, q=88))
        if n in CAPS: done.setdefault('cap', []).append(save(im, 'cap', n, 384))
    for n in UI:
        im = src('01_ui', n)
        if im: done.setdefault('ui', []).append(save(im.convert('RGBA'), 'ui', n, q=92))
    json.dump(done, open(os.path.join(OUT, 'list.json'), 'w', encoding='utf-8'), ensure_ascii=False)
    print('перенесено:', ', '.join('%s — %d' % (k, len(v)) for k, v in done.items()))
    if len(done.get('b', [])) != 90: print('ВНИМАНИЕ: зданий', len(done.get('b', [])), 'из 90')
    if len(done.get('story', [])) != STORY: print('ВНИМАНИЕ: иллюстраций глав', len(done.get('story', [])), 'из', STORY)
    if miss: print('НЕТ В ПАПКЕ:', ', '.join(miss)); sys.exit(1)


if __name__ == '__main__':
    main()
