"""Browser smoke for atlas UI with a fixture supplied by test server, not live credentials.
Run with a fixture server on port 8768: index.html containing atlas markup and script."""
import os
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),headless=True,args=['--no-sandbox','--disable-gpu'])
    for width,height in [(844,390),(1440,900)]:
        page=browser.new_page(viewport={'width':width,'height':height})
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto('http://127.0.0.1:8768/')
        page.wait_for_function("!document.getElementById('atlasHome').disabled")
        assert 'мир 01' in page.locator('#atlasTitle').inner_text()
        assert 'Ваш город' in page.locator('#atlasInfoKind').inner_text()
        page.locator('#atlasOverview').click()
        page.locator('#atlasPlus').click()
        page.locator('#atlasTools button[aria-haspopup]').click()
        page.locator('#islandChoices button[value=resource]').click()
        assert page.locator('#atlasFilter').input_value()=='resource'
        page.locator('#atlasHome').click()
        assert page.locator('#atlasInfo').is_visible()
        page.locator('#atlasReload').click()
        page.wait_for_function("!document.getElementById('atlasReload').disabled")
        assert page.locator('#atlasInfoTitle').inner_text()=='Тестовый капитан'
        page.locator('#atlasInfoHome').click()
        assert not page.locator('#atlas').is_visible()
        assert page.evaluate('window.portReturned')
        assert not errors,errors
        page.close()
    browser.close()
print('ATLAS BROWSER PASS: mobile landscape and desktop, navigation, zoom, filter, reload, return')
