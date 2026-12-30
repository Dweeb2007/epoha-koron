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
 tap('Рейды')
 panel.get_by_text('Форт Резчиков',exact=True).wait_for()
 tap('Мировой босс')
 panel.get_by_text('Сундук небес · Легендарная',exact=False).wait_for()
 tap('Подземелья')
 panel.get_by_text('Создать группу',exact=True).first.click()
 panel.get_by_text('Код группы ·',exact=False).first.wait_for()
 code=panel.get_by_text('Код группы ·',exact=False).first.inner_text().split()[-1]
 friend=b.new_page(viewport={'width':720,'height':390},is_mobile=True,has_touch=True)
 friend.set_default_timeout(10000)
 friend.on('pageerror',lambda e:errors.append(str(e)))
 friend.goto('http://127.0.0.1:8781/?u=1')
 friend.wait_for_function("document.querySelector('#atlasFleetReadout').textContent.length>1")
 friend.locator('#atlasCommandBtn').click()
 other=friend.locator('#atlasStage4Content')
 for t in ['Рейды','Подземелья']:other.get_by_text(t,exact=True).click()
 other.get_by_placeholder('Код друга').first.fill(code)
 other.get_by_text('Войти по коду',exact=True).first.click()
 other.get_by_text('Код группы · '+code,exact=True).wait_for()
 panel.get_by_text('Участников 2',exact=False).first.wait_for(timeout=18000)
 panel.get_by_text('Лететь к цели',exact=True).first.click()
 panel.get_by_text('Флот №1 ·',exact=False).first.wait_for()
 assert not errors
 print('PASS mobile raids')
