"""Original Sky Caravan research expansion. Preserves all forty legacy IDs and rank-one effects."""
from pathlib import Path
import json,re,collections
root=Path(__file__).resolve().parents[2]
orig=json.loads((root/'server/data/research_v1.json').read_text())
# Effect key: player-visible label and maximum additive modifier.
effects={
 'wood_production_bonus':('Производство древесины',1.5),'metal_production_bonus':('Производство металла',1.5),'crystal_production_bonus':('Производство кристаллов',1.2),
 'food_production_bonus':('Производство провизии',1.0),'aether_production_bonus':('Производство эфирных ячеек',1.0),'capacity_bonus':('Вместимость склада',.8),
 'build_time_reduction':('Время строительства',.55),'build_cost_wood_reduction':('Древесина для строительства',.35),'build_cost_metal_reduction':('Металл для строительства',.35),
 'research_time_reduction':('Время личных исследований',.40),'research_cost_wood_reduction':('Древесина для исследований',.30),'research_cost_metal_reduction':('Металл для исследований',.30),
 'ship_upgrade_time_reduction':('Время улучшения корабля',.50),'ship_upgrade_cost_wood_reduction':('Древесина для улучшения корабля',.30),
 'ship_upgrade_cost_metal_reduction':('Металл для улучшения корабля',.30),'base_speed_bonus':('Скорость флота',.65),'peaceful_route_speed_bonus':('Скорость обычного рейса',.45),
 'hp_bonus':('Максимальная прочность экспедиции',.75),'attack_bonus':('Урон экспедиции',.65),'armor_bonus':('Броня экспедиции',.65),'cargo_bonus':('Трюм экспедиции',.85),
 'pirate_attack_bonus':('Урон против пиратов',.6),'boss_attack_bonus':('Урон против боссов',.6),'pvp_attack_bonus':('Урон в PvP',.5),
 'pve_armor_bonus':('Броня против пиратов и боссов',.5),'pvp_armor_bonus':('Броня в PvP',.5),'combat_recovery_reduction':('Время перезарядки после залпа',.45),
 'sight_bonus_units':('Радиус разведки (ед.)',65),'gather_time_reduction':('Время добычи на глобальной карте',.50),
 'gather_wood_reduction':('Время добычи древесины на карте',.35),'gather_metal_reduction':('Время добычи металла на карте',.35),'gather_crystal_reduction':('Время добычи кристаллов на карте',.35),
 'tow_speed_bonus':('Скорость буксировки маяка',.6),'repair_time_reduction':('Время ремонта',.65),'repair_cost_reduction':('Металл для ремонта',.40),
 'emergency_return_time_reduction':('Время спасательной буксировки',.50),'crew_recovery_time_reduction':('Время спасательной буксировки экипажа',.40),'rescue_loss_reduction':('Потери груза при спасении',.60),
 'craft_time_reduction':('Время изготовления всех деталей',.40),'craft_cost_wood_reduction':('Древесина для изготовления деталей',.30),'craft_cost_metal_reduction':('Металл для изготовления деталей',.30),
 'food_recipe_time_reduction':('Время изготовления провизии',.40),'aether_cell_recipe_time_reduction':('Время изготовления эфирной ячейки',.40),
 'lens_recipe_time_reduction':('Время изготовления линзы',.40),'wind_fuel_recipe_time_reduction':('Время изготовления ветрового топлива',.40),
 'market_slot_bonus':('Места торговых заказов (ед.)',5),'market_delivery_reduction':('Время доставки заказов',.50),'market_xp_bonus':('Опыт торговых заказов',.75)
}
assignment={
'economy':'forestry ore_processing farm_yield warehouse_expansion crystal_cutting',
'construction':'masonry fast_builder academy_method',
'shipyard':'airship_engine efficient_propeller reinforced_hull lightweight_frame cargo_racks shipwright_training flagship_design',
'armament':'powder_calibration rangefinder formation_control',
'command':'signal_rally alliance_help rescue_protocol tow_efficiency trade_lanes',
'observatory':'wind_map fog_detection weather_station route_planning encrypted_radio star_navigation advanced_rudder storm_stabilizer',
'commerce':'market_contracts food_preservation fuel_efficiency',
'engineering':'fast_slipway aether_capacitor emergency_beacon beacon_lenses crew_training medical_supplies'
}
# id, name, executable effect, first rank magnitude. Every effect is hooked up to a live rule.
new={
'economy':[
('timber_sorting','Сортировка древесины','wood_production_bonus',.04),('ore_washing','Промывка руды','metal_production_bonus',.04),('cloud_gardens','Облачные сады','food_production_bonus',.04),
('harvest_cranes','Погрузочные краны','gather_time_reduction',.035),('wood_raiders','Лесные экспедиции','gather_wood_reduction',.04),('ore_dredges','Рудные экспедиции','gather_metal_reduction',.04),('crystal_sieves','Кристальные сита','gather_crystal_reduction',.04),
('deep_lodes','Глубокие жилы','crystal_production_bonus',.045),('aether_furnaces','Эфирные печи','aether_production_bonus',.05),('stacked_stores','Многоярусные склады','capacity_bonus',.045)],
'construction':[
('joinery','Шиповые соединения','build_cost_wood_reduction',.035),('rivet_standards','Стандарты заклёпок','build_cost_metal_reduction',.035),('scaffold_rigs','Лёгкие леса','build_time_reduction',.03),('measuring_rods','Мерные рейки','build_time_reduction',.025),
('architect_college','Коллегия архитекторов','research_time_reduction',.02),('blueprint_archive','Архив чертежей','research_cost_wood_reduction',.035),('laboratory_reuse','Повторное использование образцов','research_cost_metal_reduction',.035),
('prefab_beams','Готовые балки','build_cost_wood_reduction',.03),('modular_frames','Модульные рамы','build_cost_metal_reduction',.03),('sky_cranes','Небесные краны','build_time_reduction',.025),('survey_school','Школа изыскателей','research_time_reduction',.025),('guild_methods','Методы гильдии','research_cost_wood_reduction',.025)],
'shipyard':[
('keel_truss','Ферменный киль','hp_bonus',.035),('brass_skin','Латунная обшивка','armor_bonus',.04),('balloon_weave','Переплетение оболочек','base_speed_bonus',.02),('cargo_decks','Дополнительные палубы','cargo_bonus',.035),
('standard_engine_parts','Стандартные детали двигателя','ship_upgrade_cost_metal_reduction',.035),('balanced_keel','Балансировка киля','ship_upgrade_time_reduction',.025),('light_nacelles','Лёгкие гондолы','base_speed_bonus',.025),('golden_bulkheads','Золотые переборки','hp_bonus',.04)],
'armament':[
('barrel_rifling','Нарезные стволы','attack_bonus',.035),('shell_forges','Кузницы снарядов','pirate_attack_bonus',.04),('braced_guns','Усиленные лафеты','boss_attack_bonus',.04),('boarding_batteries','Бортовые батареи','pvp_attack_bonus',.035),
('shock_plates','Амортизирующие плиты','armor_bonus',.035),('flak_shields','Противоосколочные экраны','pve_armor_bonus',.035),('duel_shields','Дуэльные щиты','pvp_armor_bonus',.035),('quick_reload','Быстрое заряжание','combat_recovery_reduction',.035),
('powder_mixture','Пороховая смесь','attack_bonus',.025),('weakpoint_charts','Карты уязвимостей','boss_attack_bonus',.035),('pirate_tactics','Тактика против пиратов','pirate_attack_bonus',.035),('broadside_drill','Учения бортового залпа','pvp_attack_bonus',.03)],
'command':[
('watch_rotations','Вахтенный распорядок','combat_recovery_reduction',.025),('convoy_drill','Караванные учения','peaceful_route_speed_bonus',.025),('escort_signals','Сигналы сопровождения','pve_armor_bonus',.035),('line_defense','Оборонительная линия','pvp_armor_bonus',.035),
('cargo_evacuation','Эвакуация груза','rescue_loss_reduction',.04),('emergency_command','Аварийное командование','emergency_return_time_reduction',.035),('patrol_training','Подготовка патрулей','pirate_attack_bonus',.03),('squadron_tactics','Тактика эскадры','pvp_attack_bonus',.03),('siege_plans','Планы осады','boss_attack_bonus',.035),('fleet_readiness','Готовность флота','combat_recovery_reduction',.03)],
'observatory':[
('cloud_periscope','Облачный перископ','sight_bonus_units',3),('compass_correction','Поправка компаса','peaceful_route_speed_bonus',.025),('tailwind_charts','Карты попутного ветра','base_speed_bonus',.025),('beacon_geometry','Геометрия маяков','tow_speed_bonus',.04),('long_glass','Дальнозорная труба','sight_bonus_units',3),('drift_prediction','Предсказание дрейфа','peaceful_route_speed_bonus',.025),('upper_currents','Верхние течения','base_speed_bonus',.025)],
'commerce':[
('courier_rosters','Реестр курьеров','market_delivery_reduction',.04),('premium_bills','Торговые накладные','market_xp_bonus',.04),('merchant_jetty','Торговый причал','market_slot_bonus',1),('bulk_packing','Объёмная упаковка','cargo_bonus',.035),
('food_routes','Продовольственные маршруты','food_recipe_time_reduction',.03),('fuel_routes','Топливные маршруты','wind_fuel_recipe_time_reduction',.035),('warehouse_codes','Складская номенклатура','capacity_bonus',.035),
('travelling_agents','Странствующие агенты','market_delivery_reduction',.035),('merchant_school','Школа купцов','market_xp_bonus',.035),('express_mail','Срочная почта','market_delivery_reduction',.03),('trade_accounting','Учёт сделок','market_xp_bonus',.03),('market_guild','Гильдия курьеров','market_slot_bonus',1)],
'engineering':[
('spare_rivets','Запасные заклёпки','repair_cost_reduction',.035),('mobile_forge','Передвижная кузница','craft_time_reduction',.035),('safety_harness','Страховочные привязи','rescue_loss_reduction',.035),
('reusable_molds','Многоразовые формы','craft_cost_metal_reduction',.035),('wood_offcuts','Переработка обрезков','craft_cost_wood_reduction',.035),('repair_crews','Ремонтные бригады','repair_time_reduction',.035),('field_medical','Полевая медицина','crew_recovery_time_reduction',.035),('lens_polishing','Шлифовка линз','lens_recipe_time_reduction',.025),('aether_workbench','Эфирный верстак','craft_time_reduction',.025)]
}
personal={}
for bi,(branch,ids) in enumerate(assignment.items()):
    olds=ids.split(); items=[]
    for id in olds:
        x=dict(orig[id]);x['branch']=branch;x['gate']=(x['academy']-1)*5+1;x['legacy']=True;items.append((id,x))
    for ni,(id,name,eff,val) in enumerate(new[branch]):
        # First two/three new nodes are independent, inexpensive one-rank inventions.
        unlock=ni<(2 if bi<4 else 3)
        gate=1 if unlock else min(21,1+4*((ni-2)//2+1))
        gate=max(1,gate)
        base=80+35*(gate-1)+18*ni
        items.append((id,{'n':name,'branch':branch,'gate':gate,'academy':(gate+4)//5,'ch':4,'pre':None if unlock or ni==0 else new[branch][ni-1][0],'c':[base,round(base*.75),max(5,round(base*.05))],'sec':int(base*1.6),'effect':eff,'value':val,'sourceEffect':eff,'sourceValue':val,'legacy':False,'unlock':unlock}))
    assert len(items)==15,(branch,len(items))
    nonunlock=[id for id,d in items if not d.get('unlock')]
    five=set(nonunlock[:(8 if bi<4 else 7)])
    for order,(id,d) in enumerate(items,1):
        d['order']=order;d['max']=1 if d.get('unlock') else 5 if id in five else 10
        # Earlier effects are unchanged at rank 1. Later increments are smaller and capped in mechanics.
        d['step']=0 if d['max']==1 else round(d['value']*(.18 if d['legacy'] else .35),4)
        if d['effect']=='market_slot_bonus':d['max']=1 if d.get('unlock') else d['max'];d['step']=1 if d['max']>1 else 0
        if d['effect']=='sight_bonus_units':d['step']=1 if d['max']>1 else 0
        personal[id]=d
# Avoid fractional market slots: one additional place on first rank and later ranks boost delivery rather than fake slots.
# Shift ranks for existing merchant technology so the slot unlock is single rank; preserve total distribution.
for id in [k for k,v in personal.items() if v['effect']=='market_slot_bonus' and v['max']>1]:
    d=personal[id];other=next((x for x in personal.values() if x['branch']==d['branch'] and x['max']==1 and x['effect']!='market_slot_bonus'),None)
    if other:
        other['max']=d['max'];other['step']=round(other['value']*.35,4);d['max']=1;d['step']=0
    else: d['step']=1
assert len(personal)==120 and sum(d['max'] for d in personal.values())==720,collections.Counter(x['max'] for x in personal.values())
assert all(x['effect'] in effects for x in personal.values())
# Distinct names and actual map effect for every cooperative/season rank. All have five ranks.
groups={
'alliance':{
 'supply':[('Союзные грузовые стропы','cargo_bonus'),('Общий атлас лесов','gather_wood_reduction'),('Союзные рудные краны','gather_metal_reduction'),('Линзовые артели','gather_crystal_reduction'),('Погрузочные артели','gather_time_reduction'),('Караванные конвои','peaceful_route_speed_bonus')],
 'fleet':[('Броневые стандарты','armor_bonus'),('Союзные переборки','hp_bonus'),('Школа канониров','attack_bonus'),('Артиллерийская вахта','combat_recovery_reduction'),('Совместные двигатели','base_speed_bonus'),('Спасательные лебёдки','rescue_loss_reduction')],
 'war':[('Перехват пиратов','pirate_attack_bonus'),('Тактика охоты на титанов','boss_attack_bonus'),('Союзный клин','pvp_attack_bonus'),('Полевые экираны','pve_armor_bonus'),('Защита строя','pvp_armor_bonus'),('Сигналы дозора','sight_bonus_units')],
 'support':[('Мобильный док','repair_time_reduction'),('Общие металлорезервы','repair_cost_reduction'),('Эскадра спасателей','emergency_return_time_reduction'),('Медицинский дозор','crew_recovery_time_reduction'),('Союзные буксиры','tow_speed_bonus'),('Запасные ремни','rescue_loss_reduction')],
 'explore':[('Звёздные таблицы','sight_bonus_units'),('Маячные маршруты','tow_speed_bonus'),('Карта воздушных потоков','peaceful_route_speed_bonus'),('Согласованная добыча','gather_time_reduction'),('Усиленные грузовые палубы','cargo_bonus'),('Ночные вахты','combat_recovery_reduction')]
 },
'season':{
 'supply':[('Добыча в верхнем небе','gather_time_reduction'),('Дозор лесных островов','gather_wood_reduction'),('Горная экспедиция','gather_metal_reduction'),('Кристальный след','gather_crystal_reduction'),('Небесные хранилища','cargo_bonus')],
 'hull':[('Пластины рассвета','armor_bonus'),('Обшивка из светокамня','hp_bonus'),('Эфирный каркас','hp_bonus'),('Сопротивление осколкам','pve_armor_bonus'),('Штормовая броня','pvp_armor_bonus')],
 'arms':[('Световые зарядники','attack_bonus'),('Точный залп','pvp_attack_bonus'),('Охота на драконов','boss_attack_bonus'),('Огневой патруль','pirate_attack_bonus'),('Быстрая зарядка','combat_recovery_reduction')],
 'wind':[('Паруса зари','base_speed_bonus'),('Ветровая трасса','peaceful_route_speed_bonus'),('Штормовой винт','base_speed_bonus'),('Коридоры рассвета','peaceful_route_speed_bonus'),('Воздушная разведка','sight_bonus_units')],
 'rescue':[('Светящийся трос','tow_speed_bonus'),('Мягкая посадка','rescue_loss_reduction'),('Аварийный маяк зари','emergency_return_time_reduction'),('Медики рассвета','crew_recovery_time_reduction'),('Палубные спасатели','rescue_loss_reduction')],
 'repair':[('Небесная кузница','repair_time_reduction'),('Эфирный припой','repair_cost_reduction'),('Быстрый стапель зари','repair_time_reduction'),('Саморегулируемые заклёпки','repair_cost_reduction'),('Крепкие пластины','armor_bonus')],
 'hunt':[('Клыки шторма','boss_attack_bonus'),('Пиратская засада','pirate_attack_bonus'),('Штурмовое звено','attack_bonus'),('Защита охотников','pve_armor_bonus'),('Полевой дозор','sight_bonus_units')],
 'beacon':[('Сверхлёгкая буксировка','tow_speed_bonus'),('Маячный компас','sight_bonus_units'),('Облачный заслон','pvp_armor_bonus'),('Сигнал передовой','pvp_attack_bonus'),('Вахта маяка','combat_recovery_reduction')]
}}
shared={}
for scope,branches in groups.items():
    for branch,arr in branches.items():
        for i,(n,e) in enumerate(arr,1):
            id=f'{scope}_{branch}_{i}'
            # Balanced modest communal buffs, each rank immediately represented.
            v=1 if e=='sight_bonus_units' else .012 if scope=='alliance' else .015
            shared[id]={'scope':scope,'n':n,'branch':branch,'order':i,'max':5,'pre':f'{scope}_{branch}_{i-1}' if i>1 else None,'effect':e,'value':v,'step':v,'gate':1 if scope=='alliance' else min(21,1+4*(i-1)),
                        'sec':60+35*i,'points':3+i if scope=='alliance' else 8+4*i}
assert collections.Counter(v['scope'] for v in shared.values())=={'alliance':30,'season':40}
# Ensure combined permanent, alliance and seasonal nominal bonuses fit the safety cap.
# Preserve legacy rank-one values exactly; scale only new values and extra ranks.
for effect,(_,cap) in effects.items():
    ds=[d for d in [*personal.values(),*shared.values()] if d['effect']==effect]
    baseline=sum(d['value'] for d in ds if d.get('legacy'))
    total=sum(d['value']+(d['max']-1)*d['step'] for d in ds)
    if total>cap and total>baseline:
        f=max(0,(cap-baseline)/(total-baseline))*.98
        for d in ds:
            if not d.get('legacy'): d['value']=round(d['value']*f,4)
            d['step']=round(d['step']*f,4)
dump=lambda a:json.dumps(a,ensure_ascii=False,separators=(',',':'))
p=root/'docs/js/gd.js';s=p.read_text()
for key,data in [('TECH',personal),('SHARED_TECH',shared),('EFFECTS',{k:{'n':n,'cap':c} for k,(n,c) in effects.items()})]:
    s=re.sub(r'^    '+key+r': .*?\n','',s,flags=re.M)
    s=s.replace('    OVERFLOW_TO_MAIL:',f'    {key}: {dump(data)},\n    OVERFLOW_TO_MAIL:')
p.write_text(s)
print('personal',len(personal),sum(d['max'] for d in personal.values()),collections.Counter(d['max'] for d in personal.values()),'shared',collections.Counter(d['scope'] for d in shared.values()))
