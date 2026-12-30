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
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM','/tmp/chromium'),args=['--no-sandbox','--disable-gpu'])
 errors=[]
 def client(i):
  q=b.new_page(viewport={'width':844,'height':390},is_mobile=True,has_touch=True)
  q.set_default_timeout(12000);q.on('pageerror',lambda e:errors.append(str(e)))
  q.goto(base+'/?u='+str(i));q.locator('#radioBtn').click()
  return q
 a=client(1);z=client(2)
 def tab(q,name):
  q.locator('#skyRadio nav').get_by_text(name,exact=True).click()
 def say(q,msg):
  q.locator('#skyRadio form input').fill(msg);q.locator('#skyRadio form button').click()
 def see(q,msg):
  q.locator('#skyRadio .rlist').get_by_text(msg,exact=True).first.wait_for()
 say(a,'Общий привет');see(z,'Общий привет')
 tab(a,'Альянс');tab(z,'Альянс');say(a,'Собираемся');see(z,'Собираемся')
 tab(a,'Игроки')
 a.locator('#skyRadio article').filter(has_text='Брам').get_by_text('В друзья').click()
 tab(z,'Друзья');z.locator('#skyRadio').get_by_text('Принять',exact=True).click()
 z.locator('#skyRadio').get_by_text('Написать').click()
 say(z,'Личное <b>');tab(a,'Личные');a.locator('#skyRadio').get_by_text('Написать').click();see(a,'Личное <b>')
 for k in ['Рейтинг','Донесения','Войны','Метки','Игроки']:
  tab(a,k)
  assert a.locator('#skyRadio').evaluate('e=>e.scrollWidth<=e.clientWidth+1')
 a.screenshot(path='/tmp/social.png');assert not errors,errors
 print('PASS 2 clients, friend, DM, guild, world and navigation')
 tab(a,'Общий');tab(z,'Общий');say(a,'Глобальный');see(z,'Глобальный')
 tab(a,'Группы');a.get_by_placeholder('Название группы').fill('Корсары');a.locator('#skyRadio').get_by_text('Создать',exact=True).click()
 a.locator('#skyRadio').get_by_text('Добавить Брам',exact=False).first.click()
 tab(z,'Группы');z.locator('#skyRadio').get_by_text('Открыть',exact=True).first.click()
 say(z,'На абордаж');see(a,'На абордаж')
 tab(z,'Профиль');z.get_by_placeholder('О себе').fill('Проверка');z.locator('#skyRadio').get_by_text('Сохранить',exact=True).click()
 see(z,'Проверка')
 tab(z,'Почта');z.locator('#skyRadio').get_by_text('Забрать',exact=True).first.click();see(z,'Получено')
 assert not errors,errors
