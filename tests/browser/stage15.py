"""Start expedition-shim with PORT=8781 STAGE4_FIXTURE=1."""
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
 board.get_by_text('7 зон',exact=True).click()
 board.locator('.belts15 button').nth(5).click()
 q.screenshot(path='/tmp/sky15.png')
 board.locator('.belts15 button').first.click()
 board.get_by_text('На карте',exact=True).first.click()
 print(q.locator('#atlasActions').inner_text())
 q.locator('#atlasActions').get_by_text('Лететь сюда').first.click()
 q.wait_for_timeout(900)
 assert not errors
