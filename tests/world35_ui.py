"""Run with Python Playwright (Chromium installed).
Exercises live panel revalidation and multi-army packing with deterministic snapshots.
The renderer adapter measures the locations of the real map's draw requests.
No network, real account or saved game is accessed.
"""
import os, pathlib, sys
from playwright.sync_api import sync_playwright
root=pathlib.Path(__file__).resolve().parents[1]
docs=pathlib.Path(os.environ.get('QA_DOCS',root/'docs'))
earth=pathlib.Path(os.environ.get('QA_EARTH',docs/'js/earth35.js'))
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.environ.get('QA_CHROMIUM') or None,args=['--no-sandbox'])
 page=browser.new_page(viewport={'width':851,'height':611},has_touch=True,is_mobile=True,service_workers='block')
 page.route('**/*',lambda route:route.abort())
 errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 # Standalone HTML, actual production campaign UI and map.
 page.set_content('<html><head><meta name="viewport" content="width=device-width,initial-scale=1"></head><body></body></html>')
 page.add_script_tag(path=str(earth))
 page.add_script_tag(path=str(docs/'js/world35-map.js'))
 page.add_script_tag(path=str(docs/'js/world35.js'))
 page.evaluate("""()=>{
   window.drawn=[];
   window.World3D37=()=>new Proxy({
     ready:true,waterMotion:false,start:()=>true,clearArmies:()=>{window.drawn=[]},
     army:(x,y,size,cls,team,rot,o,mode)=>{window.drawn.push({x,y,size,id:o.id,mode});return true}
   },{get:(o,k)=>k in o?o[k]:(()=>{})});
   const now=Date.now(),x=21100,y=4000;
   const players=Array.from({length:4},(_,i)=>({id:i+1,nick:'QA '+(i+1),level:5,land:3,team:i>=3?4:1,clan:i+1,x:x+i*5,y,seen:now,shield:0}));
   const marches=[{id:101,pid:1,team:1,target:-4,raid:101,mode:'rally',x,y,tx:x+14,ty:y,started:now,eta:now+30000,kind:0,count:10000,heroes:[0],composition:null}];
   window.snap={now,season:1,me:2,self:{...players[1],gold:50000,grain:50000,timber:50000,stone:50000,metal:50000,stock:Array(20).fill(5000),wounded:0},sites:[],players,marches,chat:[],log:[]};
   window.rpc=async()=>structuredClone({...window.snap,now:Date.now()});
 }""")
 page.evaluate("()=>World35.open(window.rpc)")
 page.locator('#earth35 [data-do=team]').click()
 page.locator('#earth35 [data-do="army:101"]').click()
 assert page.locator('#earth35 [data-do=join]').is_visible()
 assert 'Сбор' in page.locator('#earth35 .hd').inner_text()
 # Another player's rally goes out while we are still reading it.
 page.evaluate("""()=>{const m=snap.marches[0];m.mode='walk';m.started=Date.now()-10;m.eta=Date.now()+120000;snap.marches.push({...m,id:102,pid:3});}""")
 page.wait_for_function("document.querySelector('#earth35 .hd').textContent.includes('В пути')",timeout=12000)
 assert page.locator('#earth35 [data-do=join]').count()==0
 print('PASS stale join button disappears when the rally departs',flush=True)
 page.evaluate("""()=>{for(const m of snap.marches){m.mode='fight';m.count=9000;m.started=Date.now();m.eta=Date.now()+8000;m.x=m.tx;m.y=m.ty;}}""")
 page.wait_for_function("document.querySelector('#earth35 .hd').textContent.includes('Бой')",timeout=12000)
 assert '9' in page.locator('#earth35 .inner').inner_text()
 page.locator('#earth35 [data-do=seeArmy]').click()
 page.wait_for_function('drawn.length>=2 && drawn.every(m=>m.size>=130)',timeout=12000)
 positions=page.evaluate('drawn')
 assert len({m['id'] for m in positions})==2
 import math
 a,b=positions[:2];dist=math.hypot(a['x']-b['x'],(a['y']-b['y'])*1.45)
 assert dist>=max(33,a['size']*.76)-.1,(dist,positions)
 print('PASS joint 3D formations spaced by actual model size',flush=True)
 # Actual owner panel: retreat and arrival must not leave unclickable commands.
 page.evaluate("""()=>{snap.marches.push({...snap.marches[0],id:103,pid:2,raid:0,composition:[9000,0,0,0]});}""")
 page.wait_for_timeout(3400)
 page.locator('#earth35 [data-do=armies]').click()
 page.locator('#earth35 .sheet [data-do="army:103"]').click()
 assert page.locator('#earth35 [data-do=back]').is_visible()
 page.evaluate("""()=>{const m=snap.marches.find(m=>m.id===103);m.mode='back';m.target=0;m.eta=Date.now()+30000;}""")
 page.wait_for_function("document.querySelector('#earth35 .hd').textContent.includes('Возврат')",timeout=12000)
 assert page.locator('#earth35 [data-do=back]').count()==0
 page.evaluate("""()=>{snap.marches=snap.marches.filter(m=>m.id!==103)}""")
 page.wait_for_function("document.querySelector('#earth35 .hd').textContent.includes('Походы · 0')",timeout=12000)
 assert not errors,errors
 print('PASS returned armies disappear from live orders; no browser exceptions',flush=True)
 browser.close()
