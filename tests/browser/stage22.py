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
 tap('Фестиваль')
 tap('Календарь')
 tap('Забрать подарок')
 panel.get_by_text('В инвентаре ·',exact=False).wait_for()
 tap('Турнир')
 panel.get_by_text('Лидеры недели',exact=True).wait_for()
 tap('Альянсы')
 panel.get_by_text('Кубок альянсов',exact=False).wait_for()
 tap('Сегодня')
 tap('В инвентарь')
 panel.get_by_text('Получить стартовый набор').click()
 assert not errors
 print('PASS mobile festival')
