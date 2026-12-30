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
 q.locator("#atlasFleetBar").wait_for()
 q.wait_for_function("document.querySelector('#atlasFleetReadout').textContent.length>1")
 q.locator('#atlasWing').click()
 q.locator('[data-arm]').click()
 def tab(key):
  q.locator('[data-tab="'+key+'"]').click()
 def go(sel):
  with q.expect_response(lambda r:'map_action' in (r.request.post_data or '')) as msg:
   sel.click()
  j=msg.value.json()
  assert j['ok'],j.get('code')
  return j['live']
 def button(prefix):
  return q.locator('#dock12 button, #grade12 button').filter(has_text=prefix).first
 assert q.locator('#wingKind img').count()==8
 q.screenshot(path='/tmp/ship12.png')
 assert go(q.locator('[data-ship=scout]'))['fleet']['wing']['kind']=='scout'
 button('T3').click()
 assert go(button('Оснастить'))['fleet']['wing']['tier']==3
 tab('aux')
 assert go(q.locator('[data-ship=board]'))['fleet']['wing']['aux']=='board'
 tab('sets')
 go(button('Сохранить'))
 tab('dock')
 assert go(button('Построить'))['yard']['jobs'][0]['qty']==100
 assert go(button('Автопополнение'))['yard']['auto']
 q.screenshot(path='/tmp/dock12.png')
 tab('log')
 assert not errors
 print('PASS mobile yard')
 b.close()
