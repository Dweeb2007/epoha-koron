"""Все места сюжета подряд: снимок каждой сцены (глава, место, вид шага). CHS=6,10 — только эти главы; PICKS=json; NO3D=1 — рисованный вид."""
import asyncio, os, json, time
from playwright.async_api import async_playwright
W = int(os.environ.get('W', '844')); H = int(os.environ.get('H', '390')); D = float(os.environ.get('DSF', '2')); TAG = os.environ.get('TAG', 'site'); NO3D = os.environ.get('NO3D') == '1'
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
        said = []
        async def story(stop=None, keep=True):
            for _ in range(400):
                if await ev("document.getElementById('story').hidden"): break
                if keep: said.append(await ev("document.getElementById('say').textContent"))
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
        await story(keep=False)
        CHS = [int(x) for x in os.environ.get('CHS', '').split(',') if x]; PK = os.environ.get('PICKS', '{}'); PORTS = os.environ.get('PORTS', '["port_windmill","port_orchard"]')
        await ev("window.__seen = {}")
        names = []
        for _ in range(80):
            r = await ev("__drive((S,v)=>{ const s=v.step; if(!s||!v.here||!s.at) return false; const k=S.chapter+':'+s.at+':'+(s.fx||'')+':'+(s.k==='ports'?'p':''); if(__seen[k]) return false; __seen[k]=1; window.__last=k; return true; }, %s, %s)" % (PK, PORTS))
            await story(keep=False)
            if r != 'stop': break
            k = await ev("__last"); ch = int(k.split(':')[0])
            if CHS and ch not in CHS: continue
            await pg.wait_for_timeout(2600 if not NO3D else 250)
            if not NO3D:
                for _ in range(20):
                    if not await ev("G3D.busy()"): break
                    await pg.wait_for_timeout(300)
                await pg.wait_for_timeout(500)
            nm = '%02d_%s_%s' % (ch, k.split(':')[1], (k.split(':')[2] or 'calm') + k.split(':')[3]); await shot(nm); names.append(nm)
            print('   ', k, await ev("__kv.R.nodes(__kv.S)[__kv.S.ship.at].name"), '|', (await mb())[:70])
        errs = [e for e in errs if not (NO3D and 'WebGL' in e) and 'status of 404' not in e]; ok('ошибок на странице нет', not errs, errs[:5]); ok('картинки на месте', not bad, bad[:5])
        print('SHOTS ' + ' '.join(names)); await b.close()
asyncio.run(main())
