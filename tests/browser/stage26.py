"""Local UI acceptance. CITY_FIXTURE=1 node server/test/authority-shim.mjs, then python tests/browser/city.py."""
import json, os, urllib.request
from playwright.sync_api import sync_playwright
BASE='http://127.0.0.1:'+os.environ.get('PORT','8767')
u='00000000-0000-0000-0000-000000000001'
def post(path,data):
 req=urllib.request.Request(BASE+path,data=json.dumps(data).encode(),headers={'Content-Type':'application/json'})
 return json.load(urllib.request.urlopen(req,timeout=15))
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),headless=True,args=['--no-sandbox','--disable-gpu'])
 c=b.new_context(viewport={'width':844,'height':390})
 c.add_init_script("localStorage.setItem('epoha-auth',"+json.dumps(json.dumps({'at':'fake','rt':'fake','exp':9999999999,'id':u,'name':'Город теста','email':'test@example.invalid'}))+");")
 def route(r):
  if '/functions/v1/kv-game' in r.request.url:
   ans=post('/test/api',{'uid':u,'payload':r.request.post_data_json})
   r.fulfill(status=200,content_type='application/json',body=json.dumps(ans,ensure_ascii=False))
  else:r.abort()
 c.route('**/qbmgppgibffqimfaqcrf.supabase.co/**',route)
 page=c.new_page(); errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(BASE+'/?server=1');page.locator('#play').click()
 page.wait_for_function("window.__kv && __kv.S && !document.getElementById('game').hidden")
 for _ in range(15):
  if page.locator('#story').is_visible():page.locator('#story').click();page.wait_for_timeout(200)
  else:break
 page.set_default_timeout(9000)
 def hit(a,v):
  page.locator('#sheet [data-a="'+a+'"][data-v="'+v+'"]').first.click()
 page.locator('#res').click()
 hit('page26','Город')
 hit('page26','Рабочие')
 hit('civic26','worker:farm:add')
 page.wait_for_function('__kv.S.city26?.workers.farm===1')
 hit('page26','Планировка')
 hit('plot26','farm')
 hit('plot26','hall')
 page.wait_for_function("__kv.S.city26.plots.farm==='P08'")
 hit('page26','Город')
 hit('city-building','farm')
 hit('build','farm')
 page.wait_for_function("__kv.S.job?.kind==='farm'")
 hit('page26','Город')
 hit('city-building','market')
 hit('build','market')
 page.wait_for_function("__kv.S.job2?.kind==='market'")
 post('/test/warp',{'ms':125000})
 page.wait_for_function('__kv.S.b.farm===2&&__kv.S.b.market===2',timeout=18000)
 assert not errors,errors
 print('PASS mobile city')
