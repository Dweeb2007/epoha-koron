# Serve docs on localhost:8782. No real signup, emails or database writes.
from playwright.sync_api import sync_playwright
import json,subprocess,os
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM','/tmp/chromium'),args=['--no-sandbox'])
 for direct in [False,True]:
  page=b.new_page(viewport={'width':844,'height':390},has_touch=True,is_mobile=True)
  page.set_default_timeout(4000)
  errors=[]
  page.on('pageerror',lambda e: errors.append(str(e)))
  state=json.loads(subprocess.check_output(['node','-e',"console.log(JSON.stringify(require('./docs/js/rules.js').newState('test','Ника','blue',1700000000000)))"]))
  def mock(r):
   url=r.request.url
   if url.endswith('settings'): j=dict(disable_signup=not direct,mailer_autoconfirm=False,external=dict(email=True))
   elif url.endswith('join33'):j=True
   elif url.endswith('signup'):j=dict(user=dict(id='test',user_metadata=dict(name='Ника')),access_token='fixture',refresh_token='fake')
   elif url.endswith('sky32'):j=dict(allowed=True,admin=False)
   else:
    create=r.request.post_data_json['op']=='create'
    if r.request.post_data_json.get('type')=='scene.seen':state['seen'].update({k:1 for k in r.request.post_data_json['args']['ids']})
    j=dict(ok=True,revision=1+len(state['seen']) if create or state['seen'] else 0,serverTime=1700000000000,state=state if create or state['seen'] else None)
   r.fulfill(json=j)
  page.route('**/*.supabase.co/**',mock)
  page.goto('http://localhost:8782/?server=1')
  page.wait_for_timeout(300)
  print(errors)
  page.click('[data-tab="up"]')
  page.fill('#aEmail','test@example.invalid')
  if not direct:
   assert not page.is_visible('#aPass')
   page.click('#authBtn')
   page.get_by_text('Заявка принята',exact=False).wait_for()
  else:
   page.fill('#aName','Ника');page.fill('#aPass','testPass333');page.fill('#pass33','testPass333')
   page.click('#authBtn');page.click('#oGo')
   page.wait_for_selector('#story')
   for k in range(18):
    if not page.is_visible('#story'):break
    page.click('#story');page.wait_for_timeout(210)
   page.click('[data-open="menu"]');page.click('[data-a="guide33"]')
   page.click('[data-a="next33"]')
   assert 'Экипаж' in page.inner_text('#shT')
  assert not errors,errors
  page.close()
 print('PASS')
