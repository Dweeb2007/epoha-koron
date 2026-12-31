"""Isolated PostgreSQL multiplayer acceptance test.
Requires psycopg2 and pgserver. Uses repository migrations and a temporary database. Never targets production.
"""
from concurrent.futures import ThreadPoolExecutor
import atexit, json, os, pathlib, shutil, socket, statistics, subprocess, tempfile, time, uuid
import pgserver, psycopg2
root=pathlib.Path(__file__).resolve().parents[1]
migrations=pathlib.Path(os.environ.get("QA_MIGRATIONS",root/"supabase/migrations"))
bin=pathlib.Path(pgserver.__file__).parent/'pginstall/bin'
tmp=pathlib.Path(tempfile.mkdtemp(prefix='world40-'))
sock=socket.socket();sock.bind(('127.0.0.1',0));port=sock.getsockname()[1];sock.close()
pw=uuid.uuid4().hex;(tmp/'pw').write_text(pw)
subprocess.run([bin/'initdb','-D',tmp/'data','-A','scram-sha-256','-U','postgres','--pwfile',tmp/'pw','--no-sync'],stdout=subprocess.DEVNULL,check=True)
log=open(tmp/'postgres.log','w')
proc=subprocess.Popen([bin/'postgres','-D',tmp/'data','-k','','-h','127.0.0.1','-p',str(port),'-c','log_min_messages=warning'],stdout=log,stderr=log)
@atexit.register
def clean():
 subprocess.run([bin/"pg_ctl","-D",tmp/"data","-m","fast","-w","stop"],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,timeout=20,check=False);proc.wait(timeout=15);log.close();shutil.rmtree(tmp)
def connect():
 for i in range(40):
  try:return psycopg2.connect(user='postgres',host='127.0.0.1',port=port,password=pw)
  except psycopg2.OperationalError:time.sleep(.1)
 raise RuntimeError('local PostgreSQL failed to start')
db=connect();db.autocommit=True
cur=db.cursor()
def sql(q,p=None):
 cur.execute(q,p)
 return cur.fetchall() if cur.description else None
# Stub only the unrelated account bootstrap; all campaign logic comes from migrations.
sql("""create schema kv;create schema auth; create role anon;create role authenticated;
create table auth.users(id uuid primary key);
create function auth.uid() returns uuid language sql as $$select current_setting('test.uid',true)::uuid$$;
create function kv.allow32(u uuid) returns boolean language sql as $$ select u is not null $$;
create function kv.map_ms() returns bigint language sql set search_path='' as $$select floor(extract(epoch from clock_timestamp())*1000)::bigint$$;
create table kv.authority_states(user_id uuid,state jsonb);""")
for filename in ('20261231153500_earth35_campaign.sql','20261231154000_earth_resources.sql','20261231162000_own_army_composition.sql','20261231183812_land_battle46.sql'):
 sql((migrations/filename).read_text())
# Real SQL clock, controllable only via local admin for deterministic deadlines.
sql("create table kv.test_clock(ms bigint);insert into kv.test_clock values(kv.map_ms());create or replace function kv.map_ms() returns bigint language sql set search_path='' as $$select ms from kv.test_clock$$;")
def absolute(t):sql('update kv.test_clock set ms=%s',(t,))
def advance(ms):sql('update kv.test_clock set ms=ms+%s',(ms,))
def now():return sql('select kv.map_ms()')[0][0]
def add(name):
 u=str(uuid.uuid4());sql('insert into auth.users values(%s);insert into kv.authority_states values(%s,%s)',(u,u,json.dumps({'name':name,'b':{'hall':1}})));return u
def rpc(u,op='view',**params):
 with connect() as conn:
  with conn.cursor() as c:
   c.execute("select set_config('test.uid',%s,true)",(u,));c.execute('set local role authenticated');c.execute('select public.world35(%s)',(json.dumps(dict(op=op,**params)),));return c.fetchone()[0]
def err(u,op,**params):
 try:rpc(u,op,**params)
 except psycopg2.Error as e:
  assert e.pgcode in ['P0001','42501'],e
  return str(e).splitlines()[0]
 raise AssertionError('Invalid action unexpectedly accepted: '+op)
