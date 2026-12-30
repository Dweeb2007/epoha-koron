"""Generate private M2b seed from the original GameData and WorldMap archives.
Usage: python server/tools/seed-expeditions.py <WorldMap/Data> <GameData/JSON>
"""
import sys,json
from pathlib import Path
w,b=map(Path,sys.argv[1:3])
def data(root,n):return json.loads((root/(n+'.json')).read_text())
def q(v):
 if v is None:return 'null'
 if isinstance(v,bool):return str(v).lower()
 if isinstance(v,(int,float)):return str(v)
 if isinstance(v,(dict,list)):return q(json.dumps(v,ensure_ascii=False,separators=(',',':')))+'::jsonb'
 return "'"+str(v).replace("'","''")+"'"
def v(rows):return ',\n'.join('('+','.join(map(q,row))+')' for row in rows)
print('-- Exact values from balance 1.0.0-beta.1 and map proposed_world_v1.\nbegin;')
edges=[x for x in data(w,'edges') if x['map_id']=='home_01']
print('update kv.map_edges e set length_units=a.len,wind=a.wind,condition_id=a.cond,corridor=a.corridor from (values\n'+v([(x['id'],x['length'],x['wind_factor'],x['condition_id'],x['alliance_corridor_eligible']) for x in edges])+'\n) a(id,len,wind,cond,corridor) where e.id=a.id;')
ships=[x for x in data(b,'ship_levels') if x['ship_class_id']=='frigate']
print('insert into kv.map_ship_stats(tier,hp,attack,armor,speed,cargo,shot_ms) values\n'+v([(x['tier'],x['hp'],x['attack'],x['armor'],x['speed'],x['cargo'],x['shot_interval_ms']) for x in ships])+'\non conflict do nothing;')
res={x['id']:x for x in data(b,'resource_nodes')};en={x['id']:x for x in data(b,'enemies')};rw={x['id']:x for x in data(b,'rewards')};ph=data(b,'boss_phases')
rows=[]
for x in data(w,'resource_spawns'):
 if not x['node_id'].startswith('home_01:'):continue
 z=res[x['config_id']]
 rows.append((x['node_id'],'resource',dict(resource=z['resource_id'],tier=z['tier'],capacity=z['capacity'],batch=z['batch_units'],tick=z['tick_s'],respawn=z['respawn_s'])))
for f in ('pirate_spawns','boss_spawns'):
 for x in data(w,f):
  if not x['node_id'].startswith('home_01:'):continue
  z=en[x['enemy_id']]; r=rw[x['reward_id']]
  cfg=dict(name=z['name_ru'],hp=z['hp'],attack=z['attack'],armor=z['armor'],shot=z['shot_interval_ms'],chapter=z['chapter_min'],respawn=z['respawn_s'],reward={k:r[k] for k in ('wood','metal','crystal','xp')},phases=[dict(hp=p['enter_hp_fraction'],attack=p['attack_power'],cooldown=p['attack_cooldown_s']) for p in ph if p['enemy_id']==z['id']])
  rows.append((x['node_id'],'boss' if f=='boss_spawns' else 'pirate',cfg))
for x in data(w,'claim_sites'):rows.append((x['node_id'],'claim',dict(site=x['site_type'],radius=x['influence_radius'],chapter=x['chapter_min'])))
beacons=[x for x in data(w,'beacons') if x['map_id']=='home_01']
for x in beacons:
 for node in x['candidate_node_ids']:rows.append((node,'beacon',dict(id=x['id'],radius=x['control_radius'],chapter=x['chapter_min'])))
print('insert into kv.map_targets(node_id,kind,config) values\n'+v(rows)+'\non conflict do nothing;')
print('insert into kv.map_beacon_catalog(id,initial_node,candidates,chapter,duration_s,vote_s,tow_s) select id,node,array(select jsonb_array_elements_text(c)),ch,d,v,t from (values\n'+v([(x['id'],x['initial_active_node_id'],x['candidate_node_ids'],x['chapter_min'],x['control_duration_s'],x['vote_s'],x['tow_window_s']) for x in beacons])+'\n) x(id,node,c,ch,d,v,t) on conflict do nothing;')
print('insert into kv.map_beacons(world_id,id,active_node) select w.id,c.id,c.initial_node from kv.map_worlds w cross join kv.map_beacon_catalog c on conflict do nothing;\ncommit;')
