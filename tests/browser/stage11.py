"""Start expedition-shim with PORT=8781 STAGE4_FIXTURE=1."""
import os
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM','/tmp/chromium'),args=['--no-sandbox','--disable-gpu'])
 q=b.new_page(viewport={'width':667,'height':375},is_mobile=True,has_touch=True)
 q.set_default_timeout(7500)
 errors=[]
 q.on('pageerror',lambda e:(print(e),errors.append(str(e))))
 q.goto('http://127.0.0.1:8781/?u=1')
 q.locator('#atlasCommandBtn').click()
 def click(text):
  q.locator('#atlasStage4Content').get_by_text(text,exact=True).first.click()
 click('Капитаны')
 print(q.locator('.cap11').inner_text()[:230])
 def pick(name):
  q.locator('.cap11 article').filter(has_text=name).first.get_by_text('Развитие').click()
 pick('Ника Вейл')
 click('Назначить капитаном')
 q.get_by_text('Снять капитана',exact=True).wait_for()
 click('‹ Все капитаны')
 pick('Брам Рук')
 click('Назначить помощником')
 q.get_by_text('Снять помощника',exact=True).wait_for()
 click('Таланты')
 click('Улучшить +0,3%')
 q.get_by_text('Свободно очков · 0',exact=True).wait_for()
 click('Кузница')
 click('Выковать · 1 чертёж, 30 дерева, 50 металла')
 q.get_by_text('Чертежи · 0',exact=True).wait_for()
 click('Навыки')
 assert q.locator('.cap11').evaluate('e=>e.scrollWidth<=e.clientWidth+2')
 assert not errors
 print('PASS mobile')
 b.close()
