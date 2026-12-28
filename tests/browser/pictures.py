"""Новые картинки (расширение набора): карточки глав, журнал, письма, окна зданий, лица на борту. NO3D=1 — рисованный вид."""
import asyncio, os, json, time
from playwright.async_api import async_playwright
W = int(os.environ.get('W', '844')); H = int(os.environ.get('H', '390')); D = float(os.environ.get('DSF', '2')); TAG = os.environ.get('TAG', 'x'); NO3D = os.environ.get('NO3D') == '1'
URL = os.environ.get('URL', 'http://localhost:8766/'); O = os.environ.get('SHOTS', '/home/claude/work/karavan/shots/'); os.makedirs(O, exist_ok=True)
SESS = {'at': 'test', 'rt': 'r', 'id': '00000000-0000-0000-0000-000000000008', 'email': 't@t.t', 'name': 'Александр', 'exp': int(time.time()) + 86400}
res = []
def ok(name, cond, got=None):
    res.append(bool(cond)); print(('  ok   ' if cond else '  FAIL ') + name + ('' if cond or got is None else '  → ' + str(got)[:300]))
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] + (['--disable-gpu', '--disable-3d-apis'] if NO3D else []))
        ctx = await b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=D, has_touch=W < 1000, locale='ru-RU'); pg = await ctx.new_page(); await pg.add_init_script('window.__kvNoTune=1')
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
        await pg.add_init_script("localStorage.setItem('epoha-auth',%s)" % json.dumps(json.dumps(SESS)))
        ev = lambda s: pg.evaluate(s); shot = lambda n: pg.screenshot(path=O + f'{TAG}_{n}.png', type='png')
        async def story(stop=None):
            for _ in range(40):
                if await ev("document.getElementById('story').hidden"): break
                if stop and await ev(stop): return True
                await pg.mouse.click(W / 2, H - 30); await pg.wait_for_timeout(110)
            return False
        async def settle(ms=600):
            for _ in range(80):
                if not await ev("window.G3D && G3D.busy && G3D.busy()"): break
                await pg.wait_for_timeout(250)
            await pg.wait_for_timeout(ms)
        async def a(*cmds):
            for c in cmds: await ev(c if c.startswith('__kv') else f"__kv.act({c})")
            await pg.wait_for_timeout(250)
        imgs = "Array.from(document.querySelectorAll('%s img')).map(i=>[i.getAttribute('src'),i.complete&&i.naturalWidth>0])"
        await pg.goto(URL); await pg.wait_for_timeout(1200); await pg.click('#play'); await pg.wait_for_timeout(900)
        await ev("document.getElementById('oGo').click()"); await pg.wait_for_timeout(900)
        if not NO3D: await ev("window.G3D && G3D.rate && G3D.rate(600)")
        g3 = await ev("document.getElementById('game').classList.contains('g3')"); print('3D:', g3)
        # глава 1 — карточка с иллюстрацией в самом начале
        await pg.wait_for_timeout(500)
        c1 = await ev("(()=>{const s=document.getElementById('say'),i=s.querySelector('img');return {chap:s.classList.contains('chap'),src:i&&i.getAttribute('src'),ok:!!i&&i.complete&&i.naturalWidth>0,t:s.textContent,r:i&&[i.getBoundingClientRect().width|0,i.getBoundingClientRect().height|0],fit:s.getBoundingClientRect().bottom<=innerHeight&&s.getBoundingClientRect().top>=0}})()")
        ok('игра начинается с карточки «Глава 1» с иллюстрацией', c1['chap'] and c1['ok'] and 'ch01' in (c1['src'] or '') and 'Посылка' in c1['t'] and c1['fit'], c1)
        await shot('1_glava1'); await story(); await settle()
        # журнал: лента глав — открыта только первая
        await ev("document.querySelector('#side [data-open=journal]').click()")
        await pg.wait_for_timeout(400)
        j = await ev("(()=>{const c=[...document.querySelectorAll('#shB .chc')];return c.map(x=>[x.tagName,x.className,x.querySelector('img').getAttribute('src'),x.textContent])})()")
        ok('в журнале пять карточек глав, открыта только первая', len(j) == 5 and j[0][0] == 'BUTTON' and 'ch01' in j[0][2] and all(x[0] == 'DIV' and 'lock' in x[1] and 'story' not in x[2] for x in j[1:]), j)
        ok('закрытые главы не показывают ни картинку, ни название', all('впереди' in x[3] and 'билет' not in x[3].lower() and 'рассвет' not in x[3].lower() for x in j[1:]), j)
        await shot('2_zhurnal1')
        await pg.click('#shB .chc.on'); await pg.wait_for_timeout(300)
        ok('нажатие на главу показывает её картинку крупно, окно журнала остаётся', await ev("!document.getElementById('story').hidden && document.getElementById('say').classList.contains('chap') && !document.getElementById('sheet').hidden"))
        await story(); ok('после просмотра картинки журнал на месте', await ev("!document.getElementById('sheet').hidden && document.getElementById('story').hidden"))
        await ev("document.getElementById('shX').click()")
        # письмо Брама: листок с предметом
        await a("'crew.assign',{id:'nika'}"); await story()
        await ev("document.querySelector('#side [data-open=mail]').click()"); await pg.wait_for_timeout(300)
        ml = await ev(imgs % '#shB .li'); ok('в списке писем новый значок письма', len(ml) >= 1 and 'x/item/postal_letter' in ml[0][0] and ml[0][1], ml)
        await pg.click('#shB .li'); await pg.wait_for_timeout(400)
        li = await ev(imgs % '#shB .letter'); ok('на листке письма нарисован двигатель', len(li) == 1 and 'spare_engine' in li[0][0] and li[0][1], li)
        await shot('3_pismo'); await ev("document.getElementById('shX').click()")
        # рейс: лица на местах
        await a("'trip.dispatch',{to:'K'}", '__kv.skip(20300)'); await story(); await settle()
        await a("'run.tether'"); await story(); await a("'run.board',{n:3}"); await pg.wait_for_timeout(500)
        st = await ev(imgs % '#mB .seat'); ok('три места заняты — три лица, все загрузились', len(st) == 3 and all('x/face/' in x[0] and x[1] for x in st) and 'lea' in st[0][0], st)
        await settle(900); await shot('4_reis_lica')
        await a("'run.board',{n:3}"); ok('после шестерых — карточка «Глава 2»', await story("document.getElementById('say').classList.contains('chap') && /ch02/.test(document.getElementById('say').innerHTML)"))
        await shot('5_glava2'); await story()
        await a("'trip.return'", '__kv.skip(20300)'); await story(); await a("'dock.repair'", '__kv.skip(10300)', "'run.land'")
        # Лея говорит — с портретом
        got = await story("/kv\\/cap\\/lea\\./.test(document.getElementById('say').innerHTML)"); ok('у Леи в сцене есть портрет', got)
        if got: await pg.wait_for_timeout(250); await shot('6_leya')
        ok('дальше — карточка «Глава 3»', await story("document.getElementById('say').classList.contains('chap') && /ch03/.test(document.getElementById('say').innerHTML)"))
        await shot('7_glava3'); await story()
        # письмо Леи: две половинки билета
        await a("'letter.read',{id:'leya'}"); await ev("document.querySelector('#side [data-open=mail]').click()"); await pg.wait_for_timeout(300)
        await ev("[...document.querySelectorAll('#shB .li')].find(x=>/билет/i.test(x.textContent)).click()"); await pg.wait_for_timeout(400)
        li = await ev(imgs % '#shB .letter'); ok('в письме Леи две половинки стеклянного билета', len(li) == 2 and 'ticket_left' in li[0][0] and 'ticket_right' in li[1][0] and all(x[1] for x in li), li)
        await shot('8_bilet'); await ev("document.getElementById('shX').click()")
        # окна зданий: уровень сейчас и следующий
        await a("'build.start',{kind:'warehouse'}", '__kv.skip(20300)'); await story()
        await a("'trip.dispatch',{to:'K'}", '__kv.skip(20300)'); await story(); await ev("__kv.S.run.engine==='tethered' && (window.__f=1)")
        await a("'run.pickup'", "'trip.return'", '__kv.skip(20300)'); await story(); await a("'radio.install'", '__kv.skip(5300)'); await story(); await a("'shipyard.restore'", '__kv.skip(30300)'); await story()
        await a("'scout.send'", '__kv.skip(10300)'); await story(); await a('__kv.skip(10300)'); await story(); await a("'radio.listen'")
        ok('после приёмника — карточка «Глава 4»', await story("document.getElementById('say').classList.contains('chap') && /ch04/.test(document.getElementById('say').innerHTML)"))
        await shot('9_glava4'); await story()
        await ev("__kv.S.w.wood=9000;__kv.S.w.metal=9000;__kv.S.w.crystal=900"); await a("'build.start',{kind:'sawmill'}", '__kv.skip(60300)'); await story(); await settle()
        await ev("document.querySelector('[data-tap=\"b:hall\"]').click()"); await pg.wait_for_timeout(500)
        hb = await ev(imgs % '#shB'); 
        if g3: ok('окно зала: снимок уровня I и рядом вид уровня II', any('x/b/town_hall_t1' in x[0] and x[1] for x in hb) and any('x/b/town_hall_t2' in x[0] and x[1] for x in hb), hb)
        else: ok('рисованный вид: окно зала с прежней картинкой', any('kv/b/' in x[0] and x[1] for x in hb) and not any('/x/b/' in x[0] for x in hb), hb)
        await shot('10_zal'); 
        await pg.click('#shB [data-a=build]'); await pg.wait_for_timeout(400); hb = await ev(imgs % '#shB .uph')
        if g3: ok('во время улучшения виден будущий уровень', any('town_hall_t2' in x[0] and x[1] for x in hb), hb)
        await shot('11_zal_stroyka'); await ev("document.getElementById('shX').click()")
        await ev("document.querySelector('#side [data-open=journal]').click()"); await pg.wait_for_timeout(400)
        j = await ev("(()=>{const c=[...document.querySelectorAll('#shB .chc')];return c.map(x=>[x.tagName,x.className,x.querySelector('img').getAttribute('src'),x.querySelector('img').complete&&x.querySelector('img').naturalWidth>0])})()")
        ok('в главе 4 лента глав — окно из пяти: 2 и 3 открыты, 4 текущая, 5 и 6 под замком', [x[0] for x in j] == ['BUTTON'] * 3 + ['DIV'] * 2 and all(x[3] for x in j) and 'on' in j[2][1] and 'ch04' in j[2][2] and all('lock' in x[2] for x in j[3:]), j)
        await shot('12_zhurnal4')
        ok('ни одна картинка не потерялась (нет ответов 404)', not bad, bad[:5]); errs = [e for e in errs if not (NO3D and 'WebGL' in e) and 'status of 404' not in e]; ok('ошибок на странице нет', not errs, errs[:5])   # 404 в журнале — ответ сервера без «общего неба» (так сейчас и на настоящем); свои файлы проверены предыдущей строкой
        print('ИТОГО: %d из %d' % (sum(res), len(res))); await b.close()
asyncio.run(main())
