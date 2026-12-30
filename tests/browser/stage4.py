"""Local protected database; start STAGE4_FIXTURE=1 expedition-shim first."""
import os, json, urllib.request
from playwright.sync_api import sync_playwright
base='http://127.0.0.1:'+os.environ.get('PORT','8772')
def warp():
    req=urllib.request.Request(base+'/test/advance',data=json.dumps({'u':1}).encode(),headers={'Content-Type':'application/json'})
    assert json.load(urllib.request.urlopen(req))['ok']
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM','/tmp/chromium'),headless=True,args=['--no-sandbox','--disable-gpu'])
    q=browser.new_page(viewport={'width':844,'height':390},has_touch=True,is_mobile=True)
    errors=[]
    q.on('pageerror',lambda e:errors.append(str(e)))
    q.goto(base+'/?u=1')
    q.wait_for_function("!document.getElementById('atlasFleetBar').hidden")
    q.locator('#atlasCommandBtn').click()
    root=q.locator('#atlasStage4Content')
    root.get_by_text('Места флота: 1 / 3',exact=False).wait_for()
    root.get_by_role('button',name='Построить следующий флот').click()
    root.get_by_text('Места флота: 2 / 3',exact=False).wait_for()
    warp()
    q.wait_for_function("!document.getElementById('atlasStage4Content').textContent.includes('Строится')")
    root.get_by_role('button',name='Флот №2 · T1',exact=True).click()
    root.get_by_role('button',name='Капитаны',exact=True).click()
    root.get_by_role('button',name='Назначить на флот №2').first.click()
    root.get_by_text('Назначен: флот №2',exact=True).wait_for()
    root.get_by_role('button',name='Экипажи',exact=True).click()
    root.get_by_role('button',name='Обучить',exact=True).first.click()
    root.get_by_text('Выбранный флот: Канониры 1',exact=False).wait_for()
    root.get_by_role('button',name='Торговля',exact=True).click()
    root.get_by_role('button',name='Разместить обмен').click()
    root.get_by_text('Моё предложение',exact=False).wait_for()
    root.get_by_role('button',name='Отменить и вернуть груз').click()
    root.get_by_text('Отменено',exact=True).wait_for()
    root.get_by_role('button',name='Контракты',exact=True).click()
    assert root.locator('.stage4-grid .stage4-card').count()==10
    root.get_by_role('button',name='Межмировой фронт',exact=True).click()
    assert root.locator('.stage4-grid .stage4-card').count()==6
    root.get_by_role('button',name='Отправить выбранный флот').first.click()
    root.get_by_text('Флот №2 на фронте',exact=True).wait_for()
    if os.environ.get('STAGE4_SCREENSHOT'):q.screenshot(path=os.environ['STAGE4_SCREENSHOT'])
    assert not errors,errors
    assert q.locator('#atlasStage4').evaluate('(e)=>e.scrollWidth<=e.clientWidth+2')
    browser.close()
print('STAGE4 BROWSER PASS: mobile, ship build, selection, captain, crew, escrow trade, contracts, four-world front')
