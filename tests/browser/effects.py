"""Эффекты на экране: что появляется на события, в каком слое и в каком месте. NO3D=1 — рисованный вид. Снимки — в SHOTS."""
import asyncio, os, json, time
from playwright.async_api import async_playwright
W, H = 844, 390
NO3D = os.environ.get('NO3D') == '1'; TAG = 'fx2d' if NO3D else 'fx3d'
URL = os.environ.get('URL', 'http://localhost:8766/'); O = os.environ.get('SHOTS', '/home/claude/work/karavan/shots/'); os.makedirs(O, exist_ok=True)
SESS = {'at': 'test', 'rt': 'r', 'id': '00000000-0000-0000-0000-000000000014', 'email': 't@t.t', 'name': 'Александр', 'exp': int(time.time()) + 86400}
res = []
def ok(name, cond, got=None):
    res.append(bool(cond)); print(('  ok   ' if cond else '  FAIL ') + name + ('' if cond or got is None else '  → ' + str(got)[:500]))
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] + (['--disable-gpu', '--disable-3d-apis'] if NO3D else []))
        ctx = await b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=2, has_touch=True, locale='ru-RU'); pg = await ctx.new_page(); await pg.add_init_script('window.__kvNoTune=1')
        errs = []; pg.on('pageerror', lambda e: errs.append('PAGE ' + str(e))); pg.on('console', lambda m: errs.append('CONSOLE ' + m.text) if m.type == 'error' else None)
        bad = []; pg.on('response', lambda r: bad.append(r.url) if r.status >= 400 and 'localhost' in r.url else None)
        store = {'d': None}
        async def sb(r):
            u = r.request.url; hd = {'content-type': 'application/json', 'access-control-allow-origin': '*'}
            if r.request.method == 'OPTIONS': return await r.fulfill(status=204, headers={'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*'})
            if '/rpc/' in u: return await r.fulfill(status=404, body='{"code":"PGRST202"}', headers=hd)
            if '/rest/v1/saves' in u and r.request.method == 'POST': store['d'] = json.loads(r.request.post_data)['data']; return await r.fulfill(status=201, body='', headers=hd)
            if 'dev:data' in u: return await r.fulfill(status=200, body=json.dumps([{'dev': store['d'].get('dev')}] if store['d'] else []), headers=hd)
            await r.fulfill(status=200, body=json.dumps([{'data': store['d']}] if store['d'] and '/saves' in u else []), headers=hd)
        await pg.route('https://qbmgppgibffqimfaqcrf.supabase.co/**', sb)
        await pg.add_init_script("localStorage.setItem('epoha-auth',%s);localStorage.setItem('kv-snd','{\"on\":0}')" % json.dumps(json.dumps(SESS)))
        ev = lambda s: pg.evaluate(s); st = lambda: pg.evaluate('FX.stat()'); skip = lambda sec: ev(f'__kv.skip({int(sec*1000)})'); cnt = lambda s, k: s['cnt'].get(k, 0)
        async def story():
            for _ in range(60):
                if await ev("document.getElementById('story').hidden"): break
                await pg.mouse.click(W / 2, H - 30); await pg.wait_for_timeout(90)
        async def settle(ms=500):
            for _ in range(120):
                if not await ev("window.G3D && G3D.busy && G3D.busy()"): break
                await pg.wait_for_timeout(250)
            await pg.wait_for_timeout(ms)
        async def seen(fid, layer, ms=6000):   # дождаться, пока эффект начнёт играть (лист загрузился), и вернуть его место
            t = time.time()
            while time.time() - t < ms / 1000:
                s = await st(); x = [a for a in s['live'] if a['id'] == fid and a['on']]
                if x: return x[0] if x[0]['layer'] == layer else {'bad_layer': x[0]}
                await pg.wait_for_timeout(60)
            return None
        inside = lambda a: bool(a) and 'x' in a and -20 <= a['x'] <= W + 20 and -20 <= a['y'] <= H + 20 and a['w'] >= 30
        async def a1(cmd): await ev(f"__kv.act({cmd})")
        async def shot(n, fid=None):
            if fid:
                for _ in range(40):
                    x = [q for q in (await st())['live'] if q['id'] == fid and q['on']]
                    if not x or x[0]['f'] >= 9: break
                    await pg.wait_for_timeout(30)
            await pg.screenshot(path=O + f'{TAG}_{n}.png')

        await pg.goto(URL); await pg.wait_for_timeout(1200); await pg.click('#play'); await pg.wait_for_timeout(900)
        await ev("document.getElementById('oGo').click()"); await pg.wait_for_timeout(900); await story(); await settle()
        if not NO3D: await ev("window.G3D && G3D.rate && G3D.rate(600)")
        ok('список эффектов набора: 50', await ev('Object.keys(FX.list).length') == 50)
        ok('игра идёт в нужном виде', (await ev("__kv.g3()") is None) == NO3D)
        # все 50 листов грузятся и имеют размер 1536×1024
        r = await ev("""Promise.all(Object.keys(FX.list).map(id=>new Promise(r=>{const i=new Image();i.onload=()=>r(i.naturalWidth===1536&&i.naturalHeight===1024?'':id+':'+i.naturalWidth);i.onerror=()=>r(id+':нет');i.src='fx/'+id+'.webp'}))).then(a=>a.filter(Boolean))""")
        ok('все 50 листов эффектов на месте и нужного размера', r == [], r)
        # порт
        await a1("'crew.assign',{id:'nika'}"); a = await seen('captain_rally', 'pfx'); ok('капитан назначен — эффект у причала, в кадре', inside(a), a); await shot('01_kapitan', 'captain_rally')
        await a1("'letter.read',{id:'bram'}"); a = await seen('ui_quest_unlock', 'fxui'); ok('задание сменилось — вспышка у строки задания внизу экрана', inside(a) and a['y'] > H * .6, a); await shot('01b_zadanie', 'ui_quest_unlock'); await pg.wait_for_timeout(1300)
        shipx, shipy = await ev("(r=>[r.left+r.width/2,r.top+r.height/2])(document.querySelector('#pobj [data-tap=pier]').getBoundingClientRect())")
        await a1("'trip.dispatch',{to:'K'}"); ps = await ev("(r=>[r.left+r.width/2,r.top+r.height/2])(document.querySelector('#pobj [data-tap=pier]').getBoundingClientRect())") if False else None
        a = await seen('takeoff_cloud', 'pfx'); ok('вылет из порта — облако взлёта там, где стоял корабль', bool(a) and 'x' in a and abs(a['x'] - shipx) < 60 and abs(a['y'] - shipy) < 90, [a, shipx, shipy])
        await pg.wait_for_timeout(400); await ev("document.getElementById('swap').click()"); await settle(300)
        a = await seen('cruise_wake', 'mfx'); w = await seen('map_waypoint', 'mfx'); s = await st()
        ok('на карте — след за кораблём и метка цели у «Кромки»', inside(a) and inside(w) and 'wake=cruise_wake' in s['keys'] and 'wp=map_waypoint' in s['keys'], [a, w, s['keys']])
        x0 = a and a.get('x'); await skip(5); await pg.wait_for_timeout(500); a2 = await seen('cruise_wake', 'mfx'); ok('след движется вместе с кораблём', bool(a2) and a2.get('x') != x0, [x0, a2]); await shot('02_karta_sled')
        f0 = (await seen('map_waypoint', 'mfx'))['f']; await pg.wait_for_timeout(600); f1 = (await seen('map_waypoint', 'mfx'))['f']; ok('кадры раскадровки сменяются', f0 != f1, [f0, f1])
        await skip(16); await pg.wait_for_timeout(300); await story(); await settle(300); s = await st()
        ok('у «Кромки»: шторм (туча и дождь), след и метка убраны', sorted(s['keys']) == ['st1=storm_gust', 'st2=rain_patch'], s['keys'])
        a = await seen('storm_gust', 'xfx'); ok('штормовая туча играет в слое сцены рейса', inside(a), a); await shot('03_kromka_shtorm')
        await a1("'run.tether'"); a = await seen('boarding_tether', 'xfx'); ok('трос закреплён — эффект крепления у станции', inside(a), a); await shot('04_tros', 'boarding_tether')
        await pg.wait_for_timeout(900); await a1("'run.board',{n:6}"); a = await seen('rescue_aura', 'xfx'); ok('люди на борту — зона спасения у корабля', inside(a), a); await shot('05_spasenie', 'rescue_aura')
        await story(); await a1("'trip.return'"); await story(); await skip(20.3); await pg.wait_for_timeout(300); await story()
        if not NO3D: await settle(100); await ev("G3D.step(3.2)")   # в 3D облако ставит сама посадка, в момент касания: проживаем подлёт и посадку
        a = await seen('docking_cloud', 'pfx'); ok('дома — облако причаливания у причала', inside(a), a)
        s = await st(); ok('в порту шторма нет', not s['keys'], s['keys'])
        await pg.wait_for_timeout(1100); await a1("'dock.repair'"); a = await seen('carpentry_chips', 'pfx'); ok('ремонт причала — щепки', inside(a), a)
        await skip(10.3); a = await seen('construction_complete', 'pfx'); ok('причал готов — золотой столб у причала', inside(a), a); await shot('06_prichal_gotov', 'construction_complete')
        await pg.wait_for_timeout(1500); await a1("'run.land'"); a = await seen('cargo_pickup', 'pfx'); u = await seen('ui_reward_burst', 'fxui')
        ok('высадка — груз у причала и вспышка награды поверх экрана', inside(a) and inside(u), [a, u]); await shot('07_nagrada', 'ui_reward_burst'); await story()
        await pg.wait_for_timeout(1300); await a1("'letter.read',{id:'leya'}"); await a1("'build.start',{kind:'warehouse'}"); await settle(100)
        a = await seen('construction_dust', 'pfx'); k = await seen('construction_placement', 'pfx'); s = await st()
        ok('стройка склада — пыль и кольцо на участке', inside(a) and inside(k) and 'site=construction_placement' in s['keys'], [a, k, s['keys']]); await shot('08_strojka', 'construction_dust')
        px, py = (k or {}).get('x', 0), (k or {}).get('y', 0)
        await skip(20.3); await settle(100); a = await seen('construction_complete', 'pfx'); s = await st()
        ok('склад готов — эффект там же, где шла стройка; кольцо убрано', inside(a) and abs(a['x'] - px) < 40 and abs(a['y'] - py) < 70 and 'site=construction_placement' not in s['keys'], [a, px, py, s['keys']]); await shot('09_sklad_gotov', 'construction_complete'); await story()
        # до главы 4 и бой сюжета
        await a1("'trip.dispatch',{to:'K'}"); await skip(20.3); await a1("'run.pickup'"); await a1("'trip.return'"); await skip(20.3); await story()
        await a1("'radio.install'"); a = await seen('forge_sparks', 'pfx'); ok('установка двигателя — искры у радиомачты', inside(a), a); await skip(5.3); a = await seen('engine_aether_ignition', 'pfx'); ok('радиомачта работает — вспышка двигателя', inside(a), a); await story()
        await a1("'shipyard.restore'"); await skip(30.3); await story(); await a1("'scout.send'"); await skip(10.3); await story(); await skip(10.3); await story(); await a1("'radio.listen'"); await pg.wait_for_timeout(300); await story()
        await ev("__kv.S.w.wood=5000;__kv.S.w.metal=4000"); await a1("'build.start',{kind:'sawmill'}"); await skip(60.3); await a1("'build.start',{kind:'quarry'}"); await skip(60.3); await story()
        await a1("'trip.dispatch',{to:'X2'}"); await skip(17.5); await pg.wait_for_timeout(300); await story(); await settle(300)
        ok('место сюжета спокойное — шторма нет', not [k for k in (await st())['keys'] if k.startswith('st')], (await st())['keys'])
        for _ in range(3): await a1("'story.do'"); await skip(21); await pg.wait_for_timeout(200); await story()
        await skip(60); await story(); await skip(60); await story()    # шаги наёмных экипажей идут сами
        v = await ev("(v=>({i:v.i,fx:v.step&&v.step.fx,k:v.step&&v.step.k,job:!!v.job}))(__kv.story())"); print('     шаг:', v)
        if v.get('fx') == 'raiders' and not v.get('job'):
            await settle(300); await pg.wait_for_timeout(900); await a1("'story.do'"); a = await seen('boarding_tether', 'xfx', 2500 if NO3D else 6000)
            if NO3D: ok('налётчики: в рисованном виде их кораблей на сцене нет — и эффекта нет', a is None, a)
            else: ok('налётчики — эффект абордажного крепления у их кораблей', inside(a) and a['x'] < W * .45, a)
            await shot('10_nalyot', 'boarding_tether')
        else: ok('дошли до шага с налётчиками', False, v)
        s = await st(); ok('листы без ошибок загрузки', s['bad'] == [], s['bad'])
        e2 = [e for e in errs if not (NO3D and 'WebGL' in e) and 'status of 404' not in e]; ok('ошибок на странице и потерянных файлов нет', not e2 and not bad, (e2 + bad)[:6])
        await b.close()
    print('ИТОГО: %d из %d' % (sum(res), len(res)))
asyncio.run(main())
