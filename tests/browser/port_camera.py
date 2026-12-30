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
    page.goto(base+'/?server=1')
    page.locator('#play').click()
    page.wait_for_function("window.__kv && __kv.S && !document.getElementById('game').hidden")
    for _ in range(15):
        if not page.locator('#story').is_visible():break
        page.locator('#story').click()
        page.wait_for_timeout(200)
    if art:
        page.wait_for_function("document.getElementById('game').classList.contains('g3')")
        page.locator('#load').wait_for(state='hidden',timeout=15000)
    scale=lambda: page.locator('#pw').evaluate("el=>new DOMMatrix(getComputedStyle(el).transform).a")
    prev_ratio=None
    for dims in [(696,636),(844,390),(390,844)]:
        page.set_viewport_size({'width':dims[0],'height':dims[1]})
        page.wait_for_timeout(350)
        page.locator('#portZoom').wait_for(state='visible')
        s=scale()
        default=min(dims[0]/1680,dims[1]/900)
        if prev_ratio is None: assert abs(s-default)<.002,(dims,s,default)
        else: assert abs(s/default-prev_ratio)<.02,(dims,s,default,prev_ratio)
        initial=s
        if not page.locator('#portZoomOut').is_disabled():
            page.locator('#portZoomOut').tap()
            assert scale()<initial,(dims,initial,scale())
        for _ in range(12):
            if page.locator('#portZoomOut').is_disabled(): break
            page.locator('#portZoomOut').tap()
        assert page.locator('#portZoomOut').is_disabled()
        minimum=scale()
        assert abs(minimum-min(dims[0]/2150,dims[1]/1400))<.002,(dims,minimum)
        assert minimum*1536<dims[0] and minimum*1024<dims[1]
        # Camera changes only scene; fixed HUD controls keep their dimensions.
        hud=page.locator('#res').bounding_box()
        page.locator('#portZoomIn').tap()
        assert scale()>minimum
        assert page.locator('#res').bounding_box()==hud
        # Test touch pinch with real multitouch dispatch.
        cdp=context.new_cdp_session(page)
        cx,cy=dims[0]/2,dims[1]/2
        def touch(kind,radius=None):
            pts=[] if radius is None else [{'x':cx-radius,'y':cy,'id':1},{'x':cx+radius,'y':cy,'id':2}]
            cdp.send('Input.dispatchTouchEvent',{'type':kind,'touchPoints':pts})
        s=scale()
        touch('touchStart',35);touch('touchMove',65);touch('touchEnd')
        page.wait_for_timeout(100)
        assert scale()>s,(dims,s,scale())
        cdp.detach()
        prev_ratio=scale()/default
        print('camera',dims,'minimum',minimum,'pinch',scale())
    page.set_viewport_size({'width':696,'height':636})
    page.wait_for_timeout(250)
    # Use a comfortably distant camera before checking the building hit target.
    while not page.locator('#portZoomOut').is_disabled():page.locator('#portZoomOut').tap()
    page.locator('#portZoomIn').tap()
    page.locator('[data-tap="b:hall"] .hit').tap()
    page.locator('#sheet').wait_for(state='visible')
    page.locator('#shX').tap()
    page.locator('#swap').tap()
    assert page.locator('#portZoom').is_hidden()
    page.locator('#swap').tap()
    page.locator('#portZoom').wait_for(state='visible')
    page.screenshot(path='/tmp/sky-port-camera.png')
    assert not errors,errors
    print('PORT CAMERA PASS: three aspect ratios, buttons, pinch, HUD, building tap, map switch; 3D='+str(bool(art)))
    browser.close()
