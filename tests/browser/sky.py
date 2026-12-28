"""Общее небо: четыре игрока в четырёх окнах. Сервер — настоящий server/sql/karavan_1.sql в PGlite (server/test/shim.mjs, порт 8770).
   Александр зовёт на помощь, Борис летит из списка, Вера — по коду, Дана смотрит карту. Оба помощника жмут «Подобрать» разом."""
import asyncio, os, json, time, sys, urllib.request
from playwright.async_api import async_playwright
SHIM = os.environ.get('SHIM', 'http://localhost:8770'); URL = os.environ.get('URL', 'http://localhost:8766/'); O = os.environ.get('SHOTS', '/tmp/kv-shots/')
NOPROXY = urllib.request.build_opener(urllib.request.ProxyHandler({}))
def post(path, body, uid=''):
    q = urllib.request.Request(SHIM + path, data=body if isinstance(body, bytes) else json.dumps(body).encode(), method='POST', headers={'content-type': 'application/json', 'x-user': uid})
    try:
        with NOPROXY.open(q, timeout=10) as r: return r.status, r.read().decode()
    except urllib.error.HTTPError as e: return e.code, e.read().decode()
res = []
def ok(name, cond, got=None): res.append(bool(cond)); print(('  ok   ' if cond else '  FAIL ') + name + ('' if cond else '  -> ' + str(got)[:300]))
async def player(b, n, name, school):
    uid = '00000000-0000-0000-0000-%012d' % n
    sess = {'at': 'test', 'rt': 'r', 'id': uid, 'email': 'p%d@t.t' % n, 'name': name, 'exp': int(time.time()) + 86400}
    ctx = await b.new_context(viewport={'width': 844, 'height': 390}, device_scale_factor=float(os.environ.get('DSF', '1')), has_touch=True, locale='ru-RU'); pg = await ctx.new_page()
    store = {'d': None}; errs = []; pg.on('pageerror', lambda e: errs.append('PAGE ' + str(e))); pg.on('console', lambda m: errs.append('CONSOLE ' + m.text) if m.type == 'error' else None)
    async def sb(r):
        u = r.request.url; hd = {'content-type': 'application/json', 'access-control-allow-origin': '*'}
        if r.request.method == 'OPTIONS': return await r.fulfill(status=204, headers={'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*'})
        if '/rest/v1/rpc/' in u:
            st, tx = await asyncio.to_thread(post, '/rest/v1/rpc/' + u.split('/rpc/')[1], (r.request.post_data or '{}').encode(), uid); return await r.fulfill(status=st, body=tx, headers=hd)
        if '/auth/' in u: return await r.fulfill(status=200, body=json.dumps({'access_token': 'test', 'refresh_token': 'r', 'expires_in': 86400, 'user': {'id': uid, 'email': sess['email'], 'user_metadata': {'name': name}}}), headers=hd)
        if '/rest/v1/saves' in u and r.request.method == 'POST': store['d'] = json.loads(r.request.post_data)['data']; return await r.fulfill(status=201, body='', headers=hd)
        if 'dev:data' in u: return await r.fulfill(status=200, body=json.dumps([{'dev': store['d'].get('dev')}] if store['d'] else []), headers=hd)
        await r.fulfill(status=200, body=json.dumps([{'data': store['d']}] if store['d'] and '/saves' in u else []), headers=hd)
    await pg.route('https://qbmgppgibffqimfaqcrf.supabase.co/**', sb)
    await pg.add_init_script("window.__kvNoTune=1;localStorage.setItem('epoha-auth',%s)" % json.dumps(json.dumps(sess)))
    await pg.goto(URL); await pg.wait_for_timeout(900); await pg.click('#play', timeout=15000); await pg.wait_for_timeout(900)
    await pg.click('[data-sc=%s]' % school, timeout=15000); await pg.evaluate("document.getElementById('oGo').click()"); await pg.wait_for_timeout(700)
    await pg.evaluate("window.G3D && G3D.rate(700)"); await story(pg); pg.uid = uid; pg.errs = errs
    return pg
