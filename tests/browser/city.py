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
 page.locator('#res').click();page.locator('[data-a="city-building"][data-v="academy"]').click()
 page.locator('[data-a="research"][data-v="forestry"]').click()
 page.wait_for_function("__kv.S.techJob?.id==='forestry'")
 assert page.locator('.city-active').is_visible()
 post('/test/warp',{'ms':121000})
 page.wait_for_function("__kv.S.tech?.forestry===1",timeout=15000)
 assert page.locator('[data-a="research"][data-v="forestry"]').is_disabled()
 page.screenshot(path='/tmp/sky-city-academy.png')
 page.locator('#shX').click() if page.locator('#shX').count() else page.keyboard.press('Escape')
 # Use visible store shortcut even if the close button differs.
 if page.locator('#sheet').is_visible():
  page.locator('#sheet [data-a="close"]').first.click() if page.locator('#sheet [data-a="close"]').count() else page.locator('#res').click(force=True)
 page.locator('#res').click(force=True)
 page.locator('[data-a="city-building"][data-v="market"]').click()
 page.locator('[data-a="market-start"][data-v="personal_contract_food_t1"]').click()
 page.wait_for_function("__kv.S.marketJobs?.some(j=>j.id==='personal_contract_food_t1')")
 post('/test/warp',{'ms':61000})
 page.wait_for_function("__kv.S.marketJobs?.length===0",timeout=15000)
 assert page.locator('[data-a="market-start"][data-v="personal_contract_food_t1"]').is_disabled()
 assert not errors,errors
 page.screenshot(path='/tmp/sky-city-market.png')
 print('CITY BROWSER PASS: academy, timed completion, market delivery, repeat disabled, mobile landscape')
 b.close()
