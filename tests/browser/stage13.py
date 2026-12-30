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
 q.locator('#atlasCommandBtn').click()
 root=q.locator('#atlasStage4Content')
 root.get_by_text('Оборона',exact=True).click()
 def order(prefix):
  with q.expect_response(lambda r:'"defense"' in (r.request.post_data or '')) as msg:
   root.locator('button').filter(has_text=prefix).first.click()
  result=msg.value.json()
  assert result['ok'],result['code']
  return result['live']['defense']
 assert order('Улучшить · ')['guns']==1
 assert order('Назначить коменданта')['chief']
 q.locator('#atlasStage4Close').click()
 q.goto('http://127.0.0.1:8781/?u=1')
 q.locator('#atlasFleetBar').wait_for()
 q.locator('#atlasWing').click()
 with q.expect_response(lambda r:'"siege"' in (r.request.post_data or '')) as shot:
  q.locator('[data-fire]').click()
 result=shot.value.json()
 assert result['ok'] and result['damage']>0 and result['guns']==1
 q.goto('http://127.0.0.1:8781/?u=2')
 q.locator('#atlasFleetBar').wait_for()
 q.locator('#atlasCommandBtn').click()
 root.get_by_text('Оборона',exact=True).click()
 assert order('Включить купол')['blocked']
 q.wait_for_timeout(300)
 q.screenshot(path='/tmp/port13.png')
 assert root.evaluate('e=>e.scrollWidth<=e.clientWidth+2')
 assert not errors
 print('PASS mobile defense')
 b.close()
