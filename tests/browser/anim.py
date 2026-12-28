"""Движения моделей в 3D: что двигается в порту, на карте и в рейсе, разовые движения на события, взлёт и посадка. Снимки — в SHOTS."""
import asyncio, os, json, time
from playwright.async_api import async_playwright
W, H = 844, 390
URL = os.environ.get('URL', 'http://localhost:8766/'); O = os.environ.get('SHOTS', '/home/claude/work/karavan/shots/'); os.makedirs(O, exist_ok=True)
SESS = {'at': 'test', 'rt': 'r', 'id': '00000000-0000-0000-0000-000000000015', 'email': 't@t.t', 'name': 'Александр', 'exp': int(time.time()) + 86400}
res = []
def ok(name, cond, got=None):
    res.append(bool(cond)); print(('  ok   ' if cond else '  FAIL ') + name + ('' if cond or got is None else '  → ' + str(got)[:600]), flush=True)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-background-networking'])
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
        ev = lambda s: pg.evaluate(s); skip = lambda sec: ev(f'__kv.skip({int(sec*1000)})')
        pk = lambda sc, k: ev(f"G3D.peek('{sc}','{k}')"); step = lambda s: ev(f"G3D.step({s})")
        async def story():
            for _ in range(60):
                if await ev("document.getElementById('story').hidden"): break
                await pg.mouse.click(W / 2, H - 30); await pg.wait_for_timeout(90)
        async def settle(ms=400):
            for _ in range(160):
                if not await ev("window.G3D && G3D.busy && G3D.busy()"): break
                await pg.wait_for_timeout(250)
            await pg.wait_for_timeout(ms)
        async def a1(cmd): await ev(f"__kv.act({cmd})")
        async def shot(n, wait=700): await pg.wait_for_timeout(wait); await pg.screenshot(path=O + f'an_{n}.png')
        near = lambda a, b, d=.12: a is not None and abs(a - b) <= d
        fxn = lambda fid: ev(f"(FX.stat().cnt||{{}})['{fid}']||0")

        await pg.goto(URL); await pg.wait_for_timeout(1200); await pg.click('#play'); await pg.wait_for_timeout(900)
        await ev("document.getElementById('oGo').click()"); await pg.wait_for_timeout(900); await story(); await settle()
        await ev("G3D.rate(250);G3D.hold(1)")   # время сцен идёт только через step — проверка не зависит от скорости рисования
        ok('игра идёт в 3D', await ev("__kv.g3()") is not None)
        for _ in range(40):
            if await ev("G3D.stat().anim"): break
            await pg.wait_for_timeout(150)
        cl = await ev("G3D.clips()"); ok('библиотека движений загружена: 44', len(cl) == 44 and 'ship_landing' in cl and 'crew_hammer' in cl, len(cl))
        # порт в начале игры
        await step(.3); s = await pk('port', 'ship')
        ok('корабль у причала стоит в позе посадки (корпус опущен на 0,75 м), на прежней высоте', bool(s) and s['clip'] == 'ship_landing' and not s['on'] and near(s['t'], 1.8, .01) and near(s['p'][1], 4.745, .06) and near(s['o'][0], -.75, .01) and not s['shot'], s)
        t = await pk('port', 'd:tr1'); c = await pk('port', 'cl0')
        ok('дерево качается, облака у острова дышат', bool(t) and t['clip'] == 'env_tree_sway' and t['on'] and bool(c) and c['clip'] == 'env_storm_breathe' and c['on'], [t, c])
        pier0 = await ev("__kv.S.pier"); f = await pk('port', 'd:fl1'); q = await pk('port', 'd:fnt')
        ok('флагов и фонтана в начале нет: причал разбит, верфь стоит', (not pier0) and f is None and q is None, [pier0, f, q])
        nk = await pk('port', 'c:nika'); await a1("'crew.assign',{id:'nika'}"); await pg.wait_for_timeout(150); n2 = await pk('port', 'c:nika')
        ok('Ника назначена на рейс — отдаёт честь', bool(n2) and n2['shot'] == 'crew_salute', [nk and nk['clip'], n2]); await step(.7); await shot('01_nika_chest')
        await step(2); n3 = await pk('port', 'c:nika'); ok('после приветствия Ника снова ходит или стоит', bool(n3) and n3['shot'] is None and n3['clip'] in ('Idle', 'Walk'), n3)
        # взлёт
        await a1("'letter.read',{id:'bram'}"); await pg.wait_for_timeout(1300)
        await a1("'trip.dispatch',{to:'K'}"); await pg.wait_for_timeout(150); s = await pk('port', 'ship'); keys = await ev("G3D.keys('port')")
        ok('вылет: корабль у причала взлетает сам, список сцены им больше не управляет', bool(s) and s['gone'] and s['shot'] == 'ship_takeoff' and 'ship' not in keys, [s, [k for k in keys if k.startswith('ship')]])
        await step(.9); await shot('02_vzlyot', 350); await step(1.2); s1 = await pk('port', 'ship'); await step(.7); s2 = await pk('port', 'ship'); await shot('02b_uhodit', 350)   # до прибытия к «Кромке» (20 с): на другой сцене порт не живёт, а недоигранный уход убирается при возвращении
        ok('после взлёта корабль уходит вверх и уменьшается', bool(s1) and bool(s2) and s2['p'][1] > s1['p'][1] + .5 and s2['s'] < 1.46 and s2['tw'], [s1 and s1['p'], s2 and [s2['p'], s2['s']]])
        await step(2.5); s = await pk('port', 'ship'); ok('улетевший корабль убран из сцены', s is None, s)
        # карта
        await ev("document.getElementById('swap').click()"); await settle(300); await step(.2)
        m = await pk('map', 'ship'); v = await pk('map', 'vortex'); c = await pk('map', 'c0')
        ok('карта: в полёте крутится винт, вихрь под «Кромкой» вращается, облака дышат', bool(m) and m['clip'] == 'Cruise_spin' and bool(v) and v['clip'] == 'env_cloud_vortex' and v['on'] and bool(c) and c['clip'] == 'env_storm_breathe', [m, v, c])
        t0 = v['t']; await step(1); v2 = await pk('map', 'vortex'); ok('движение идёт: вихрь провернулся', bool(v2) and v2['t'] != t0, [t0, v2 and v2['t']]); await shot('03_karta')
        # рейс у «Кромки»
        await skip(21); await pg.wait_for_timeout(300); await story(); await settle(300)
        s = await pk('mission', 'ship'); ok('у станции корабль тормозит', bool(s) and s['shot'] == 'ship_brake', s)
        await step(2); s = await pk('mission', 'ship'); tg = await pk('mission', 'tug'); sc = await pk('mission', 'sc0')
        ok('рейс: корабль с двигателем под днищем идёт внатяг, буксир висит с покачиванием, штормовые тучи дышат', bool(s) and s['clip'] == 'ship_tow' and s['on'] and s['shot'] is None and bool(tg) and tg['clip'] == 'ship_hover' and bool(sc) and sc['clip'] == 'env_storm_breathe' and sc['on'], [s, tg, sc]); await shot('04_kromka')
        await a1("'run.tether'"); await pg.wait_for_timeout(600); await step(.5); s = await pk('mission', 'ship'); ok('двигатель на тросе — корабль просто висит', bool(s) and s['clip'] == 'ship_hover' and s['on'], s)
        await a1("'run.board',{n:6}"); await story(); await a1("'trip.return'"); await story()
        # посадка дома
        await skip(20.3); await pg.wait_for_timeout(400); await story(); await settle(200)
        d0 = await fxn('docking_cloud'); s = await pk('port', 'ship'); ok('дома: корабль появляется далеко в небе, маленький, и готовится сесть', bool(s) and s['tw'] and s['shot'] == 'ship_landing' and s['p'][1] > 15 and s['s'] < .4, s)
        await step(.7); await shot('05_podlyot', 400); await step(.65); s = await pk('port', 'ship'); ok('подлетел: стоит над причалом в полный размер и садится', bool(s) and not s['tw'] and s['shot'] == 'ship_landing' and near(s['s'], 1.46, .01) and near(s['p'][1], 4.745, .06), s)
        d1 = await fxn('docking_cloud'); await step(1.2); d1b = await fxn('docking_cloud'); await shot('06_posadka', 300); await step(.4); await pg.wait_for_timeout(200); d2 = await fxn('docking_cloud')
        ok('облако причаливания появляется в момент касания, а не раньше', d1 == d0 and d1b == d0 and d2 == d0 + 1, [d0, d1, d1b, d2])
        await step(.5); s = await pk('port', 'ship'); ok('сел: снова стоит в позе посадки', bool(s) and s['shot'] is None and s['clip'] == 'ship_landing' and not s['on'] and near(s['p'][1], 4.745, .06), s)
        # ремонт причала: рабочие, радость, флаги
        await pg.wait_for_timeout(600); await a1("'dock.repair'"); await settle(200); await step(.5)
        w1 = await pk('port', 'w:p1'); w2 = await pk('port', 'w:p2')
        ok('ремонт причала: инженер чинит, корабел стучит молотком', bool(w1) and w1['clip'] == 'crew_repair' and w1['on'] and bool(w2) and w2['clip'] == 'crew_hammer' and w2['on'], [w1, w2]); await shot('07_remont')
        await skip(10.3); await pg.wait_for_timeout(250); await settle(100)
        w1 = await pk('port', 'w:p1'); f1 = await pk('port', 'd:fl1'); f2 = await pk('port', 'd:fl2')
        ok('причал готов: рабочие радуются и уходят сами', bool(w1) and w1['gone'] and w1['shot'] == 'crew_cheer', w1)
        ok('у причала поднимаются флаги', bool(f1) and f1['shot'] == 'building_rise' and bool(f2), [f1, f2]); await step(.9); await shot('08_flagi')
        await step(2.5); w1 = await pk('port', 'w:p1'); f1 = await pk('port', 'd:fl1')
        ok('рабочие ушли, флаги развеваются', w1 is None and bool(f1) and f1['shot'] is None and f1['clip'] == 'env_flags_wave' and f1['on'], [w1, f1])
        # высадка, стройка склада
        await pg.wait_for_timeout(900); await a1("'run.land'"); await story(); await pg.wait_for_timeout(900); await a1("'letter.read',{id:'leya'}"); await a1("'build.start',{kind:'warehouse'}"); await settle(200); await step(.5)
        b1 = await pk('port', 'w:b1'); bw = await pk('port', 'b:warehouse'); le = await pk('port', 'c:lea')
        ok('стройка склада: на участке леса, рабочий с молотком', bool(b1) and b1['clip'] == 'crew_hammer' and bool(bw) and bw['id'] == 'buildings/construction_site', [b1, bw])
        ok('Лея в порту: стоя — смотрит вдаль, на ходу — идёт', bool(le) and le['clip'] in ('crew_lookout', 'Walk'), le)
        await skip(20.3); await pg.wait_for_timeout(250); await settle(100); bw = await pk('port', 'b:warehouse'); b1 = await pk('port', 'w:b1')
        ok('склад готов: здание вырастает, рабочие радуются', bool(bw) and bw['id'] == 'buildings/warehouse_t1' and bw['shot'] == 'building_rise' and bool(b1) and b1['shot'] == 'crew_cheer', [bw, b1]); await step(.55); bw = await pk('port', 'b:warehouse'); ok('на полпути здание ещё низкое', bool(bw) and .1 < bw['o'][1] < .8, bw and bw['o']); await shot('09_sklad_rastyot'); await story()
        await step(3); bw = await pk('port', 'b:warehouse'); ok('здание выросло и стоит', bool(bw) and bw['shot'] is None, bw)
        # до верфи: фонтан и сквер; лесопилка
        await a1("'trip.dispatch',{to:'K'}"); await skip(20.3); await a1("'run.pickup'"); await a1("'trip.return'"); await skip(20.3); await story(); await settle(100)
        s = await pk('port', 'ship'); ok('второй возврат: корабль снова садится', bool(s) and s['shot'] == 'ship_landing', s); await step(4)
        await a1("'radio.install'"); await skip(5.3); await story(); await a1("'shipyard.restore'"); await settle(100); await step(.4); r1 = await pk('port', 'w:r1')
        ok('запуск верфи: рабочие у верфи', bool(r1) and r1['clip'] == 'crew_hammer', r1)
        await skip(30.3); await pg.wait_for_timeout(250); await settle(200); q = await pk('port', 'd:fnt'); yd = await pk('port', 'b:shipyard')
        ok('верфь запущена: появился сквер с фонтаном, верфь «вздрагивает»', bool(q) and q['shot'] == 'building_rise' and bool(yd) and yd['shot'] == 'building_upgrade_settle', [q, yd]); await story(); await step(3.2)
        q = await pk('port', 'd:fnt'); ok('фонтан бьёт', bool(q) and q['shot'] is None and q['clip'] == 'env_fountain_flow' and q['on'], q)
        await ev("__kv.act('scout.send')"); await skip(10.3); await story(); await skip(10.3); await story(); await a1("'radio.listen'"); await pg.wait_for_timeout(300); await story()
        await ev("__kv.S.w.wood=5000;__kv.S.w.metal=4000"); await a1("'build.start',{kind:'sawmill'}"); await skip(60.3); await pg.wait_for_timeout(200); await settle(100); await step(2.5)
        sm = await pk('port', 'b:sawmill'); ok('лесопилка работает: пила крутится', bool(sm) and sm['clip'] == 'Spin_Blade' and sm['on'], sm)
        await shot('10_port_skver')
        # улучшение корабля: новый корабль «вздрагивает», но из позы стоянки не выходит; пила при этом не останавливается
        await step(4); await ev("__kv.S.b.shipyard=2;__kv.S.w.wood=9000;__kv.S.w.metal=9000;__kv.S.w.crystal=900")   # для второй ступени корабля нужна верфь II — ставим её прямо в состоянии
        r = await ev("(r=>r&&r.ok)(__kv.act('ship.upgrade'))"); await settle(200); await step(.3); u1 = await pk('port', 'w:u1'); dur = await ev("__kv.S.ship.upg ? (__kv.S.ship.upg.end-__kv.S.ship.upg.t0)/1000 : 0")
        ok('улучшение корабля начато, корабел у верфи с молотком', bool(r) and bool(u1) and u1['clip'] == 'crew_hammer', [r, u1])
        t1 = await ev("__kv.S.ship.tier"); await skip(dur + .3); await pg.wait_for_timeout(250); await settle(200); await step(.3); s = await pk('port', 'ship'); sm = await pk('port', 'b:sawmill')
        ok('корабль улучшен: новая модель «вздрагивает», оставаясь в позе стоянки; пила продолжает крутиться', await ev("__kv.S.ship.tier") == t1 + 1 and bool(s) and s['id'] == 'ships/frigate_t%d' % (t1 + 1) and s['shot'] == 'building_upgrade_settle' and near(s['o'][0], -.75, .01) and abs(s['o'][1] - 1) > .01 and sm['on'] and sm['clip'] == 'Spin_Blade', [s, sm]); await story()
        await step(1.5); s = await pk('port', 'ship'); ok('после улучшения корабль стоит как стоял', bool(s) and s['shot'] is None and s['clip'] == 'ship_landing' and near(s['o'][0], -.75, .01) and near(s['o'][1], 1, .001), s)
        # ближе: сквер и флаги (колесо — масштаб, перетаскивание — сдвиг)
        await pg.mouse.move(150, 300); await pg.mouse.wheel(0, -500); await pg.wait_for_timeout(300)
        await pg.mouse.move(300, 200); await pg.mouse.down()
        for i in range(1, 9): await pg.mouse.move(300 + i * 26, 200 - i * 16); await pg.wait_for_timeout(20)
        await pg.mouse.up(); await pg.wait_for_timeout(300); await shot('10b_skver_blizko')
        await pg.mouse.move(600, 200); await pg.mouse.down()
        for i in range(1, 13): await pg.mouse.move(600 - i * 46, 200 - i * 4); await pg.wait_for_timeout(20)
        await pg.mouse.up(); await pg.wait_for_timeout(300); await shot('10c_flagi_blizko')
        # крен на повороте: маршрут с промежуточной точкой
        await a1("'build.start',{kind:'quarry'}"); await skip(60.3); await story()
        await ev("document.getElementById('swap').click()"); await settle(200)
        await a1("'trip.dispatch',{to:'X2'}"); await pg.wait_for_timeout(200); rt = await ev("__kv.S.ship.trip && __kv.S.ship.trip.route"); bank = None
        m = await pk('map', 'ship'); ok('старт с карты: корабль разгоняется', bool(m) and m['shot'] == 'ship_accelerate', m)
        for _ in range(60):
            await skip(.35); await pg.wait_for_timeout(60); m = await pk('map', 'ship')
            if m and m['shot'] and m['shot'].startswith('ship_bank'): bank = m['shot']; break
            if not await ev("!!__kv.S.ship.trip"): break
        if rt and len(rt) > 2: ok('на повороте маршрута корабль кренится', bank is not None, [rt, bank]); await step(.5); await shot('11_kren')
        else: print('     маршрут без поворота:', rt)
        await skip(20); await pg.wait_for_timeout(300); await story(); await settle(300); await step(2)
        s = await pk('mission', 'ship'); ok('место сюжета: корабль висит с покачиванием', bool(s) and s['clip'] == 'ship_hover' and s['on'], s); await shot('12_mesto')
        e2 = [e for e in errs if 'status of 404' not in e]; ok('ошибок на странице и потерянных файлов нет', not e2 and not bad, (e2 + bad)[:6])
        await b.close()
    print('ИТОГО: %d из %d' % (sum(res), len(res)))
asyncio.run(main())
