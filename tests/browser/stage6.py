"""Local mobile acceptance: actual protected city API fixture; mocked Auth + beta transport.
Database permissions and beta operations are tested independently by stage6.test.mjs."""
import json,os,urllib.request
from playwright.sync_api import sync_playwright
BASE='http://127.0.0.1:'+os.environ.get('PORT','8767')
u='00000000-0000-0000-0000-000000000001'
v='00000000-0000-0000-0000-000000000002'
def post(path,data):
 req=urllib.request.Request(BASE+path,data=json.dumps(data).encode(),headers={'Content-Type':'application/json'})
 return json.load(urllib.request.urlopen(req,timeout=15))
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM','/tmp/chromium'),headless=True,args=['--no-sandbox','--disable-gpu'])
 errors=[]; reports=[]; auth=[]; invites=[]
 def route(r):
  url=r.request.url
  if '/functions/v1/kv-game' in url:
   ans=post('/test/api',{'uid':v if r.request.headers.get('authorization')=='Bearer invite-access' else u,'payload':r.request.post_data_json})
  elif '/functions/v1/kv-beta' in url:
   d=r.request.post_data_json; cmd=d['cmd']; a=d['args']
   if cmd=='status':
    ans={'ok':True,'admin':True,'reports':reports,'inbox':reports,'invites':invites,'metrics':{'players':2,'active5':2,'active24':2,'fleets':0,'alliances':0,'queue':0,'matches':0,'commands24':0,'declines24':0,'worlds':[{'world_id':'world_01','occupied':1,'capacity':120}]}}
   elif cmd=='feedback':
    reports.append(dict(a,status='new',created_at='2026-12-30T10:00:00Z'));ans={'ok':True}
   elif cmd=='invite':
    invites.append(dict(a,status='issued'));ans={'ok':True,'link':BASE+'/?server=1#beta_invite='+'a'*64}
   elif cmd=='report':
    reports[0]['status']=a['status'];ans={'ok':True}
   else: raise AssertionError(cmd)
  elif '/auth/v1/verify' in url:
   assert r.request.post_data_json=={'token_hash':'a'*64,'type':'invite'}
   auth.append('verify');ans={'access_token':'invite-access','refresh_token':'invite-refresh','expires_in':3600,'user':{'id':v,'email':'friend@example.invalid'}}
  elif '/auth/v1/user' in url:
   assert r.request.method=='PUT';assert r.request.headers.get('authorization')=='Bearer invite-access';auth.append('password');ans={'id':v,'email':'friend@example.invalid'}
  else: return r.abort()
  r.fulfill(status=200,content_type='application/json',body=json.dumps(ans,ensure_ascii=False))
 def setup(signed):
  c=b.new_context(viewport={'width':844,'height':390},has_touch=True,is_mobile=True)
  if signed:c.add_init_script("localStorage.setItem('epoha-auth',"+json.dumps(json.dumps({'at':'fake','rt':'fake','exp':9999999999,'id':u,'name':'Тест','email':'test@example.invalid'}))+");")
  c.route('**/qbmgppgibffqimfaqcrf.supabase.co/**',route)
  q=c.new_page();q.on('pageerror',lambda e:errors.append(str(e)));q.on('dialog',lambda d:d.accept());return c,q
 c,q=setup(True);q.goto(BASE+'/?server=1');q.locator('#play').click()
 q.wait_for_function("window.__kv && __kv.S && !document.getElementById('game').hidden")
 for _ in range(15):
  if q.locator('#story').is_visible():q.locator('#story').click();q.wait_for_timeout(100)
  else:break
 q.locator('[data-open="menu"]').click();q.locator('[data-a="beta"]').click()
 q.get_by_text('Управление закрытым тестом',exact=True).wait_for()
 q.locator('#betaBody').fill('<script>alert(1)</script> — ошибка')
 q.locator('#betaSend').click();q.get_by_text('Обращение отправлено.',exact=True).wait_for()
 q.locator('#betaContent').get_by_text('<script>alert(1)</script> — ошибка',exact=True).first.wait_for()
 assert not q.locator('#betaContent script').count()
 q.locator('#betaEmail').fill('friend@example.invalid');q.locator('#betaIssue').click()
 q.locator('#betaLinkValue').wait_for();assert q.locator('#betaLinkValue').input_value().endswith('a'*64)
 assert q.locator('.betaPanel').evaluate('(e)=>e.scrollWidth<=e.clientWidth+2')
 q.screenshot(path='/tmp/sky-stage6-beta.png');q.locator('#betaClose').click()
 c2,x=setup(False);x.goto(BASE+'/?server=1#beta_invite='+'a'*64)
 assert x.locator('#inviteBox').is_visible();assert '#beta_invite' not in x.url
 x.locator('#invitePass').fill('ExampleStrongPass123!');x.locator('#inviteConfirm').fill('ExampleStrongPass123!')
 x.locator('#inviteAccept').click();x.wait_for_function("localStorage.getItem('epoha-auth')?.includes('invite-access')")
 assert auth==['verify','password'];assert not errors,errors
 b.close()
 print('STAGE6 BROWSER PASS: mobile tester/operator panel, escaped report, mocked invitation+password handshake')