async def story(pg):
    for _ in range(30):
        if await pg.evaluate("document.getElementById('story').hidden"): break
        await pg.mouse.click(422, 360); await pg.wait_for_timeout(110)
async def sync(*pgs):
    for p in pgs: await p.evaluate('__kv.sync()')
    await pgs[0].wait_for_timeout(700)
txt = lambda pg: pg.evaluate("document.getElementById('mB').textContent")
async def main():
    os.makedirs(O, exist_ok=True)
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        A = await player(b, 1, 'Александр', 'blue'); B = await player(b, 2, 'Борис', 'green'); C = await player(b, 3, 'Вера', 'red'); D = await player(b, 4, 'Дана', 'amber')
        await sync(A, B, C, D); await sync(A)
        s = await A.evaluate('__kv.sky()'); ok('в небе четверо, Александр видит троих других', s['online'] == 4 and sorted(x['name'] for x in s['sky']) == ['Борис', 'Вера', 'Дана'], s)
        print('Зов на помощь')
        await A.evaluate("__kv.act('crew.assign',{id:'nika'})"); await A.evaluate("__kv.act('letter.read',{id:'bram'})")
        await A.click('#side [data-open=sky]', timeout=15000); await A.wait_for_timeout(500); await A.click('#shB [data-a=sky-call]', timeout=15000); await A.wait_for_timeout(1300)
        code = await A.evaluate('__kv.sky().run && __kv.sky().run.code'); ok('зов создан, есть код из 6 знаков', code and len(code) == 6, code)
        await A.screenshot(path=O + 'sky_A_call.png'); await A.click('#shX'); await sync(B, C, D)
        ok('у Бориса значок: зовут на помощь', await B.evaluate("document.getElementById('skyDot').textContent") == '1')
        await B.click('#side [data-open=sky]', timeout=15000); await B.wait_for_timeout(500); await B.screenshot(path=O + 'sky_B_list.png'); await B.click('#shB [data-a=sky-join]', timeout=15000); await B.wait_for_timeout(1300)
        await C.click('#side [data-open=sky]', timeout=15000); await C.wait_for_timeout(400); await C.fill('#skyCode', code.lower()); await C.click('#shB [data-a=sky-code]', timeout=15000); await C.wait_for_timeout(1300)
        await sync(A); ok('летят двое: Борис из списка, Вера по коду', [m['name'] for m in (await A.evaluate('__kv.sky().run'))['members']] == ['Борис', 'Вера'])
        t = await txt(B); ok('у помощника экран помощи: почтовик в пути', 'идёт к «Кромке» капитана Александр' in t and not await B.evaluate("document.getElementById('mission').hidden"), t)
        print('Корабли других капитанов на карте')
        await A.evaluate("__kv.act('trip.dispatch',{to:'K'})"); await sync(A); await D.click('#swap', timeout=15000); await sync(D); await D.wait_for_timeout(1200)
        g = await D.evaluate("[...document.querySelectorAll('.gname')].filter(e=>e.style.display!=='none').map(e=>e.textContent).join()"); ok('Дана видит на карте корабль Александра', g == 'Александр', g)
        await D.screenshot(path=O + 'sky_D_map.png')
        print('У станции')
        await A.evaluate('__kv.skip(20300)'); await A.wait_for_timeout(400); await story(A); await A.evaluate("__kv.act('run.tether')"); await A.wait_for_timeout(900)
        post('/__warp', {'sec': 21}); await sync(B, C, A); await A.wait_for_timeout(900)
        t = await txt(B); ok('помощники у станции, двигатель на тросе', 'Кто первым подберёт' in t, t)
        await B.screenshot(path=O + 'sky_B_station.png'); await A.screenshot(path=O + 'sky_A_station.png')
        ok('владелец видит корабли помощников', await A.evaluate("document.getElementById('mLab').textContent") == 'БорисВера', await A.evaluate("document.getElementById('mLab').textContent"))
        print('М1.2. Оба жмут «Подобрать» разом')
        press = "document.querySelector('#mB [data-m=as-pick]').click()"   # нажатие прямо на странице: оба запроса уходят одновременно
        await asyncio.gather(B.evaluate(press), C.evaluate(press)); await B.wait_for_timeout(1500); await sync(B, C)
        tb, tc = await txt(B), await txt(C); win, lose, tl = (B, C, tc) if 'Двигатель у нас' in tb else (C, B, tb)
        ok('везёт один, второй видит, кто забрал', ('Двигатель у нас' in tb) != ('Двигатель у нас' in tc) and 'забрал капитан' in tl, [tb, tc])
        await sync(A); a = json.loads(await A.evaluate('JSON.stringify(__kv.S.run)')); ok('у владельца двигатель числится за помощником', a['engine'] == 'carried' and a['carrier'] == win.uid, a)
        await A.evaluate("__kv.act('run.board',{n:6})"); await A.wait_for_timeout(300); await story(A); await A.evaluate("__kv.act('trip.return')")
        await win.click('#mB [data-m=as-go]', timeout=15000); await win.wait_for_timeout(1300); t = await txt(win); ok('вылет подтверждён, идёт отсчёт', 'Везём двигатель в порт' in t, t)
        await win.screenshot(path=O + 'sky_W_carry.png')
        print('М1.3. Доставка')
        post('/__warp', {'sec': 21}); await A.evaluate('__kv.skip(20300)'); await sync(win, A); await A.wait_for_timeout(700); await story(A); await sync(A)
        a = json.loads(await A.evaluate('JSON.stringify({e:__kv.S.run.engine,h:__kv.S.run.helper,m:__kv.S.mail.map(x=>x.id),at:__kv.S.ship.at})')); ok('двигатель в порту владельца, пришло письмо о помощи', a['e'] == 'port' and 'helper' in a['m'] and a['at'] == 'H', a)
        t = await txt(win); ok('помощнику записана помощь', 'Помощь записана' in t, t)
        await win.screenshot(path=O + 'sky_W_done.png'); await A.click('#side [data-open=mail]', timeout=15000); await A.wait_for_timeout(300); await A.click('#shB [data-v=helper]', timeout=15000); await A.wait_for_timeout(300); await A.screenshot(path=O + 'sky_A_mail.png'); await A.click('#shX')
        await win.click('#mB [data-m=as-home]', timeout=15000); await lose.click('#mB [data-m=as-home]', timeout=15000); await win.wait_for_timeout(900)
        ok('помощники вернулись в свои порты', await win.evaluate("document.getElementById('mission').hidden") and await lose.evaluate("document.getElementById('mission').hidden"))
        await sync(A, win); await sync(A)
        ok('рейс закрыт, зов снят', await A.evaluate('__kv.sky().run') is None and len(await D.evaluate('(__kv.sync(), __kv.sky().calls)')) <= 1)
        ok('в журнале помощника одна доставка', await win.evaluate('__kv.sky().assists') == 1 and await lose.evaluate('__kv.sky().assists') == 0)
        e = [json.loads(await x.evaluate('JSON.stringify([__kv.S.run.engine,__kv.S.run.rescued,__kv.S.chapter])')) for x in (B, C)]
        ok('свой сюжет помощников не тронут: их двигатель на борту, глава 1', e == [['aboard', 0, 1], ['aboard', 0, 1]], e)
        errs = A.errs + B.errs + C.errs + D.errs; print('errs', errs[:6]); ok('ошибок в консоли нет', not errs, errs[:3])
        await b.close()
    print(f'\n{sum(res)} из {len(res)} проверок пройдено'); sys.exit(0 if all(res) else 1)
asyncio.run(main())
