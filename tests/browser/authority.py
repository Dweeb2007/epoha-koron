"""Two browser contexts with real local SQL+server rules (not live Supabase/Auth).
Run node server/test/authority-shim.mjs, then python tests/browser/authority.py.
Asset 404s are allowed for the logic test, fallback scene is used.
"""
import json, time, urllib.request, os
from playwright.sync_api import sync_playwright
BASE='http://127.0.0.1:8767'
def post(path,data):
    req=urllib.request.Request(BASE+path,data=json.dumps(data).encode(),headers={'Content-Type':'application/json'})
    return json.load(urllib.request.urlopen(req,timeout=15))
def uid(n): return f'00000000-0000-0000-0000-{n:012d}'
def assert_ok(r):
    assert r['ok'],r
    return r
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),headless=True,args=['--no-sandbox','--disable-gpu'])
    requests=[]; errs=[]; lost={'value':False}
    def new(n):
        ctx=browser.new_context(viewport={'width':844,'height':390})
        u=uid(n)
        ctx.add_init_script("localStorage.setItem('epoha-auth',"+json.dumps(json.dumps({'at':'fake','rt':'fake','exp':9999999999,'id':u,'name':'Test'+str(n),'email':'test@example.invalid'}))+");")
        def route(r):
            if '/functions/v1/kv-game' in r.request.url:
                data=r.request.post_data_json
                requests.append((u,data))
                if lost['value'] and n==1: return r.abort('internetdisconnected')
                ans=post('/test/api',{'uid':u,'payload':data})
                r.fulfill(status=200,content_type='application/json',body=json.dumps(ans,ensure_ascii=False))
            elif '/rest/v1/' in r.request.url:
                errs.append('Legacy write/read in protected mode '+r.request.url);r.abort()
            else:r.continue_()
        ctx.route('**/qbmgppgibffqimfaqcrf.supabase.co/**',route)
        page=ctx.new_page();page.on('pageerror',lambda e:errs.append(str(e)))
        page.goto(BASE+'/?server=1');page.locator('#play').click()
        page.wait_for_function("!document.getElementById('onb').hidden || !document.getElementById('game').hidden")
        if page.locator('#onb').is_visible(): page.locator('#oName').fill('Капитан '+str(n));page.locator('#oGo').click()
        page.wait_for_function("window.__kv && __kv.S && !document.getElementById('game').hidden")
        return ctx,page
    def act(page,t,args={}):
        # The production action function; test hook only exists on localhost.
        for i in range(8):
            r=page.evaluate("([t,a])=>__kv.act(t,a,true)",[t,args])
            if r.get('code') not in ('QUEUE_BUSY','STALE_REV'):return r
            page.wait_for_timeout(350)
        return r
    def finish_intro(page):
        for _ in range(10):
            if page.locator('#story').is_visible():
                page.locator('#story').click();page.wait_for_timeout(400)
            else:break
    a,x=new(1); b,y=new(2); finish_intro(x);finish_intro(y)
    assert x.evaluate('__kv.S.w.wood')==600
    assert y.evaluate('__kv.S.uid')==uid(2)
    assert_ok(act(x,'crew.assign',{'id':'nika'}));assert_ok(act(x,'letter.read',{'id':'bram'}))
    # Client cannot alter actual economy or time.
    x.evaluate("__kv.S.w.wood=999999; __kv.skip(3600000)")
    r=assert_ok(act(x,'trip.dispatch',{'to':'K'}));assert r['state']['w']['wood']==600
    assert not act(x,'run.tether')['ok']
    post('/test/warp',{'ms':21000});x.wait_for_timeout(3500)
    assert_ok(act(x,'run.tether'))
    # Disconnected command: no local mutation; retry after the connection returns.
    lost['value']=True; before=x.evaluate('__kv.S.run.aboard');r=x.evaluate("__kv.act('run.board',{n:1},true)")
    assert not r['ok'] and x.evaluate('__kv.S.run.aboard')==before
    lost['value']=False;x.wait_for_timeout(4500)
    assert x.evaluate('__kv.S.run.aboard')==1
    cmds=[d for u,d in requests if u==uid(1) and d.get('type')=='run.board']
    assert len(cmds)>=2 and len({d['id'] for d in cmds})==1,cmds
    assert not errs,errs
    # No posted snapshots, currency or phone clocks.
    assert all(not {'state','uid','now','w','resources'} & set(d) for _,d in requests)
    print('PASS: two separate browser sessions, server-only actions, no legacy API, server timers, offline retry with same ID, no JS errors')
    browser.close()
