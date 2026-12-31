# Local simulation of a serialized 95ms world, replaying a synthetic SQL response.
from playwright.sync_api import sync_playwright
from time import monotonic,sleep
import json,os,threading
from http.server import ThreadingHTTPServer,BaseHTTPRequestHandler
lock=threading.Lock()
times=[]
clients=set()
live=json.load(open('/tmp/beforeB.json'))
live['social']['players'] += [dict(live['social']['players'][0],nick='Bot'+str(i),port='test'+str(i),rel=None) for i in range(9)]
data=json.dumps(dict(ok=True,live=live)).encode()
class Handler(BaseHTTPRequestHandler):
 def log_message(self,*args):pass
 def do_GET(self):
  t=monotonic()
  with lock:
   clients.add(self.path)
   sleep(.095)
  self.send_response(200)
  self.send_header('Access-Control-Allow-Origin','http://localhost:8782')
  self.send_header('Cache-Control','no-store')
  self.end_headers()
  try:self.wfile.write(data)
  except BrokenPipeError:return
  times.append(monotonic()-t)
srv=ThreadingHTTPServer(('127.0.0.1',8783),Handler)
threading.Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM','/tmp/chromium'),args=['--no-sandbox'])
 pages=[];errors=[]
 for i in range(12):
  a=b.new_page(viewport=dict(width=640,height=360))
  pages.append(a)
  a.on('pageerror',lambda e:errors.append(str(e)))
  a.route('**/*',lambda r:r.continue_() if r.request.url.startswith('http://localhost:878') else r.abort())
  a.goto('http://localhost:8782/?server=1')
 for i,a in enumerate(pages):
  a.evaluate("""([id,home])=>{
   window.ticks=0;
   KVAtlas.open(async q=>{
    if(q.op==='map')return {ok:true,home,world:'world_01',name:'Test',half:4800,regions:[],edges:[],cities:[],nodes:[{id:home,x:0,z:0,r:32,name:'Test',kind:'city_slot'}]};
    const j=await (await fetch('http://localhost:8783/'+id)).json();ticks++;return j;
   },()=>{},null,String(id))
  }""",[i,live['fleet']['home']])
 pages[0].wait_for_timeout(12000)
 n=[a.evaluate('ticks') for a in pages]
 print(n,len(clients),len(times),round(sorted(times)[int(len(times)*.95)]*1000),errors[:2])
 assert min(n)>=3 and len(clients)==12 and not errors
 b.close()
srv.shutdown()
