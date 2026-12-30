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
 tap('Бортовой журнал')
 panel.locator('#log27-1 button').click()
 panel.locator('#log27-1').get_by_text('✓ Получено').wait_for()
 for label in ['Сегодня','Неделя','Тайны','Достижения','Коллекции','Медали и титулы','К выдаче']:
  panel.locator('button').filter(has_text=__import__('re').compile('^'+label+'$')).last.click()
 panel.locator('#log27-401 button').click()
 tap('Медали и титулы')
 panel.get_by_text('Проводник · 1 мед.',exact=True).click()
 panel.get_by_text('✓ Проводник · 1 мед.',exact=True).wait_for()
 assert not errors,errors
 print('PASS mobile journal')
