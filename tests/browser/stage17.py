"""Run with STAGE4_FIXTURE=1 SIEGE_FIXTURE=1 PORT=8781."""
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
 q.get_by_text('Территории',exact=True).click()
 board=q.locator('#front10')
 board.get_by_text('KvK',exact=True).click()
 panel=q.locator('#atlasStage4Content')
 panel.locator('.s5-port').first.wait_for()
 assert panel.locator('.s5-port').count()==6
 panel.get_by_text('Пригласить в коалицию',exact=True).click()
 panel.get_by_text('Приглашён SEA').wait_for()
 panel.get_by_text('Отправить флот №1',exact=True).click()
 panel.get_by_text('Вернуться в порт',exact=True).wait_for()
 assert not errors
