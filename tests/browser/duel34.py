# Replay two server snapshots per isolated player. No remote connections.
from playwright.sync_api import sync_playwright
import json, os
errors=[]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM','/tmp/chromium'),args=['--no-sandbox'])
 pages=[]
 for k in 'BC':
  l,r=[json.load(open('/tmp/'+phase+k+'.json')) for phase in ['before','after']]
  s=dict(ok=True,name='Мир',world='world_01',home=l['fleet']['home'],half=4800,regions=[],edges=[],cities=[],nodes=[dict(id=p['port'],kind='city_slot',name=p['nick'],x=i*240,z=0,r=36,chapter=1) for i,p in enumerate(l['social']['players'])]+[dict(id=l['fleet']['node'],kind='beacon_stop',name='Маяк',r=36,chapter=1,**l['fleet']['position'])])
  a=b.new_page(viewport=dict(width=720,height=360),is_mobile=True,has_touch=True)
  pages.append(a)
  a.set_default_timeout(3500)
  a.on('pageerror',lambda e:errors.append(str(e)))
  a.route('**/*',lambda route:route.continue_() if route.request.url.startswith('http://localhost:8782/') else route.abort())
  a.goto('http://localhost:8782/?server=1')
  a.evaluate("""([s,l,r,k])=>{
    document.querySelectorAll('body>div,body>section,body>main').forEach(x=>{if(!x.contains(document.querySelector('#atlas')))x.hidden=true});
    window.sent=[];window.hit=false;
    KVAtlas.open(async req=>{
      if(req.op==='map')return s;
      if(req.op==='map_action'){
        sent.push(req);window.hit=true;
        if(sent.length===1)throw Error('lost acknowledgement');
        return {ok:true,repeat:true,code:'PVP_SALVO',live:r}
      }
      return {ok:true,live:window.hit?r:l}
    },()=>{},null,k)}""",[s,l,r,k])
  a.locator('#dock34 [data-icon=battle]').click()
  a.locator('#orders34 [data-icon=battle]').click()
  a.wait_for_function("document.querySelector('#wing8 b').textContent.includes('600 / 600')")
 a,d=pages
 d.context.set_offline(True)
 a.locator('#wing8 [data-fire]').click()
 assert a.evaluate('sent[0].action')=='attack_player'
 d.evaluate("window.hit=true")
 d.context.set_offline(False)
 for page in pages:
  page.wait_for_function("document.querySelector('#wing8 b').textContent.includes('455 / 600')",timeout=6000)
  print(page.locator('#wing8 b').inner_text())
 a.locator('#wing8 [data-x]').click()
 a.locator('#atlasRetry').click()
 a.locator('#atlasRetry').wait_for(state='hidden')
 ids=a.evaluate('sent')
 assert len(ids)==2 and ids[0]==ids[1] and not errors,errors[:2]
 print('OK: offline recovery, lost acknowledgement, same command ID')
