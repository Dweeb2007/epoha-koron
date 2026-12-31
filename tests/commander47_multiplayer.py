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
sql((root/"tests/commander47_fixture.sql").read_text())
sql((migrations/"20261231193258_commander47.sql").read_text())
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
# Five separate authenticated accounts; only test DB stores synthetic data.
a,b,c,d,e=[add('QA46 '+x) for x in ('А','Б','В','Г','Д')]
sql("insert into kv.s4_captains(user_id,id,xp,stars,gear) values(%s,'nika',5000,2,array[2,1,0,0,0,0])",(a,))
A=rpc(a,'enter',land=3);B=rpc(b,'enter',code=A['invite'],clan=2);C=rpc(c,'enter',land=3);D=rpc(d,'enter',code=C['invite'],clan=2);E=rpc(e,'enter',land=3)
assert len(A['commanders'])==62 and any(h['id']=='nika' and h['xp']==5000 and h['stars']==2 and h['gear'][0]==2 for h in A['commanders'])
assert len([h for h in B['commanders'] if h['owned']])==4
check('all 62 roster entries and existing captain progression preserved')
U=[a,b,c,d,e];ids=[v['me'] for v in (A,B,C,D,E)]
for i,uid in enumerate(U):
 x=21070+i*4;y=3950+i*2
 assert sql('select kv.land35(%s,%s)',(x,y))[0][0]==3
 sql('update kv.lord35 set x=%s,y=%s,stock=%s,shield=0 where uid=%s',(x,y,[30000]*20,uid))
def find(snapshot,uid):
 pid=ids[U.index(uid)]
 return next(m for m in snapshot['marches'] if m['pid']==pid)
def conserve():
 for pid in ids:
  s=sql('select stock,infirmary,wounded from kv.lord35 where id=%s',(pid,))[0]
  allq=sql('select q from kv.march35 where pid=%s',(pid,))
  assert s[2]==sum(s[1])
  assert [s[0][i]+s[1][i]+sum(v[0][i] for v in allq) for i in range(20)]==[30000]*20
def tick_to(t):
 absolute(max(now(),t));return rpc(a)
# Counter triangle and tier differences (equal leader affinities not assumed).
assert sql("select kv.power46(%s,array[0],%s)>kv.power46(%s,array[0],%s)",(q((2,1000)),q((7,1000)),q((2,1000)),q((12,1000))))[0][0]
assert sql("select kv.power46(%s,array[2],%s)>kv.power46(%s,array[2],%s)",(q((7,1000)),q((12,1000)),q((7,1000)),q((2,1000))))[0][0]
assert sql("select kv.power46(%s,array[1],%s)>kv.power46(%s,array[1],%s)",(q((12,1000)),q((2,1000)),q((12,1000)),q((7,1000))))[0][0]
assert sql("select kv.power46(%s,array[0],%s)>kv.power46(%s,array[0],%s)",(q((4,1000)),q((7,1000)),q((0,1000)),q((7,1000))))[0][0]
check('all three counter relations, and higher tier stronger')
# Defender moves to a field. Send the first attacker, then two reinforcements.
advance(1000)
defq=q((3,11000),(8,8000),(13,7000),(18,3000))
m=find(rpc(c,'move',target=0,x=21078,y=3956,q=defq,heroes=[0,1]),c)
tick_to(m['eta']);m=find(rpc(c),c);assert m['mode']=='idle'
enemy=m['id']
advance(1000)
assert err(d,'field',enemy=enemy,q=defq,heroes=[0])
assert err(a,'field',enemy=999999,q=defq,heroes=[0])
assert err(a,'field',enemy=enemy,mid=m['id'])
assert err(a,'field',enemy=enemy,q=q((3,30001)),heroes=[0])
attack=q((4,24000),(9,18000),(14,12000),(19,4000))
m=find(rpc(a,'field',enemy=enemy,q=attack,heroes=[0,1]),a)
assert m['mode']=='walk' and m['field_enemy']==enemy
x=tick_to(m['eta']);ma=find(x,a);mc=find(x,c);bid=ma['battle46'];assert bid>0 and mc['battle46']==bid and ma['mode']==mc['mode']=='fight'
assert x['battle_version']==46 and next(b for b in x['battles'] if b['id']==bid)['round']==0
# Existing API does not expose exact composition or tier counts of enemy forces.
assert mc['composition'] is None and mc['formation']==[1,1,1,1] and 'q' not in mc
assert err(e,'field',enemy=enemy,q=defq,heroes=[0])
advance(500)
bb=find(rpc(b,'field',enemy=enemy,q=q((4,16000),(9,16000)),heroes=[2,3]),b)
dd=find(rpc(d,'field',enemy=ma['id'],q=q((8,10000),(13,10000)),heroes=[2]),d)
x=tick_to(max(bb['eta'],dd['eta']))
assert {find(x,z)['battle46'] for z in (a,b,c,d)}=={bid}
assert all(find(x,z)['mode']=='fight' for z in (a,b,c,d))
assert all(find(rpc(z),a)['battle46']==bid for z in (a,b,c,d,e))
conserve();check('four real accounts see the same battle and allied reinforcements; third alliance and forged targets rejected')
# Advance round one at a time. Concurrent poll must apply each round once.
r=next(b for b in x['battles'] if b['id']==bid)
while not r['ended']:
 absolute(r['next_at'])
 with ThreadPoolExecutor(max_workers=4) as pool:results=list(pool.map(rpc,(a,b,c,d)))
 r=next(b for b in results[0]['battles'] if b['id']==bid)
 assert all(next(z for z in v['battles'] if z['id']==bid)['round']==r['round'] for v in results)
 conserve()
