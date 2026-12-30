"""Local Stage 5 screen acceptance against protected SQL; STAGE4_FIXTURE=1."""
import os,json,urllib.request
from playwright.sync_api import sync_playwright
base='http://127.0.0.1:'+os.environ.get('PORT','8773')
def warp():
    req=urllib.request.Request(base+'/test/advance',data=json.dumps({'u':1}).encode(),headers={'Content-Type':'application/json'})
    assert json.load(urllib.request.urlopen(req))['ok']
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM','/tmp/chromium'),headless=True,args=['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader'])
    q=browser.new_page(viewport={'width':844,'height':390},has_touch=True,is_mobile=True)
    errors=[]
    q.on('pageerror',lambda e:errors.append(str(e)))
    q.goto(base+'/?u=1')
    q.wait_for_function("!document.getElementById('atlasFleetBar').hidden")
    q.locator('#atlasEventsBtn').click()
    root=q.locator('#atlasStage4Content')
    for tab,label in [('Сезон','Война четырёх миров'),('Плей-офф','Отбор'),('Договоры','Торговля и ненападение')]:
        root.get_by_role('button',name=tab,exact=True).click()
        root.get_by_text(label,exact=True).wait_for(timeout=4000)
    root.get_by_role('button',name='Задания',exact=True).click()
    root.get_by_role('button',name='Забрать подарок').click()
    root.get_by_role('button',name='Получено сегодня').wait_for()
    assert root.locator('.stage4-grid .stage4-card').count()==10
    root.get_by_role('button',name='Еженедельные').click()
    assert root.locator('.stage4-grid .stage4-card').count()==10
    root.get_by_role('button',name='Достижения',exact=True).click()
    assert root.locator('.stage4-grid .stage4-card').count()==20
    root.get_by_role('button',name='События',exact=True).click()
    root.get_by_text('Календарь событий',exact=True).wait_for()
    root.get_by_role('button',name='Рейсы',exact=True).click()
    root.get_by_role('button',name='Отправить флот №1',exact=True).first.click()
    root.get_by_text('Флот №1 →',exact=False).wait_for()
    warp()
    root.get_by_text('Рейсов сегодня: 1/4').wait_for()
    root.get_by_role('button',name='Арена 4×4',exact=True).click()
    root.get_by_role('button',name='Тренировка с ботами').click()
    root.get_by_text('Тренировочный бой',exact=True).wait_for()
    assert root.locator('.s5-vessel').count()==8
    q.wait_for_function("document.querySelector('.s5-vessel img').style.visibility==='hidden'",timeout=6000)
    root.get_by_role('button',name='Лететь: Станция «Рассвет»',exact=True).last.click()
    root.get_by_text('Ваш корабль: ',exact=False).wait_for()
    q.wait_for_function("document.getElementById('atlasStage4Content').textContent.includes('В пути')")
    if os.environ.get('STAGE5_ARENA_SCREENSHOT'):q.screenshot(path=os.environ['STAGE5_ARENA_SCREENSHOT'])
    root.get_by_role('button',name='Завершить тренировку').click()
    root.get_by_role('button',name='Найти матч 4×4').wait_for()
    root.get_by_role('button',name='Фронт',exact=True).click()
    assert root.locator('.s5-port').count()==6
    root.get_by_role('button',name='Порт Восточная верфь').click()
    root.get_by_role('button',name='Отправить флот №1',exact=True).click()
    root.get_by_text('Флот №1 на фронте',exact=True).wait_for()
    if os.environ.get('STAGE5_FRONT_SCREENSHOT'):q.screenshot(path=os.environ['STAGE5_FRONT_SCREENSHOT'])
    assert not errors,errors
    assert q.locator('#atlasStage4').evaluate('(e)=>e.scrollWidth<=e.clientWidth+2')
    browser.close()
print('STAGE7 BROWSER PASS: mobile goals, gift, achievements, events, real rescue, practice arena, spatial front')
