"""Звук на экране: запуск после первого касания, музыка и фон по сценам, звуки событий, настройки, все 120 файлов и стыки колец.
Проверяется работа звукового движка в Chrome (что и когда запущено, точность границ колец), а не то, как это звучит на слух."""
import asyncio, os, json, time
from playwright.async_api import async_playwright
W, H = 844, 390
URL = os.environ.get('URL', 'http://localhost:8766/'); O = os.environ.get('SHOTS', '/home/claude/work/karavan/shots/'); os.makedirs(O, exist_ok=True)
SESS = {'at': 'test', 'rt': 'r', 'id': '00000000-0000-0000-0000-000000000013', 'email': 't@t.t', 'name': 'Александр', 'exp': int(time.time()) + 86400}
res = []
def ok(name, cond, got=None):
    res.append(bool(cond)); print(('  ok   ' if cond else '  FAIL ') + name + ('' if cond or got is None else '  → ' + str(got)[:400]))
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] + (['--disable-gpu', '--disable-3d-apis'] if os.environ.get('NO3D', '1') == '1' else []))
        ctx = await b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=2, has_touch=True, locale='ru-RU'); pg = await ctx.new_page()
        await pg.add_init_script('window.__kvNoTune=1')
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
        ev = lambda s: pg.evaluate(s); st = lambda: pg.evaluate('SND.stat()'); skip = lambda sec: ev(f'__kv.skip({int(sec*1000)})')
        async def story():
            for _ in range(60):
                if await ev("document.getElementById('story').hidden"): break
                await pg.mouse.click(W / 2, H - 30); await pg.wait_for_timeout(90)
        async def tap(sel): await ev("document.querySelector(%s).click()" % json.dumps(sel)); await pg.wait_for_timeout(220)
        async def until(js, ms=6000):
            t = time.time()
            while time.time() - t < ms / 1000:
                if await ev(js): return True
                await pg.wait_for_timeout(150)
            return False
        cnt = lambda s, k: s['cnt'].get(k, 0)

        await pg.goto(URL); await pg.wait_for_timeout(1200)
        s = await st(); hour = await ev('new Date().getHours()')
        ok('список звуков: 120 из набора и два гудка, движок есть', await ev('Object.keys(SND.list).length') == 122 and s['ok'], s)
        ok('до первого касания звук не запущен, музыка заставки уже выбрана', s['state'] in ('none', 'suspended') and s['want'] == ['music=' + ('menu_starlight' if hour >= 19 or hour < 6 else 'menu_dawn')] and not s['music'], s)
        await pg.click('#play'); ok('после первого касания звук разрешён и заставка заиграла', await until("(s=>s.state==='running'&&/^menu_/.test(s.music||'')&&s.musicOn)(SND.stat())"), await st())
        s = await st(); ok('сдвиг начала у этого браузера измерен по калибровочному щелчку', isinstance(s['lead'], (int, float)) and 0 <= s['lead'] < 0.06, s['lead']); print('     сдвиг начала:', s['lead'], 'с; частота', s['rate'])
        await pg.wait_for_timeout(600); await ev("document.getElementById('oGo').click()"); await pg.wait_for_timeout(900); await story()
        port = 'city_morning' if 5 <= hour < 11 else 'city_market' if 11 <= hour < 15 else 'city_workshop' if 15 <= hour < 18 else 'city_evening'; pamb = 'amb_port_night' if hour >= 21 or hour < 5 else 'amb_port_day'
        ok('в порту — музыка гавани по времени суток и фон гавани', await until("(s=>s.music==='%s'&&s.musicOn&&s.amb==='%s')(SND.stat())" % (port, pamb)), await st())
        mus = lambda: ev("SND.stat().loaded.filter(i=>SND.list[i][0]==='m')")
        m = await mus(); ok('в памяти две музыкальные дорожки: нынешняя и прошлая', sorted(m) == sorted([port, 'menu_starlight' if hour >= 19 or hour < 6 else 'menu_dawn']), m)
        # интерфейс
        c0 = cnt(await st(), 'ui_click'); await tap('#side [data-open=journal]'); s = await st(); ok('окно открылось со звуком открытия (вместо общего щелчка)', cnt(s, 'ui_open') == 1 and cnt(s, 'ui_click') == c0, s['cnt'])
        await tap('#shX'); s = await st(); ok('окно закрылось со звуком закрытия', cnt(s, 'ui_close') == 1, s['cnt'])
        await ev("__kv.act('ship.upgrade')"); s = await st(); ok('отказ правил — звук ошибки', cnt(s, 'ui_error') == 1, s['cnt'])
        # глава 1: вылет, полёт, «Кромка»
        await ev("__kv.act('crew.assign',{id:'nika'})"); await ev("__kv.act('letter.read',{id:'bram'})"); await pg.wait_for_timeout(120)
        await tap('#swap'); ok('на карте — музыка моря облаков и фон неба, двигателя не слышно', await until("(s=>s.music==='world_clouds'&&s.amb==='amb_cloudsea'&&!s.loops.length)(SND.stat())"), await st())
        await ev("__kv.act('trip.dispatch',{to:'K'})"); await pg.wait_for_timeout(300); s = await st()
        ok('вылет: звук взлёта и гул двигателя в полёте', cnt(s, 'ship_takeoff') == 1 and s['loops'] == ['eng=ship_engine_cruise'], s)
        await skip(20.3); await pg.wait_for_timeout(300); await story(); s = await st()
        ok('прилёт к «Кромке»: посадка, двигатель стих, музыка спасения и шторм', cnt(s, 'ship_landing') == 1 and not s['loops'] and await until("(s=>s.music==='event_rescue'&&s.amb==='amb_storm')(SND.stat())"), await st())
        await ev("__kv.act('run.tether')"); await pg.wait_for_timeout(120); await ev("__kv.act('run.board',{n:6})"); await pg.wait_for_timeout(120); s = await st()
        ok('трос и посадка людей озвучены', cnt(s, 'ship_rope_attach') == 1 and cnt(s, 'ui_slot') >= 1 and cnt(s, 'battle_alarm') >= 0, s['cnt'])
        await story(); await ev("__kv.act('trip.return')"); await story(); await skip(20.3); await pg.wait_for_timeout(300); await story(); s = await st()
        ok('дома: звук причаливания, снова музыка гавани', cnt(s, 'ship_dock') == 1 and await until("SND.stat().music==='%s'" % port), await st())
        await ev("__kv.act('dock.repair')"); await pg.wait_for_timeout(200); s = await st()
        ok('ремонт причала: звук молотка, музыка гавани не дёргается', cnt(s, 'build_hammer') == 1 and s['music'] == port, s)
        await skip(10.3); await pg.wait_for_timeout(200); s = await st(); ok('ремонт окончен: звук готовой стройки', cnt(s, 'build_complete') == 1 and s['music'] == port, s)
        await ev("__kv.act('run.land')"); await pg.wait_for_timeout(200); await story(); s = await st(); ok('высадка: разгрузка; письмо пришло со звуком почты', cnt(s, 'ship_cargo_unload') >= 1 and cnt(s, 'ui_mail') >= 1, s['cnt'])
        await ev("__kv.act('build.start',{kind:'warehouse'})"); await pg.wait_for_timeout(200); await skip(20.3); await pg.wait_for_timeout(200); await story(); s = await st()
        ok('стройка склада: звук закладки и звук готового здания', cnt(s, 'build_place') == 1 and cnt(s, 'build_complete') == 2, s['cnt'])
        await pg.wait_for_timeout(1500); p1 = (await st())['musicPos']; await tap('#swap'); await until("(s=>s.music==='world_clouds'&&s.musicOn)(SND.stat())"); await pg.wait_for_timeout(1200); await tap('#swap')
        ok('порт → карта → порт: музыка гавани продолжается с того места, где стихла, а не с начала', await until("(s=>s.music==='%s'&&s.musicOn)(SND.stat())" % port) and (await st())['musicPos'] >= p1 - 0.2 and p1 > 1, [p1, await st()])
        m = await mus(); ok('после всех переходов в памяти по-прежнему две музыкальные дорожки', sorted(m) == sorted([port, 'world_clouds']), m)
        # листание сюжета
        ok('реплики сюжета листаются со звуком страницы', cnt(s, 'ui_page') >= 3, s['cnt'])
        # настройки
        await tap('#side [data-open=menu]'); await tap('#shB [data-a=sound]'); await pg.wait_for_timeout(2700); ok('меню → «Звук»: три ползунка и выключатель', await ev("document.querySelectorAll('#shB .snd input[type=range]').length===3 && !!document.querySelector('#shB [data-a=snd-on]')"), await ev("document.getElementById('shB').textContent"))
        await pg.screenshot(path=O + 'snd_menu.png')
        await ev("(e=>{e.value=0;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))})(document.querySelector('#shB [data-snd=music]'))"); await pg.wait_for_timeout(400); s = await st()
        ok('музыка на нуле: дорожка остановлена, фон остался; значение сохранено на устройстве', s['music'] is None and s['amb'] == pamb and json.loads(await ev("localStorage.getItem('kv-snd')"))['music'] == 0 and '0%' in await ev("document.querySelector('#shB [data-snd=music]').nextElementSibling.textContent"), s)
        await ev("(e=>{e.value=40;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))})(document.querySelector('#shB [data-snd=music]'))")
        ok('музыку вернули — дорожка заиграла снова', await until("(s=>s.music==='%s'&&s.musicOn)(SND.stat())" % port), await st())
        await tap('#shB [data-a=snd-on]'); await pg.wait_for_timeout(300); s = await st(); c0 = dict(s['cnt'])
        ok('«Выключить»: ни музыки, ни фона; кнопка стала «Включить»', s['music'] is None and s['amb'] is None and 'Включить звук' in await ev("document.querySelector('#shB [data-a=snd-on]').textContent"), s)
        await ev("__kv.act('ship.upgrade')"); s = await st(); ok('при выключенном звуке эффекты не играют', s['cnt'] == c0, s['cnt'])
        await tap('#shB [data-a=snd-on]'); ok('«Включить»: музыка и фон вернулись', await until("(s=>s.music==='%s'&&s.musicOn&&s.amb==='%s')(SND.stat())" % (port, pamb)), await st())
        await tap('#shX')
        # все файлы и стыки колец
        r = await ev("""(async()=>{const L=SND.list,D=window.KVSL,lead=SND.lead(),out={n:0,bad:[],loops:0,off:[],worst:1,short:[]};
          for(const id of Object.keys(L)){const b=await SND.load(id);if(!b){out.bad.push(id);continue}out.n++;const n=L[id][1],k=b.sampleRate/D.sr;
            if(!L[id][3]){if(b.duration+0.002<n/D.sr+lead-0.03)out.short.push(id);continue}
            out.loops++;const d=b.getChannelData(0),a0=Math.round((lead*D.sr+D.pad)*k),a1=Math.round((lead*D.sr+D.pad+n)*k),M=4096;
            const cor=o=>{let ab=0,aa=0,bb=0;for(let i=0;i<M;i++){const x=d[a0+i],y=d[a1+o+i]||0;ab+=x*y;aa+=x*x;bb+=y*y}return ab/Math.sqrt(aa*bb||1)};
            let best=-2,at=0;for(let o=-40;o<=40;o++){const c=cor(o);if(c>best){best=c;at=o}} if(at!==0)out.off.push(id+':'+at);out.worst=Math.min(out.worst,cor(0));}
          return out})()""")
        ok('все 122 файла читаются браузером', r['n'] == 122 and not r['bad'] and not r['short'], r)
        ok('у всех 42 колец конец дорожки сходится с началом отсчёт в отсчёт', r['loops'] == 42 and not r['off'] and r['worst'] > 0.9, r); print('     худшее сходство на стыке:', round(r['worst'], 4))
        s = await st(); ok('ошибок звука нет', s['errs'] == [], s['errs'])
        errs2 = [e for e in errs if 'WebGL' not in e and 'status of 404' not in e]
        ok('ошибок на странице и потерянных файлов нет', not errs2 and not bad, (errs2 + bad)[:6])
        # браузер, который НЕ отрезает служебное начало MP3 (так могут вести себя другие телефоны): подменяем чтение файла и добавляем 1105 пустых отсчётов
        c2 = await b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=2, has_touch=True, locale='ru-RU'); p2 = await c2.new_page(); await p2.route('https://qbmgppgibffqimfaqcrf.supabase.co/**', sb)
        await p2.add_init_script("""window.__kvNoTune=1;(()=>{const AC=window.AudioContext,o=AC.prototype.decodeAudioData;AC.prototype.decodeAudioData=function(ab,ok,no){return o.call(this,ab).then(b=>{const pad=Math.round(1105*b.sampleRate/48000),nb=this.createBuffer(b.numberOfChannels,b.length+pad,b.sampleRate);for(let c=0;c<b.numberOfChannels;c++)nb.getChannelData(c).set(b.getChannelData(c),pad);if(ok)ok(nb);return nb},e=>{if(no)no(e);throw e})}})()""")
        await p2.goto(URL); await p2.wait_for_timeout(1000); await p2.mouse.click(40, 380); await p2.wait_for_timeout(1500)
        lead = await p2.evaluate('SND.lead()'); ok('сдвиг начала найден и у браузера с необрезанным началом: 1105 отсчётов', abs(lead - 1105 / 48000) < 2 / 48000, lead)
        r = await p2.evaluate("""(async()=>{const L=SND.list,D=window.KVSL,lead=SND.lead(),out={loops:0,off:[],worst:1};
          for(const id of Object.keys(L)){if(!L[id][3])continue;const b=await SND.load(id);if(!b){out.off.push(id+':нет');continue}out.loops++;const n=L[id][1],k=b.sampleRate/D.sr,d=b.getChannelData(0),a0=Math.round((lead*D.sr+D.pad)*k),a1=Math.round((lead*D.sr+D.pad+n)*k),M=4096;
            const cor=o=>{let ab=0,aa=0,bb=0;for(let i=0;i<M;i++){const x=d[a0+i],y=d[a1+o+i]||0;ab+=x*y;aa+=x*x;bb+=y*y}return ab/Math.sqrt(aa*bb||1)};
            let best=-2,at=0;for(let o=-40;o<=40;o++){const c=cor(o);if(c>best){best=c;at=o}} if(at!==0)out.off.push(id+':'+at);out.worst=Math.min(out.worst,cor(0));}
          return out})()""")
        ok('и у него стыки всех 42 колец на месте', r['loops'] == 42 and not r['off'] and r['worst'] > 0.9, r)
        await b.close()
    print('ИТОГО: %d из %d' % (sum(res), len(res)))
asyncio.run(main())
