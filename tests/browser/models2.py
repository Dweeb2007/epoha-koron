"""3D-дополнение в игре: почтальон и рабочие в порту, винты буксира, новые острова и город на карте."""
import asyncio, os, json, time
from playwright.async_api import async_playwright
W = int(os.environ.get('W', '844')); H = int(os.environ.get('H', '390')); D = float(os.environ.get('DSF', '2')); TAG = os.environ.get('TAG', 'e'); STEPS = os.environ.get('STEPS', 'port,map,mission,late').split(',')
O = os.environ.get('SHOTS', '/home/claude/work/karavan/shots/'); os.makedirs(O, exist_ok=True); URL = os.environ.get('URL', 'http://localhost:8766/')
SESS = {'at': 'test', 'rt': 'r', 'id': '00000000-0000-0000-0000-000000000005', 'email': 't@t.t', 'name': 'Александр', 'exp': int(time.time()) + 86400}
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        ctx = await b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=D, has_touch=W < 1000, locale='ru-RU'); pg = await ctx.new_page(); await pg.add_init_script('window.__kvNoTune=1')
        errs = []; pg.on('pageerror', lambda e: errs.append('PAGE ' + str(e))); pg.on('console', lambda m: errs.append('CONSOLE ' + m.text) if m.type == 'error' else None)
        store = {'d': None}
        async def sb(r):
            u = r.request.url; hd = {'content-type': 'application/json', 'access-control-allow-origin': '*'}
            if r.request.method == 'OPTIONS': return await r.fulfill(status=204, headers={'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*'})
            if '/rest/v1/saves' in u and r.request.method == 'POST': store['d'] = json.loads(r.request.post_data)['data']; return await r.fulfill(status=201, body='', headers=hd)
            if 'dev:data' in u: return await r.fulfill(status=200, body=json.dumps([{'dev': store['d'].get('dev')}] if store['d'] else []), headers=hd)
            await r.fulfill(status=200, body=json.dumps([{'data': store['d']}] if store['d'] and '/saves' in u else []), headers=hd)
        await pg.route('https://qbmgppgibffqimfaqcrf.supabase.co/**', sb)
        await pg.add_init_script("localStorage.setItem('epoha-auth',%s)" % json.dumps(json.dumps(SESS)))
        ev = lambda s: pg.evaluate(s); shot = lambda n: pg.screenshot(path=O + f'{TAG}_{n}.png', type='png')
        async def story():
            for _ in range(30):
                if await ev("document.getElementById('story').hidden"): break
                await pg.mouse.click(W / 2, H - 30); await pg.wait_for_timeout(100)
        async def settle(ms=2500):
            for _ in range(60):
                if not await ev("window.G3D && G3D.busy()"): break
                await pg.wait_for_timeout(250)
            await pg.wait_for_timeout(ms)
        async def a(*cmds):
            for c in cmds: await ev(c if c.startswith('__kv') else f"__kv.act({c})")
            await pg.wait_for_timeout(250); await story()
        res = []
        def ok(name, cond, got=None):
            res.append(bool(cond)); print(('  ok   ' if cond else '  FAIL ') + name + ('' if cond or got is None else '  → ' + str(got)[:300]))
        bad = []; pg.on('response', lambda r: bad.append(r.url) if r.status >= 400 and 'localhost' in r.url else None)
        ids = "(n)=>{const s=G3D.stat();return s}"
        has = lambda key: ev("(()=>{try{return !!G3D._has && G3D._has(%s)}catch(e){return null}})()" % json.dumps(key))
        await pg.goto(URL); await pg.wait_for_timeout(1200); await pg.click('#play'); await pg.wait_for_timeout(900)
        await pg.evaluate("document.getElementById('oGo').click()"); await pg.wait_for_timeout(600); await story(); await settle()
        ok('игра идёт в 3D', await ev("document.getElementById('game').classList.contains('g3')"))
        await shot('port_start')
        await a("'crew.assign',{id:'nika'}", "'letter.read',{id:'bram'}")
        await pg.click('#swap'); await settle(1800); await shot('map_start')
        await pg.click('#swap'); await settle(600)
        await a("'trip.dispatch',{to:'K'}", '__kv.skip(20300)'); await settle(2500); await shot('mission_tug_a'); await pg.wait_for_timeout(1300); await shot('mission_tug_b')
        await a("'run.tether'", "'run.board',{n:6}", "'trip.return'", '__kv.skip(20300)'); await settle(1500)
        await a("'dock.repair'"); await settle(2200); await shot('port_pier_work')
        await a('__kv.skip(10300)', "'run.land'", "'letter.read',{id:'leya'}", "'build.start',{kind:'warehouse'}"); await settle(2500); await shot('port_build_work')
        await a('__kv.skip(20300)', "'trip.dispatch',{to:'K'}", '__kv.skip(20300)', "'run.pickup'", "'trip.return'", '__kv.skip(20300)', "'radio.install'"); await settle(2200); await shot('port_mast_work')
        await a('__kv.skip(5300)', "'shipyard.restore'"); await settle(2200); await shot('port_yard_work')
        await a('__kv.skip(30300)', "'scout.send'", '__kv.skip(10300)', '__kv.skip(10300)', "'radio.listen'")
        await ev("__kv.S.w.wood=9000;__kv.S.w.metal=9000;__kv.S.w.crystal=900"); await a("'build.start',{kind:'sawmill'}", '__kv.skip(60300)', "'build.upgrade',{kind:'warehouse'}", '__kv.skip(400000)', "'build.upgrade',{kind:'shipyard'}", '__kv.skip(400000)', "'build.upgrade',{kind:'hall'}", '__kv.skip(400000)')
        hall = await ev("__kv.S.b.hall"); ok('зал порта улучшен до II (для города на карте)', hall == 2, await ev("JSON.stringify(__kv.S.b)"))
        await settle(1800); await shot('port_late'); await pg.click('#swap'); await settle(2200); await shot('map_city2')
        ok('файлы моделей и картинок отдаются без ошибок', not bad, bad[:5]); errs2 = [e for e in errs if 'status of 404' not in e]; ok('ошибок на странице нет', not errs2, errs2[:5])
        print('g3', json.dumps(await ev("__kv.g3()"))); print('ИТОГО: %d из %d' % (sum(res), len(res))); await b.close()
asyncio.run(main())
