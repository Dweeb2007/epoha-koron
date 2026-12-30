"""Run with STAGE4_FIXTURE=1 PORT=8781."""
import os
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM','/tmp/chromium'),args=['--no-sandbox','--disable-gpu'])
 q=b.new_page(viewport={'width':667,'height':375},is_mobile=True,has_touch=True)
 q.set_default_timeout(7500)
 errors=[]
 q.on('pageerror',lambda e:(print(e),errors.append(str(e))))
 q.goto('http://127.0.0.1:8781/?u=2')
 q.locator("#atlasFleetBar").wait_for()
 q.wait_for_function("document.querySelector('#atlasFleetReadout').textContent.length>1")
 q.locator('#atlasCommandBtn').click()
 panel=q.locator('#atlasStage4Content')
 def tap(s):panel.get_by_text(s,exact=True).click()
 tap('Торговля')
 tap('Аукцион')
 tap('Выставить лот')
 panel.get_by_text('Снять лот',exact=True).wait_for()
 other=b.new_page(viewport={'width':720,'height':390},is_mobile=True,has_touch=True)
 other.set_default_timeout(10000)
 other.on('pageerror',lambda e:errors.append(str(e)))
 other.goto('http://127.0.0.1:8781/?u=1')
 other.wait_for_function("document.querySelector('#atlasFleetReadout').textContent.length>1")
 other.locator('#atlasCommandBtn').click()
 target=other.locator('#atlasStage4Content')
 for name in ['Торговля','Аукцион','Сделать ставку']:target.get_by_text(name,exact=True).click()
 target.get_by_text('Ваша ставка лидирует',exact=False).wait_for()
 tap('Караваны')
 tap('Торговые союзы')
 assert not errors
 print('PASS mobile exchange')
