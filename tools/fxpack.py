#!/usr/bin/env python3
"""Эффекты для сайта из набора SkyCaravan_VFX (50 листов по 24 кадра 256×256, сетка 6×4, прозрачный фон).

    python3 -I tools/fxpack.py <папка SkyCaravan_VFX> [docs]

Сверяет каждый лист с SHA-256 из Godot/vfx_manifest.json, переводит PNG в WebP с прозрачностью (docs/fx/<id>.webp)
и пишет список docs/js/fxl.js. Файлы Godot (.tscn, .tres) игре не нужны: кадры идут слева направо, сверху вниз.
"""
import sys, os, json, hashlib
from PIL import Image


def main():
    src = sys.argv[1].rstrip('/')
    docs = sys.argv[2] if len(sys.argv) > 2 else 'docs'
    man = json.load(open(os.path.join(src, 'Godot', 'vfx_manifest.json'), encoding='utf-8'))
    out = os.path.join(docs, 'fx')
    os.makedirs(out, exist_ok=True)
    for f in os.listdir(out):
        if f.endswith('.webp'):
            os.remove(os.path.join(out, f))
    lst, total = {}, 0
    for e in man['effects']:
        p = os.path.join(src, 'Godot', e['atlas'].replace('res://', ''))
        if hashlib.sha256(open(p, 'rb').read()).hexdigest() != e['atlas_sha256']:
            raise SystemExit('не совпал SHA-256: ' + e['id'])
        im = Image.open(p)
        if im.size != (1536, 1024) or im.mode != 'RGBA' or (e['atlas_columns'], e['atlas_rows'], e['frame_count']) != (6, 4, 24):
            raise SystemExit('%s: лист %s %s, сетка %sx%s' % (e['id'], im.size, im.mode, e['atlas_columns'], e['atlas_rows']))
        if im.getchannel('A').getextrema()[0] != 0:
            raise SystemExit(e['id'] + ': у листа нет прозрачного фона')
        dst = os.path.join(out, e['id'] + '.webp')
        im.save(dst, 'WEBP', quality=80, alpha_quality=90, method=6)
        total += os.path.getsize(dst)
        # вид: b — лицом к камере, g — лежит на земле, u — интерфейс; размер в метрах; звук набора SkyCaravan_Audio
        lst[e['id']] = [{'billboard': 'b', 'ground': 'g', 'ui': 'u'}[e['plane']], round(e['fps'], 2), 1 if e['loop'] else 0, e['world_size_m'] or 0, e['sound_id'] or '']
    js = ('/* Список эффектов: tools/fxpack.py из набора SkyCaravan_VFX (редакция %s). Руками не править.\n'
          '   id: [вид b лицом к камере / g на земле / u интерфейс, кадров в секунду, кольцо, размер в метрах, звук] */\n'
          'window.KVFL=%s;\n') % (man['edition'], json.dumps(lst, ensure_ascii=False, separators=(',', ':')))
    open(os.path.join(docs, 'js', 'fxl.js'), 'w', encoding='utf-8').write(js)
    print('эффектов %d (колец %d; лицом к камере %d, на земле %d, интерфейс %d) · %.1f МБ'
          % (len(lst), sum(v[2] for v in lst.values()), *[sum(1 for v in lst.values() if v[0] == k) for k in 'bgu'], total / 1e6))


if __name__ == '__main__':
    main()
