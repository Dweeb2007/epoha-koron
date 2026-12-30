"""Extract the player's original balance into versioned Stage 5 catalogue."""
from pathlib import Path
import json,sys,zipfile
root=Path(__file__).resolve().parents[2]
with zipfile.ZipFile(sys.argv[1]) as z:
 def load(name):
  return json.loads(z.read(next(n for n in z.namelist() if n.endswith('/JSON/'+name+'.json'))))
 rw={x['id']:x for x in load('rewards')}
 def row(x,keys):return {k:x.get(k) for k in keys}
 def prize(x):return {k:rw[x['reward_id']][k] for k in ('wood','metal','crystal','xp')} if x.get('reward_id') else None
 catalog=[]
 for x in load('repeatable_tasks'):
  catalog.append(dict(row(x,['id','kind','name_ru','metric','target_id','target_count','band','hall_min','chapter_min']),previous_id=None,duration_s=None,reward=prize(x)))
 for x in load('achievements'):
  catalog.append(dict(row(x,['id','name_ru','metric','target_count','chapter_min','previous_id']),kind='achievement',target_id='any',band=x['tier'],hall_min=1,duration_s=None,reward=prize(x)))
 for x in load('events'):
  catalog.append(dict(row(x,['id','name_ru','kind','metric','chapter_min','duration_s']),target_id='any',target_count=x['target'],band=int(x['id'][-2:]),hall_min=1,previous_id=None,reward=prize(x)))
 skills=[row(x,['id','captain_id','name_ru','slot','effect_key','effect_value','duration_s','cooldown_s','range_units','context','unlock_captain_level','max_uses_per_run']) for x in load('captain_skills')]
 data={'catalog':catalog,'skills':skills,'login':[{**row(x,['id','day_index','chapter_min']),'reward':prize(x)} for x in load('login_rewards')]}
 (root/'server/data/stage5.json').write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n')
 (root/'docs/js/stage5-data.js').write_text('/* Original Sky Caravan balance catalogue, server owns progress and prizes. */\nwindow.KVStage5Data='+json.dumps(data,ensure_ascii=False,separators=(',',':'))+';\n')
