"""Import city rates, research, and personal contract catalog from the owner's balance archive."""
import json, zipfile, sys
from pathlib import Path
root=Path(__file__).resolve().parents[2]
with zipfile.ZipFile(sys.argv[1]) as z:
    def data(n): return json.loads(z.read('SkyCaravan_GameData/JSON/'+n+'.json'))
    research=data('research'); rewards={x['id']:x for x in data('rewards')}
    # Temporary, explicitly described adaptations for systems not yet simulated in early access.
    adapt={
        'advanced_rudder':('base_speed_bonus',.03),
        'wind_map':('sight_bonus_units',5),
        'weather_station':('base_speed_bonus',.02),
        'encrypted_radio':('sight_bonus_units',5),
        'storm_stabilizer':('base_speed_bonus',.03),
        'signal_rally':('peaceful_route_speed_bonus',.03),
        'formation_control':('attack_bonus',.02),
        'rangefinder':('attack_bonus',.02),
        'rescue_protocol':('emergency_return_time_reduction',.10),
        'tow_efficiency':('tow_speed_bonus',.10),
        'alliance_help':('repair_time_reduction',.05),
    }
    tech={}
    for x in research:
        k,v=adapt.get(x['id'],(x['effect_key'],x['effect_value']))
        tech[x['id']]={'n':x['name_ru'],'branch':x['branch'],'order':x['node_order'],'academy':x['academy_min'],'ch':x['chapter_min'],
                      'pre':x['prerequisite_id'],'c':[x[f'cost_{r}'] for r in ['wood','metal','crystal']],'sec':x['duration_s'],'effect':k,'value':v,
                      'sourceEffect':x['effect_key'],'sourceValue':x['effect_value']}
    contracts={}
    for x in data('contracts'):
        if x['kind']!='personal':continue
        r=rewards[x['reward_id']]
        contracts[x['id']]={'n':x['name_ru'],'item':x['item_id'],'qty':x['qty'],'tier':x['tier'],'hall':x['required_hall_level'],'ch':x['chapter_min'],'ttl':x['ttl_s'],'reward':[r['wood'],r['metal'],r['crystal']],'xp':r['xp']}
    # The current build costs correspond to original port rules, not overwritten.
    dump=lambda x:json.dumps(x,ensure_ascii=False,separators=(',',':'))
    p=root/'docs/js/gd.js'; s=p.read_text()
    for key,obj in [('TECH',tech),('CONTRACT',contracts)]:
        import re
        s=re.sub(r'^    '+key+r': .*?\n','',s,flags=re.M)
        s=s.replace('    OVERFLOW_TO_MAIL:',f'    {key}: {dump(obj)},\n    OVERFLOW_TO_MAIL:')
    p.write_text(s)
