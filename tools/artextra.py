#!/usr/bin/env python3
"""«Небесный караван»: картинки вне наборов (shared/art-extra) -> docs/kv.

  python3 -I tools/artextra.py [docs]

Владелец иногда присылает отдельные картинки от ChatGPT, которых нет ни в одном наборе: исходники лежат в shared/art-extra,
список — в shared/art-extra/list.json: файл, SHA-256, куда положить (путь внутри docs/kv без расширения), сторона в пикселях.
Каждый файл сверяется по SHA-256, пустые поля вокруг рисунка обрезаются, картинка уменьшается и пишется в WebP.
Запускать после tools/kvpack.py: он пишет папку docs/kv/cap своими шестью портретами, эти добавляются рядом.
"""
import sys, os, json, hashlib
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, '..', 'shared', 'art-extra')
DOCS = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, '..', 'docs')


def main():
    items = json.load(open(os.path.join(SRC, 'list.json'), encoding='utf-8'))['items']
    for it in items:
        p = os.path.join(SRC, it['file']); raw = open(p, 'rb').read()
        if hashlib.sha256(raw).hexdigest() != it['sha256']: sys.exit('SHA-256 не сходится: ' + it['file'])
        im = Image.open(p).convert('RGBA')
        if im.getchannel('A').getextrema()[0] > 8: sys.exit('У картинки нет прозрачного фона: ' + it['file'])
        bb = im.getchannel('A').point(lambda v: 255 if v > 20 else 0).getbbox(); pad = 3
        im = im.crop((max(0, bb[0] - pad), max(0, bb[1] - pad), min(im.width, bb[2] + pad), min(im.height, bb[3] + pad)))
        im.thumbnail((it['side'], it['side']), Image.LANCZOS)
        o = os.path.join(DOCS, 'kv', it['to'] + '.webp'); os.makedirs(os.path.dirname(o), exist_ok=True); im.save(o, quality=86, method=4)
        print('%-16s -> kv/%s.webp  %dx%d, %d КБ' % (it['file'], it['to'], im.width, im.height, os.path.getsize(o) // 1024))
    print('картинок вне наборов:', len(items))


if __name__ == '__main__':
    main()
