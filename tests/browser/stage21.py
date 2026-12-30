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
 panel.get_by_text('Инвентарь',exact=True).click()
 panel.get_by_text('Получить стартовый набор').click()
 panel.locator('[data-good="5.1"]').click()
 panel.get_by_text('Объединить 3 → 1',exact=False).click()
 panel.locator('[data-good="5.2"]').click()
 panel.get_by_text('Открыть',exact=True).click()
 panel.get_by_text('Каталог · 150').click()
 assert panel.locator('[data-good]').count()==150
 panel.locator('[data-good="13.1"]').click()
 panel.get_by_text('Использовать',exact=True).click()
 panel.get_by_text('Боевой порох · до',exact=False).wait_for()
 assert not errors
 print('PASS mobile inventory')
