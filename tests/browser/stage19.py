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
 q.get_by_text('Территории',exact=True).click()
 board=q.locator('#front10')
 board.get_by_text('Державы',exact=True).click()
 assert board.locator('.r19art img').count()==24
 assert len(set(board.locator('.r19art img').evaluate_all('xs=>xs.map(x=>x.src)')))==24
 board.get_by_text('Подробнее',exact=True).first.click()
 board.get_by_text('Выбрать навсегда',exact=True).click()
 board.get_by_text('Собрать доход',exact=True).click()
 board.get_by_text('Доход собран',exact=True).wait_for()
 q.reload()
 q.wait_for_function("document.querySelector('#atlasFleetReadout').textContent.length>1")
 q.get_by_text('Территории',exact=True).click()
 board.get_by_text('Державы',exact=True).click()
 board.get_by_text('Доход собран',exact=True).wait_for()
 board.get_by_text('Капитан',exact=True).click()
 q.locator('#atlasStage4Content').get_by_text('Элиан Вос',exact=True).first.wait_for()
 assert not errors
