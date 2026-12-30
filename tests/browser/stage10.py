"""Use STAGE4_FIXTURE=1 MASS_FIXTURE=1 on the local expedition shim."""
import os
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM','/tmp/chromium'),args=['--no-sandbox','--disable-gpu'])
 q=b.new_page(viewport={'width':844,'height':390},is_mobile=True,has_touch=True)
 q.set_default_timeout(9000);errors=[];q.on('pageerror',lambda e:errors.append(str(e)))
 base='http://127.0.0.1:'+os.environ.get('PORT','8778')
 q.goto(base+'/?u=7');q.locator('#atlasFleetBar').wait_for();q.locator('#atlasWing').click()
 q.wait_for_function("document.querySelector('#wing8 strong').textContent.includes('20 × 20')")
 q.wait_for_timeout(400);q.screenshot(path='/tmp/war10.png')
 old=q.locator('#wing8 strong').inner_text().split(' · ')[1]
 q.locator('#wing8 canvas').click(position={'x':633,'y':160})
 q.wait_for_timeout(200);assert q.locator('#wing8 strong').inner_text().split(' · ')[1]!=old
 with q.expect_response(lambda r: 'attack_player' in (r.request.post_data or '')) as shot:
  q.locator('[data-fire]').click()
 assert shot.value.json()['damage']>0
 q.goto(base+'/?u=1');q.locator('#atlasFleetBar').wait_for()
 q.get_by_text('Территории',exact=True).click()
 q.screenshot(path='/tmp/lands10.png')
 q.locator('#front10').get_by_text('Полёт',exact=True).click()
 q.get_by_text('Выбрать точку',exact=True).click()
 q.locator('#atlasCanvas').click(position={'x':415,'y':190})
 with q.expect_response(lambda r:'"course"' in (r.request.post_data or '')) as flight:
  q.locator('#front10').get_by_text('Лететь сюда').click()
 assert flight.value.json()['ok'];assert not errors,errors
 print('PASS mobile 20x20, tap, attack and free course')
