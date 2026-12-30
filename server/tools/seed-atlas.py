"""Build the M2 home atlas seed from the user's SkyCaravan_WorldMap/Data.
Static public geography only; all writes remain server-side. No fixture players.
Usage: python server/tools/seed-atlas.py /path/to/Data > server/sql/karavan_6_map_seed.sql
"""
import sys,json
from pathlib import Path
root=Path(sys.argv[1])
def read(name):return json.loads((root/(name+'.json')).read_text())
def q(v):
 if isinstance(v,bool):return str(v).lower()
 if isinstance(v,int):return str(v)
 if isinstance(v,(dict,list)):return q(json.dumps(v,ensure_ascii=False,separators=(',',':')))+'::jsonb'
 return "'"+str(v).replace("'","''")+"'"
def insert(table,columns,rows):
 print('insert into kv.'+table+'('+','.join(columns)+') values\n'+',\n'.join('('+','.join(map(q,row))+')' for row in rows)+'\non conflict do nothing;')
home=lambda a:[x for x in read(a) if x['map_id']=='home_01']
print('-- SkyCaravan_WorldMap/Data: proposed_world_v1 · home_01. No user data.\nbegin;')
insert('map_worlds',['id','world_slot'],[(x['id'],x['world_slot']) for x in read('world_instances') if x['template_map_id']=='home_01'])
insert('map_regions',['id','chapter','data'],[(x['id'],x['chapter_min'],dict(id=x['id'],name=x['name_ru'],polygon=x['polygon_xz'],color=x['color'],school=x['school_id'],kind=x['zone_type'])) for x in home('regions')])
nodes=home('nodes')
insert('map_nodes',['id','region_id','chapter','x','z','kind','data'],[(x['id'],x['region_id'],x['chapter_min'],x['x'],x['z'],x['kind'],dict(id=x['id'],region=x['region_id'],name=x['name_ru'],kind=x['kind'],x=x['x'],z=x['z'],r=x['radius'],sprite=x['preview_sprite_id'].split('/')[-1] if x['preview_sprite_id'] else 'island_grass')) for x in nodes])
insert('map_edges',['id','a','b','chapter','condition','known','kind'],[(x['id'],x['from_node'],x['to_node'],x['chapter_min'],x['condition'],x['known_at_start'],x['kind']) for x in home('edges')])
sch={'blue_shipyards':'blue','wind_gardens':'green','scarlet_shore':'red','amber_islands':'amber'}
# 720 slots per world, deterministic initial ordering and equal school selection.
print('insert into kv.map_city_slots(world_id,slot_id,node_id,school,ordinal) select w.id,s.id,s.node_id,s.school,s.ordinal from kv.map_worlds w cross join (values\n'+',\n'.join('('+','.join(map(q,(x['id'],x['node_id'],sch[x['preferred_school_id']],x['slot_index'])))+')' for x in read('city_slots'))+'\n) s(id,node_id,school,ordinal) on conflict do nothing;\ncommit;')
