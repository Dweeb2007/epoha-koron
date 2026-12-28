"""«Небесный караван», этап М1: прохождение глав 1–3 в браузере (телефон в горизонтали), Supabase подменён памятью.
   SCHOOL=red|green|blue|amber  W/H — размер экрана  TAG — приставка к снимкам."""
import asyncio, os, json, time, sys
from playwright.async_api import async_playwright
W = int(os.environ.get('W', '844')); H = int(os.environ.get('H', '390')); D = float(os.environ.get('DSF', '2')); TAG = os.environ.get('TAG', 'k'); SCHOOL = os.environ.get('SCHOOL', 'red')
O = os.environ.get('SHOTS', '/tmp/kv-shots/'); os.makedirs(O, exist_ok=True)
SESS = {'at': 'test', 'rt': 'r', 'id': '00000000-0000-0000-0000-000000000001', 'email': 't@t.t', 'name': 'Александр', 'exp': int(time.time()) + 86400}
STORE = {'data': json.loads(os.environ['CLOUD']) if os.environ.get('CLOUD') else None, 'posts': 0}
res = []
def ok(name, cond, got=None):
    res.append((name, bool(cond))); print(('  ok   ' if cond else '  FAIL ') + name + ('' if cond else '  -> ' + str(got)))

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        ctx = await b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=D, has_touch=True, locale='ru-RU'); pg = await ctx.new_page()
        errs = []; pg.on('pageerror', lambda e: errs.append('PAGE ' + str(e))); pg.on('console', lambda m: errs.append('CONSOLE ' + m.text) if m.type == 'error' else None)
        async def sb(r):
            u = r.request.url; hd = {'content-type': 'application/json', 'access-control-allow-origin': '*'}
            if r.request.method == 'OPTIONS': return await r.fulfill(status=204, headers={'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*'})
            if '/auth/' in u: return await r.fulfill(status=200, body=json.dumps({'access_token': 'test', 'refresh_token': 'r', 'expires_in': 86400, 'user': {'id': SESS['id'], 'email': SESS['email'], 'user_metadata': {'name': SESS['name']}}}), headers=hd)
            if '/rest/v1/saves' in u:
                if r.request.method == 'POST': STORE['data'] = json.loads(r.request.post_data)['data']; STORE['posts'] += 1; return await r.fulfill(status=201, body='', headers=hd)
                d = STORE['data']
                if 'dev:data' in u: return await r.fulfill(status=200, body=json.dumps([{'dev': d.get('dev')}] if d else []), headers=hd)
                return await r.fulfill(status=200, body=json.dumps([{'data': d, 'updated_at': '2026-12-28T00:00:00Z'}] if d else []), headers=hd)
            await r.fulfill(status=200, body='[]', headers=hd)
        await pg.route('https://qbmgppgibffqimfaqcrf.supabase.co/**', sb)
        if os.environ.get('NO3D'): await pg.route('**/js/g3d.js*', lambda r: r.abort())   # запасной рисованный вид: 3D-движок недоступен
        await pg.add_init_script('window.__kvNoTune=1'); await pg.add_init_script("if(!localStorage.getItem('epoha-auth'))localStorage.setItem('epoha-auth',%s)" % json.dumps(json.dumps(SESS)))
        shot = lambda n: pg.screenshot(path=O + f'{TAG}_{n}.png')
        ev = lambda s: pg.evaluate(s)
        async def click(sel, t=15000): await pg.click(sel, timeout=t); await pg.wait_for_timeout(180)
        async def skip(sec): await ev(f'__kv.skip({int(sec*1000)})'); await pg.wait_for_timeout(350)
        async def story(n=None):
            k = 0
            while await ev("!document.getElementById('story').hidden"):
                if n == k: await shot(f'story{n}')
                await pg.mouse.click(W / 2, H - 40); await pg.wait_for_timeout(160); k += 1
                if k > 30: break
            return k
        async def xs():
            if await ev("!document.getElementById('sheet').hidden"): await click('#shX')
        st = lambda: ev("JSON.stringify({m:__kv.R.m1(__kv.S),w:__kv.S.w,at:__kv.S.ship.at,trip:!!__kv.S.ship.trip,ab:__kv.S.run.aboard,pier:__kv.S.pier,crew:__kv.S.crew,seen:Object.keys(__kv.S.seen).length,view:__kv.view()})")

        await pg.goto(os.environ.get('URL', 'http://localhost:8766/')); await pg.wait_for_timeout(1800)
        await shot('01_login')
        ok('экран входа: «Вы вошли как Александр»', await ev("document.getElementById('sName').textContent") == 'Александр')
        await click('#play'); await pg.wait_for_timeout(900)
        ok('новому игроку — выбор капитана', await ev("!document.getElementById('onb').hidden"))
        await click(f'[data-sc={SCHOOL}]'); await shot('02_onboarding')
        await click('#oGo'); await pg.wait_for_timeout(900)
        ok('в порту, идёт вступление', await ev("!document.getElementById('game').hidden && !document.getElementById('story').hidden"))
        await shot('03_intro'); await story()
        await ev("window.G3D && G3D.rate && G3D.rate(250)")   # в проверке 3D рисуется реже: без видеокарты кадр дорогой
        await shot('04_port_start')
        ok('на острове только зал, мачта и верфь', await ev("document.querySelectorAll('#pobj .sp[data-tap^=\"b:\"]').length") == 3)
        # глава 1
        await click('#obj'); await pg.wait_for_timeout(300); await shot('05a_crew_assign')
        await click('#shB [data-a=assign]'); ok('Ника назначена на рейс', await ev("__kv.S.ship.pilot") == 'nika'); await xs()
        await click('#obj'); await pg.wait_for_timeout(300); await shot('05_letter')
        ok('письмо Брама открыто', json.loads(await ev("JSON.stringify(__kv.S.fl)")).get('bram') == 1)
        await click('#shB [data-a=map]'); await pg.wait_for_timeout(500); await shot('06_map_kromka')
        ok('карта, выбрана «Кромка»', await ev("__kv.view()") == 'map' and await ev("!document.getElementById('ncard').hidden"))
        await click('#ncB [data-a=fly]'); await pg.wait_for_timeout(300); await skip(9); await shot('07_flight')
        await skip(11.2)
        ok('у станции, открыт экран рейса', await ev("!document.getElementById('mission').hidden"))
        await shot('08_adrift_story'); await story(); await shot('09_mission_engine')
        await click('#mB [data-m=tether]'); await pg.wait_for_timeout(300); await shot('10_mission_board')
        n = 0
        while json.loads(await st())['ab'] < 6 and n < 60:
            if SCHOOL != 'red':   # ждём, когда метка трапа в зелёной зоне
                await pg.wait_for_function("(()=>{const m=document.getElementById('gMark');return m&&Math.abs(parseFloat(m.style.left)-50)<8})()", timeout=15000)
            await pg.click('#mB [data-m=board]'); await pg.wait_for_timeout(120); n += 1
        ok(f'шесть человек на борту (нажатий: {n})', json.loads(await st())['ab'] == 6)
        await story(); await shot('11_mission_full')
        await click('#mB [data-m=return]'); await skip(20.2)
        s = json.loads(await st()); ok('дома, показан порт', s['at'] == 'H' and s['view'] == 'port', s)
        await story(); await shot('12_port_pier_broken')
        # глава 2
        await click('#obj'); await pg.wait_for_timeout(300); await shot('13_pier_sheet')
        await click('#shB [data-a=repair]'); await skip(4); await shot('14_pier_repair'); await skip(6.2)
        ok('причал починен', json.loads(await st())['pier'] == 1)
        await click('#shB [data-a=land]'); await pg.wait_for_timeout(400)
        await shot('15_landed_story'); await story(2)
        s = json.loads(await st()); ok('высадка: 660/380/60, Тихон в экипаже, глава 3', [s['w']['wood'], s['w']['metal'], s['w']['crystal']] == [660, 380, 60] and 'tikhon' in s['crew'] and s['m']['chapter'] == 3, s)
        await shot('16_port_ch3')
        # глава 3
        await click('#obj'); await pg.wait_for_timeout(300); await shot('16a_ticket'); ok('билет Леи открыт', await ev("__kv.S.mail.find(m=>m.id==='leya').read") == 1); await xs()
        await click('#obj'); await pg.wait_for_timeout(300); await shot('17_warehouse_plot')
        await click('#shB [data-a=build]'); await pg.wait_for_timeout(300); await skip(8); await shot('18_warehouse_site'); await skip(12.2); await story()
        ok('склад I', json.loads(await st())['m']['warehouse'] == 1)
        await click('#side [data-open=mail]'); await pg.wait_for_timeout(300); await shot('19_mail'); await xs()
        await click('#obj'); await pg.wait_for_timeout(400); await shot('20_map_tether')
        await click('#ncB [data-a=fly]'); await skip(20.2); await pg.wait_for_timeout(300); await shot('21_fetch_fog')
        if SCHOOL != 'amber': await click('#mB [data-m=search]'); await skip(4.2)
        await shot('22_fetch_found')
        if SCHOOL != 'blue': await click('#mB [data-m=hook]')
        await click('#mB [data-m=pickup]'); await pg.wait_for_timeout(200); await shot('23_fetch_carried')
        await click('#mB [data-m=return]'); await skip(20.2); await story()
        s = json.loads(await st()); ok('двигатель в порту после второго рейса', s['m']['engine'] == 'port' and s['at'] == 'H', s)
        await shot('24_port_engine')
        await click('#obj'); await pg.wait_for_timeout(300); await shot('25_mast_sheet')
        await click('#shB [data-a=install]'); await skip(5.2); await story()
        s = json.loads(await st()); ok('двигатель на мачте, Брам в экипаже', s['m']['engine'] == 'installed' and 'bram' in s['crew'], s)
        await xs(); await click('#obj'); await pg.wait_for_timeout(300); await shot('26_shipyard_sheet')
        await click('#shB [data-a=restore]'); await skip(30.2); await story()
        s = json.loads(await st()); ok('верфь I, остаток 410/270/50', s['m']['shipyard'] == 1 and [s['w']['wood'], s['w']['metal'], s['w']['crystal']] == [410, 270, 50], s)
        await xs(); await shot('27_port_yard')
        await click('#obj'); await pg.wait_for_timeout(400); await shot('28_map_buoy')
        await click('#ncB [data-a=fly]'); await skip(10.2); await story(); await skip(10.2)
        s = json.loads(await st()); ok('Ника вернулась от буя', s['at'] == 'H' and s['view'] == 'port', s)
        await click('#obj'); await pg.wait_for_timeout(300); await shot('29_mast_listen')
        await click('#shB [data-a=listen]'); await pg.wait_for_timeout(400); await shot('30_mira_story'); await story(1)
        s = json.loads(await st())
        ok('ИТОГ М1: rescued 6, engine installed, warehouse 1, shipyard 1, chapter 4', s['m'] == {'rescued': 6, 'engine': 'installed', 'warehouse': 1, 'shipyard': 1, 'chapter': 4}, s['m'])
        ok('остаток 410/270/50', [s['w']['wood'], s['w']['metal'], s['w']['crystal']] == [410, 270, 50], s['w'])
        await click('#side [data-open=journal]'); await pg.wait_for_timeout(300); await shot('31_journal'); await xs()
        await click('#side [data-open=crew]'); await pg.wait_for_timeout(300); await shot('32_crew'); await xs()
        # после обучения: лесопилка, карьер, рудник
        await shot('33_port_plots')
        await click('#obj'); await pg.wait_for_timeout(300); await shot('34_sawmill_plot'); await click('#shB [data-a=build]'); await skip(60.2)
        await click('#obj'); await pg.wait_for_timeout(300); await click('#shB [data-a=build]'); await skip(60.2)
        s = json.loads(await ev("JSON.stringify(__kv.S.b)")); ok('лесопилка и карьер построены', s.get('sawmill') == 1 and s.get('quarry') == 1, s)
        await click('#pobj [data-tap=\"b:farm\"]'); await pg.wait_for_timeout(300); await shot('35_locked_plot'); await xs()
        await click('#swap'); await pg.wait_for_timeout(400); await click('#mobj [data-node=M]'); await pg.wait_for_timeout(300); await shot('36_map_mine')
        await click('#ncB [data-a=fly]'); await skip(15.2); await skip(12); await shot('37_mine_loading'); await skip(13.2); await skip(15.2)
        s = json.loads(await st()); ok('рейс к руднику привёз 100 металла', s['at'] == 'H' and s['w']['metal'] >= 250, s)
        await click('#res'); await pg.wait_for_timeout(300); await shot('38_store'); await xs()
        await click('#side [data-open=menu]'); await pg.wait_for_timeout(300); await shot('39_menu'); await xs()
        await shot('40_port_final')
        # облако и повторный вход
        await pg.wait_for_timeout(2200)
        ok('сохранение ушло в облако', STORE['data'] and STORE['data'].get('kv') == 1 and STORE['data'].get('chapter') == 4, STORE['posts'])
        await pg.evaluate("localStorage.removeItem('kv-save')"); await pg.reload(); await pg.wait_for_timeout(1500); await click('#play'); await pg.wait_for_timeout(1200)
        s = json.loads(await st()); ok('после входа с «другого устройства» прогресс подтянулся из облака', s['m']['chapter'] == 4 and s['m']['shipyard'] == 1 and await ev("document.getElementById('story').hidden"), s)
        await shot('41_reload')
        if os.environ.get('NO3D'): errs[:] = [e for e in errs if 'ERR_FAILED' not in e and 'g3d' not in e]
        print('3d', await ev("JSON.stringify(__kv.g3())")); print('errs', errs[:10]); ok('ошибок в консоли нет', not errs, errs[:3])
        await b.close()
    bad = [n for n, c in res if not c]; print(f'\n{len(res) - len(bad)} из {len(res)} проверок пройдено'); sys.exit(1 if bad else 0)
asyncio.run(main())
