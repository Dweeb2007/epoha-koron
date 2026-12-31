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
    context = browser.new_context(viewport={'width':696,'height':636},has_touch=True,is_mobile=True,device_scale_factor=3)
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
    page.locator('#worldButton').click()
    page.wait_for_selector('#atlas > #sky28')
    page.wait_for_timeout(900)
    measure="()=>[window.G3D.stat().frames,atlasCanvas.width*atlasCanvas.height]"
    a=page.evaluate(measure)
    page.wait_for_timeout(2100)
    b=page.evaluate(measure)
    print('Frames behind atlas',b[0]-a[0],'pixels',b[1],flush=True)
    assert a[0]==b[0] and 0<b[1]<=1252000
    page.set_viewport_size({'width':844,'height':390})
    page.wait_for_function("atlasCanvas.width>atlasCanvas.height && atlasCanvas.width>800")
    context.set_offline(True)
    page.get_by_text('Нет сети · ждём подключения',exact=True).wait_for(timeout=4000)
    context.set_offline(False)
    page.get_by_text('Нет сети · ждём подключения',exact=True).wait_for(state='hidden',timeout=4000)
    page.locator('#atlasClose').click()
    page.wait_for_function("G3D.stat().cur==='port'")
    assert page.evaluate("atlasCanvas.width===1 && atlasCanvas.height===1")
    page.wait_for_function("G3D.stat().frames>"+str(b[0]))
    if page.evaluate("()=>{window.ext30=gl.getContext('webgl2')?.getExtension('WEBGL_lose_context');return !!window.ext30}"):
        page.evaluate("ext30.loseContext()")
        page.wait_for_function('G3D.stat().lost')
        page.wait_for_timeout(500)
        page.evaluate("ext30.restoreContext()")
        page.wait_for_function('!G3D.stat().lost',timeout=10000)
        count=page.evaluate("G3D.stat().frames")
        page.wait_for_function("G3D.stat().frames>"+str(count))
        print("WebGL recovery OK")
    assert not errors,errors
    print('Stage 30 OK')
    browser.close()