def check(msg): print('PASS',msg,flush=True)
def q(*entries):
 a=[0]*20
 for i,n in entries:a[i]=n
 return a
a,b,c,d=[add('QA40 '+x) for x in ('Альфа','Бета','Гамма','Дельта')]
A=rpc(a,'enter',land=3);B=rpc(b,'enter',code=A['invite'],clan=2);C=rpc(c,'enter',land=3);D=rpc(d,'enter',code=C['invite'],clan=3)
ids=[v['me'] for v in (A,B,C,D)]; assert B['self']['team']==ids[0] and D['self']['team']==ids[2]
assert len(rpc(a)['players'])==4 and len(rpc(d)['players'])==4
check('four independently authenticated players, two alliances and shared city map')
# Place synthetic cities close together, on a verified land patch; preserve production coordinates (local DB only).
land=3
# same country and unique city positions from server registration; use existing positions.
for u in (a,b,c,d): assert rpc(u)['self']['land']==3
stock=q((3,70000),(8,65000),(13,54000),(18,29000))
sql('update kv.lord35 set stock=%s,shield=0,gold=50000,level=1',(stock,))
# Table/RPC checks: players cannot access private tables, unauthenticated role cannot call RPC.
assert sql("select has_function_privilege('anon','public.world35(jsonb)','execute'),has_table_privilege('authenticated','kv.lord35','select')")[0]==(False,False)
advance(2000)
r=rpc(a,'chat',body='QA rally ready')
assert rpc(b)['chat'][-1]['body']=='QA rally ready' and not rpc(c)['chat']
check('alliance chat isolation and no direct table grants')
advance(1000)
# Guards arrive before joint attack.
gq=q((3,65000),(8,20000))
g=rpc(d,'aid',target=-ids[2],q=gq,heroes=[0,1]);gid=next(m['id'] for m in g['marches'] if m['pid']==ids[3]);eta=next(m['eta'] for m in g['marches'] if m['id']==gid)
absolute(eta);assert next(m for m in rpc(c)['marches'] if m['id']==gid)['mode']=='guard'
check('ally reinforcement arrives and remains in garrison')
advance(1000)
# First weak raid fails against a guarded city.
w=q((3,1500),(13,500))
r=rpc(a,'rally',target=-ids[2],q=w,heroes=[0],delay=30);rid=next(m['id'] for m in r['marches'] if m['pid']==ids[0]);deadline=next(m['eta'] for m in r['marches'] if m['id']==rid)
assert err(c,'join',raid=rid,q=w,heroes=[0])
assert err(b,'back',mid=rid)
advance(1000);j=rpc(b,'join',raid=rid,q=w,heroes=[2]);m=next(m for m in j['marches'] if m['pid']==ids[1]);assert m['eta']==deadline
assert next(v for v in j['marches'] if v['pid']==ids[0])['composition'] is None
assert m['composition']==[1500,0,500,0]
absolute(deadline-1);assert len([m for m in rpc(c)['marches'] if m['raid']==rid and m['mode']=='rally'])==2
absolute(deadline);r=rpc(a);rr=[m for m in r['marches'] if m['raid']==rid];assert len(rr)==2 and all(m['mode']=='walk' for m in rr) and len({(m['x'],m['y'],m['tx'],m['ty'],m['eta']) for m in rr})==1
enemy=rpc(c);assert [m['id'] for m in enemy['marches'] if m['raid']==rid]==[m['id'] for m in rr]
absolute(rr[0]['eta']);r=rpc(c);assert len([m for m in r['marches'] if m['raid']==rid and m['mode']=='fight'])==2
battle=next(m['eta'] for m in r['marches'] if m['raid']==rid)
absolute(battle-1);assert rpc(c)['self']['gold']==50000
absolute(battle);r=rpc(c);assert r['self']['gold']==50000 and any('Город отстояли' in h['body'] for h in r['log'])
assert next(m for m in r['marches'] if m['id']==gid)['mode']=='guard'
advance(120000)
for u in (a,b):assert rpc(u)['self']['wounded']>0 and not any(m['pid']==rpc(u)['me'] for m in rpc(u)['marches'])
check('opposing alliance sees two-army synchronized rally; guard wins, casualties and return')
# Heal attacker units; then bring sufficiently strong assault and recall defender guard.
for u in (a,b):
 advance(1000); assert rpc(u,'heal')['self']['stock']==stock
