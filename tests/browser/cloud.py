"""Облако: старое сохранение «Короны» не теряется; второе устройство останавливает первое; без связи новая игра не создаётся."""
import asyncio, os, json, time, sys
from playwright.async_api import async_playwright
SESS = {'at': 'test', 'rt': 'r', 'id': '00000000-0000-0000-0000-000000000003', 'email': 't@t.t', 'name': 'Александр', 'exp': int(time.time()) + 86400}
res = []
def ok(name, cond, got=None): res.append(bool(cond)); print(('  ok   ' if cond else '  FAIL ') + name + ('' if cond else '  -> ' + str(got)))
async def page(p, store, net):
    b = await p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    ctx = await b.new_context(viewport={'width': 844, 'height': 390}, device_scale_factor=1, has_touch=True, locale='ru-RU'); pg = await ctx.new_page(); await pg.add_init_script('window.__kvNoTune=1')
    errs = []; pg.on('pageerror', lambda e: errs.append('PAGE ' + str(e)))
    async def sb(r):
        u = r.request.url; hd = {'content-type': 'application/json', 'access-control-allow-origin': '*'}
        if r.request.method == 'OPTIONS': return await r.fulfill(status=204, headers={'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*'})
        if not net['on']: return await r.abort()
        if '/auth/' in u: return await r.fulfill(status=200, body=json.dumps({'access_token': 'test', 'refresh_token': 'r', 'expires_in': 86400, 'user': {'id': SESS['id'], 'email': SESS['email'], 'user_metadata': {'name': SESS['name']}}}), headers=hd)
        if '/rest/v1/saves' in u:
            if r.request.method == 'POST': store['data'] = json.loads(r.request.post_data)['data']; store['posts'] += 1; return await r.fulfill(status=201, body='', headers=hd)
            d = store['data']
            if 'dev:data' in u: return await r.fulfill(status=200, body=json.dumps([{'dev': d.get('dev')}] if d else []), headers=hd)
            return await r.fulfill(status=200, body=json.dumps([{'data': d, 'updated_at': 'x'}] if d else []), headers=hd)
        await r.fulfill(status=200, body='[]', headers=hd)
    await pg.route('https://qbmgppgibffqimfaqcrf.supabase.co/**', sb)
    await pg.add_init_script("if(!localStorage.getItem('epoha-auth'))localStorage.setItem('epoha-auth',%s)" % json.dumps(json.dumps(SESS)))
    return b, pg, errs
async def story(pg):
    for _ in range(30):
        if await pg.evaluate("document.getElementById('story').hidden"): break
        await pg.mouse.click(420, 360); await pg.wait_for_timeout(120)
async def main():
    async with async_playwright() as p:
        print('А. В облаке лежит сохранение «Эпохи корон»')
        old = {'v': 1, 'b': [{'type': 'hall', 'l': 7}], 'res': {'food': 12345}, 'civ': 'vik', 'ts': 1766000000000, 'dev': 'olddev'}
        store = {'data': json.loads(json.dumps(old)), 'posts': 0}; net = {'on': True}
        b, pg, errs = await page(p, store, net)
        await pg.goto(os.environ.get('URL', 'http://localhost:8766/')); await pg.wait_for_timeout(1200); await pg.click('#play'); await pg.wait_for_timeout(1000)
        ok('игроку «Короны» предлагают выбрать капитана', await pg.evaluate("!document.getElementById('onb').hidden"))
        ok('до выбора в облако ничего не записано', store['posts'] == 0 and store['data'].get('v') == 1)
        await pg.click('#oGo'); await pg.wait_for_timeout(2600)
        d = store['data']; ok('новая игра сохранена, старое сохранение лежит рядом как копия', d.get('kv') == 1 and d.get('epoha', {}).get('v') == 1 and d['epoha']['res']['food'] == 12345 and d['epoha']['b'][0]['l'] == 7, {k: d.get(k) for k in ('kv', 'v')})
        await story(pg); await pg.evaluate("__kv.act('crew.assign',{id:'nika'})"); await pg.evaluate("__kv.act('letter.read',{id:'bram'})"); await pg.wait_for_timeout(2600)
        ok('при следующих сохранениях копия не пропадает', store['data'].get('epoha', {}).get('v') == 1 and store['data']['fl'].get('bram') == 1)
        print('Б. Игру открыли на втором устройстве')
        posts = store['posts']; store['data']['dev'] = 'another'
        await pg.evaluate("__kv.act('trip.dispatch',{to:'K'})"); await pg.wait_for_timeout(2600)
        ok('первое устройство остановлено окном', await pg.evaluate("!!document.getElementById('kicked')"))
        ok('и не перезаписало облако', store['posts'] == posts and store['data']['dev'] == 'another', store['posts'] - posts)
        ok('ошибок нет', not errs, errs[:3]); await b.close()

        print('В. Нет связи при первом входе')
        store = {'data': None, 'posts': 0}; net = {'on': False}
        b, pg, errs = await page(p, store, net)
        await pg.goto(os.environ.get('URL', 'http://localhost:8766/')); await pg.wait_for_timeout(1200); await pg.click('#play'); await pg.wait_for_timeout(1500)
        msg = await pg.evaluate("document.getElementById('playMsg').textContent")
        ok('новая игра без связи не создаётся, показано сообщение', 'Нет связи' in msg and await pg.evaluate("document.getElementById('onb').hidden"), msg)
        net['on'] = True; await pg.click('#play'); await pg.wait_for_timeout(1200)
        ok('связь вернулась — выбор капитана', await pg.evaluate("!document.getElementById('onb').hidden"))
        await pg.click('#oGo'); await pg.wait_for_timeout(2600); await story(pg)
        ok('сохранение ушло в облако', store['data'] and store['data'].get('kv') == 1)
        print('Г. Связь пропала во время игры и вернулась')
        net['on'] = False; posts = store['posts']
        await pg.evaluate("__kv.act('letter.read',{id:'bram'})"); await pg.wait_for_timeout(2600)
        ok('без связи игра идёт, изменения ждут', store['posts'] == posts and await pg.evaluate("__kv.S.fl.bram") == 1)
        await pg.reload(); await pg.wait_for_timeout(1200); await pg.click('#play'); await pg.wait_for_timeout(1500)
        ok('после перезапуска без связи прогресс на месте (из памяти устройства)', await pg.evaluate("!!(window.__kv&&__kv.S&&__kv.S.fl.bram)"))
        net['on'] = True; await pg.wait_for_timeout(22500)
        ok('связь вернулась — изменения доехали до облака', store['data']['fl'].get('bram') == 1 and store['posts'] > posts, store['posts'] - posts)
        ok('ошибок нет', not errs, errs[:3]); await b.close()
    print(f'\n{sum(res)} из {len(res)} проверок пройдено'); sys.exit(0 if all(res) else 1)
asyncio.run(main())
