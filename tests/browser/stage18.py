"""Run with AIR_FIXTURE=1 STAGE4_FIXTURE=1 SIEGE_FIXTURE=1 PORT=8781."""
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
 board=q.locator('#front10')
 q.get_by_text('Перехват · 1',exact=True).click()
 board.get_by_text('Линия',exact=True).click()
 board.get_by_text('Боевой режим',exact=True).click()
 q.get_by_text('Бой · 1',exact=True).click()
 board.get_by_text('По группе',exact=True).click()
 q.wait_for_timeout(650)
 print(q.locator('#atlasMessage').inner_text())
 assert 'урон' in q.locator('#atlasMessage').inner_text()
 assert not errors
