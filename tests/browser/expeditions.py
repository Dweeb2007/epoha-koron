"""Two test accounts against actual local protected SQL. Start expedition-shim.mjs first."""
import json, os, urllib.request
from playwright.sync_api import sync_playwright
base='http://127.0.0.1:8771'
def warp(u):
    req=urllib.request.Request(base+'/test/advance',data=json.dumps({'u':u}).encode(),headers={'Content-Type':'application/json'})
    assert json.load(urllib.request.urlopen(req))['ok']
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),headless=True,args=['--no-sandbox','--disable-gpu'])
    errors=[]
    def page(u,viewport):
        q=browser.new_page(viewport=viewport);q.on('pageerror',lambda e:errors.append(str(e)));q.goto(base+'/?u='+str(u));q.wait_for_function("!document.getElementById('atlasFleetBar').hidden");return q
    a=page(1,{'width':844,'height':390})
    a.get_by_role('button',name='Ближайший ресурс').click()
    a.get_by_role('button',name='Лететь сюда',exact=True).click()
    a.wait_for_function("document.getElementById('atlasFleetReadout').textContent.includes('В рейсе')")
    if os.environ.get('ATLAS_SCREENSHOT'):a.screenshot(path=os.environ['ATLAS_SCREENSHOT'])
    warp(1);a.get_by_role('button',name='Собирать',exact=True).wait_for(timeout=10000)
    a.get_by_role('button',name='Собирать',exact=True).click()
    a.wait_for_function("document.getElementById('atlasFleetReadout').textContent.includes('Добыча')")
    warp(1);a.wait_for_function("document.getElementById('atlasFleetReadout').textContent.includes('На стоянке')&& !document.getElementById('atlasFleetReadout').textContent.includes('груз 0/')")
    a.locator('#atlasReturn').click();a.wait_for_function("document.getElementById('atlasFleetReadout').textContent.includes('В рейсе')")
    warp(1);a.wait_for_function("document.getElementById('atlasFleetReadout').textContent.includes('На стоянке')&&document.getElementById('atlasFleetReadout').textContent.includes('груз 0/')")
    a.locator('#atlasAllianceBtn').click();a.get_by_placeholder('Тег SKY').fill('SKY');a.get_by_placeholder('Название').fill('Тестовая эскадра');a.get_by_role('button',name='Создать',exact=True).click()
    a.wait_for_function("document.getElementById('atlasAllianceContent').textContent.includes('[SKY]')")
    b=page(2,{'width':1440,'height':900});b.locator('#atlasAllianceBtn').click();b.get_by_placeholder('Тег',exact=True).fill('SKY');b.locator('#atlasAllianceContent').get_by_role('button',name='Вступить',exact=True).first.click()
    b.wait_for_function("document.getElementById('atlasAllianceContent').textContent.includes('2/30')")
    a.wait_for_function("document.getElementById('atlasAllianceContent').textContent.includes('2/30')")
    assert not errors,errors
    if os.environ.get('ATLAS_ALLIANCE_SCREENSHOT'):a.screenshot(path=os.environ['ATLAS_ALLIANCE_SCREENSHOT'])
    browser.close()
print('EXPEDITION BROWSER PASS: mobile landscape, two accounts, departure, harvest, return, same alliance')
