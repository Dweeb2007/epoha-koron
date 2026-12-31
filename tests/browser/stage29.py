"""Port camera acceptance on the local authority fixture. Optional PORT_ART_FIXTURE provides real 3D assets."""
import json, os, pathlib, urllib.request
from playwright.sync_api import sync_playwright

base = 'http://127.0.0.1:' + os.environ.get('PORT', '8767')
uid = '00000000-0000-0000-0000-000000000001'
art = pathlib.Path(os.environ['PORT_ART_FIXTURE']) if os.environ.get('PORT_ART_FIXTURE') else None

def post(path, data):
    req = urllib.request.Request(base+path, data=json.dumps(data).encode(), headers={'Content-Type':'application/json'})
    return json.load(urllib.request.urlopen(req, timeout=15))

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),
        headless=True, args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    context = browser.new_context(viewport={'width':696,'height':636},has_touch=True,is_mobile=True)
    context.add_init_script("localStorage.setItem('epoha-auth',"+json.dumps(json.dumps(
        {'at':'fake','rt':'fake','exp':9999999999,'id':uid,'name':'Город теста','email':'test@example.invalid'}))+");")
    def api(route):
        if '/functions/v1/kv-game' in route.request.url:
            ans=post('/test/api',{'uid':uid,'payload':route.request.post_data_json})
            route.fulfill(status=200,content_type='application/json',body=json.dumps(ans,ensure_ascii=False))
        else: route.abort()
    context.route('**/qbmgppgibffqimfaqcrf.supabase.co/**',api)
    if art:
        def assets(route):
            from urllib.parse import urlsplit
            f=art/urlsplit(route.request.url).path.lstrip('/')
            if f.is_file(): route.fulfill(path=str(f))
            else: route.continue_()
        context.route(base+'/**', assets)
    page=context.new_page();errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    # Exercise WebAudio decoding without relying on external audio or speakers.
    import io,wave
    data=io.BytesIO()
    with wave.open(data,'wb') as wav:
        wav.setparams((1,2,8000,0,'NONE','NONE'))
        wav.writeframes(bytes(832000))
    page.route('**/snd/*.mp3',lambda route:route.fulfill(content_type='audio/wav',body=data.getvalue()))
    page.goto(base+'/?server=1')
    page.locator('#play').click()
    page.wait_for_function("window.__kv && __kv.S && !document.getElementById('game').hidden")
    for _ in range(15):
        if not page.locator('#story').is_visible():break
        page.locator('#story').click()
        page.wait_for_timeout(200)
    if art:
        page.wait_for_function("document.getElementById('game').classList.contains('g3')")
    page.wait_for_selector('#sky28')
    page.locator('[data-open="menu"]').click()
    page.locator('[data-a="weather28"]').click()
    for key in ['light:night','weather:storm','quality:eco','motion:off']:
        page.locator('[data-v="'+key+'"]').click()
        page.wait_for_selector('[data-v="'+key+'"][aria-pressed=true]')
    assert page.evaluate("JSON.parse(localStorage.sky28).weather==='storm' && getComputedStyle(document.querySelector('#sky28')).pointerEvents==='none'")
    page.set_viewport_size({'width':844,'height':390})
    page.wait_for_function("document.querySelector('#sky28').width===Math.round(document.querySelector('#game').clientWidth*.75)")
    page.locator("#shX").click()
    page.wait_for_timeout(1100)
    assert page.evaluate("!!window.Sky28")
    if os.environ.get("SHOT28"):page.screenshot(path=os.environ["SHOT28"])
    page.wait_for_function("SND.stat().musicOn && SND.stat().music==='city_evening' && SND.stat().loops.includes('weather=amb_storm')")
    page.locator('[data-open="menu"]').click()
    page.locator('[data-a="sound"]').click()
    page.locator('[data-a="test29"]').click()
    page.wait_for_function("SND.stat().cnt.ship_horn_short>0")
    page.locator('[data-a="snd-on"]').click()
    page.wait_for_function("!SND.get().on && !SND.stat().musicOn")
    page.locator('[data-a="snd-on"]').click()
    page.wait_for_function("SND.stat().musicOn")
    page.locator("#shX").click()
    page.locator("#worldButton").click()
    page.wait_for_selector("#atlas > #sky28",timeout=8000)
    page.wait_for_timeout(650)
    page.wait_for_function("SND.stat().music==='world_frontier'")
    page.evaluate("window.dispatchEvent(new CustomEvent('sky-command29',{detail:{action:'siege',args:{},result:{ok:true,damage:1}}}))")
    assert page.evaluate("SND.stat().cnt.battle_cannon_heavy && SND.stat().cnt.battle_hit_metal")
    page.locator("#atlasClose").click()
    page.wait_for_selector("#game > #sky28",timeout=8000)
    assert page.evaluate("!!window.Sky28")
    page.wait_for_function("SND.stat().music==='city_evening'")
    assert not page.evaluate("SND.stat().errs"),page.evaluate("SND.stat().errs")
    assert not errors,errors
    print('Stage 29 OK')
    browser.close()
