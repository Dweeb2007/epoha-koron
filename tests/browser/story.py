"""Сюжет глав 4–21 на экране: карточки и сцены, место сюжета, выбор, плата, мастерская, порты на буксир, финал. NO3D=1 — рисованный вид."""
import asyncio, os, json, time
from playwright.async_api import async_playwright
W = int(os.environ.get('W', '844')); H = int(os.environ.get('H', '390')); D = float(os.environ.get('DSF', '2')); TAG = os.environ.get('TAG', 's'); NO3D = os.environ.get('NO3D') == '1'
URL = os.environ.get('URL', 'http://localhost:8766/'); O = os.environ.get('SHOTS', '/home/claude/work/karavan/shots/'); os.makedirs(O, exist_ok=True)
SESS = {'at': 'test', 'rt': 'r', 'id': '00000000-0000-0000-0000-000000000011', 'email': 't@t.t', 'name': 'Александр', 'exp': int(time.time()) + 86400}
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
        DRIVE = """window.__drive = (stop, picks, ports, tow) => { const K = __kv, R = K.R, G = R.GD, S = () => K.S; picks = picks || {}; let guard = 0;
          const rich = () => { S().w.wood = 4000; S().w.metal = 3000; S().w.crystal = 400; }, craft = (it, n) => { let g = 0; while ((S().items[it] | 0) < n && g++ < 12) { rich(); K.act('craft.start', { item: it }); K.skip((G.RECIPE[it].sec + 1) * 1000); } };
          while (guard++ < 3000 && S().chapter <= 21) { const v = R.story(S()), s = v && v.step; if (stop && stop(S(), v)) return 'stop';
            if (!s) { K.skip(1000); continue; }
            if (s.k === 'build') { rich(); K.act(S().b[s.kind] ? 'build.upgrade' : 'build.start', { kind: s.kind }); K.skip(400000); }
            else if (s.k === 'craft') craft(s.item, s.n);
            else if (s.k === 'go' || s.k === 'home') { if (!S().ship.trip) K.act('trip.dispatch', { to: s.k === 'home' ? 'H' : s.at }); let g = 0; while (S().ship.trip && g++ < 200) K.skip(5000); }
            else if (s.k === 'work') { if (s.auto) K.skip((s.sec + 1) * 1000); else { if (s.use) for (const k in s.use) craft(k, s.use[k]); if (!v.job) K.act('story.do'); K.skip((s.sec + 1) * 1000); } }
            else if (s.k === 'pick') K.act('story.do', { opt: (picks[S().chapter] || []).find(x => s.opts.some(y => y.id === x)) || s.opts[0].id });
            else if (s.k === 'pay') { rich(); K.act('story.do'); }
            else if (s.k === 'ports') { if (s.mode === 'eq') for (const id of ports || []) { craft('beacon_lens', 1); craft('winch', 1); K.act('story.do', { port: id }); } else for (const id of (tow || S().pe.slice())) { K.act('story.do', { port: id }); K.skip(91000); } K.act('story.do', { done: 1 }); }
          } return 'end'; }"""
        said = []; faces = {}
        async def face():   # кто говорит и какой у него портрет; первый выход каждого из четверых — на снимок
            for _ in range(8):
                q = await ev("(()=>{const n=document.querySelector('#say>b'),i=document.querySelector('#say>img');return n?[n.textContent,i?i.getAttribute('src'):'',i?i.naturalWidth:0]:null})()")
                key = q and next((k for k in ('Лея', 'Ирма Марен', 'Яра', 'Старший пекарь') if q[0].startswith(k)), None)
                if not key or key in faces: return
                if q[2] > 0: faces[key] = q[1]; await pg.wait_for_timeout(200); await pg.screenshot(path=O + f'{TAG}_lico_{len(faces)}.png', type='png'); return
                await pg.wait_for_timeout(120)
        async def story(stop=None, keep=True):
            for _ in range(400):
                if await ev("document.getElementById('story').hidden"): break
                if keep: said.append(await ev("document.getElementById('say').textContent")); await face()
                if stop and await ev(stop): return True
                await pg.mouse.click(W / 2, H - 30); await pg.wait_for_timeout(70)
            return False
        skip = lambda sec: ev(f'__kv.skip({int(sec*1000)})')
        mb = lambda: ev("document.getElementById('mB').textContent")
        async def tap(sel): await ev("document.querySelector(%s).click()" % json.dumps(sel)); await pg.wait_for_timeout(160)
        await pg.goto(URL); await pg.wait_for_timeout(1200); await pg.click('#play'); await pg.wait_for_timeout(900)
        await ev("document.getElementById('oGo').click()"); await pg.wait_for_timeout(900); await ev(DRIVE)
        if not NO3D: await ev("window.G3D && G3D.rate && G3D.rate(600)")
        await story(keep=False)
        for c in ["'crew.assign',{id:'nika'}", "'letter.read',{id:'bram'}", "'trip.dispatch',{to:'K'}"]: await ev(f"__kv.act({c})")
        await skip(20.3); await story(keep=False)
        for c in ["'run.tether'", "'run.board',{n:6}", "'trip.return'"]: await ev(f"__kv.act({c})"); await story(keep=False)
        await skip(20.3); await story(keep=False); await ev("__kv.act('dock.repair')"); await skip(10.3); await ev("__kv.act('run.land')"); await story(keep=False)
        await ev("__kv.act('letter.read',{id:'leya'})"); await ev("__kv.act('build.start',{kind:'warehouse'})"); await skip(20.3); await story(keep=False)
        await ev("__kv.act('trip.dispatch',{to:'K'})"); await skip(20.3); await ev("__kv.act('run.pickup')"); await ev("__kv.act('trip.return')"); await skip(20.3); await story(keep=False)
        await ev("__kv.act('radio.install')"); await skip(5.3); await story(keep=False); await ev("__kv.act('shipyard.restore')"); await skip(30.3); await story(keep=False)
        await ev("__kv.act('scout.send')"); await skip(10.3); await story(keep=False); await skip(10.3); await story(keep=False); await ev("__kv.act('radio.listen')"); await pg.wait_for_timeout(300)
        # глава 4: карточка и вступление из данных сюжета
        got = await story("document.getElementById('say').classList.contains('chap') && /ch04/.test(document.getElementById('say').innerHTML)", keep=False)
        ok('после записи Миры — карточка «Глава 4. Два рассвета»', got); await shot('01_glava4')
        got = await story("/kv\\/cap\\/lea\\./.test(document.getElementById('say').innerHTML) && /Два солнца/.test(document.getElementById('say').textContent)", keep=False)
        ok('вступление главы: Лея с портретом показывает рисунок', got); await shot('02_leya'); await story(keep=False)
        ok('задание внизу экрана: построить лесопилку', 'Построить лесопилку' in await ev("document.getElementById('obj').textContent"), await ev("document.getElementById('obj').textContent"))
        await tap('#side [data-open=journal]'); j = await ev("document.getElementById('shB').textContent")
        ok('в журнале — сюжетные предметы глав 1–3 по таблице и уровень капитана', all(x in j for x in ['Письмо', 'Левая половина билета', 'Билет спасения', 'Часы 03:17', 'Уровень', 'Опыт капитана: 0 из 150']), j[-420:]); await tap('#shX')
        await ev("__kv.S.w.wood=5000;__kv.S.w.metal=4000"); await ev("__kv.act('build.start',{kind:'sawmill'})"); await skip(60.3); await ev("__kv.act('build.start',{kind:'quarry'})"); await skip(60.3); await story(keep=False)
        ok('после стройки задание — вылететь к мерной станции', 'Вылететь к мерной станции' in await ev("document.getElementById('obj').textContent"))
        await tap('#obj'); await pg.wait_for_timeout(500)
        ok('нажатие на задание открывает карту с карточкой «Мерная станция» и кнопкой «Лететь»', await ev("__kv.view()==='map' && document.getElementById('ncT').textContent==='Мерная станция' && !!document.querySelector('#ncB [data-a=fly]')"), await ev("document.getElementById('ncard').textContent"))
        ok('на карте есть узлы «Лесной остров» и «Мерная станция»', await ev("['F','X2'].every(n=>!!document.querySelector('#mobj [data-node='+n+']'))"))
        await tap('#mobj [data-node=F]'); t = await ev("document.getElementById('ncard').textContent"); ok('карточка Лесного острова: по 25 древесины, запас 900 (таблица узлов)', 'по 25 древесины' in t and '900 из 900' in t, t)
        await tap('#mobj [data-node=X2]'); await pg.wait_for_timeout(1500 if not NO3D else 200); await shot('03_karta_stanciya')
        await tap('#ncB [data-a=fly]'); await skip(17); await pg.wait_for_timeout(400)
        ok('по прилёте — реплика Брама, затем экран места', await story("/Буксир на месте/.test(document.getElementById('say').textContent)", keep=False)); await story(keep=False)
        t = await mb(); ok('экран места: «Поставить три буя — 0 из 3», кнопка «Поставить буй»', await ev("!document.getElementById('mission').hidden") and 'Поставить три буя — 0 из 3' in t and 'Поставить буй' in t, t)
        await pg.wait_for_timeout(2500 if not NO3D else 200); await shot('04_mesto_bui')
        await tap('#mB [data-m=s-do]'); t = await mb(); ok('буй ставится: полоса времени, кнопки нет', await ev("!!document.querySelector('#mB .pb') && !document.querySelector('#mB [data-m=s-do]')"), t)
        await skip(12.5); ok('первый буй: 1 из 3', '1 из 3' in await mb(), await mb())
        for _ in range(2): await tap('#mB [data-m=s-do]'); await skip(12.5)
        t = await mb(); ok('наёмный экипаж: «Брам закрепляет станцию», работа идёт сама', 'Брам закрепляет станцию' in t and await ev("!!document.querySelector('#mB .pb') && !document.querySelector('#mB [data-m=s-do]')"), t)
        ok('после трёх буёв Ива уже в экипаже', await ev("__kv.S.crew.indexOf('iva')>=0"))
        await pg.wait_for_timeout(1500 if not NO3D else 200); await shot('05_bram')
        await skip(46); t = await mb(); ok('после наёмных экипажей — «Отогнать налётчиков»', 'Отогнать налётчиков' in t and 'Отогнать' in t, t)
        await pg.wait_for_timeout(2000 if not NO3D else 200); await shot('06_nalyotchiki')
        await tap('#mB [data-m=s-do]'); await skip(20.5); await story(keep=False); await skip(31); await tap('#mB [data-m=s-do]'); await skip(10.5)
        ok('после показаний — реплика Ивы о трёх милях', await story("/ближе на три мили/.test(document.getElementById('say').textContent)", keep=False)); await story(keep=False)
        t = await mb(); ok('на месте всё сделано — кнопка «В Гавань»', 'Пора домой' in t and await ev("!!document.querySelector('#mB [data-m=s-home]')"), t)
        # склад древесины полон: награда главы не сгорает, а ждёт на почте
        await ev("__kv.S.w.wood=__kv.R.cap(__kv.S,'wood'); __kv.S.frac.wood=0; __kv.S.w.metal=1000"); w4 = await ev("[__kv.S.w.metal,__kv.S.w.crystal,__kv.S.xp]")
        await tap('#mB [data-m=s-home]'); await skip(17); await pg.wait_for_timeout(300)
        toasts = await ev("document.getElementById('toasts') ? document.getElementById('toasts').textContent : [...document.querySelectorAll('.toast')].map(e=>e.textContent).join(' | ')")
        ok('глава 4 закрыта: всплыли награда и разрешение на швартовку', 'Глава 4 пройдена' in toasts and 'металл +120' in toasts and 'опыт +100' in toasts and 'Часть ждёт на почте' in toasts and 'Разрешение на швартовку' in toasts, toasts)
        ok('дома — завершение главы и карточка «Глава 5»', await story("document.getElementById('say').classList.contains('chap') && /ch05/.test(document.getElementById('say').innerHTML)", keep=False)); await story(keep=False)
        st4 = await ev("[__kv.S.w.metal,__kv.S.w.crystal,__kv.S.xp,__kv.S.owed.join()]"); ok('на складе +120 металла и +9 кристаллов, опыт 100; 180 древесины ждут на почте', st4[0] - w4[0] >= 120 and st4[0] - w4[0] <= 124 and st4[1] - w4[1] == 9 and st4[2] == 100 and st4[3] == '180,0,0', [w4, st4])
        await tap('#side [data-open=mail]'); ml = await ev("document.getElementById('shB').textContent"); ok('в почте письмо «Награда ждёт на почте»', 'Награда ждёт на почте' in ml, ml)
        await tap('#shB [data-a=mail][data-v=owed]'); t = await ev("document.getElementById('shB').textContent"); ok('в письме — 180 древесины и кнопка «Забрать»', 'Древесина — 180' in t and await ev("!!document.querySelector('#shB [data-a=claim]')"), t)
        await pg.wait_for_timeout(400); await shot('06b_pochta_nagrada')
        await tap('#shB [data-a=claim]'); ok('склад полон — забрать нельзя, долг цел', await ev("__kv.S.owed.join()") == '180,0,0' and 'нет места' in await ev("[...document.querySelectorAll('.toast')].map(e=>e.textContent).join(' | ')"))
        await ev("__kv.S.w.wood-=500"); await tap('#shB [data-a=claim]'); t = await ev("document.getElementById('shB').textContent")
        ok('появилось место — награда забрана целиком', await ev("__kv.S.owed.join()") == '0,0,0' and 'всё получено' in t and not await ev("!!document.querySelector('#shB [data-a=claim]')"), t); await tap('#shX')
        await tap('#side [data-open=crew]'); cw = await ev("document.getElementById('shB').textContent"); ok('Ива в экипаже; Клима и Миры в списке ещё нет', 'Ива Рен' in cw and cw.count('в экипаже') >= 3 and 'Клим' not in cw and 'Мира' not in cw, cw); await tap('#shX')
        # глава 5: выбор и плата
        await tap('#obj'); await pg.wait_for_timeout(300); ok('место главы 5 на карте — «Три буя»', await ev("document.getElementById('ncT').textContent") == 'Три буя')
        await tap('#ncB [data-a=fly]'); await skip(17); await story(keep=False); await pg.wait_for_timeout(300)
        ok('выбор: две кнопки и пояснение', await ev("document.querySelectorAll('#mB [data-m=s-pick]').length") == 2 and 'судовым журналом' in await mb(), await mb())
        await pg.wait_for_timeout(2000 if not NO3D else 200); await shot('07_vybor')
        await tap('#mB [data-m=s-pick][data-v=trade]'); t = await mb(); ok('ветка «отдать детали»: материалы двух редукторов — 60 и 40, кнопка «Отдать»', 'материалы на два редуктора' in t and '60' in t and '40' in t, t)
        w0 = await ev("__kv.S.w.wood"); await tap('#mB [data-m=s-do]'); ok('плата списана', await ev("__kv.S.w.wood") == w0 - 60)
        t = await mb(); ok('дальше — забрать судовой журнал', 'Забрать судовой журнал' in t, t)
        await tap('#mB [data-m=s-do]'); await skip(10.5)
        ok('Клим говорит с портретом', await story("/cap\\/klim/.test(document.getElementById('say').innerHTML) && /перестал тянуться к соседям/.test(document.getElementById('say').textContent)", keep=False)); await shot('08_klim'); await story(keep=False)
        # «Карта» с места и возврат
        await tap('#mB [data-m=s-map]'); ok('с места можно открыть карту', await ev("__kv.view()==='map' && document.getElementById('mission').hidden"))
        await tap('#mobj [data-node=X2]'); await tap('#ncB [data-a=site]'); ok('и вернуться к месту', await ev("!document.getElementById('mission').hidden"))
        # глава 6: учебная команда у дрейфующего маяка
        r = await ev("__drive((S,v)=>S.chapter===6 && v.here && v.step.k==='pick', {})"); await story()
        t = await mb(); ok('глава 6: у маяка выбор — договориться или спорить', r == 'stop' and await ev("document.querySelectorAll('#mB [data-m=s-pick]').length") == 2, t)
        ok('после главы 5: журнал и сложенный чертёж у нас, Клим в экипаже', await ev("__kv.S.items.logbook===1 && __kv.S.items.folded_blueprint===1 && __kv.S.crew.indexOf('klim')>=0"))
        await pg.wait_for_timeout(2600 if not NO3D else 250); await shot('08b_mayak_soyuzniki')
        # дальше — быстрым прогоном до мастерской (глава 8)
        r = await ev("__drive((S,v)=>S.chapter===8 && v.step && v.step.k==='craft', {})"); await story()
        ok('главы 6–7 пройдены, глава 8 ждёт линзу', r == 'stop' and await ev("__kv.S.chapter") == 8 and 'Отлить линзу' in await ev("document.getElementById('obj').textContent"))
        await tap('#obj'); await pg.wait_for_timeout(400); t = await ev("document.getElementById('shB').textContent")
        ok('задание открывает мастерскую: линза маяка стоит первой, её не хватает главе', all(x in t for x in ['Линза маяка · есть 0 из 1', 'Лебёдка', 'Редуктор', 'Бочка топлива']) and await ev("document.querySelector('#shB [data-a=craft]').dataset.v") == 'beacon_lens', t)
        ok('хлеба и ветрового топлива в мастерской пока нет (таблица открывает их с главы 13)', 'Корзина хлеба' not in t and 'Ветровое топливо' not in t)
        await pg.wait_for_timeout(600); await shot('09_masterskaya')
        await ev("__kv.S.w.wood=900;__kv.S.w.metal=900;__kv.S.w.crystal=90"); await tap('#shB [data-a=craft][data-v=beacon_lens]'); ok('линза в работе: металл −80, кристаллы −20, значок со временем', await ev("__kv.S.w.metal>=820 && __kv.S.w.metal<=823 && __kv.S.w.crystal===70 && /Линза маяка/.test(document.getElementById('chips').textContent)"))
        await tap('#shB [data-a=craft][data-v=winch]'); t = await ev("document.getElementById('shB').textContent")
        ok('вторая работа встаёт в очередь: «в очереди ещё 1», на значке «+1», цена списана сразу', 'в очереди ещё 1' in t and await ev("__kv.S.cq.join()==='winch' && __kv.S.w.wood>=750 && __kv.S.w.wood<=754 && /\\+1/.test(document.getElementById('chips').textContent)"), t)   # пока идёт проверка, лесопилка может добавить единицу-другую
        await skip(181); ok('через три минуты линза готова, лебёдка пошла в работу', await ev("__kv.S.items.beacon_lens===1 && __kv.S.cj && __kv.S.cj.item==='winch'")); await skip(181); await tap('#shX')
        # глава 10: грозовая стена
        r = await ev("__drive((S,v)=>S.chapter===10 && v.here && v.step.fx==='storm', {})"); await story()
        ok('глава 10: у грозовой стены небо штормовое', r == 'stop' and await ev("!document.getElementById('mission').classList.contains('calm')") and 'приёмник' in await mb(), await mb())
        await pg.wait_for_timeout(2600 if not NO3D else 250); await shot('09b_grozovaya_stena')
        # глава 11: выбор дома — прямо в журнале; перелёт между двумя местами главы
        r = await ev("__drive((S,v)=>S.chapter===11 && v.step && v.step.k==='pick' && !v.step.at, {})"); await story()
        await tap('#obj'); await pg.wait_for_timeout(300); t = await ev("document.getElementById('shB').textContent")
        ok('глава 11: задание без места открывает журнал с двумя кнопками выбора', r == 'stop' and 'Выбрать, как открыть путь колонне' in t and await ev("document.querySelectorAll('#shB .hstep [data-m=s-pick]').length") == 2, t[:300])
        await tap('#shB .hstep [data-m=s-pick][data-v=winch]'); await pg.wait_for_timeout(200)
        ok('выбор сделан в журнале: дальше — собрать две лебёдки', await ev("__kv.story().step.k==='craft' && __kv.story().step.item==='winch' && !document.querySelector('#shB .hstep')"), await ev("JSON.stringify(__kv.story().step)")); await tap('#shX')
        r = await ev("__drive((S,v)=>S.chapter===11 && v.step && v.step.k==='go' && v.step.at==='X2' && S.ship.at==='X1' && !S.ship.trip, {})"); await story()
        t = await mb(); ok('у Садового всё сделано: панель зовёт к Мельничному кнопкой «Лететь»', r == 'stop' and 'Дальше — Мельничный' in t and await ev("!!document.querySelector('#mB [data-m=s-fly][data-v=X2]')"), t)
        await tap('#mB [data-m=s-fly]'); ok('корабль вылетел от Садового прямо к Мельничному', await ev("!!__kv.S.ship.trip && __kv.S.ship.trip.route[__kv.S.ship.trip.route.length-1]==='X2'"))
        # глава 11: шесть гудков — оснастить порты
        r = await ev("__drive((S,v)=>S.chapter===11 && v.step && v.step.k==='ports' && v.here, {11:['winch','dockW']})"); await story()
        ok('после главы 10 Мира в экипаже', await ev("__kv.S.crew.indexOf('mira')>=0"))
        t = await mb(); ok('глава 11: панель шести портов, у каждого «Оснастить»', r == 'stop' and all(x in t for x in ['Садовый', 'Мельничный', 'Соляная Пристань', 'Стекольный', 'Остров Писем', 'Тихий Риф', 'Дать гудки', 'Трос готов: 0 из 6']) and await ev("document.querySelectorAll('#mB [data-m=s-port]').length") == 6, t)
        await ev("__kv.S.items.beacon_lens=0;__kv.S.items.winch=0;__kv.act('letter.read',{id:'bram'})"); await pg.wait_for_timeout(200)
        ok('без линзы и лебёдки кнопки «Оснастить» выключены, есть ссылка в мастерскую', await ev("[...document.querySelectorAll('#mB [data-m=s-port]')].every(b=>b.disabled) && !!document.querySelector('#mB [data-m=s-shop]')"))
        await tap('#mB [data-m=s-shop]'); await pg.wait_for_timeout(300); t = await ev("document.getElementById('shB').textContent")
        ok('ссылка открывает мастерскую: линз и лебёдок нужно по шесть', await ev("__kv.view()==='port'") and 'Линза маяка · есть 0 из 6' in t and 'Лебёдка · есть 0 из 6' in t, t); await tap('#shX')
        await tap('#obj'); await pg.wait_for_timeout(300); ok('задание возвращает к месту', await ev("!document.getElementById('mission').hidden"))
        await ev("__kv.S.items.beacon_lens=2;__kv.S.items.winch=2;__kv.act('letter.read',{id:'bram'})"); await pg.wait_for_timeout(200)
        await tap('#mB [data-m=s-port][data-v=port_windmill]'); await tap('#mB [data-m=s-port][data-v=port_reef]'); t = await mb()
        ok('два порта оснащены: «трос готов», детали потрачены, остальные кнопки выключены', await ev("__kv.S.pe.join()==='port_windmill,port_reef' && __kv.S.items.beacon_lens===0 && __kv.S.items.winch===0") and await ev("document.querySelectorAll('#mB .prt.ok .st').length") == 2 and 'Трос готов: 2 из 6' in t and await ev("[...document.querySelectorAll('#mB [data-m=s-port]')].every(b=>b.disabled)"), t)
        c = await ev("__kv.snd().cnt"); ok('у каждого оснащённого порта прозвучал длинный гудок', c.get('ship_horn_long') == 2 and not c.get('ship_horn_short'), {k: v for k, v in c.items() if 'horn' in k})
        await pg.wait_for_timeout(1800 if not NO3D else 200); await shot('10_gudki')
        await tap('#mB [data-m=s-done]'); t = await ev("document.getElementById('shB').textContent"); ok('перед гудками — вопрос: трос готов у 2 из 6, потом не изменить', '2 из 6' in t and 'короткий гудок' in t and 'не изменить' in t, t)
        await tap('#shB [data-a=ports-go]'); ok('гудки даны: дальше — домой', await ev("__kv.story().step.k==='home'"))
        c = await ev("__kv.snd().cnt"); ok('перекличка шести портов: два длинных гудка и четыре коротких', c.get('ship_horn_long') == 4 and c.get('ship_horn_short') == 4, {k: v for k, v in c.items() if 'horn' in k})
        # глава 12: буксировка
        r = await ev("__drive((S,v)=>S.chapter===12 && v.step && v.step.k==='ports' && v.here, {})"); await story()
        t = await mb(); ok('глава 12: на буксир идут два порта с тросом, четыре — на судах Марен', r == 'stop' and await ev("document.querySelectorAll('#mB [data-m=s-port]').length") == 2 and t.count('суда Марен') == 4 and 'На буксире: 0 из 2' in t and 'Записать исход' in t, t)
        await tap('#mB [data-m=s-port][data-v=port_windmill]'); await pg.wait_for_timeout(1800 if not NO3D else 200); await shot('10a_buksir')
        t = await mb(); ok('Мельничный на буксире: идёт отсчёт, под ним — местная работа порта', await ev("__kv.S.st.job && __kv.S.st.job.port==='port_windmill' && [...document.querySelectorAll('#mB [data-m=s-port]')].every(b=>b.disabled)") and 'Остановить крылья до натяжения троса' in t, t)
        await skip(91); ok('порт доведён: 1 из 2', await ev("__kv.S.ports.join()") == 'port_windmill' and 'На буксире: 1 из 2' in await mb(), await mb())
        await tap('#mB [data-m=s-done]'); t = await ev("document.getElementById('shB').textContent"); ok('перед записью исхода — вопрос: на буксире 1 из 2', '1 из 2' in t and 'Жителей вывезут' in t, t)
        await tap('#shB [data-a=ports-go]'); ok('исход записан: колонна идёт к грозовой стене', await ev("__kv.story().step.k==='go' && __kv.story().step.at==='X3'"))
        r = await ev("__drive((S,v)=>S.chapter===13 && v.here && v.step.k==='pick', {})"); await story()
        await tap('#mB [data-m=s-pick][data-v=parts]'); t = await mb()
        ok('глава 13: груз выбран — на месте подсказка собрать редукторы и кнопка «Мастерская», а не «В Гавань»', r == 'stop' and 'Собрать два редуктора' in t and 'есть 0 из 2' in t and await ev("!!document.querySelector('#mB [data-m=s-shop]') && !document.querySelector('#mB [data-m=s-home]')"), t)
        await tap('#mB [data-m=s-shop]'); await pg.wait_for_timeout(300); t = await ev("document.getElementById('shB').textContent")
        ok('мастерская открылась прямо с места: редуктор стоит первым, «есть 0 из 2»', await ev("document.querySelector('#shB [data-a=craft]').dataset.v") == 'gearbox' and 'Редуктор · есть 0 из 2' in t, t[:200]); await tap('#shX')
        r = await ev("__drive((S,v)=>S.chapter===14 && v.here && v.step.k==='work', {})"); await story()
        ok('глава 14: буксир-пекарня', r == 'stop' and await ev("__kv.R.nodes(__kv.S)[__kv.S.ship.at].name") == 'Буксир-пекарня' and await ev("!document.getElementById('mission').hidden"), await ev("__kv.S.ship.at"))
        await pg.wait_for_timeout(2600 if not NO3D else 250); await shot('10b_pekarnya')
        r = await ev("__drive((S,v)=>S.chapter===21 && v.here && v.step.k==='pick', {})"); await story()
        ok('глава 21: в Аурии три решения на выбор', r == 'stop' and await ev("document.querySelectorAll('#mB [data-m=s-pick]').length") == 3, await mb())
        await pg.wait_for_timeout(2600 if not NO3D else 250); await shot('10c_golosovanie')
        r = await ev("__drive(null, {21:['direct']})"); await pg.wait_for_timeout(300); await story()
        txt = ' | '.join(said)
        ok('сюжет пройден до конца: глава 22', r == 'end' and await ev("__kv.S.chapter") == 22)
        KEY = ['Растёт, адмирал. Впервые за восемнадцать лет', 'Я знаю. Эти внизу', 'У нас это день, когда он пришёл', 'Обратно — пассажирский', 'корпус флагмана']
        ok('в сценах прозвучали ключевые реплики ТЗ; с одним портом из шести — сцена временной площади', all(x in txt for x in KEY), [x for x in KEY if x not in txt])
        ok('продолжение записи Миры прозвучало один раз, в главе 10', txt.count('возьмите города на буксир') == 1)
        ok('последнюю реплику говорит капитан с именем игрока', 'Капитан Александр' in txt)
        ok('внизу экрана — «Сюжет пройден»', 'СЮЖЕТ ПРОЙДЕН' in await ev("document.getElementById('obj').textContent"))
        await tap('#side [data-open=journal]'); j = await ev("document.getElementById('shB').textContent"); ok('журнал: главы 17–21 открыты, сюжет пройден, один порт из шести, уровень 7', all(('Глава %d' % n) in j for n in range(17, 22)) and 'Сюжет пройден' in j and '1 из 6' in j and 'Уровень7' in j.replace(' ', '') and 'Правая половина билета' in j, j[:300] + ' … ' + j[-300:])
        await pg.wait_for_timeout(500); await shot('11_zhurnal_konec'); await tap('#shX')
        await tap('#side [data-open=mail]'); ok('в почте — вторая часть записи', 'Часть вторая' in await ev("document.getElementById('shB').textContent")); await tap('#shX')
        await tap('#side [data-open=crew]'); cw = await ev("document.getElementById('shB').textContent"); ok('в экипаже шестеро: с Климом и Мирой', all(x in cw for x in ['Ника Вейл', 'Тихон Лис', 'Брам Рук', 'Ива Рен', 'Клим', 'Мира']), cw); await tap('#shX')
        ok('у Леи, Марен, Яры и старшего пекаря в сценах рисованные портреты', sorted(faces) == sorted(['Лея', 'Ирма Марен', 'Яра', 'Старший пекарь']) and all(v.startswith('kv/cap/') for v in faces.values()), faces)
        ok('ни одна картинка не потерялась (нет ответов 404)', not bad, bad[:5]); errs = [e for e in errs if not (NO3D and 'WebGL' in e) and 'status of 404' not in e]; ok('ошибок на странице нет', not errs, errs[:5])
        print('ИТОГО: %d из %d' % (sum(res), len(res))); await b.close()
asyncio.run(main())
