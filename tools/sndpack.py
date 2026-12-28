#!/usr/bin/env python3
"""Звук для сайта из набора SkyCaravan_Audio (120 файлов: музыка, окружение, эффекты).

    python3 -I tools/sndpack.py <папка SkyCaravan_Audio> [docs]

Что делает:
  * сверяет каждый исходный файл с SHA-256 из Godot/audio_manifest.json набора;
  * переводит в MP3 48 кГц (его играют iPhone, Android и компьютеры; OGG набора iPhone до iOS 18.4 не играет);
  * кольцевым дорожкам (музыка, окружение) добавляет по краям запас PAD отсчётов из другого конца дорожки:
    кодек видит непрерывный звук, и стык кольца остаётся таким, каким его свёл автор набора;
  * пишет docs/snd/<id>.mp3, калибровочный щелчок docs/snd/kv-cal.mp3 и список docs/js/sndl.js.
    (Имя без подчёркивания в начале: GitHub Pages такие файлы не отдаёт.)

Калибровка: у MP3 в начале есть служебная задержка; одни браузеры её отрезают, другие нет. Файл kv-cal.mp3 —
тишина с одним щелчком на известном отсчёте CAL. Игра находит щелчок и узнаёт сдвиг своего браузера,
после чего начало звука и границы кольца считаются точно (docs/js/snd.js).
"""
import sys, os, json, hashlib, subprocess, struct
import numpy as np

SR, PAD, CAL = 48000, 12000, 2400
Q = {'music': '6', 'ambience': '6', 'sfx': '4'}


def run(a, inp=None):
    p = subprocess.run(a, input=inp, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    if p.returncode:
        raise SystemExit('ffmpeg: ' + p.stderr.decode('utf-8', 'replace')[-400:])
    return p.stdout


def pcm(path, ch):
    raw = run(['ffmpeg', '-v', 'error', '-nostdin', '-i', path, '-f', 's16le', '-acodec', 'pcm_s16le', '-ac', str(ch), '-ar', str(SR), '-'])
    return np.frombuffer(raw, dtype='<i2').reshape(-1, ch)


def mp3(x, ch, q, out):
    run(['ffmpeg', '-v', 'error', '-nostdin', '-y', '-f', 's16le', '-ar', str(SR), '-ac', str(ch), '-i', '-', '-c:a', 'libmp3lame', '-q:a', q,
         '-map_metadata', '-1', '-id3v2_version', '0', '-write_id3v1', '0', out], x.astype('<i2').tobytes())


def main():
    src = sys.argv[1].rstrip('/')
    docs = sys.argv[2] if len(sys.argv) > 2 else 'docs'
    man = json.load(open(os.path.join(src, 'Godot', 'audio_manifest.json'), encoding='utf-8'))
    items = man['audio']
    if len(items) != man['expected_count']:
        raise SystemExit('в списке набора %d записей, ожидалось %d' % (len(items), man['expected_count']))
    # свои звуки вне набора (shared/audio-extra/list.json): те же поля, что в списке набора, файл лежит рядом со списком
    xdir = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'shared', 'audio-extra')
    extra = json.load(open(os.path.join(xdir, 'list.json'), encoding='utf-8')) if os.path.exists(os.path.join(xdir, 'list.json')) else []
    have = {it['id'] for it in items}
    for it in extra:
        if it['id'] in have:
            raise SystemExit('свой звук повторяет имя из набора: ' + it['id'])
        have.add(it['id'])
        it['_path'] = os.path.join(xdir, it['file'])
        it['recommended_volume_db'] = it.get('volume_db', 0)
    items = items + extra
    out = os.path.join(docs, 'snd')
    os.makedirs(out, exist_ok=True)
    for f in os.listdir(out):
        if f.endswith('.mp3'):
            os.remove(os.path.join(out, f))
    lst, total, worst = {}, 0, (0, '')
    for it in items:
        p = it.get('_path') or os.path.join(src, it['file'])
        if hashlib.sha256(open(p, 'rb').read()).hexdigest() != it['sha256']:
            raise SystemExit('не совпал SHA-256: ' + it['file'])
        kind = it['type']
        ch = 1 if kind == 'sfx' else 2
        x = pcm(p, ch)
        n = len(x)
        if 'duration_seconds' in it and abs(n / SR - it['duration_seconds']) > 0.02:
            raise SystemExit('%s: длина %.3f с, в списке %.3f с' % (it['id'], n / SR, it['duration_seconds']))
        loop = bool(it['loop'])
        if loop and n < PAD * 2:
            raise SystemExit(it['id'] + ': кольцо короче запаса')
        y = np.concatenate([x[-PAD:], x, x[:PAD]]) if loop else x
        dst = os.path.join(out, it['id'] + '.mp3')
        mp3(y, ch, Q[kind], dst)
        z = pcm(dst, ch)                       # обратная проверка: ffmpeg отрезает служебные края по метке LAME
        if len(z) != len(y):
            raise SystemExit('%s: после кодирования %d отсчётов вместо %d' % (it['id'], len(z), len(y)))
        a, b = y.astype(np.float64), z.astype(np.float64)   # тот ли это звук и не съехал ли он: сходство формы волны
        cor = float((a * b).sum() / max(1e-9, np.sqrt((a * a).sum() * (b * b).sum())))
        if cor < 0.6:
            raise SystemExit('%s: звук после кодирования не похож на исходный (сходство %.2f)' % (it['id'], cor))
        if not worst[1] or cor < worst[0]:
            worst = (cor, it['id'])
        t = 'm' if kind == 'music' else 'a' if kind == 'ambience' else 'u' if it['bus'] == 'UI' else 's'
        lst[it['id']] = [t, n, int(it.get('recommended_volume_db') or 0), 1 if loop else 0]
        total += os.path.getsize(dst)
    # калибровочный щелчок
    c = np.zeros((SR // 5, 1), dtype=np.int16)
    c[CAL, 0] = 29000
    mp3(c, 1, '6', os.path.join(out, 'kv-cal.mp3'))
    zc = pcm(os.path.join(out, 'kv-cal.mp3'), 1)[:, 0].astype(np.int32)
    if int(np.abs(zc).argmax()) != CAL:
        raise SystemExit('калибровочный щелчок сместился: %d' % int(np.abs(zc).argmax()))
    js = ('/* Список звуков: tools/sndpack.py из набора SkyCaravan_Audio (%s, редакция %s) и shared/audio-extra. Руками не править.\n'
          '   id: [шина m музыка / a окружение / s эффект / u интерфейс, длина в отсчётах, громкость дБ, кольцо] */\n'
          'window.KVSL=%s;\n') % (man['project'], man['edition'],
                                 json.dumps({'sr': SR, 'pad': PAD, 'cal': CAL, 'list': lst}, ensure_ascii=False, separators=(',', ':')))
    open(os.path.join(docs, 'js', 'sndl.js'), 'w', encoding='utf-8').write(js)
    cnt = {k: sum(1 for v in lst.values() if v[0] == k) for k in 'masu'}
    print('звуков %d: из набора %d, своих %d (музыка %d, окружение %d, эффекты %d, интерфейс %d), колец %d · %.1f МБ · меньше всего похож на исходный %s (сходство %.2f)'
          % (len(lst), len(lst) - len(extra), len(extra), cnt['m'], cnt['a'], cnt['s'], cnt['u'], sum(v[3] for v in lst.values()), total / 1e6, worst[1], worst[0]))


if __name__ == '__main__':
    main()
