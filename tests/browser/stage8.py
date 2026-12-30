import json,os,urllib.request
from playwright.sync_api import sync_playwright
base='http://127.0.0.1:'+os.environ.get('PORT','8778')
def post(path,data):
 req=urllib.request.Request(base+path,data=json.dumps(data).encode(),headers={'Content-Type':'application/json'})
 r=json.load(urllib.request.urlopen(req));assert r['ok'],str(r)[:120];return r
def cmd(i,action,**args):
 return post('/test/map',dict(u=i,payload=dict(op='map_action',action=action,id='test-wing-'+action,args=args)))
for i in range(1,7):
 post('/test/map',dict(u=i,payload=dict(op='map')))
 if i in [1,4]:cmd(i,'alliance_create',tag='SEA' if i==1 else 'RIV',name='Team '+str(i))
 else:cmd(i,'alliance_join',tag='SEA' if i<4 else 'RIV')
 if i==1:cmd(i,'wing_aux',kind='jet')
 cmd(i,'move',node='home_01:nw_fortress');post('/test/advance',dict(u=i));cmd(i,'capture')
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM','/tmp/chromium'),args=['--no-sandbox','--disable-gpu'])
 q=b.new_page(viewport={'width':844,'height':390},is_mobile=True,has_touch=True)
 q.set_default_timeout(8000);errors=[];q.on('pageerror',lambda e:errors.append(str(e)))
 q.goto(base+'/?u=1');q.locator('#atlasFleetBar').wait_for();q.locator('#atlasWing').click()
 q.wait_for_function("document.querySelector('.w8fleet small').innerText.includes('+')")
 with q.expect_response(lambda r: 'maneuver' in (r.request.post_data or '')) as response:
  q.locator('#wing8 canvas').click(position={'x':320,'y':135})
 assert response.value.json()['live']['fleet']['wing']['px']==38
 q.wait_for_timeout(650)
 q.locator('[data-fire]:enabled').click();q.wait_for_function("document.querySelector('.w8fleet small').innerText.indexOf('100/500')<0")
 q.wait_for_timeout(600);q.screenshot(path='/tmp/fight8.png');assert not errors,errors
 q.locator('[data-arm]').click();q.locator('#wingForm').wait_for()
 q.screenshot(path='/tmp/form26.png')
 q.locator('#wing8 [data-tab=aux]').click()
 assert q.locator('[data-ship=jet]').is_disabled()
 for width,height in [(844,390),(390,740)]:
  q.set_viewport_size({'width':width,'height':height})
  q.wait_for_timeout(220)
  q.screenshot(path=f'/tmp/wing{width}.png')
  assert q.locator('.wdBody').evaluate('e=>e.scrollWidth<=e.clientWidth+1')
 assert not errors,errors
 q.locator('[data-done]').click();q.locator('[data-x]').click();assert q.locator('#wing8').is_hidden()
 q.set_viewport_size({'width':844,'height':390})
 cmd(2,'capture_leave');cmd(2,'return');post('/test/advance',dict(u=2))
 q.goto(base+'/?u=2');q.locator('#atlasFleetBar').wait_for();q.locator('#atlasWing').click();q.locator('[data-arm]').click()
 q.locator('[data-ship=gun]').click();q.locator('[data-ship=gun][aria-pressed=true]').wait_for()
 q.locator('[data-tab=aux]').click();q.locator('[data-ship=medic]').click();q.locator('[data-ship=medic][aria-pressed=true]').wait_for()
 q.locator('[data-tab=form]').click();q.locator('[data-form=wedge]').click();q.locator('[data-form=wedge][aria-pressed=true]').wait_for()
 assert not errors,errors
 print('PASS Six players, capture, attack, HUD, formation menu, close')
