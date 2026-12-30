"""Start expedition-shim with PORT=8781 STAGE4_FIXTURE=1 SIEGE_FIXTURE=1."""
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
 q.locator('#atlasAllianceBtn').click()
 root=q.locator('#atlasAllianceContent')
 def tab(label):
  root.locator('.tech-nav').first.get_by_text(label,exact=True).click()
 def order(prefix):
  with q.expect_response(lambda r:'"guild"' in (r.request.post_data or '')) as msg:
   root.locator('button').filter(has_text=prefix).first.click()
  result=msg.value.json()
  assert result['ok'],result['code']
  return result['live']['guild14']
 tab('Казна')
 q.screenshot(path='/tmp/bank14.png')
 assert order('Внести 100')['wood']==100
 assert order('Внести 100')['medals']==10
 assert order('Получить 60')['paid']
 tab('Совет')
 root.locator('select').first.select_option('poll')
 root.locator('input').first.fill('Летим на рассвете?')
 order('Опубликовать')
 assert order('За ·')['posts'][0]['yes']==1
 tab('Дипломатия')
 q.screenshot(path='/tmp/dip14.png')
 assert root.evaluate('e=>e.scrollWidth<=e.clientWidth+2')
 tab('Журнал')
 assert 'Взнос' in root.inner_text()
 assert not errors
 print('PASS mobile guild')
 b.close()