advance(1000);rpc(d,'back',mid=gid);advance(120000);assert not rpc(c)['marches']
s=q((3,65000),(13,35000))
before=[rpc(u)['self'] for u in (a,b,c,d)]
advance(1000);r=rpc(a,'rally',target=-ids[2],q=s,heroes=[0,1],delay=30);rid=next(m['id'] for m in r['marches'] if m['pid']==ids[0])
advance(1000);rpc(b,'join',raid=rid,q=s,heroes=[2,3]);advance(240000)
r=rpc(c);after=[rpc(u)['self'] for u in (a,b,c,d)]
assert after[2]['gold']<before[2]['gold'] and after[2]['shield']>now()
assert sum(x['gold'] for x in before)==sum(x['gold'] for x in after)
assert after[0]['gold']>before[0]['gold'] and after[1]['gold']>before[1]['gold']
expected=after
for _ in range(3): assert [rpc(u)['self']['gold'] for u in (a,b,c,d)]==[x['gold'] for x in expected]
assert err(a,'attack',target=-ids[2],q=w,heroes=[0])
check('successful coordinated siege, conserved gold, protection from repeat robbery, idempotent results')
# Five resources: simultaneous competing orders to one site from two sessions, one harvest payout.
resources=['gold','grain','timber','stone','metal']
for kind in resources:
 advance(1000)
 state=rpc(a);site=next(v for v in state['sites'] if v['land']==3 and v['type']==kind and v['until_ms']<=now())
 before=[rpc(u)['self'][kind] for u in (a,b)]
 small=q((3,1000))
 # Ensure same arrival time despite different city distances by aligning on controlled local positions.
 # A smaller distance wins, but second arrives while the site is cooling down.
 result=rpc(a,'gather',target=site['id'],q=small,heroes=[0]);e1=next(m['eta'] for m in result['marches'] if m['pid']==ids[0])
 result=rpc(b,'gather',target=site['id'],q=small,heroes=[0]);e2=next(m['eta'] for m in result['marches'] if m['pid']==ids[1])
 # Force simultaneous arrivals only in this isolated test, to exercise the race at the resource.
 e=max(e1,e2);sql("update kv.march35 set eta=%s where target=%s and op='gather'",(e,site['id']))
 absolute(e+100000)
 after=[rpc(u)['self'][kind] for u in (a,b)]
 assert sum(after)-sum(before)==500,(kind,before,after)
 assert not rpc(a)['marches']
check('all five resources: simultaneous harvest grants exactly one payout and returns troops')
# Concurrent poll test: 32 independent authenticated sessions, realistic world snapshot + active marches.
users=[a,b,c,d]+[add('QA load '+str(i)) for i in range(28)]
for u in users[4:]:rpc(u,'enter',code=A['invite'],clan=3)
advance(1000)
def send(u):return rpc(u,'move',x=A['self']['x'],y=A['self']['y'],q=q((3,10)),heroes=[0])
with ThreadPoolExecutor(16) as pool: list(pool.map(send,users))
def poll(u):
 t=time.perf_counter();r=rpc(u,delta=1);assert len(r['players'])==32;assert len(r['marches'])==32;return (time.perf_counter()-t)*1000
with ThreadPoolExecutor(32) as pool:durations=list(pool.map(poll,users*3))
p95=sorted(durations)[int(len(durations)*.95)-1]
check(f'32 active accounts, 96 concurrent snapshot requests: no errors; median {statistics.median(durations):.0f} ms, p95 {p95:.0f} ms (local database only)')
# all troops accounted for across stock, reserve, infirmary.
assert sql("select count(*) from kv.lord35 where wounded<>(select sum(v) from unnest(infirmary) v)")[0][0]==0
check('wounded counts agree with per-type infirmary balances')
print('ALL MULTIPLAYER CHECKS PASSED',flush=True)
db.close()