assert r['round']==8 and r['winner']==ids[0] and r['loss_a']>0 and r['loss_b']>0 and r['left_a']>0
fin=rpc(a);assert find(fin,a)['mode']=='idle' and find(fin,b)['mode']=='idle'
assert find(fin,c)['mode']=='back' and find(fin,d)['mode']=='back'
assert find(fin,a)['battle46']==0 and any('Победа' in z['body'] for z in fin['log'])
old=sql('select wounded from kv.lord35 order by id')
for _ in range(4):rpc(a)
assert sql('select wounded from kv.lord35 order by id')==old
check('eight simultaneous rounds, wounds for both alliances, correct winner and no duplicate results')
# Winners return, defenders arrive, all recover exactly once.
advance(500)
for uid in (a,b):
 m=find(rpc(uid),uid);rpc(uid,'back',mid=m['id'])
x=rpc(a);tick_to(max(m['eta'] for m in x['marches']));conserve()
assert not rpc(a)['marches']
advance(500)
for uid in (a,b,c,d):rpc(uid,'heal')
conserve()
check('return and hospital preserve each of 20 unit types and tiers')
# Second battle, withdrawal before combat round. Empty/one-side battle closes.
advance(1000)
m=find(rpc(c,'move',target=0,x=21078,y=3956,q=q((3,3000)),heroes=[0]),c);tick_to(m['eta'])
advance(1000)
m=find(rpc(a,'field',enemy=m['id'],q=q((3,3000)),heroes=[0]),a)
x=tick_to(m['eta']);m=find(x,a);bid=m['battle46'];assert bid>0
advance(500);rpc(a,'back',mid=m['id'])
x=rpc(c);r=next(b for b in x['battles'] if b['id']==bid)
x=tick_to(r['next_at']);r=next(b for b in x['battles'] if b['id']==bid)
assert r['ended'] and r['winner']==ids[2] and find(x,c)['mode']=='idle'
conserve();check('voluntary withdrawal ends the field battle without duplicate damage')
# Security: direct data and private helpers not callable by authenticated or anon.
assert sql("select has_function_privilege('authenticated','kv.field_round46(int,bigint)','execute'),has_function_privilege('anon','public.world35(jsonb)','execute'),has_table_privilege('authenticated','kv.battle46','select')")[0]==(False,False,False)
# Upgrade before a new actual server march, test helper, resource conservation, gameplay impact.
advance(1000)
sql("update kv.lord35 set gold=100000,grain=100000,timber=100000,stone=100000,metal=100000,level=25 where uid=%s",(a,))
before=rpc(a)
target=next(h for h in before['commanders'] if h['idx']>=4 and not h['owned'])
idx=target['idx']
assert err(b,'move',target=0,x=21083,y=3955,q=q((3,1000)),heroes=[idx])
def train(action,**kw):
 advance(500);return rpc(a,'commander',hero=idx,action=action,**kw)
def hero(s):return next(x for x in s['commanders'] if x['idx']==idx)
r=train('hire');assert hero(r)['owned'] and r['self']['gold']==100000-target['cost']
assert err(a,'commander',hero=idx,action='hire')
r=train('read');assert hero(r)['xp']==1000 and hero(r)['level']>1
r=train('talent',slot=1);assert hero(r)['talents'][0]==1
old=hero(r)['bonus']
r=train('gear',slot=1);assert hero(r)['gear'][0]==1 and hero(r)['bonus'][1]>old[1]
r=train('shard');r=train('shard');r=train('skill',slot=1);assert hero(r)['skills'][0]==2
# Invalid values and closed skill cannot be activated.
advance(500);assert err(a,'commander',hero=idx,action='skill',slot=4)
assert err(a,'commander',hero=99,action='hire')
r=rpc(a);h=hero(r);assert h['bonus']!=[0]*5
advance(500);m=find(rpc(a,'move',x=21082,y=3959,q=q((3,1000)),heroes=[idx,0]),a)
assert m['heroes']==[idx,0] and m['bonuses'][0]>0
assert all(x>=y for x,y in zip(m['bonuses'],h['bonus']))
assert sql('select kv.power47(%s,%s,%s,%s,%s)>kv.power47(%s,%s,%s,array[0,0,0,0,0],%s)',(q((3,1000)),[idx,0],q((7,1000)),m['bonuses'],m['hero_aff47'],q((3,1000)),[idx,0],q((7,1000)),m['hero_aff47']))[0][0]
advance(500);assert err(a,'commander',hero=idx,action='book')
assert err(a,'move',x=21082,y=3959,q=q((3,1000)),heroes=[idx])
assert next(z for z in rpc(b)['marches'] if z['id']==m['id'])['bonuses'] is None
check('hire, training, talents, equipment, skills, two commanders, authoritative frozen bonuses, unavailable commander and privacy')
assert sql("select has_function_privilege('authenticated','kv.commander_action47(int,jsonb)','execute'),has_table_privilege('authenticated','kv.commander47_catalog','select')")[0]==(False,False)
print('ALL COMMANDER AND LAND COMBAT CHECKS PASSED',flush=True)
