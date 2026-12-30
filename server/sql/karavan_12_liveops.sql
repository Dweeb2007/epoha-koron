-- Stage 5: authoritative matches, missions, LiveOps, skills, wars, world vote.
begin;
-- A protected event ledger derived from real server commits. Period 0 stores pre-update lifetime baseline only.
create table kv.s5_catalog(id text primary key,kind text not null check(kind in ('daily','weekly','achievement','rotating','season')),name_ru text not null,metric text not null,target_id text not null,target_count int not null check(target_count>0),band int not null,hall_min int not null,chapter_min int not null,previous_id text,duration_s int,reward jsonb);
insert into kv.s5_catalog values
('daily_gather_wood_b1','daily','Собрать древесину','resource_gathered','wood',100,1,1,3,null,null,'{"wood":20,"metal":14,"crystal":1,"xp":10}'),
('daily_gather_wood_b2','daily','Собрать древесину','resource_gathered','wood',200,2,2,3,null,null,'{"wood":30,"metal":20,"crystal":1,"xp":20}'),
('daily_gather_wood_b3','daily','Собрать древесину','resource_gathered','wood',300,3,3,3,null,null,'{"wood":40,"metal":26,"crystal":1,"xp":30}'),
('daily_gather_wood_b4','daily','Собрать древесину','resource_gathered','wood',400,4,4,3,null,null,'{"wood":50,"metal":32,"crystal":2,"xp":40}'),
('daily_gather_wood_b5','daily','Собрать древесину','resource_gathered','wood',500,5,5,3,null,null,'{"wood":60,"metal":38,"crystal":2,"xp":50}'),
('daily_gather_metal_b1','daily','Собрать металл','resource_gathered','metal',80,1,1,3,null,null,'{"wood":20,"metal":14,"crystal":1,"xp":10}'),
('daily_gather_metal_b2','daily','Собрать металл','resource_gathered','metal',160,2,2,3,null,null,'{"wood":30,"metal":20,"crystal":1,"xp":20}'),
('daily_gather_metal_b3','daily','Собрать металл','resource_gathered','metal',240,3,3,3,null,null,'{"wood":40,"metal":26,"crystal":1,"xp":30}'),
('daily_gather_metal_b4','daily','Собрать металл','resource_gathered','metal',320,4,4,3,null,null,'{"wood":50,"metal":32,"crystal":2,"xp":40}'),
('daily_gather_metal_b5','daily','Собрать металл','resource_gathered','metal',400,5,5,3,null,null,'{"wood":60,"metal":38,"crystal":2,"xp":50}'),
('daily_gather_crystal_b1','daily','Собрать кристаллы','resource_gathered','crystal',8,1,1,4,null,null,'{"wood":20,"metal":14,"crystal":1,"xp":10}'),
('daily_gather_crystal_b2','daily','Собрать кристаллы','resource_gathered','crystal',16,2,2,4,null,null,'{"wood":30,"metal":20,"crystal":1,"xp":20}'),
('daily_gather_crystal_b3','daily','Собрать кристаллы','resource_gathered','crystal',24,3,3,4,null,null,'{"wood":40,"metal":26,"crystal":1,"xp":30}'),
('daily_gather_crystal_b4','daily','Собрать кристаллы','resource_gathered','crystal',32,4,4,4,null,null,'{"wood":50,"metal":32,"crystal":2,"xp":40}'),
('daily_gather_crystal_b5','daily','Собрать кристаллы','resource_gathered','crystal',40,5,5,4,null,null,'{"wood":60,"metal":38,"crystal":2,"xp":50}'),
('daily_build_b1','daily','Завершить строительство','building_completed','any',1,1,1,3,null,null,'{"wood":20,"metal":14,"crystal":1,"xp":10}'),
('daily_build_b2','daily','Завершить строительство','building_completed','any',2,2,2,3,null,null,'{"wood":30,"metal":20,"crystal":1,"xp":20}'),
('daily_build_b3','daily','Завершить строительство','building_completed','any',2,3,3,3,null,null,'{"wood":40,"metal":26,"crystal":1,"xp":30}'),
('daily_build_b4','daily','Завершить строительство','building_completed','any',3,4,4,3,null,null,'{"wood":50,"metal":32,"crystal":2,"xp":40}'),
('daily_build_b5','daily','Завершить строительство','building_completed','any',3,5,5,3,null,null,'{"wood":60,"metal":38,"crystal":2,"xp":50}'),
('daily_research_b1','daily','Завершить исследование','research_completed','any',1,1,1,4,null,null,'{"wood":20,"metal":14,"crystal":1,"xp":10}'),
('daily_research_b2','daily','Завершить исследование','research_completed','any',2,2,2,4,null,null,'{"wood":30,"metal":20,"crystal":1,"xp":20}'),
('daily_research_b3','daily','Завершить исследование','research_completed','any',2,3,3,4,null,null,'{"wood":40,"metal":26,"crystal":1,"xp":30}'),
('daily_research_b4','daily','Завершить исследование','research_completed','any',3,4,4,4,null,null,'{"wood":50,"metal":32,"crystal":2,"xp":40}'),
('daily_research_b5','daily','Завершить исследование','research_completed','any',3,5,5,4,null,null,'{"wood":60,"metal":38,"crystal":2,"xp":50}'),
('daily_deliver_b1','daily','Доставить груз','contract_delivered','any',1,1,1,4,null,null,'{"wood":20,"metal":14,"crystal":1,"xp":10}'),
('daily_deliver_b2','daily','Доставить груз','contract_delivered','any',2,2,2,4,null,null,'{"wood":30,"metal":20,"crystal":1,"xp":20}'),
('daily_deliver_b3','daily','Доставить груз','contract_delivered','any',3,3,3,4,null,null,'{"wood":40,"metal":26,"crystal":1,"xp":30}'),
('daily_deliver_b4','daily','Доставить груз','contract_delivered','any',4,4,4,4,null,null,'{"wood":50,"metal":32,"crystal":2,"xp":40}'),
('daily_deliver_b5','daily','Доставить груз','contract_delivered','any',5,5,5,4,null,null,'{"wood":60,"metal":38,"crystal":2,"xp":50}'),
('daily_pirates_b1','daily','Победить патруль','pirate_defeated','any',1,1,1,4,null,null,'{"wood":20,"metal":14,"crystal":1,"xp":10}'),
('daily_pirates_b2','daily','Победить патруль','pirate_defeated','any',2,2,2,4,null,null,'{"wood":30,"metal":20,"crystal":1,"xp":20}'),
('daily_pirates_b3','daily','Победить патруль','pirate_defeated','any',3,3,3,4,null,null,'{"wood":40,"metal":26,"crystal":1,"xp":30}'),
('daily_pirates_b4','daily','Победить патруль','pirate_defeated','any',4,4,4,4,null,null,'{"wood":50,"metal":32,"crystal":2,"xp":40}'),
('daily_pirates_b5','daily','Победить патруль','pirate_defeated','any',5,5,5,4,null,null,'{"wood":60,"metal":38,"crystal":2,"xp":50}'),
('daily_rescue_b1','daily','Спасти пассажиров','passenger_landed_repeatable','any',2,1,1,4,null,null,'{"wood":20,"metal":14,"crystal":1,"xp":10}'),
('daily_rescue_b2','daily','Спасти пассажиров','passenger_landed_repeatable','any',4,2,2,4,null,null,'{"wood":30,"metal":20,"crystal":1,"xp":20}'),
('daily_rescue_b3','daily','Спасти пассажиров','passenger_landed_repeatable','any',6,3,3,4,null,null,'{"wood":40,"metal":26,"crystal":1,"xp":30}'),
('daily_rescue_b4','daily','Спасти пассажиров','passenger_landed_repeatable','any',8,4,4,4,null,null,'{"wood":50,"metal":32,"crystal":2,"xp":40}'),
('daily_rescue_b5','daily','Спасти пассажиров','passenger_landed_repeatable','any',10,5,5,4,null,null,'{"wood":60,"metal":38,"crystal":2,"xp":50}'),
('daily_help_b1','daily','Помочь союзникам','alliance_help_applied','any',1,1,1,4,null,null,'{"wood":20,"metal":14,"crystal":1,"xp":10}'),
('daily_help_b2','daily','Помочь союзникам','alliance_help_applied','any',2,2,2,4,null,null,'{"wood":30,"metal":20,"crystal":1,"xp":20}'),
('daily_help_b3','daily','Помочь союзникам','alliance_help_applied','any',3,3,3,4,null,null,'{"wood":40,"metal":26,"crystal":1,"xp":30}'),
('daily_help_b4','daily','Помочь союзникам','alliance_help_applied','any',4,4,4,4,null,null,'{"wood":50,"metal":32,"crystal":2,"xp":40}'),
('daily_help_b5','daily','Помочь союзникам','alliance_help_applied','any',5,5,5,4,null,null,'{"wood":60,"metal":38,"crystal":2,"xp":50}'),
('daily_repair_b1','daily','Отремонтировать корпус','ship_hp_repaired','any',100,1,1,4,null,null,'{"wood":20,"metal":14,"crystal":1,"xp":10}'),
('daily_repair_b2','daily','Отремонтировать корпус','ship_hp_repaired','any',200,2,2,4,null,null,'{"wood":30,"metal":20,"crystal":1,"xp":20}'),
('daily_repair_b3','daily','Отремонтировать корпус','ship_hp_repaired','any',300,3,3,4,null,null,'{"wood":40,"metal":26,"crystal":1,"xp":30}'),
('daily_repair_b4','daily','Отремонтировать корпус','ship_hp_repaired','any',400,4,4,4,null,null,'{"wood":50,"metal":32,"crystal":2,"xp":40}'),
('daily_repair_b5','daily','Отремонтировать корпус','ship_hp_repaired','any',500,5,5,4,null,null,'{"wood":60,"metal":38,"crystal":2,"xp":50}'),
('weekly_gather_wood_b1','weekly','Собрать древесину','resource_gathered','wood',400,1,1,3,null,null,'{"wood":80,"metal":56,"crystal":4,"xp":40}'),
('weekly_gather_wood_b2','weekly','Собрать древесину','resource_gathered','wood',800,2,3,3,null,null,'{"wood":120,"metal":80,"crystal":4,"xp":80}'),
('weekly_gather_wood_b3','weekly','Собрать древесину','resource_gathered','wood',1200,3,5,3,null,null,'{"wood":160,"metal":104,"crystal":4,"xp":120}'),
('weekly_gather_metal_b1','weekly','Собрать металл','resource_gathered','metal',320,1,1,3,null,null,'{"wood":80,"metal":56,"crystal":4,"xp":40}'),
('weekly_gather_metal_b2','weekly','Собрать металл','resource_gathered','metal',640,2,3,3,null,null,'{"wood":120,"metal":80,"crystal":4,"xp":80}'),
('weekly_gather_metal_b3','weekly','Собрать металл','resource_gathered','metal',960,3,5,3,null,null,'{"wood":160,"metal":104,"crystal":4,"xp":120}'),
('weekly_gather_crystal_b1','weekly','Собрать кристаллы','resource_gathered','crystal',32,1,1,4,null,null,'{"wood":80,"metal":56,"crystal":4,"xp":40}'),
('weekly_gather_crystal_b2','weekly','Собрать кристаллы','resource_gathered','crystal',64,2,3,4,null,null,'{"wood":120,"metal":80,"crystal":4,"xp":80}'),
('weekly_gather_crystal_b3','weekly','Собрать кристаллы','resource_gathered','crystal',96,3,5,4,null,null,'{"wood":160,"metal":104,"crystal":4,"xp":120}'),
('weekly_build_b1','weekly','Завершить строительство','building_completed','any',2,1,1,3,null,null,'{"wood":80,"metal":56,"crystal":4,"xp":40}'),
('weekly_build_b2','weekly','Завершить строительство','building_completed','any',4,2,3,3,null,null,'{"wood":120,"metal":80,"crystal":4,"xp":80}'),
('weekly_build_b3','weekly','Завершить строительство','building_completed','any',4,3,5,3,null,null,'{"wood":160,"metal":104,"crystal":4,"xp":120}'),
('weekly_research_b1','weekly','Завершить исследование','research_completed','any',2,1,1,4,null,null,'{"wood":80,"metal":56,"crystal":4,"xp":40}'),
('weekly_research_b2','weekly','Завершить исследование','research_completed','any',4,2,3,4,null,null,'{"wood":120,"metal":80,"crystal":4,"xp":80}'),
('weekly_research_b3','weekly','Завершить исследование','research_completed','any',4,3,5,4,null,null,'{"wood":160,"metal":104,"crystal":4,"xp":120}'),
('weekly_deliver_b1','weekly','Доставить груз','contract_delivered','any',4,1,1,4,null,null,'{"wood":80,"metal":56,"crystal":4,"xp":40}'),
('weekly_deliver_b2','weekly','Доставить груз','contract_delivered','any',8,2,3,4,null,null,'{"wood":120,"metal":80,"crystal":4,"xp":80}'),
('weekly_deliver_b3','weekly','Доставить груз','contract_delivered','any',12,3,5,4,null,null,'{"wood":160,"metal":104,"crystal":4,"xp":120}'),
('weekly_pirates_b1','weekly','Победить патруль','pirate_defeated','any',4,1,1,4,null,null,'{"wood":80,"metal":56,"crystal":4,"xp":40}'),
('weekly_pirates_b2','weekly','Победить патруль','pirate_defeated','any',8,2,3,4,null,null,'{"wood":120,"metal":80,"crystal":4,"xp":80}'),
('weekly_pirates_b3','weekly','Победить патруль','pirate_defeated','any',12,3,5,4,null,null,'{"wood":160,"metal":104,"crystal":4,"xp":120}'),
('weekly_rescue_b1','weekly','Спасти пассажиров','passenger_landed_repeatable','any',8,1,1,4,null,null,'{"wood":80,"metal":56,"crystal":4,"xp":40}'),
('weekly_rescue_b2','weekly','Спасти пассажиров','passenger_landed_repeatable','any',16,2,3,4,null,null,'{"wood":120,"metal":80,"crystal":4,"xp":80}'),
('weekly_rescue_b3','weekly','Спасти пассажиров','passenger_landed_repeatable','any',24,3,5,4,null,null,'{"wood":160,"metal":104,"crystal":4,"xp":120}'),
('weekly_help_b1','weekly','Помочь союзникам','alliance_help_applied','any',4,1,1,4,null,null,'{"wood":80,"metal":56,"crystal":4,"xp":40}'),
('weekly_help_b2','weekly','Помочь союзникам','alliance_help_applied','any',8,2,3,4,null,null,'{"wood":120,"metal":80,"crystal":4,"xp":80}'),
('weekly_help_b3','weekly','Помочь союзникам','alliance_help_applied','any',12,3,5,4,null,null,'{"wood":160,"metal":104,"crystal":4,"xp":120}'),
('weekly_repair_b1','weekly','Отремонтировать корпус','ship_hp_repaired','any',400,1,1,4,null,null,'{"wood":80,"metal":56,"crystal":4,"xp":40}'),
('weekly_repair_b2','weekly','Отремонтировать корпус','ship_hp_repaired','any',800,2,3,4,null,null,'{"wood":120,"metal":80,"crystal":4,"xp":80}'),
('weekly_repair_b3','weekly','Отремонтировать корпус','ship_hp_repaired','any',1200,3,5,4,null,null,'{"wood":160,"metal":104,"crystal":4,"xp":120}'),
('achievement_first_flight_t1','achievement','Первый полёт','flight_completed','any',1,1,1,1,null,null,'{"wood":30,"metal":20,"crystal":2,"xp":20}'),
('achievement_first_flight_t2','achievement','Первый полёт','flight_completed','any',3,2,1,1,'achievement_first_flight_t1',null,'{"wood":60,"metal":40,"crystal":4,"xp":40}'),
('achievement_first_flight_t3','achievement','Первый полёт','flight_completed','any',8,3,1,1,'achievement_first_flight_t2',null,'{"wood":90,"metal":60,"crystal":6,"xp":60}'),
('achievement_first_flight_t4','achievement','Первый полёт','flight_completed','any',20,4,1,1,'achievement_first_flight_t3',null,'{"wood":120,"metal":80,"crystal":8,"xp":80}'),
('achievement_first_flight_t5','achievement','Первый полёт','flight_completed','any',50,5,1,1,'achievement_first_flight_t4',null,'{"wood":150,"metal":100,"crystal":10,"xp":100}'),
('achievement_builder_t1','achievement','Строитель','building_completed','any',1,1,1,1,null,null,'{"wood":30,"metal":20,"crystal":2,"xp":20}'),
('achievement_builder_t2','achievement','Строитель','building_completed','any',3,2,1,1,'achievement_builder_t1',null,'{"wood":60,"metal":40,"crystal":4,"xp":40}'),
('achievement_builder_t3','achievement','Строитель','building_completed','any',8,3,1,1,'achievement_builder_t2',null,'{"wood":90,"metal":60,"crystal":6,"xp":60}'),
('achievement_builder_t4','achievement','Строитель','building_completed','any',20,4,1,1,'achievement_builder_t3',null,'{"wood":120,"metal":80,"crystal":8,"xp":80}'),
('achievement_builder_t5','achievement','Строитель','building_completed','any',50,5,1,1,'achievement_builder_t4',null,'{"wood":150,"metal":100,"crystal":10,"xp":100}'),
('achievement_navigator_t1','achievement','Штурман','route_completed','any',1,1,1,1,null,null,'{"wood":30,"metal":20,"crystal":2,"xp":20}'),
('achievement_navigator_t2','achievement','Штурман','route_completed','any',3,2,1,1,'achievement_navigator_t1',null,'{"wood":60,"metal":40,"crystal":4,"xp":40}'),
('achievement_navigator_t3','achievement','Штурман','route_completed','any',8,3,1,1,'achievement_navigator_t2',null,'{"wood":90,"metal":60,"crystal":6,"xp":60}'),
('achievement_navigator_t4','achievement','Штурман','route_completed','any',20,4,1,1,'achievement_navigator_t3',null,'{"wood":120,"metal":80,"crystal":8,"xp":80}'),
('achievement_navigator_t5','achievement','Штурман','route_completed','any',50,5,1,1,'achievement_navigator_t4',null,'{"wood":150,"metal":100,"crystal":10,"xp":100}'),
('achievement_rescuer_t1','achievement','Спасатель','passenger_landed_repeatable','any',6,1,1,1,null,null,'{"wood":30,"metal":20,"crystal":2,"xp":20}'),
('achievement_rescuer_t2','achievement','Спасатель','passenger_landed_repeatable','any',18,2,1,1,'achievement_rescuer_t1',null,'{"wood":60,"metal":40,"crystal":4,"xp":40}'),
('achievement_rescuer_t3','achievement','Спасатель','passenger_landed_repeatable','any',48,3,1,1,'achievement_rescuer_t2',null,'{"wood":90,"metal":60,"crystal":6,"xp":60}'),
('achievement_rescuer_t4','achievement','Спасатель','passenger_landed_repeatable','any',120,4,1,1,'achievement_rescuer_t3',null,'{"wood":120,"metal":80,"crystal":8,"xp":80}'),
('achievement_rescuer_t5','achievement','Спасатель','passenger_landed_repeatable','any',300,5,1,1,'achievement_rescuer_t4',null,'{"wood":150,"metal":100,"crystal":10,"xp":100}'),
('achievement_trader_t1','achievement','Торговец','contract_delivered','any',1,1,1,4,null,null,'{"wood":30,"metal":20,"crystal":2,"xp":20}'),
('achievement_trader_t2','achievement','Торговец','contract_delivered','any',3,2,1,4,'achievement_trader_t1',null,'{"wood":60,"metal":40,"crystal":4,"xp":40}'),
('achievement_trader_t3','achievement','Торговец','contract_delivered','any',8,3,1,4,'achievement_trader_t2',null,'{"wood":90,"metal":60,"crystal":6,"xp":60}'),
('achievement_trader_t4','achievement','Торговец','contract_delivered','any',20,4,1,4,'achievement_trader_t3',null,'{"wood":120,"metal":80,"crystal":8,"xp":80}'),
('achievement_trader_t5','achievement','Торговец','contract_delivered','any',50,5,1,4,'achievement_trader_t4',null,'{"wood":150,"metal":100,"crystal":10,"xp":100}'),
('achievement_pirate_hunter_t1','achievement','Охотник на пиратов','pirate_defeated','any',1,1,1,4,null,null,'{"wood":30,"metal":20,"crystal":2,"xp":20}'),
('achievement_pirate_hunter_t2','achievement','Охотник на пиратов','pirate_defeated','any',3,2,1,4,'achievement_pirate_hunter_t1',null,'{"wood":60,"metal":40,"crystal":4,"xp":40}'),
('achievement_pirate_hunter_t3','achievement','Охотник на пиратов','pirate_defeated','any',8,3,1,4,'achievement_pirate_hunter_t2',null,'{"wood":90,"metal":60,"crystal":6,"xp":60}'),
('achievement_pirate_hunter_t4','achievement','Охотник на пиратов','pirate_defeated','any',20,4,1,4,'achievement_pirate_hunter_t3',null,'{"wood":120,"metal":80,"crystal":8,"xp":80}'),
('achievement_pirate_hunter_t5','achievement','Охотник на пиратов','pirate_defeated','any',50,5,1,4,'achievement_pirate_hunter_t4',null,'{"wood":150,"metal":100,"crystal":10,"xp":100}'),
('achievement_researcher_t1','achievement','Исследователь','research_completed','any',1,1,1,4,null,null,'{"wood":30,"metal":20,"crystal":2,"xp":20}'),
('achievement_researcher_t2','achievement','Исследователь','research_completed','any',3,2,1,4,'achievement_researcher_t1',null,'{"wood":60,"metal":40,"crystal":4,"xp":40}'),
('achievement_researcher_t3','achievement','Исследователь','research_completed','any',8,3,1,4,'achievement_researcher_t2',null,'{"wood":90,"metal":60,"crystal":6,"xp":60}'),
('achievement_researcher_t4','achievement','Исследователь','research_completed','any',20,4,1,4,'achievement_researcher_t3',null,'{"wood":120,"metal":80,"crystal":8,"xp":80}'),
('achievement_researcher_t5','achievement','Исследователь','research_completed','any',40,5,1,4,'achievement_researcher_t4',null,'{"wood":150,"metal":100,"crystal":10,"xp":100}'),
('achievement_tow_master_t1','achievement','Мастер буксировки','tow_completed','any',1,1,1,4,null,null,'{"wood":30,"metal":20,"crystal":2,"xp":20}'),
('achievement_tow_master_t2','achievement','Мастер буксировки','tow_completed','any',3,2,1,4,'achievement_tow_master_t1',null,'{"wood":60,"metal":40,"crystal":4,"xp":40}'),
('achievement_tow_master_t3','achievement','Мастер буксировки','tow_completed','any',8,3,1,4,'achievement_tow_master_t2',null,'{"wood":90,"metal":60,"crystal":6,"xp":60}'),
('achievement_tow_master_t4','achievement','Мастер буксировки','tow_completed','any',20,4,1,4,'achievement_tow_master_t3',null,'{"wood":120,"metal":80,"crystal":8,"xp":80}'),
('achievement_tow_master_t5','achievement','Мастер буксировки','tow_completed','any',50,5,1,4,'achievement_tow_master_t4',null,'{"wood":150,"metal":100,"crystal":10,"xp":100}'),
('achievement_beacon_keeper_t1','achievement','Хранитель маяка','beacon_won','any',1,1,1,6,null,null,'{"wood":30,"metal":20,"crystal":2,"xp":20}'),
('achievement_beacon_keeper_t2','achievement','Хранитель маяка','beacon_won','any',3,2,1,6,'achievement_beacon_keeper_t1',null,'{"wood":60,"metal":40,"crystal":4,"xp":40}'),
('achievement_beacon_keeper_t3','achievement','Хранитель маяка','beacon_won','any',8,3,1,6,'achievement_beacon_keeper_t2',null,'{"wood":90,"metal":60,"crystal":6,"xp":60}'),
('achievement_beacon_keeper_t4','achievement','Хранитель маяка','beacon_won','any',20,4,1,6,'achievement_beacon_keeper_t3',null,'{"wood":120,"metal":80,"crystal":8,"xp":80}'),
('achievement_beacon_keeper_t5','achievement','Хранитель маяка','beacon_won','any',50,5,1,6,'achievement_beacon_keeper_t4',null,'{"wood":150,"metal":100,"crystal":10,"xp":100}'),
('achievement_storm_rider_t1','achievement','Покоритель шторма','storm_passed','any',1,1,1,8,null,null,'{"wood":30,"metal":20,"crystal":2,"xp":20}'),
('achievement_storm_rider_t2','achievement','Покоритель шторма','storm_passed','any',3,2,1,8,'achievement_storm_rider_t1',null,'{"wood":60,"metal":40,"crystal":4,"xp":40}'),
('achievement_storm_rider_t3','achievement','Покоритель шторма','storm_passed','any',8,3,1,8,'achievement_storm_rider_t2',null,'{"wood":90,"metal":60,"crystal":6,"xp":60}'),
('achievement_storm_rider_t4','achievement','Покоритель шторма','storm_passed','any',20,4,1,8,'achievement_storm_rider_t3',null,'{"wood":120,"metal":80,"crystal":8,"xp":80}'),
('achievement_storm_rider_t5','achievement','Покоритель шторма','storm_passed','any',50,5,1,8,'achievement_storm_rider_t4',null,'{"wood":150,"metal":100,"crystal":10,"xp":100}'),
('achievement_postmaster_t1','achievement','Почтмейстер','mail_delivered','any',1,1,1,4,null,null,'{"wood":30,"metal":20,"crystal":2,"xp":20}'),
('achievement_postmaster_t2','achievement','Почтмейстер','mail_delivered','any',3,2,1,4,'achievement_postmaster_t1',null,'{"wood":60,"metal":40,"crystal":4,"xp":40}'),
('achievement_postmaster_t3','achievement','Почтмейстер','mail_delivered','any',8,3,1,4,'achievement_postmaster_t2',null,'{"wood":90,"metal":60,"crystal":6,"xp":60}'),
('achievement_postmaster_t4','achievement','Почтмейстер','mail_delivered','any',20,4,1,4,'achievement_postmaster_t3',null,'{"wood":120,"metal":80,"crystal":8,"xp":80}'),
('achievement_postmaster_t5','achievement','Почтмейстер','mail_delivered','any',50,5,1,4,'achievement_postmaster_t4',null,'{"wood":150,"metal":100,"crystal":10,"xp":100}'),
('achievement_ally_t1','achievement','Союзник','party_run_completed','any',1,1,1,4,null,null,'{"wood":30,"metal":20,"crystal":2,"xp":20}'),
('achievement_ally_t2','achievement','Союзник','party_run_completed','any',3,2,1,4,'achievement_ally_t1',null,'{"wood":60,"metal":40,"crystal":4,"xp":40}'),
('achievement_ally_t3','achievement','Союзник','party_run_completed','any',8,3,1,4,'achievement_ally_t2',null,'{"wood":90,"metal":60,"crystal":6,"xp":60}'),
('achievement_ally_t4','achievement','Союзник','party_run_completed','any',20,4,1,4,'achievement_ally_t3',null,'{"wood":120,"metal":80,"crystal":8,"xp":80}'),
('achievement_ally_t5','achievement','Союзник','party_run_completed','any',50,5,1,4,'achievement_ally_t4',null,'{"wood":150,"metal":100,"crystal":10,"xp":100}'),
('achievement_auria_t1','achievement','Путь к Аурии','auria_contract_delivered','any',1,1,1,10,null,null,'{"wood":30,"metal":20,"crystal":2,"xp":20}'),
('achievement_auria_t2','achievement','Путь к Аурии','auria_contract_delivered','any',3,2,1,10,'achievement_auria_t1',null,'{"wood":60,"metal":40,"crystal":4,"xp":40}'),
('achievement_auria_t3','achievement','Путь к Аурии','auria_contract_delivered','any',8,3,1,10,'achievement_auria_t2',null,'{"wood":90,"metal":60,"crystal":6,"xp":60}'),
('achievement_auria_t4','achievement','Путь к Аурии','auria_contract_delivered','any',20,4,1,10,'achievement_auria_t3',null,'{"wood":120,"metal":80,"crystal":8,"xp":80}'),
('achievement_auria_t5','achievement','Путь к Аурии','auria_contract_delivered','any',50,5,1,10,'achievement_auria_t4',null,'{"wood":150,"metal":100,"crystal":10,"xp":100}'),
('achievement_six_ports_t1','achievement','Шесть портов','shared_port_work_accepted','any',20,1,1,9,null,null,'{"wood":30,"metal":20,"crystal":2,"xp":20}'),
('achievement_six_ports_t2','achievement','Шесть портов','shared_port_work_accepted','any',60,2,1,9,'achievement_six_ports_t1',null,'{"wood":60,"metal":40,"crystal":4,"xp":40}'),
('achievement_six_ports_t3','achievement','Шесть портов','shared_port_work_accepted','any',160,3,1,9,'achievement_six_ports_t2',null,'{"wood":90,"metal":60,"crystal":6,"xp":60}'),
('achievement_six_ports_t4','achievement','Шесть портов','shared_port_work_accepted','any',400,4,1,9,'achievement_six_ports_t3',null,'{"wood":120,"metal":80,"crystal":8,"xp":80}'),
('achievement_six_ports_t5','achievement','Шесть портов','shared_port_work_accepted','any',1000,5,1,9,'achievement_six_ports_t4',null,'{"wood":150,"metal":100,"crystal":10,"xp":100}'),
('achievement_legend_t1','achievement','Легенда неба','boss_defeated','any',1,1,1,8,null,null,'{"wood":30,"metal":20,"crystal":2,"xp":20}'),
('achievement_legend_t2','achievement','Легенда неба','boss_defeated','any',3,2,1,8,'achievement_legend_t1',null,'{"wood":60,"metal":40,"crystal":4,"xp":40}'),
('achievement_legend_t3','achievement','Легенда неба','boss_defeated','any',8,3,1,8,'achievement_legend_t2',null,'{"wood":90,"metal":60,"crystal":6,"xp":60}'),
('achievement_legend_t4','achievement','Легенда неба','boss_defeated','any',20,4,1,8,'achievement_legend_t3',null,'{"wood":120,"metal":80,"crystal":8,"xp":80}'),
('achievement_legend_t5','achievement','Легенда неба','boss_defeated','any',50,5,1,8,'achievement_legend_t4',null,'{"wood":150,"metal":100,"crystal":10,"xp":100}'),
('alliance_diplomat_t1','achievement','Дипломат','treaty_fulfilled','any',1,1,1,6,null,null,'{"wood":30,"metal":20,"crystal":2,"xp":20}'),
('alliance_diplomat_t2','achievement','Дипломат','treaty_fulfilled','any',3,2,1,6,'alliance_diplomat_t1',null,'{"wood":60,"metal":40,"crystal":4,"xp":40}'),
('alliance_diplomat_t3','achievement','Дипломат','treaty_fulfilled','any',8,3,1,6,'alliance_diplomat_t2',null,'{"wood":90,"metal":60,"crystal":6,"xp":60}'),
('alliance_diplomat_t4','achievement','Дипломат','treaty_fulfilled','any',20,4,1,6,'alliance_diplomat_t3',null,'{"wood":120,"metal":80,"crystal":8,"xp":80}'),
('alliance_diplomat_t5','achievement','Дипломат','treaty_fulfilled','any',50,5,1,6,'alliance_diplomat_t4',null,'{"wood":150,"metal":100,"crystal":10,"xp":100}'),
('alliance_leader_t1','achievement','Командование','rally_completed','any',1,1,1,6,null,null,'{"wood":30,"metal":20,"crystal":2,"xp":20}'),
('alliance_leader_t2','achievement','Командование','rally_completed','any',3,2,1,6,'alliance_leader_t1',null,'{"wood":60,"metal":40,"crystal":4,"xp":40}'),
('alliance_leader_t3','achievement','Командование','rally_completed','any',8,3,1,6,'alliance_leader_t2',null,'{"wood":90,"metal":60,"crystal":6,"xp":60}'),
('alliance_leader_t4','achievement','Командование','rally_completed','any',20,4,1,6,'alliance_leader_t3',null,'{"wood":120,"metal":80,"crystal":8,"xp":80}'),
('alliance_leader_t5','achievement','Командование','rally_completed','any',50,5,1,6,'alliance_leader_t4',null,'{"wood":150,"metal":100,"crystal":10,"xp":100}'),
('alliance_member_t1','achievement','Участник альянса','alliance_contract_delivered','any',1,1,1,4,null,null,'{"wood":30,"metal":20,"crystal":2,"xp":20}'),
('alliance_member_t2','achievement','Участник альянса','alliance_contract_delivered','any',3,2,1,4,'alliance_member_t1',null,'{"wood":60,"metal":40,"crystal":4,"xp":40}'),
('alliance_member_t3','achievement','Участник альянса','alliance_contract_delivered','any',8,3,1,4,'alliance_member_t2',null,'{"wood":90,"metal":60,"crystal":6,"xp":60}'),
('alliance_member_t4','achievement','Участник альянса','alliance_contract_delivered','any',20,4,1,4,'alliance_member_t3',null,'{"wood":120,"metal":80,"crystal":8,"xp":80}'),
('alliance_member_t5','achievement','Участник альянса','alliance_contract_delivered','any',50,5,1,4,'alliance_member_t4',null,'{"wood":150,"metal":100,"crystal":10,"xp":100}'),
('alliance_officer_t1','achievement','Офицер','alliance_help_applied','any',1,1,1,4,null,null,'{"wood":30,"metal":20,"crystal":2,"xp":20}'),
('alliance_officer_t2','achievement','Офицер','alliance_help_applied','any',3,2,1,4,'alliance_officer_t1',null,'{"wood":60,"metal":40,"crystal":4,"xp":40}'),
('alliance_officer_t3','achievement','Офицер','alliance_help_applied','any',8,3,1,4,'alliance_officer_t2',null,'{"wood":90,"metal":60,"crystal":6,"xp":60}'),
('alliance_officer_t4','achievement','Офицер','alliance_help_applied','any',20,4,1,4,'alliance_officer_t3',null,'{"wood":120,"metal":80,"crystal":8,"xp":80}'),
('alliance_officer_t5','achievement','Офицер','alliance_help_applied','any',50,5,1,4,'alliance_officer_t4',null,'{"wood":150,"metal":100,"crystal":10,"xp":100}'),
('alliance_scout_t1','achievement','Разведчик альянса','intel_shared','any',1,1,1,4,null,null,'{"wood":30,"metal":20,"crystal":2,"xp":20}'),
('alliance_scout_t2','achievement','Разведчик альянса','intel_shared','any',3,2,1,4,'alliance_scout_t1',null,'{"wood":60,"metal":40,"crystal":4,"xp":40}'),
('alliance_scout_t3','achievement','Разведчик альянса','intel_shared','any',8,3,1,4,'alliance_scout_t2',null,'{"wood":90,"metal":60,"crystal":6,"xp":60}'),
('alliance_scout_t4','achievement','Разведчик альянса','intel_shared','any',20,4,1,4,'alliance_scout_t3',null,'{"wood":120,"metal":80,"crystal":8,"xp":80}'),
('alliance_scout_t5','achievement','Разведчик альянса','intel_shared','any',50,5,1,4,'alliance_scout_t4',null,'{"wood":150,"metal":100,"crystal":10,"xp":100}'),
('event_01','season','Когда погаснут маяки','chapter_completed','any',12,1,1,1,null,3628800,null),
('event_02','season','Города под облаками','chapter_completed','any',3,2,1,13,null,1814400,null),
('event_03','season','Война расписаний','chapter_completed','any',3,3,1,16,null,1814400,null),
('event_04','season','Последняя остановка','chapter_completed','any',3,4,1,19,null,1814400,null),
('event_05','rotating','Неделя спасения','passenger_landed_repeatable','any',12,5,1,4,null,604800,'{"wood":180,"metal":120,"crystal":12,"xp":80}'),
('event_06','rotating','Ресурсный караван','resource_gathered','any',600,6,1,4,null,604800,'{"wood":180,"metal":120,"crystal":12,"xp":80}'),
('event_07','rotating','Строительство порта','building_completed','any',3,7,1,4,null,604800,'{"wood":180,"metal":120,"crystal":12,"xp":80}'),
('event_08','rotating','Фестиваль инженеров','ship_hp_repaired','any',500,8,1,4,null,604800,'{"wood":180,"metal":120,"crystal":12,"xp":80}'),
('event_09','rotating','Кристальные руины','crystal_gathered','any',45,9,1,4,null,604800,'{"wood":180,"metal":120,"crystal":12,"xp":80}'),
('event_10','rotating','Конфликт маяков','beacon_contested_or_won','any',1,10,1,6,null,604800,'{"wood":180,"metal":120,"crystal":12,"xp":80}'),
('event_11','rotating','Охота на пиратов','pirate_defeated','any',3,11,1,4,null,604800,'{"wood":180,"metal":120,"crystal":12,"xp":80}'),
('event_12','rotating','Зимняя экспедиция','route_completed','any',5,12,1,4,null,604800,'{"wood":180,"metal":120,"crystal":12,"xp":80}'),
('event_13','rotating','Ветры урожая','contract_delivered','any',3,13,1,4,null,604800,'{"wood":180,"metal":120,"crystal":12,"xp":80}'),
('event_14','rotating','Гонка в шторме','storm_passed','any',3,14,1,8,null,604800,'{"wood":180,"metal":120,"crystal":12,"xp":80}'),
('event_15','rotating','Шесть портов едины','shared_port_work_accepted','any',20,15,1,9,null,604800,'{"wood":180,"metal":120,"crystal":12,"xp":80}');
create table kv.s5_skill_catalog(id text primary key,captain_id text not null references kv.s4_captain_catalog(id),name_ru text not null,slot text not null,effect_key text not null,effect_value numeric not null,duration_s int not null,cooldown_s int not null,range_units int not null,context text not null,unlock_captain_level int not null,max_uses_per_run int);
insert into kv.s5_skill_catalog values
('nika_quiet_passage','nika','Тихий проход','active','hidden_route',1,0,0,0,'run',1,1),
('nika_route_reader','nika','Чтение маршрута','helper','reveal_danger_segment',1,0,0,0,'preflight',1,null),
('nika_hidden_star','nika','Скрытая звезда','active','reveal_neutral_fog',1,12,60,0,'run',12,null),
('nika_star_wake','nika','Звёздный след','helper','route_speed_bonus',0.05,0,0,0,'travel',18,null),
('bram_tow_boost','bram','Ускорение тяги','active','tow_speed_override',0.8125,8,30,0,'towing',1,null),
('bram_tension_limit','bram','Предел натяжения','helper','tow_threshold_factor',1.2,0,0,0,'towing',1,null),
('bram_station_guard','bram','Страж станции','active','gust_offset_factor',0.6,8,45,12,'towing',12,null),
('bram_winch_master','bram','Мастер лебёдки','helper','attach_time_reduction',0.2,0,0,0,'towing',18,null),
('iva_field_repair','iva','Полевой ремонт','active','heal_target_hp_max_fraction',0.15,0,30,24,'combat',1,null),
('iva_workshop','iva','Мастерская Ивы','helper','gust_repair_time_reduction',0.15,0,0,0,'repair',1,null),
('iva_hull_patch','iva','Заплата корпуса','active','heal_self_hp_max_fraction',0.1,0,40,0,'combat',12,null),
('iva_aether_arc','iva','Эфирная дуга','helper','repair_received_bonus',0.05,0,0,0,'repair',18,null),
('tikhon_rescue_launch','tikhon','Спасательная шлюпка','active','rescue_passengers_from_retreating_ally',1,0,30,24,'combat',1,null),
('tikhon_recovery','tikhon','Восстановление экипажа','helper','crew_recovery_time_reduction',0.2,0,0,0,'recovery',1,null),
('tikhon_triage','tikhon','Сортировка раненых','active','heal_target_hp_max_fraction',0.1,0,45,18,'combat',12,null),
('tikhon_safe_boarding','tikhon','Безопасная посадка','helper','board_time_reduction',0.15,0,0,0,'rescue',18,null),
('klim_intercept','klim','Перехват','active','self_speed_bonus',0.15,6,40,0,'combat',1,null),
('klim_ropes','klim','Пиратские тросы','helper','attach_time_reduction',0.1,0,0,0,'towing',1,null),
('klim_decoy','klim','Приманка','active','reveal_self_then_break_target_lock',1,5,50,0,'combat',12,null),
('klim_safe_deal','klim','Безопасная сделка','helper','pve_contract_discount',0.1,0,0,0,'pve_contract',18,null),
('mira_signal','mira','Сигнал Миры','active','reveal_ally_observer_radius',15,10,40,0,'combat',1,null),
('mira_weather_report','mira','Прогноз погоды','helper','forecast_extra_segments',1,0,0,0,'preflight',1,null),
('mira_echo','mira','Эхо эфира','active','extend_visible_report_s',60,0,50,24,'recon',12,null),
('mira_homing','mira','Наведение','helper','visible_target_range_bonus',2,0,0,0,'combat',18,null);
create table kv.s5_metrics(user_id uuid not null references auth.users(id) on delete cascade,day_no bigint not null,metric text not null,target text not null,count bigint not null check(count>=0),primary key(user_id,day_no,metric,target));
create index s5_metrics_lifetime on kv.s5_metrics(user_id,metric,target);
create table kv.s5_metric_events(user_id uuid not null references auth.users(id) on delete cascade,event_id text not null,metric text not null,target text not null,primary key(user_id,event_id,metric,target));
create table kv.s5_claims(user_id uuid not null references auth.users(id) on delete cascade,kind text not null,period bigint not null,group_key text not null,catalog_id text not null,claimed bigint not null,primary key(user_id,kind,period,group_key));
create table kv.s5_login_catalog(day_index int primary key,reward jsonb not null);
insert into kv.s5_login_catalog values
(1,'{"wood":25,"metal":19,"crystal":1,"xp":5}'),
(2,'{"wood":30,"metal":23,"crystal":1,"xp":5}'),
(3,'{"wood":35,"metal":27,"crystal":1,"xp":5}'),
(4,'{"wood":40,"metal":31,"crystal":1,"xp":5}'),
(5,'{"wood":45,"metal":35,"crystal":1,"xp":5}'),
(6,'{"wood":50,"metal":39,"crystal":1,"xp":5}'),
(7,'{"wood":55,"metal":43,"crystal":2,"xp":5}');
create table kv.s5_login(user_id uuid primary key references auth.users(id) on delete cascade,last_day bigint not null,streak int not null check(streak>0));
create table kv.s5_skill_state(user_id uuid not null,fleet_no int not null,id text not null references kv.s5_skill_catalog(id),used_at bigint not null,ready_at bigint not null,active_until bigint not null,run_start bigint not null default 0,primary key(user_id,fleet_no,id),foreign key(user_id,fleet_no) references kv.map_fleets(user_id,fleet_no) on delete cascade);
-- One real route (rescue / scout / storm / relief delivery) per mission; no client-supplied destination/rewards.
alter table kv.map_fleets drop constraint map_fleets_status_check;
alter table kv.map_fleets add constraint map_fleets_status_check check(status in ('idle','travel','gather','combat','repair','rescued','capture','tow','building','upgrading','trade','contract','season','mission'));
create table kv.s5_missions(id uuid primary key default gen_random_uuid(),user_id uuid not null references auth.users(id) on delete cascade,fleet_no int not null,kind text not null check(kind in ('rescue','scout','storm','auria','help')),alliance_id uuid references kv.map_alliances(id) on delete set null,target text not null references kv.map_nodes(id),day_no bigint not null,eta bigint not null,completed bigint,foreign key(user_id,fleet_no) references kv.map_fleets(user_id,fleet_no) on delete cascade);
create index s5_missions_player on kv.s5_missions(user_id,day_no,kind);
create table kv.s5_reports(id uuid primary key references kv.s5_missions(id) on delete cascade,alliance_id uuid not null references kv.map_alliances(id) on delete cascade,target text not null references kv.map_nodes(id),at_ms bigint not null,summary jsonb not null);
create index s5_reports_alliance on kv.s5_reports(alliance_id,at_ms desc);
-- The arena is separate from owned ships. Ranked matches contain eight real players only; bots can never earn rank or rewards.
create table kv.s5_arena_queue(user_id uuid primary key references auth.users(id) on delete cascade,joined bigint not null,seen bigint not null);
create table kv.s5_arena(id uuid primary key default gen_random_uuid(),practice boolean not null,created bigint not null,ends bigint not null,last_ms bigint not null,score_a bigint not null default 0,score_b bigint not null default 0,finished bigint,winner int check(winner in (0,1,2)),season_no bigint not null);
create index s5_arena_finished_ranked on kv.s5_arena(finished) where not practice and finished is not null;
create index s5_arena_running on kv.s5_arena(ends) where finished is null;
create table kv.s5_arena_player(match_id uuid not null references kv.s5_arena(id) on delete cascade,slot int not null check(slot between 1 and 8),user_id uuid references auth.users(id) on delete set null,team int not null check(team in (1,2)),name text not null,station int not null default 0 check(station between 0 and 2),destination int not null default 0 check(destination between 0 and 2),arrival bigint not null default 0,hp int not null default 1200 check(hp between 0 and 1200),ready bigint not null default 0,respawn bigint not null default 0,damage bigint not null default 0,kills int not null default 0,is_bot boolean not null,primary key(match_id,slot),unique(match_id,user_id));
create index s5_arena_player_user on kv.s5_arena_player(user_id,match_id);
create table kv.s5_arena_rating(user_id uuid not null references auth.users(id) on delete cascade,season_no bigint not null,rating int not null default 1000,wins int not null default 0,losses int not null default 0,draws int not null default 0,primary key(user_id,season_no));
create index s5_arena_leaderboard on kv.s5_arena_rating(season_no,rating desc,user_id);
-- Wars are mutual, and award score from real combat only; no bypass of normal territorial attack rules.
create table kv.s5_wars(id uuid primary key default gen_random_uuid(),a uuid not null references kv.map_alliances(id) on delete cascade,b uuid not null references kv.map_alliances(id) on delete cascade,created bigint not null,begins bigint,ends bigint,status text not null check(status in ('invited','active','declined','finished')),score_a bigint not null default 0,score_b bigint not null default 0,truce_a boolean not null default false,truce_b boolean not null default false,check(a<>b));
create index s5_wars_a on kv.s5_wars(a,status);
create index s5_wars_b on kv.s5_wars(b,status);
create table kv.s5_war_log(war_id uuid not null references kv.s5_wars(id) on delete cascade,event_id text not null,user_id uuid not null references auth.users(id) on delete cascade,damage int not null,at_ms bigint not null,primary key(war_id,event_id));
create table kv.s5_navigation_vote(season_no bigint not null,user_id uuid not null references auth.users(id) on delete cascade,world_id text not null references kv.map_worlds(id),choice text not null check(choice in ('dispatcher','direct')),at_ms bigint not null,primary key(season_no,user_id));
create table kv.s5_port_work(season_no bigint not null,site text not null references kv.s4_season_sites(id),world_id text not null references kv.map_worlds(id),work int not null check(work between 0 and 300),primary key(season_no,site,world_id));
create table kv.s5_port_daily(user_id uuid not null references auth.users(id) on delete cascade,day_no bigint not null,n int not null,primary key(user_id,day_no));

create or replace function kv.s5_add(p_user uuid,t bigint,m text,p_target text,n bigint,event_id text default null) returns void language plpgsql security invoker set search_path='' as $$
begin
 if n<=0 or p_user is null then return;end if;
 if event_id is not null then
  insert into kv.s5_metric_events values(p_user,event_id,m,p_target) on conflict do nothing;
  if not found then return;end if;
 end if;
 insert into kv.s5_metrics as x values(p_user,case when t=0 then 0 else t/86400000 end,m,p_target,n) on conflict(user_id,day_no,metric,target) do update set count=x.count+excluded.count;
end $$;
create or replace function kv.s5_authority_events() returns trigger language plpgsql security invoker set search_path='' as $$
declare e jsonb; typ text; t bigint; p jsonb;eid text;k text;qty int; prevseq bigint;
begin
 if new.state=old.state then return new;end if;
 prevseq:=coalesce((old.state->>'seq')::bigint,0);
 if coalesce((new.state->>'seq')::bigint,0)<=prevseq then return new;end if;
 for e in select value from jsonb_array_elements(coalesce(new.state->'log','[]')) where (value->>'seq')::bigint>prevseq order by (value->>'seq')::bigint loop
  typ:=e->>'type';p:=coalesce(e->'p','{}');t:=least(kv.map_ms(),coalesce((e->>'t')::bigint,kv.map_ms()));eid:='city:'||(e->>'seq');
  if typ='chapter' then perform kv.s5_add(new.user_id,t,'chapter_completed','any',1,eid);
  elsif typ in ('build.done','shipyard.restored','academy.level') then perform kv.s5_add(new.user_id,t,'building_completed','any',1,eid);
  elsif typ='research.done' then perform kv.s5_add(new.user_id,t,'research_completed','any',1,eid);
  elsif typ='trip.arrived' then perform kv.s5_add(new.user_id,t,'flight_completed','any',1,eid);perform kv.s5_add(new.user_id,t,'route_completed','any',1,eid);
  elsif typ='market.done' then perform kv.s5_add(new.user_id,t,'contract_delivered','any',1,eid);if (p->>'id') like '%postal%' then perform kv.s5_add(new.user_id,t,'mail_delivered','any',1,eid);end if;
  elsif typ='run.landed' then perform kv.s5_add(new.user_id,0,'passenger_landed_repeatable','any',coalesce((p->>'rescued')::int,0),eid);
  elsif typ='engine.delivered' then perform kv.s5_add(new.user_id,t,'tow_completed','any',1,eid);
  elsif typ='cargo.unloaded' then null; -- Ordinary production is not expedition gathering.
  end if;
 end loop;
 return new;
end $$;
create trigger s5_authority_events after update of state on kv.authority_states for each row execute function kv.s5_authority_events();
-- Baseline: verifiable saved levels and chapter, no retroactive daily/weekly claims.
insert into kv.s5_metrics(user_id,day_no,metric,target,count)
select user_id,0,'chapter_completed','any',greatest(0,(state->>'chapter')::int-1) from kv.authority_states
union all select user_id,0,'building_completed','any',coalesce((select sum(greatest(0,value::int)) from jsonb_each_text(state->'b') where key not in ('hall','mast')),0)+greatest(0,(state->'b'->>'hall')::int-1) from kv.authority_states
union all select user_id,0,'research_completed','any',coalesce((select sum(value::int) from jsonb_each_text(coalesce(state->'tech','{}'))),0) from kv.authority_states
union all select user_id,0,'flight_completed','any',case when (state->>'chapter')::int>1 then 1 else 0 end from kv.authority_states
union all select user_id,0,'route_completed','any',case when (state->>'chapter')::int>1 then 1 else 0 end from kv.authority_states
union all select user_id,0,'passenger_landed_repeatable','any',coalesce((state->'run'->>'rescued')::int,0) from kv.authority_states;
create or replace function kv.s5_fleet_events() returns trigger language plpgsql security invoker set search_path='' as $$
declare q int;k text;t bigint;eid text;aid uuid;
begin
 t:=kv.map_ms();eid:='fleet:'||old.fleet_no||':'||old.started||':'||old.status;
 if old.status='gather' and new.status='idle' then
  for k in select unnest(array['wood','metal','crystal']) loop
   q:=coalesce((new.cargo->>k)::int,0)-coalesce((old.cargo->>k)::int,0);
   if q>0 then perform kv.s5_add(new.user_id,t,'resource_gathered',k,q,eid);if k='crystal' then perform kv.s5_add(new.user_id,t,'crystal_gathered','any',q,eid);end if;end if;
  end loop;
 elsif old.status in ('travel','tow','trade','contract','mission') and new.status='idle' then
  perform kv.s5_add(new.user_id,t,'flight_completed','any',1,eid);perform kv.s5_add(new.user_id,t,'route_completed','any',1,eid);
  if old.status='tow' then perform kv.s5_add(new.user_id,t,'tow_completed','any',1,eid);end if;
 elsif old.status='repair' and new.status='idle' then perform kv.s5_add(new.user_id,t,'ship_hp_repaired','any',greatest(0,new.hp-old.hp),eid);
 end if;
 if new.status='capture' and old.status<>'capture' and exists(select 1 from kv.map_targets x where x.node_id=new.node_id and x.kind='beacon') then
  perform kv.s5_add(new.user_id,t,'beacon_contested_or_won','any',1,'capture:'||new.node_id||':'||coalesce((select ends_ms::text from kv.map_capture where world_id=new.world_id and node_id=new.node_id),new.started::text));
 end if;
 return new;
end $$;
create trigger s5_fleet_events after update on kv.map_fleets for each row execute function kv.s5_fleet_events();
create or replace function kv.s5_prize_event() returns trigger language plpgsql security invoker set search_path='' as $$
declare k text;
begin
 select kind into k from kv.map_targets where node_id=new.node_id;
 if k in ('pirate','boss') then perform kv.s5_add(new.user_id,kv.map_ms(),case when k='pirate' then 'pirate_defeated' else 'boss_defeated' end,'any',1,'kill:'||new.world_id||':'||new.node_id||':'||new.generation);end if;
 return new;
end $$;
create trigger s5_prize_event after insert on kv.map_prizes for each row execute function kv.s5_prize_event();
create or replace function kv.s5_contract_event() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 if old.status='transit' and new.status='complete' then
  perform kv.s5_add(new.user_id,kv.map_ms(),'contract_delivered','any',1,'contract:'||new.id);perform kv.s5_add(new.user_id,kv.map_ms(),'alliance_contract_delivered','any',1,'contract:'||new.id);
  if new.contract_id like '%postal%' then perform kv.s5_add(new.user_id,kv.map_ms(),'mail_delivered','any',1,'contract:'||new.id);end if;
 end if;return new;
end $$;
create trigger s5_contract_event after update on kv.s4_contract_jobs for each row execute function kv.s5_contract_event();
create or replace function kv.s5_trade_event() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 if old.status='transit' and new.status='complete' then perform kv.s5_add(new.buyer,kv.map_ms(),'contract_delivered','any',1,'trade:'||new.id);perform kv.s5_add(new.seller,kv.map_ms(),'contract_delivered','any',1,'trade:'||new.id);end if;return new;
end $$;
create trigger s5_trade_event after update on kv.s4_trade for each row execute function kv.s5_trade_event();
create or replace function kv.s5_rally_event() returns trigger language plpgsql security invoker set search_path='' as $$
declare m record;
begin
 if new.status='battle' and old.status in ('forming','march') then for m in select user_id from kv.s4_rally_members where rally_id=new.id loop
  perform kv.s5_add(m.user_id,kv.map_ms(),'rally_completed','any',1,'rally:'||new.id);perform kv.s5_add(m.user_id,kv.map_ms(),'party_run_completed','any',1,'rally:'||new.id);
 end loop;end if;return new;
end $$;
create trigger s5_rally_event after update on kv.s4_rallies for each row execute function kv.s5_rally_event();
create or replace function kv.s5_beacon_event() returns trigger language plpgsql security invoker set search_path='' as $$
declare m record;
begin
 if new.owner is not null and new.vote_until is not null and new.vote_until is distinct from old.vote_until then
  for m in select distinct f.user_id from kv.map_fleets f join kv.map_members mm using(user_id) where f.world_id=new.world_id and f.node_id=new.active_node and f.status='capture' and f.hp>0 and mm.alliance_id=new.owner loop
   perform kv.s5_add(m.user_id,kv.map_ms(),'beacon_won','any',1,'beacon:'||new.id||':'||new.vote_until);perform kv.s5_add(m.user_id,kv.map_ms(),'beacon_contested_or_won','any',1,'beacon:'||new.id||':'||new.vote_until);
  end loop;
 end if;return new;
end $$;
create trigger s5_beacon_event after update on kv.map_beacons for each row execute function kv.s5_beacon_event();
create or replace function kv.s5_week(t bigint) returns bigint language sql immutable security invoker set search_path='' as $$ select (t/86400000+3)/7 $$;
create or replace function kv.s5_period(k text,t bigint) returns bigint language sql immutable security invoker set search_path='' as $$ select case when k='daily' then t/86400000 when k in ('weekly','rotating') then kv.s5_week(t) else 0 end $$;
create or replace function kv.s5_catalog_visible(c kv.s5_catalog,s jsonb,t bigint) returns boolean language sql stable security invoker set search_path='' as $$
 select (s->>'chapter')::int>=c.chapter_min and coalesce((s->'b'->>'hall')::int,1)>=c.hall_min and
 case c.kind when 'daily' then c.band=least(5,greatest(1,coalesce((s->'b'->>'hall')::int,1)))
 when 'weekly' then c.band=least(3,ceil(coalesce((s->'b'->>'hall')::numeric,1)*3/5)::int)
 when 'rotating' then c.band=5+mod(kv.s5_week(t)-kv.s5_week(1798588800000)+110000,11)
 else true end
$$;
create or replace function kv.s5_progress(p_user uuid,c kv.s5_catalog,t bigint,s jsonb) returns bigint language sql stable security invoker set search_path='' as $$
 select case when c.kind='season' then greatest(0,least(c.target_count,(s->>'chapter')::int-c.chapter_min))
 else coalesce((select sum(m.count) from kv.s5_metrics m where m.user_id=p_user and m.metric=c.metric and (c.target_id='any' or m.target=c.target_id)
 and (c.kind='achievement' or c.kind='daily' and m.day_no=t/86400000 or c.kind in ('weekly','rotating') and m.day_no between kv.s5_week(t)*7-3 and kv.s5_week(t)*7+3)),0) end
$$;
create or replace function kv.s5_grant(p_user uuid,r jsonb) returns void language plpgsql security invoker set search_path='' as $$
declare k text;n int;
begin
 foreach k in array array['wood','metal','crystal'] loop n:=coalesce((r->>k)::int,0);if n>0 then perform kv.s4_credit(p_user,k,n);end if;end loop;
 n:=coalesce((r->>'xp')::int,0);if n>0 then update kv.authority_states set state=jsonb_set(state,'{xp}',to_jsonb(coalesce((state->>'xp')::int,0)+n)),revision=revision+1,updated_at=clock_timestamp() where user_id=p_user;end if;
end $$;
create or replace function kv.s5_rewards(p_user uuid,t bigint,s jsonb,act text,args jsonb) returns jsonb language plpgsql security invoker set search_path='' as $$
declare c kv.s5_catalog;k text;per bigint;g text;l kv.s5_login;r jsonb;d bigint:=t/86400000;next_n int;
begin
 if act='login_claim' then
  if (s->>'chapter')::int<4 then perform kv.map_fail('STAGE5_LOCKED');end if;
  select * into l from kv.s5_login where user_id=p_user for update;
  if found and l.last_day>=d then perform kv.map_fail('REWARD_CLAIMED');end if;
  next_n:=coalesce(l.streak,0)+1;
  select reward into r from kv.s5_login_catalog where day_index=1+mod(next_n-1,7);
  insert into kv.s5_login values(p_user,d,next_n) on conflict(user_id) do update set last_day=excluded.last_day,streak=excluded.streak;
  perform kv.s5_grant(p_user,r);return jsonb_build_object('ok',true,'code','LOGIN_REWARD');
 end if;
 select * into c from kv.s5_catalog where id=args->>'id';
 if not found or c.reward is null or not kv.s5_catalog_visible(c,s,t) then perform kv.map_fail('REWARD_LOCKED');end if;
 per:=kv.s5_period(c.kind,t);g:=case when c.kind in ('daily','weekly') then c.metric||':'||c.target_id else c.id end;
 if c.previous_id is not null and not exists(select 1 from kv.s5_claims where user_id=p_user and kind='achievement' and catalog_id=c.previous_id) then perform kv.map_fail('REWARD_PREVIOUS');end if;
 if kv.s5_progress(p_user,c,t,s)<c.target_count then perform kv.map_fail('REWARD_INCOMPLETE');end if;
 insert into kv.s5_claims values(p_user,c.kind,per,g,c.id,t) on conflict do nothing;
 if not found then perform kv.map_fail('REWARD_CLAIMED');end if;
 perform kv.s5_grant(p_user,c.reward);
 return jsonb_build_object('ok',true,'code','LIVEOPS_REWARD');
end $$;

create or replace function kv.s5_arena_finish(m kv.s5_arena,t bigint) returns void language plpgsql security invoker set search_path='' as $$
declare w int; p record; won boolean;
begin
 if m.finished is not null then return;end if;
 w:=case when m.score_a>m.score_b then 1 when m.score_b>m.score_a then 2 else 0 end;
 update kv.s5_arena set finished=t,winner=w where id=m.id and finished is null;
 if not found or m.practice then return;end if;
 for p in select * from kv.s5_arena_player where match_id=m.id and user_id is not null and not is_bot order by user_id loop
  won:=p.team=w and p.respawn<=m.ends;
  insert into kv.s5_arena_rating as r(user_id,season_no,rating,wins,losses,draws) values(p.user_id,m.season_no,1000+case when p.respawn>m.ends then -25 when w=0 then 0 when won then 25 else -25 end,case when won then 1 else 0 end,case when p.respawn>m.ends or w<>0 and not won then 1 else 0 end,case when w=0 and p.respawn<=m.ends then 1 else 0 end)
  on conflict(user_id,season_no) do update set rating=greatest(0,r.rating+excluded.rating-1000),wins=r.wins+excluded.wins,losses=r.losses+excluded.losses,draws=r.draws+excluded.draws;
 end loop;
end $$;
create or replace function kv.s5_arena_shot(m uuid,actor int,enemy int,t bigint) returns int language plpgsql security invoker set search_path='' as $$
declare p kv.s5_arena_player;o kv.s5_arena_player;h int;d int;
begin
 select * into p from kv.s5_arena_player where match_id=m and slot=actor;
 select * into o from kv.s5_arena_player where match_id=m and slot=enemy;
 if p.hp<=0 or p.station=0 or p.arrival>t or p.ready>t or o.hp<=0 or o.station<>p.station or o.arrival>t or o.team=p.team or o.slot is null then return 0;end if;
 d:=least(o.hp,3*kv.map_damage(85,35));h:=o.hp-d;
 update kv.s5_arena_player set hp=h,respawn=case when h<=0 then t+15000 else respawn end,station=case when h<=0 then 0 else station end,destination=case when h<=0 then 0 else destination end,arrival=case when h<=0 then 0 else arrival end where match_id=m and slot=enemy;
 update kv.s5_arena_player set ready=t+6000,damage=damage+d,kills=kills+case when h<=0 then 1 else 0 end where match_id=m and slot=actor;
 return d;
end $$;
create or replace function kv.s5_arena_tick(mid uuid,t bigint) returns void language plpgsql security invoker set search_path='' as $$
declare m kv.s5_arena;at_ms bigint;stop_ms bigint;cut bigint;st int;sides int;side int;bot record;e int;dest int;
begin
 perform pg_advisory_xact_lock(hashtextextended('kv_s5_arena',0));
 select * into m from kv.s5_arena where id=mid;
 if not found or m.finished is not null then return;end if;
 stop_ms:=least(t,m.ends);at_ms:=m.last_ms;
 while at_ms+2000<=stop_ms or at_ms<stop_ms and stop_ms=m.ends loop
  cut:=least(stop_ms,at_ms+2000);
  -- Accrue using positions during the completed interval, then process movement and respawns.
  for st in 1..2 loop
   select count(distinct team),min(team) into sides,side from kv.s5_arena_player where match_id=mid and station=st and hp>0 and arrival<=at_ms;
   if sides=1 then if side=1 then m.score_a:=m.score_a+cut-at_ms;else m.score_b:=m.score_b+cut-at_ms;end if;end if;
  end loop;
  update kv.s5_arena_player set hp=1200,respawn=0,station=0,destination=0,arrival=0,ready=cut where match_id=mid and hp=0 and respawn>0 and respawn<=cut;
  update kv.s5_arena_player set station=destination,arrival=0 where match_id=mid and arrival>0 and arrival<=cut and hp>0;
  if m.practice then
   for bot in select * from kv.s5_arena_player where match_id=mid and is_bot and hp>0 and arrival=0 order by slot loop
    if bot.station=0 then dest:=1+mod(bot.slot+((cut-m.created)/30000)::int,2);update kv.s5_arena_player set destination=dest,arrival=cut+8000 where match_id=mid and slot=bot.slot;
    elsif bot.ready<=cut then
     select slot into e from kv.s5_arena_player where match_id=mid and team<>bot.team and station=bot.station and hp>0 and arrival=0 order by hp,slot limit 1;
     if e is not null then perform kv.s5_arena_shot(mid,bot.slot,e,cut);
     elsif mod((cut-m.created)/2000+bot.slot,15)=0 then update kv.s5_arena_player set station=0,destination=3-bot.station,arrival=cut+8000 where match_id=mid and slot=bot.slot;end if;
    end if;
   end loop;
  end if;
  at_ms:=cut;
 end loop;
 update kv.s5_arena set last_ms=at_ms,score_a=m.score_a,score_b=m.score_b where id=mid;
 if stop_ms=m.ends then perform kv.s5_arena_finish(m,m.ends);end if;
end $$;
create or replace function kv.s5_arena_match(p_user uuid,t bigint) returns uuid language sql stable security invoker set search_path='' as $$
 select p.match_id from kv.s5_arena_player p join kv.s5_arena m on m.id=p.match_id where p.user_id=p_user and m.finished is null order by m.created desc limit 1
$$;
create or replace function kv.s5_arena_tick_user(p_user uuid,t bigint) returns void language plpgsql security invoker set search_path='' as $$
declare mid uuid;q record;i int:=0;members uuid[];
begin
 -- Avoid a cross-world lock for ordinary map polls when not queued or in a match.
 mid:=kv.s5_arena_match(p_user,t);
 if mid is null and not exists(select 1 from kv.s5_arena_queue where user_id=p_user) then return;end if;
 perform pg_advisory_xact_lock(hashtextextended('kv_s5_arena',0));
 if mid is not null then perform kv.s5_arena_tick(mid,t);return;end if;
 update kv.s5_arena_queue set seen=t where user_id=p_user;
 delete from kv.s5_arena_queue where seen<t-60000;
 select array_agg(user_id) into members from (select user_id from kv.s5_arena_queue order by joined,user_id limit 8) q;
 if coalesce(array_length(members,1),0)<8 then return;end if;
 insert into kv.s5_arena(practice,created,ends,last_ms,season_no) values(false,t,t+600000,t,kv.tech_season_no(t)) returning id into mid;
 for q in select u.user_id,coalesce(ar.rating,1000) rating,s.state->>'name' name from unnest(members) u(user_id) join kv.authority_states s using(user_id) left join kv.s5_arena_rating ar on ar.user_id=u.user_id and ar.season_no=kv.tech_season_no(t) order by rating desc,u.user_id loop
  i:=i+1;insert into kv.s5_arena_player(match_id,slot,user_id,team,name,is_bot) values(mid,i,q.user_id,case when i in (1,4,5,8) then 1 else 2 end,q.name,false);
 end loop;
 delete from kv.s5_arena_queue where user_id=any(members);
end $$;
create or replace function kv.s5_arena_command(p_user uuid,t bigint,s jsonb,act text,args jsonb) returns jsonb language plpgsql security invoker set search_path='' as $$
declare mid uuid;m kv.s5_arena;p kv.s5_arena_player;i int;d int;nm text;
begin
 if (s->>'chapter')::int<4 then perform kv.map_fail('STAGE5_LOCKED');end if;
 perform pg_advisory_xact_lock(hashtextextended('kv_s5_arena',0));
 mid:=kv.s5_arena_match(p_user,t);if mid is not null then perform kv.s5_arena_tick(mid,t);end if;
 mid:=kv.s5_arena_match(p_user,t);
 if act in ('arena_queue','arena_practice') then
  if mid is not null then perform kv.map_fail('ARENA_ACTIVE');end if;
  if act='arena_queue' then
   insert into kv.s5_arena_queue values(p_user,t,t) on conflict(user_id) do update set seen=excluded.seen;
   perform kv.s5_arena_tick_user(p_user,t);return jsonb_build_object('ok',true,'code','ARENA_QUEUED');
  end if;
  delete from kv.s5_arena_queue where user_id=p_user;
  insert into kv.s5_arena(practice,created,ends,last_ms,season_no) values(true,t,t+600000,t,kv.tech_season_no(t)) returning id into mid;
  insert into kv.s5_arena_player(match_id,slot,user_id,team,name,is_bot) values(mid,1,p_user,1,s->>'name',false);
  for i in 2..8 loop insert into kv.s5_arena_player(match_id,slot,team,name,is_bot) values(mid,i,case when i<=4 then 1 else 2 end,'Бот '||i,true);end loop;
  return jsonb_build_object('ok',true,'code','ARENA_STARTED');
 elsif act='arena_cancel' then delete from kv.s5_arena_queue where user_id=p_user;return jsonb_build_object('ok',true,'code','ARENA_CANCELLED');
 end if;
 if mid is null then perform kv.map_fail('ARENA_MISSING');end if;
 select * into m from kv.s5_arena where id=mid;select * into p from kv.s5_arena_player where match_id=mid and user_id=p_user;
 if act='arena_leave' then
  if m.practice then update kv.s5_arena set finished=t,winner=0 where id=mid;
  else update kv.s5_arena_player set hp=0,station=0,destination=0,arrival=0,respawn=m.ends+1 where match_id=mid and slot=p.slot;end if;
  return jsonb_build_object('ok',true,'code','ARENA_LEFT');
 end if;
 if p.hp<=0 or p.arrival>t then perform kv.map_fail('ARENA_BUSY');end if;
 if act='arena_move' then
  if args->>'station' not in ('0','1','2') then perform kv.map_fail('BAD_TARGET');end if;
  i:=(args->>'station')::int;if i=p.station then perform kv.map_fail('BAD_TARGET');end if;
  update kv.s5_arena_player set destination=i,station=0,arrival=t+8000 where match_id=mid and slot=p.slot;
  return jsonb_build_object('ok',true,'code','ARENA_MOVING','duration',8000);
 elsif act='arena_attack' then
  if args->>'slot' not in ('1','2','3','4','5','6','7','8') then perform kv.map_fail('BAD_TARGET');end if;
  d:=kv.s5_arena_shot(mid,p.slot,(args->>'slot')::int,t);if d<=0 then perform kv.map_fail('ARENA_BUSY');end if;
  return jsonb_build_object('ok',true,'code','ARENA_SHOT','damage',d);
 end if;
 perform kv.map_fail('BAD_REQUEST');return '{}'::jsonb;
end $$;
create or replace function kv.s5_arena_status(p_user uuid,t bigint) returns jsonb language sql stable security invoker set search_path='' as $$
 with mine as (select m.*,p.slot myslot from kv.s5_arena_player p join kv.s5_arena m on m.id=p.match_id where p.user_id=p_user order by m.created desc limit 1)
 select jsonb_build_object('queued',exists(select 1 from kv.s5_arena_queue where user_id=p_user),'queueCount',(select count(*) from kv.s5_arena_queue where seen>=t-60000),
 'match',(select jsonb_build_object('id',m.id,'practice',m.practice,'ends',m.ends,'finished',m.finished,'winner',m.winner,'a',m.score_a,'b',m.score_b,'mine',m.myslot,'players',
 (select jsonb_agg(jsonb_build_object('slot',p.slot,'name',p.name,'team',p.team,'station',p.station,'destination',p.destination,'arrival',p.arrival,'hp',p.hp,'ready',p.ready,'respawn',p.respawn,'damage',p.damage,'kills',p.kills,'bot',p.is_bot) order by p.slot) from kv.s5_arena_player p where p.match_id=m.id)) from mine m),
 'rank',coalesce((select to_jsonb(x)-'user_id'-'season_no' from kv.s5_arena_rating x where x.user_id=p_user and x.season_no=kv.tech_season_no(t)),jsonb_build_object('rating',1000,'wins',0,'losses',0,'draws',0)),
 'ranking',coalesce((select jsonb_agg(to_jsonb(x)) from (select s.state->>'name' name,r.rating,r.wins,r.losses,r.draws,r.user_id=p_user mine from kv.s5_arena_rating r join kv.authority_states s using(user_id) where r.season_no=kv.tech_season_no(t) order by r.rating desc,r.wins desc,r.user_id limit 30) x),'[]'),
 'cup',coalesce((select jsonb_agg(to_jsonb(x)) from (select s.state->>'name' name,count(*) filter(where m.winner=p.team and p.respawn<=m.ends) wins,count(*) played,p.user_id=p_user mine from kv.s5_arena m join kv.s5_arena_player p on m.id=p.match_id join kv.authority_states s on s.user_id=p.user_id where not m.practice and m.finished is not null and m.finished>=(kv.s5_week(t)*7-3)*86400000 and m.finished<(kv.s5_week(t)*7+4)*86400000 group by p.user_id,s.state->>'name' order by wins desc,played asc,p.user_id limit 30) x),'[]'))
$$;

create or replace function kv.s5_mission_start(p_user uuid,p_fleet int,t bigint,s jsonb,f kv.map_fleets,a uuid,p_kind text) returns jsonb language plpgsql security invoker set search_path='' as $$
declare n record;target text;route1 jsonb;route2 jsonb;route jsonb;d1 bigint;d bigint;st kv.map_ship_stats;speed numeric;j uuid;ch int:=(s->>'chapter')::int;cost int;
begin
 if p_kind not in ('rescue','scout','storm','auria','help') then perform kv.map_fail('BAD_TARGET');end if;
 if ch<4 or p_kind='storm' and ch<8 or p_kind='auria' and ch<10 or p_kind in ('scout','help') and a is null then perform kv.map_fail('MISSION_LOCKED');end if;
 if f.node_id<>f.home or f.status<>'idle' or f.hp<=0 or f.until_ms>t or kv.map_cargo_sum(f.cargo)>0 then perform kv.map_fail('AT_HOME_REQUIRED');end if;
 if (select count(*) from kv.s5_missions where user_id=p_user and day_no=t/86400000 and kv.s5_missions.kind=p_kind)>=4 then perform kv.map_fail('MISSION_LIMIT');end if;
 if p_kind='auria' and coalesce((s->'items'->>'mail_crate')::int,0)<1 then perform kv.map_fail('CONTRACT_ITEMS');end if;
 if p_kind='storm' and f.hp<150 then perform kv.map_fail('REPAIR_REQUIRED');end if;
 if p_kind='help' and (s->'w'->>'wood')::int<40 then perform kv.map_fail('NOT_ENOUGH_RESOURCES');end if;
 st:=kv.s4_ship(p_user,p_fleet,f.tier,s,kv.tech_extras(p_user,t));speed:=st.speed*(1+kv.tech_bonus(s,kv.tech_extras(p_user,t),'base_speed_bonus'));
 -- Existing graph, chapter locks and route restrictions; only a real reachable node is chosen.
 for n in select m.id from kv.map_nodes m cross join (select x,z from kv.map_nodes where id=f.home) h where m.id<>f.home and kv.map_allowed(m.id,ch)
  and (p_kind='rescue' and m.kind in ('story_station','starter_hub') or p_kind='scout' and exists(select 1 from kv.map_targets x where x.node_id=m.id and x.kind='pirate')
    or p_kind='storm' and m.id like '%_stop_storm_gate' or p_kind='auria' and m.id like '%:front_gate'
    or p_kind='help' and exists(select 1 from kv.map_city_slots cs join kv.map_members mm using(user_id) where cs.world_id=f.world_id and cs.node_id=m.id and mm.alliance_id=a and cs.user_id<>p_user))
  order by (m.x-h.x)^2+(m.z-h.z)^2,m.id limit 12 loop
  route1:=kv.map_route(f.world_id,f.home,n.id,ch,speed,a);route2:=kv.map_route(f.world_id,n.id,f.home,ch,speed,a);
  if route1 is not null and route2 is not null then target:=n.id;exit;end if;
 end loop;
 if target is null then perform kv.map_fail('NO_ROUTE');end if;
 d1:=(route1->-1->>'ms')::bigint+case when p_kind='rescue' and kv.s5_skill_level(p_user,p_fleet,'tikhon')>=18 then 6800 else 8000 end;d:=d1+(route2->-1->>'ms')::bigint;
 select route1||jsonb_agg(jsonb_set(e.value,'{ms}',to_jsonb((e.value->>'ms')::bigint+d1)) order by nr) into route from jsonb_array_elements(route2) with ordinality e(value,nr);
 if p_kind='auria' then update kv.authority_states set state=jsonb_set(s,'{items,mail_crate}',to_jsonb((s->'items'->>'mail_crate')::int-1)),revision=revision+1,updated_at=clock_timestamp() where user_id=p_user;
 elsif p_kind='help' then perform kv.s4_pay(p_user,s,40,0,0);end if;
 insert into kv.s5_missions(user_id,fleet_no,kind,alliance_id,target,day_no,eta) values(p_user,p_fleet,p_kind,a,target,t/86400000,t+d) returning id into j;
 update kv.map_fleets set status='mission',started=t,until_ms=t+d,path=route,payload=jsonb_build_object('mission',j) where user_id=p_user and fleet_no=p_fleet;
 return jsonb_build_object('ok',true,'code','MISSION_STARTED','duration',d,'mission',j);
end $$;
create or replace function kv.s5_mission_finish(f kv.map_fleets,t bigint) returns void language plpgsql security invoker set search_path='' as $$
declare m kv.s5_missions;c record;ally uuid;hit int:=0;eid text;reward int:=30;data jsonb;
begin
 select * into m from kv.s5_missions where id::text=f.payload->>'mission' and user_id=f.user_id and fleet_no=f.fleet_no and completed is null for update;
 if found then
  eid:='mission:'||m.id;
  if m.kind='rescue' then perform kv.s5_add(f.user_id,t,'passenger_landed_repeatable','any',6,eid);reward:=40;
  elsif m.kind='storm' then hit:=least(f.hp-1,100);perform kv.s5_add(f.user_id,t,'storm_passed','any',1,eid);reward:=50;
  elsif m.kind='auria' then perform kv.s5_add(f.user_id,t,'auria_contract_delivered','any',1,eid);perform kv.s5_add(f.user_id,t,'contract_delivered','any',1,eid);perform kv.s5_add(f.user_id,t,'mail_delivered','any',1,eid);reward:=50;
  elsif m.kind='scout' then
   if m.alliance_id is not null and exists(select 1 from kv.map_members where user_id=f.user_id and alliance_id=m.alliance_id) then
    select jsonb_build_object('kind',x.kind,'remaining',coalesce(v.remaining,(x.config->>'hp')::int),'generation',coalesce(v.generation,1)) into data from kv.map_targets x left join kv.map_target_state v on v.node_id=x.node_id and v.world_id=f.world_id where x.node_id=m.target;
    insert into kv.s5_reports values(m.id,m.alliance_id,m.target,t,coalesce(data,'{}'));perform kv.s5_add(f.user_id,t,'intel_shared','any',1,eid);
   else reward:=0;end if;
  elsif m.kind='help' then
   select cs.user_id into ally from kv.map_city_slots cs join kv.map_members mm using(user_id) where cs.world_id=f.world_id and cs.node_id=m.target and mm.alliance_id=m.alliance_id;
   if ally is not null then perform kv.s4_credit(ally,'wood',40);perform kv.s5_add(f.user_id,t,'alliance_help_applied','any',1,eid);
   else perform kv.s4_credit(f.user_id,'wood',40);reward:=0;end if;
  end if;
  if reward>0 then perform kv.s4_credit(f.user_id,'wood',reward);perform kv.s4_credit(f.user_id,'metal',reward/2);perform kv.s4_captain_xp(f.user_id,f.fleet_no,10);end if;
  update kv.s5_missions set completed=t where id=m.id;
 end if;
 update kv.map_fleets set status='idle',node_id=home,hp=greatest(0,hp-greatest(hit,0)),path='[]',started=0,until_ms=0,payload='{}' where user_id=f.user_id and fleet_no=f.fleet_no;
end $$;
create or replace function kv.s5_front_supply(p_user uuid,p_fleet int,t bigint,s jsonb) returns jsonb language plpgsql security invoker set search_path='' as $$
declare d kv.s4_season_deploy;n int;w int;gain int;
begin
 perform kv.s4_season_tick(t);
 select * into d from kv.s4_season_deploy where user_id=p_user and fleet_no=p_fleet and season_no=kv.tech_season_no(t) and arrival_ms<=t and hp>0 and leave_ms is null;
 if not found or (s->>'chapter')::int<9 then perform kv.map_fail('MISSION_LOCKED');end if;
 if exists(select 1 from kv.s4_season_deploy o where o.season_no=d.season_no and o.site=d.site and o.world_id<>d.world_id and o.hp>0 and o.arrival_ms<=t and o.leave_ms is null) then perform kv.map_fail('PORT_CONTESTED');end if;
 select coalesce(work,0) into w from kv.s5_port_work where season_no=d.season_no and site=d.site and world_id=d.world_id;
 if coalesce(w,0)>=300 then perform kv.map_fail('PORT_COMPLETE');end if;
 select coalesce(p.n,0) into n from kv.s5_port_daily p where user_id=p_user and day_no=t/86400000;
 if coalesce(n,0)>=3 then perform kv.map_fail('MISSION_LIMIT');end if;
 gain:=least(20,300-coalesce(w,0));perform kv.s4_pay(p_user,s,20,10,0);
 insert into kv.s5_port_daily as p values(p_user,t/86400000,1) on conflict(user_id,day_no) do update set n=p.n+1;
 insert into kv.s5_port_work as p values(d.season_no,d.site,d.world_id,gain) on conflict(season_no,site,world_id) do update set work=p.work+excluded.work;
 perform kv.s5_add(p_user,t,'shared_port_work_accepted','any',gain,null);
 -- Every completed 100-work stage contributes ten thousand ms-equivalent score, exactly once.
 if (coalesce(w,0)+gain)/100>coalesce(w,0)/100 then
  insert into kv.s4_season_scores as z values(d.season_no,d.site,d.world_id,10000) on conflict(season_no,site,world_id) do update set score=z.score+excluded.score;
 end if;
 return jsonb_build_object('ok',true,'code','PORT_WORK','work',gain);
end $$;

create or replace function kv.s5_war_tick(t bigint) returns void language sql security invoker set search_path='' as $$
 update kv.s5_wars set status=case when status='active' then 'finished' else 'declined' end where status in ('active','invited') and coalesce(ends,created+86400000)<=t
$$;
create or replace function kv.s5_war_command(p_user uuid,t bigint,s jsonb,p_a uuid,act text,args jsonb) returns jsonb language plpgsql security invoker set search_path='' as $$
declare w kv.s5_wars;foe uuid;other_leader uuid;g kv.map_alliances;me kv.map_members;
begin
 if p_a is null or (s->>'chapter')::int<6 then perform kv.map_fail('WAR_LOCKED');end if;
 select * into me from kv.map_members where user_id=p_user;if me.role<>'leader' then perform kv.map_fail('LEADER_ONLY');end if;
 perform pg_advisory_xact_lock(hashtextextended('kv_s5_war',0));perform kv.s5_war_tick(t);
 if act='war_invite' then
  select id into foe from kv.map_alliances where id::text=args->>'alliance' and id<>p_a;
  if foe is null then perform kv.map_fail('BAD_TARGET');end if;
  if exists(select 1 from kv.s5_wars where status in ('active','invited') and (p_a=s5_wars.a or p_a=s5_wars.b or foe=s5_wars.a or foe=s5_wars.b)) then perform kv.map_fail('WAR_BUSY');end if;
  insert into kv.s5_wars(a,b,created,status) values(p_a,foe,t,'invited');
  return jsonb_build_object('ok',true,'code','WAR_INVITED');
 end if;
 select * into w from kv.s5_wars where id::text=args->>'war' and p_a in (s5_wars.a,s5_wars.b);
 if not found then perform kv.map_fail('WAR_MISSING');end if;
 if act='war_accept' and w.status='invited' and w.b=p_a then
  update kv.s5_wars set status='active',begins=t,ends=t+86400000 where id=w.id;
  return jsonb_build_object('ok',true,'code','WAR_STARTED');
 elsif act='war_decline' and w.status='invited' then update kv.s5_wars set status='declined' where id=w.id;return jsonb_build_object('ok',true,'code','WAR_DECLINED');
 elsif act='war_truce' and w.status='active' then
  update kv.s5_wars set truce_a=truce_a or w.a=p_a,truce_b=truce_b or w.b=p_a where id=w.id returning * into w;
  if w.truce_a and w.truce_b then
   update kv.s5_wars set status='finished',ends=t where id=w.id;
   -- Real mutually signed truce; only leaders who agreed receive the diplomacy counter.
   for g in select * from kv.map_alliances where id in(w.a,w.b) loop perform kv.s5_add(g.leader,t,'treaty_fulfilled','any',1,'truce:'||least(w.a::text,w.b::text)||':'||greatest(w.a::text,w.b::text)||':'||(t/86400000));end loop;
  end if;return jsonb_build_object('ok',true,'code','WAR_TRUCE');
 end if;
 perform kv.map_fail('WAR_MISSING');return '{}'::jsonb;
end $$;
create or replace function kv.s5_war_damage(p_user uuid,enemy uuid,t bigint,hit int,eid text) returns void language plpgsql security invoker set search_path='' as $$
declare own_a uuid;foe_a uuid;w kv.s5_wars;
begin
 if hit<=0 or enemy is null then return;end if;
 select alliance_id into own_a from kv.map_members where user_id=p_user;select alliance_id into foe_a from kv.map_members where user_id=enemy;
 if own_a is null or foe_a is null or own_a=foe_a then return;end if;
 if not exists(select 1 from kv.s5_wars where status='active' and ends>t and ((a=own_a and b=foe_a) or (a=foe_a and b=own_a))) then return;end if;
 perform pg_advisory_xact_lock(hashtextextended('kv_s5_war',0));
 select * into w from kv.s5_wars where status='active' and ends>t and ((a=own_a and b=foe_a) or (a=foe_a and b=own_a));
 if not found then return;end if;
 insert into kv.s5_war_log values(w.id,eid,p_user,hit,t) on conflict do nothing;
 if found then update kv.s5_wars set score_a=score_a+case when w.a=own_a then hit else 0 end,score_b=score_b+case when w.b=own_a then hit else 0 end where id=w.id;end if;
end $$;
create or replace function kv.s5_vote(p_user uuid,t bigint,s jsonb,f kv.map_fleets,choice text) returns jsonb language plpgsql security invoker set search_path='' as $$
begin
 if (s->>'chapter')::int<19 then perform kv.map_fail('VOTE_LOCKED');end if;
 if choice not in ('dispatcher','direct') then perform kv.map_fail('BAD_REQUEST');end if;
 insert into kv.s5_navigation_vote values(kv.tech_season_no(t),p_user,f.world_id,choice,t) on conflict do nothing;
 if not found then perform kv.map_fail('VOTE_CAST');end if;
 return jsonb_build_object('ok',true,'code','NAV_VOTED');
end $$;

create or replace function kv.s5_skill_level(p_user uuid,p_fleet int,cap text) returns int language sql stable security invoker set search_path='' as $$
 select coalesce((select kv.s4_caplevel(c.xp) from kv.map_fleets f join kv.s4_captains c on c.user_id=f.user_id and c.id=f.captain_id where f.user_id=p_user and f.fleet_no=p_fleet and c.id=cap),0)
$$;
create or replace function kv.s5_buff(p_user uuid,p_fleet int,sk text,t bigint) returns boolean language sql stable security invoker set search_path='' as $$
 select exists(select 1 from kv.s5_skill_state x join kv.s5_skill_catalog c on c.id=x.id where x.user_id=p_user and x.fleet_no=p_fleet and x.id=sk and x.active_until>t and kv.s5_skill_level(p_user,p_fleet,c.captain_id)>0)
$$;
create or replace function kv.s5_sight(p_user uuid,p_fleet int,t bigint) returns int language sql stable security invoker set search_path='' as $$
 select (case when kv.s5_skill_level(p_user,p_fleet,'nika')>=1 then 15 else 0 end+
 case when kv.s5_skill_level(p_user,p_fleet,'mira')>=1 then 15 else 0 end+
 case when kv.s5_buff(p_user,p_fleet,'nika_hidden_star',t) then 80 else 0 end+
 case when kv.s5_buff(p_user,p_fleet,'mira_signal',t) then 15 else 0 end+
 case when kv.s5_buff(p_user,p_fleet,'mira_echo',t) then 60 else 0 end)
$$;
create or replace function kv.s5_tow_factor(p_user uuid,p_fleet int) returns numeric language sql stable security invoker set search_path='' as $$
 select 1+case when kv.s5_skill_level(p_user,p_fleet,'bram')>=1 then .10 else 0 end+case when kv.s5_skill_level(p_user,p_fleet,'bram')>=18 then .20 else 0 end+case when kv.s5_skill_level(p_user,p_fleet,'klim')>=1 then .10 else 0 end
$$;
create or replace function kv.s5_shorten(f kv.map_fleets,t bigint,factor numeric) returns bigint language plpgsql security invoker set search_path='' as $$
declare elapsed bigint:=greatest(0,t-f.started);p jsonb;route jsonb;d bigint;
begin
 if f.until_ms<=t or jsonb_array_length(f.path)<2 then perform kv.map_fail('SKILL_CONTEXT');end if;
 -- Preserve current position and elapsed path. Only future legs become shorter.
 p:=kv.map_position(f,t);
 select coalesce(jsonb_agg(e.value order by e.nr),'[]')||jsonb_build_array(jsonb_build_object('x',p->'x','z',p->'z','node',f.node_id,'ms',elapsed)) into route from jsonb_array_elements(f.path) with ordinality e(value,nr) where (e.value->>'ms')::bigint<elapsed;
 select route||jsonb_agg(jsonb_set(e.value,'{ms}',to_jsonb(elapsed+greatest(1,ceil(((e.value->>'ms')::bigint-elapsed)*factor)::bigint))) order by e.nr) into route from jsonb_array_elements(f.path) with ordinality e(value,nr) where (e.value->>'ms')::bigint>elapsed;
 d:=(route->-1->>'ms')::bigint+f.started;
 update kv.map_fleets set path=route,until_ms=d where user_id=f.user_id and fleet_no=f.fleet_no;
 if f.status='mission' then update kv.s5_missions set eta=d where id::text=f.payload->>'mission';end if;
 return d-t;
end $$;
create or replace function kv.s5_skill(p_user uuid,p_fleet int,t bigint,s jsonb,f kv.map_fleets,a uuid,args jsonb) returns jsonb language plpgsql security invoker set search_path='' as $$
declare k kv.s5_skill_catalog;old kv.s5_skill_state;target kv.map_fleets;target_user uuid;slot int;d kv.s4_season_deploy;o kv.s4_season_deploy;st kv.map_ship_stats;ts jsonb;heal int:=0;span bigint:=0;effect_ms bigint:=0;cool int;lv int;
begin
 select * into k from kv.s5_skill_catalog c where c.id=args->>'skill' and c.slot='active';
 if not found then perform kv.map_fail('BAD_TARGET');end if;
 lv:=kv.s5_skill_level(p_user,p_fleet,k.captain_id);
 if lv<k.unlock_captain_level then perform kv.map_fail('SKILL_LOCKED');end if;
 if f.status in ('building','upgrading','trade','contract','repair') or f.hp<=0 and f.status not in ('season','rescued') then perform kv.map_fail('SKILL_CONTEXT');end if;
 if exists(select 1 from kv.s4_rally_members where user_id=p_user and fleet_no=p_fleet) then perform kv.map_fail('RALLY_MEMBER');end if;
 if exists(select 1 from kv.s5_skill_state x where x.user_id=p_user and x.id=k.id and x.ready_at>t) then perform kv.map_fail('SKILL_COOLDOWN');end if;
 select * into old from kv.s5_skill_state where user_id=p_user and fleet_no=p_fleet and id=k.id;
 if k.id='nika_quiet_passage' and old.run_start=f.started and f.started>0 then perform kv.map_fail('SKILL_USED');end if;
 cool:=greatest(15,k.cooldown_s);effect_ms:=k.duration_s*1000;
 -- Target is an owned/consenting alliance fleet at the same location, never an arbitrary account.
 if args->>'targetFleet' not in ('1','2','3') then perform kv.map_fail('BAD_TARGET');end if;
 slot:=(args->>'targetFleet')::int;
 if coalesce(args->>'target','')='' or args->>'target'=f.home then target_user:=p_user;
 else select cs.user_id into target_user from kv.map_city_slots cs join kv.map_members mm using(user_id) where cs.world_id=f.world_id and cs.node_id=args->>'target' and mm.alliance_id=a and a is not null;end if;
 if target_user is null then perform kv.map_fail('BAD_TARGET');end if;
 select * into target from kv.map_fleets where user_id=target_user and fleet_no=slot;
 if not found then perform kv.map_fail('BAD_TARGET');end if;
 if k.id='nika_quiet_passage' then
  if f.status<>'travel' then perform kv.map_fail('SKILL_CONTEXT');end if;
  span:=kv.s5_shorten(f,t,.80);cool:=60;
 elsif k.id='bram_tow_boost' or k.id='bram_station_guard' then
  if f.status not in ('tow','rescued') then perform kv.map_fail('SKILL_CONTEXT');end if;
  span:=kv.s5_shorten(f,t,case when k.id='bram_tow_boost' then .80 else .90 end);
 elsif k.id='tikhon_rescue_launch' then
  if target.status not in ('rescued','mission') or target.status='mission' and not exists(select 1 from kv.s5_missions where id::text=target.payload->>'mission' and kind='rescue') then perform kv.map_fail('SKILL_CONTEXT');end if;
  if (target.user_id<>p_user or target.fleet_no<>p_fleet) and ((kv.map_position(target,t)->>'x')::numeric-(kv.map_position(f,t)->>'x')::numeric)^2+((kv.map_position(target,t)->>'z')::numeric-(kv.map_position(f,t)->>'z')::numeric)^2>24^2 then perform kv.map_fail('SKILL_CONTEXT');end if;
  span:=kv.s5_shorten(target,t,.75);
 elsif k.id in ('iva_field_repair','iva_hull_patch','tikhon_triage') then
  if k.id='iva_hull_patch' then target:=f;slot:=p_fleet;target_user:=p_user;end if;
  if f.status='season' then
   perform kv.s4_season_tick(t);
   select * into d from kv.s4_season_deploy where user_id=p_user and fleet_no=p_fleet and hp>0 and arrival_ms<=t and leave_ms is null;
   select * into o from kv.s4_season_deploy where user_id=target_user and fleet_no=slot and hp>0 and arrival_ms<=t and leave_ms is null;
   if d.id is null or o.id is null or d.site<>o.site or d.world_id<>o.world_id or d.season_no<>o.season_no then perform kv.map_fail('SKILL_CONTEXT');end if;
   heal:=least(o.max_hp-o.hp,ceil(o.max_hp*k.effect_value*(case when kv.s5_skill_level(target_user,slot,'iva')>=18 then 1.05 else 1 end))::int);
   if heal<=0 then perform kv.map_fail('FULL_HP');end if;
   update kv.s4_season_deploy set hp=hp+heal where id=o.id;
  else
   if f.status not in ('idle','combat','capture') or target.status not in ('idle','combat','capture') or target.hp<=0 or target.node_id<>f.node_id or target.node_id=target.home then perform kv.map_fail('SKILL_CONTEXT');end if;
   select state into ts from kv.authority_states where user_id=target_user;st:=kv.s4_ship(target_user,slot,target.tier,ts,kv.tech_extras(target_user,t));
   heal:=least(st.hp-target.hp,ceil(st.hp*k.effect_value*(case when kv.s5_skill_level(target_user,slot,'iva')>=18 then 1.05 else 1 end))::int);
   if heal<=0 then perform kv.map_fail('FULL_HP');end if;update kv.map_fleets set hp=hp+heal where user_id=target_user and fleet_no=slot;
  end if;
  perform kv.s5_add(p_user,t,'ship_hp_repaired','any',heal,'skill:'||p_fleet||':'||k.id||':'||t);
 elsif k.id='klim_intercept' then
  if f.status='travel' then span:=kv.s5_shorten(f,t,.90);elsif f.status not in ('idle','combat','capture') or f.node_id=f.home then perform kv.map_fail('SKILL_CONTEXT');end if;
 elsif k.id='klim_decoy' then
  if f.status not in ('idle','combat','capture') or f.node_id=f.home then perform kv.map_fail('SKILL_CONTEXT');end if;effect_ms:=10000;
 elsif k.id in ('nika_hidden_star','mira_signal','mira_echo') then
  if f.status='season' or f.node_id=f.home and f.status='idle' then perform kv.map_fail('SKILL_CONTEXT');end if;
  if k.id='mira_echo' then effect_ms:=60000;end if;
 else perform kv.map_fail('BAD_REQUEST');end if;
 insert into kv.s5_skill_state values(p_user,p_fleet,k.id,t,t+cool*1000,t+effect_ms,f.started) on conflict(user_id,fleet_no,id) do update set used_at=excluded.used_at,ready_at=excluded.ready_at,active_until=excluded.active_until,run_start=excluded.run_start;
 return jsonb_build_object('ok',true,'code','SKILL_USED_OK','healed',heal,'duration',span);
end $$;

create or replace function kv.s5_status(p_user uuid,t bigint,s jsonb,f kv.map_fleets,p_a uuid) returns jsonb language sql stable security invoker set search_path='' as $$
 with total as (select metric,coalesce(target,'*') target,coalesce(sum(count),0) life,coalesce(sum(count) filter(where day_no=t/86400000),0) today,coalesce(sum(count) filter(where day_no between kv.s5_week(t)*7-3 and kv.s5_week(t)*7+3),0) week from kv.s5_metrics where user_id=p_user group by grouping sets ((metric,target),(metric)))
 select jsonb_build_object(
 'goals',coalesce((select jsonb_agg(jsonb_build_object('id',c.id,'n',case when c.kind='season' then greatest(0,least(c.target_count,(s->>'chapter')::int-c.chapter_min)) when c.kind='achievement' then coalesce(z.life,0) when c.kind='daily' then coalesce(z.today,0) else coalesce(z.week,0) end,'open',kv.s5_catalog_visible(c,s,t),'claimed',exists(select 1 from kv.s5_claims cl where cl.user_id=p_user and cl.kind=c.kind and cl.period=kv.s5_period(c.kind,t) and cl.group_key=case when c.kind in ('daily','weekly') then c.metric||':'||c.target_id else c.id end),'previous',c.previous_id is null or exists(select 1 from kv.s5_claims cl where cl.user_id=p_user and cl.kind='achievement' and cl.catalog_id=c.previous_id)) order by c.id)
  from kv.s5_catalog c left join total z on z.metric=c.metric and z.target=case when c.target_id='any' then '*' else c.target_id end where c.kind not in ('daily','weekly') or kv.s5_catalog_visible(c,s,t)),'[]'),
 'nextDay',(t/86400000+1)*86400000,'nextWeek',(kv.s5_week(t)*7+4)*86400000,'rotation',5+mod(kv.s5_week(t)-kv.s5_week(1798588800000)+110000,11),
 'login',jsonb_build_object('claimed',coalesce((select last_day=t/86400000 from kv.s5_login where user_id=p_user),false),'day',1+mod(coalesce((select streak from kv.s5_login where user_id=p_user),0),7)),
 'skills',coalesce((select jsonb_agg(jsonb_build_object('id',c.id,'level',kv.s5_skill_level(p_user,f.fleet_no,c.captain_id),'ready',coalesce((select max(ready_at) from kv.s5_skill_state where user_id=p_user and id=c.id),0),'active',coalesce((select active_until from kv.s5_skill_state where user_id=p_user and fleet_no=f.fleet_no and id=c.id),0)) order by c.id) from kv.s5_skill_catalog c),'[]'),
 'missions',coalesce((select jsonb_agg(to_jsonb(x)) from (select m.id,m.kind,m.target,m.fleet_no fleet,m.eta,m.completed from kv.s5_missions m where m.user_id=p_user and (m.day_no=t/86400000 or m.completed is null) order by eta desc limit 30) x),'[]'),
 'reports',coalesce((select jsonb_agg(to_jsonb(x)) from (select r.target,r.at_ms,r.summary from kv.s5_reports r where r.alliance_id=p_a order by r.at_ms desc limit 15) x),'[]'),
 'arena',kv.s5_arena_status(p_user,t),
 'warList',coalesce((select jsonb_agg(jsonb_build_object('id',w.id,'a',ga.tag,'b',gb.tag,'worldA',ga.world_id,'worldB',gb.world_id,'mineA',w.a=p_a,'status',case when w.status='active' and w.ends<=t then 'finished' when w.status='invited' and w.created+86400000<=t then 'declined' else w.status end,'scoreA',w.score_a,'scoreB',w.score_b,'ends',w.ends,'created',w.created,'truceA',w.truce_a,'truceB',w.truce_b) order by w.created desc) from (select * from kv.s5_wars where p_a in(s5_wars.a,s5_wars.b) order by created desc limit 20) w join kv.map_alliances ga on ga.id=w.a join kv.map_alliances gb on gb.id=w.b),'[]'),
 'guilds',case when p_a is null then '[]'::jsonb else coalesce((select jsonb_agg(to_jsonb(x)) from (select id,tag,name,world_id world from kv.map_alliances where id<>p_a order by world_id,tag limit 100) x),'[]') end,
 'portWork',coalesce((select jsonb_agg(jsonb_build_object('site',site,'world',world_id,'work',work)) from kv.s5_port_work where season_no=kv.tech_season_no(t)),'[]'),
 'portToday',coalesce((select n from kv.s5_port_daily where user_id=p_user and day_no=t/86400000),0),
 'vote',jsonb_build_object('choice',(select choice from kv.s5_navigation_vote where user_id=p_user and season_no=kv.tech_season_no(t)),
 'counts',coalesce((select jsonb_object_agg(choice,n) from (select choice,count(*) n from kv.s5_navigation_vote where season_no=kv.tech_season_no(t) group by choice) v),'{}'),
 'previous',case when (select count(*) from kv.s5_navigation_vote where season_no=kv.tech_season_no(t)-1 and choice='dispatcher')>(select count(*) from kv.s5_navigation_vote where season_no=kv.tech_season_no(t)-1 and choice='direct') then 'dispatcher' when (select count(*) from kv.s5_navigation_vote where season_no=kv.tech_season_no(t)-1 and choice='direct')>(select count(*) from kv.s5_navigation_vote where season_no=kv.tech_season_no(t)-1 and choice='dispatcher') then 'direct' else 'mixed' end))
$$;

create or replace function kv.map_position(f kv.map_fleets,t bigint) returns jsonb language plpgsql stable security invoker set search_path='' as $$
declare a jsonb;b jsonb; i int; q numeric; n record;elapsed bigint:=greatest(0,t-f.started);
begin
 if f.status in ('travel','tow','rescued','trade','contract','mission') and jsonb_array_length(f.path)>1 then
  for i in 1..jsonb_array_length(f.path)-1 loop
   a:=f.path->(i-1);b:=f.path->i;
   if elapsed<=(b->>'ms')::bigint or i=jsonb_array_length(f.path)-1 then
    q:=greatest(0,least(1,(elapsed-(a->>'ms')::bigint)::numeric/greatest(1,(b->>'ms')::bigint-(a->>'ms')::bigint)));
    return jsonb_build_object('x',(a->>'x')::numeric+q*((b->>'x')::numeric-(a->>'x')::numeric),'z',(a->>'z')::numeric+q*((b->>'z')::numeric-(a->>'z')::numeric));
   end if;
  end loop;
 end if;
 select x,z into n from kv.map_nodes where id=f.node_id;return jsonb_build_object('x',n.x,'z',n.z);
end $$;
create or replace function kv.s4_ship(p_user uuid,p_fleet int,p_tier int,s jsonb,x jsonb) returns kv.map_ship_stats language plpgsql stable security invoker set search_path='' as $$
declare st kv.map_ship_stats;f kv.map_fleets;skill text;lv int;v numeric;crew numeric;
begin
 st:=kv.tech_ship(p_tier,s,x);
 select * into f from kv.map_fleets where user_id=p_user and fleet_no=p_fleet;
 if not found then return st;end if;
 select cat.bonus,kv.s4_caplevel(c.xp) into skill,lv from kv.s4_captains c join kv.s4_captain_catalog cat using(id) where c.user_id=p_user and c.id=f.captain_id;
 v:=case when lv is not null then .025+.004*lv else 0 end;
 crew:=.025*f.crew_level;
 st.hp:=floor(st.hp*(1+case when skill='hp' then v else 0 end+case when f.crew_kind='engineers' then crew else 0 end))::int;
 st.attack:=floor(st.attack*(1+case when skill='attack' then v else 0 end+case when f.crew_kind='marines' then crew else 0 end))::int;
 st.armor:=floor(st.armor*(1+case when skill='armor' then v else 0 end+case when f.crew_kind='engineers' then crew else 0 end))::int;
 st.speed:=floor(st.speed*(1+case when skill='speed' then v else 0 end+case when f.crew_kind='navigator' then crew else 0 end))::int;
 st.cargo:=floor(st.cargo*(1+case when skill='cargo' then v else 0 end+case when f.crew_kind='traders' then crew else 0 end))::int;
 -- Helper skills and time-limited combat bonuses belong only to the assigned captain.
 if kv.s5_skill_level(p_user,p_fleet,'nika')>=18 then st.speed:=greatest(1,round(st.speed*1.05)::int);end if;
 if kv.s5_buff(p_user,p_fleet,'klim_intercept',kv.map_ms()) then st.speed:=greatest(1,round(st.speed*1.15)::int);end if;
 if kv.s5_buff(p_user,p_fleet,'klim_decoy',kv.map_ms()) then st.armor:=ceil(st.armor*1.25)::int;end if;
 if kv.s5_skill_level(p_user,p_fleet,'mira')>=18 then st.attack:=greatest(1,ceil(st.attack*1.02)::int);end if;
 return st;
end $$;
create or replace function kv.map_rescue_slot(p_user uuid,t bigint,p_fleet int) returns void language plpgsql security invoker set search_path='' as $$
declare f kv.map_fleets;a record;b record;c jsonb;s jsonb;d bigint;mods jsonb;lost_fraction numeric;
begin
 select * into f from kv.map_fleets where user_id=p_user and fleet_no=p_fleet;select x,z into a from kv.map_nodes where id=f.node_id;select x,z into b from kv.map_nodes where id=f.home;
 select state into s from kv.authority_states where user_id=p_user;
 mods:=kv.tech_extras(p_user,t);lost_fraction:=.2*(1-kv.tech_bonus(s,mods,'rescue_loss_reduction'));
 d:=ceil(30000*greatest(.25,1-kv.tech_bonus(s,mods,'emergency_return_time_reduction')-kv.tech_bonus(s,mods,'crew_recovery_time_reduction')-.04*coalesce((s->'b'->>'infirmary')::int,0)-case when kv.s5_skill_level(p_user,p_fleet,'tikhon')>=1 then .20 else 0 end))::bigint;
 c:=jsonb_build_object('wood',(f.cargo->>'wood')::int-floor((f.cargo->>'wood')::int*lost_fraction)::int,'metal',(f.cargo->>'metal')::int-floor((f.cargo->>'metal')::int*lost_fraction)::int,'crystal',(f.cargo->>'crystal')::int-floor((f.cargo->>'crystal')::int*lost_fraction)::int);
 update kv.map_fleets set status='rescued',hp=0,started=t,until_ms=t+d,cargo=c,payload='{}',
 path=jsonb_build_array(jsonb_build_object('node',f.node_id,'x',a.x,'z',a.z,'ms',0),jsonb_build_object('node',f.home,'x',b.x,'z',b.z,'ms',d)),updated_at=clock_timestamp() where user_id=p_user and fleet_no=p_fleet;
end $$;
create or replace function kv.map_settle_slot(p_user uuid,t bigint,p_fleet int) returns void language plpgsql security invoker set search_path='' as $$
declare f kv.map_fleets; cfg jsonb; v kv.map_target_state; q int; r text; dest text; st kv.map_ship_stats; beacon text;
begin
 select * into f from kv.map_fleets where user_id=p_user and fleet_no=p_fleet for update;
 if not found or f.status in ('idle','capture','season') or f.until_ms>t then return;end if;
 if f.status='mission' then
  perform kv.s5_mission_finish(f,t);
 elsif f.status='trade' then
  perform kv.s4_trade_settle(f,t);
 elsif f.status='contract' then
  perform kv.s4_contract_settle(f,t);
 elsif f.status in ('building','upgrading') then
  select * into st from kv.s4_ship(p_user,p_fleet,case when f.status='upgrading' then (f.payload->>'tier')::int else f.tier end,(select state from kv.authority_states where user_id=p_user),kv.tech_extras(p_user,t));
  update kv.map_fleets set tier=st.tier,hp=st.hp,status='idle',started=0,until_ms=0,payload='{}' where user_id=p_user and fleet_no=p_fleet;
 elsif f.status in ('travel','tow','rescued') then
  dest:=f.path->-1->>'node';
  if f.status='tow' then
   beacon:=f.payload->>'beacon';
   update kv.map_beacons set active_node=dest,tow_target=null,tow_until=null,towing=null where world_id=f.world_id and id=beacon and towing=f.user_id and tow_target=dest and tow_until>=f.until_ms;
  end if;
  update kv.map_fleets set status='idle',node_id=dest,path='[]',started=0,until_ms=0,payload='{}',updated_at=clock_timestamp() where user_id=p_user and fleet_no=p_fleet;
 elsif f.status='gather' then
  select config into cfg from kv.map_targets where node_id=f.node_id and kind='resource';select * into st from kv.s4_ship(p_user,p_fleet,f.tier,(select state from kv.authority_states where user_id=p_user),kv.tech_extras(p_user,t));
  v:=kv.map_spawn(f.world_id,f.node_id,t);r:=cfg->>'resource';q:=least(v.remaining,st.cargo-kv.map_cargo_sum(f.cargo),(f.payload->>'amount')::int);
  -- Reservation generation: a fleet cannot reopen a respawned node with stale timer.
  if v.generation<>(f.payload->>'gen')::int then q:=0;end if;q:=greatest(0,q);
  perform kv.tech_earn(p_user,f.until_ms,q/20);perform kv.s4_captain_xp(p_user,p_fleet,q/10);
  update kv.map_target_state set remaining=remaining-q,respawn_ms=case when remaining-q=0 and remaining>0 then t+(cfg->>'respawn')::int*1000 else respawn_ms end where world_id=f.world_id and node_id=f.node_id;
  update kv.map_fleets set status='idle',started=0,until_ms=0,payload='{}',cargo=jsonb_set(cargo,array[r],to_jsonb((cargo->>r)::int+q)),updated_at=clock_timestamp() where user_id=p_user and fleet_no=p_fleet;
 elsif f.status='repair' then
  select * into st from kv.s4_ship(p_user,p_fleet,f.tier,(select state from kv.authority_states where user_id=p_user),kv.tech_extras(p_user,t));update kv.map_fleets set status='idle',hp=st.hp,started=0,until_ms=0,payload='{}',updated_at=clock_timestamp() where user_id=p_user and fleet_no=p_fleet;
 else
  update kv.map_fleets set status='idle',started=0,until_ms=0,payload='{}',updated_at=clock_timestamp() where user_id=p_user and fleet_no=p_fleet;
 end if;
end $$;
create or replace function kv.s4_contract_start(p_user uuid,p_fleet int,t bigint,p_code text,s jsonb,f kv.map_fleets,a uuid) returns jsonb language plpgsql security invoker set search_path='' as $$
declare c kv.s4_contract_catalog;st kv.map_ship_stats;mods jsonb;first text;second text;n record;route1 jsonb;route2 jsonb;route3 jsonb;route jsonb;speed numeric;d1 bigint;d2 bigint;d bigint;j uuid;amount int;
begin
 if a is null then perform kv.map_fail('JOIN_ALLIANCE');end if;
 select * into c from kv.s4_contract_catalog where id=p_code;
 if not found then perform kv.map_fail('BAD_TARGET');end if;
 if (s->>'chapter')::int<c.chapter or coalesce((s->'b'->>'hall')::int,0)<c.hall or coalesce((s->'b'->>'market')::int,0)<1 then perform kv.map_fail('CONTRACT_LOCKED');end if;
 if f.node_id<>f.home or f.status<>'idle' or f.hp<=0 or f.until_ms>t or kv.map_cargo_sum(f.cargo)>0 then perform kv.map_fail('AT_HOME_REQUIRED');end if;
 if exists(select 1 from kv.s4_contract_jobs where alliance_id=a and contract_id=c.id and day_no=t/86400000) then perform kv.map_fail('CONTRACT_DONE');end if;
 if (select count(*) from kv.s4_contract_jobs where alliance_id=a and status='transit')>=8 then perform kv.map_fail('CONTRACT_LIMIT');end if;
 amount:=coalesce((s->'items'->>c.item)::int,0);if amount<c.qty then perform kv.map_fail('CONTRACT_ITEMS');end if;
 mods:=kv.tech_extras(p_user,t);st:=kv.s4_ship(p_user,p_fleet,f.tier,s,mods);speed:=(case when kv.s5_skill_level(p_user,p_fleet,'klim')>=18 then 1.10 else 1 end)*st.speed*(1+kv.tech_bonus(s,mods,'base_speed_bonus'))*(1+kv.tech_bonus(s,mods,'peaceful_route_speed_bonus'));
 -- Choose two actual reachable neutral delivery points near the port; both stops are traversed.
 for n in select m.id from kv.map_nodes m cross join (select x,z from kv.map_nodes where id=f.home) h where m.kind not in ('city_slot') and m.id<>f.home and exists(select 1 from kv.map_targets x where x.node_id=m.id and x.kind in ('resource','claim')) and kv.map_allowed(m.id,(s->>'chapter')::int) order by (m.x-h.x)^2+(m.z-h.z)^2,m.id limit 12 loop
  if first is null then route1:=kv.map_route(f.world_id,f.home,n.id,(s->>'chapter')::int,speed,a);if route1 is not null then first:=n.id;end if;
  else route2:=kv.map_route(f.world_id,first,n.id,(s->>'chapter')::int,speed,a);route3:=kv.map_route(f.world_id,n.id,f.home,(s->>'chapter')::int,speed,a);if route2 is not null and route3 is not null then second:=n.id;exit;end if;end if;
 end loop;
 if first is null or second is null then perform kv.map_fail('NO_ROUTE');end if;
 d1:=(route1->-1->>'ms')::bigint+1000;d2:=d1+(route2->-1->>'ms')::bigint+1000;d:=d2+(route3->-1->>'ms')::bigint;
 select route1||jsonb_agg(jsonb_set(e.value,'{ms}',to_jsonb((e.value->>'ms')::bigint+d1)) order by nr) into route from jsonb_array_elements(route2) with ordinality e(value,nr);
 select route||jsonb_agg(jsonb_set(e.value,'{ms}',to_jsonb((e.value->>'ms')::bigint+d2)) order by nr) into route from jsonb_array_elements(route3) with ordinality e(value,nr);
 update kv.authority_states set state=jsonb_set(s,array['items',c.item],to_jsonb(amount-c.qty)),revision=revision+1,updated_at=clock_timestamp() where user_id=p_user;
 insert into kv.s4_contract_jobs(world_id,alliance_id,user_id,fleet_no,contract_id,day_no,first_stop,second_stop,eta) values(f.world_id,a,p_user,p_fleet,c.id,t/86400000,first,second,t+d) returning id into j;
 update kv.map_fleets set status='contract',started=t,until_ms=t+d,path=route,payload=jsonb_build_object('contract',j) where user_id=p_user and fleet_no=p_fleet;
 return jsonb_build_object('ok',true,'code','CONTRACT_DEPARTED','duration',d);
end $$;
create or replace function kv.map_live_slot(p_user uuid,t bigint,p_fleet int) returns jsonb language plpgsql security invoker set search_path='' as $$
declare f kv.map_fleets; st kv.map_ship_stats; s jsonb; ch int; a uuid; p jsonb; hx int; hz int; sight numeric; home_sight numeric;mods jsonb;
begin
 select * into f from kv.map_fleets where user_id=p_user and fleet_no=p_fleet;
 select state into s from kv.authority_states where user_id=p_user;ch:=(s->>'chapter')::int; mods:=kv.tech_extras(p_user,t);select * into st from kv.s4_ship(p_user,p_fleet,f.tier,s,mods); sight:=60+kv.tech_bonus(s,mods,'sight_bonus_units')+kv.s5_sight(p_user,p_fleet,t);home_sight:=sight+5*coalesce((s->'b'->>'tower')::int,0);
 select alliance_id into a from kv.map_members where user_id=p_user;
 p:=kv.map_position(f,t);select x,z into hx,hz from kv.map_nodes where id=f.home;
 return jsonb_build_object('serverTime',t,'chapter',ch,'world',f.world_id,'wallet',s->'w','research',kv.tech_status(p_user,t,s),'stage4',kv.s4_status(p_user,t,s,f,a),'stage5',kv.s5_status(p_user,t,s,f,a),'fleets',(select jsonb_agg(kv.s4_fleet_json(fl,t,s,mods) order by fl.fleet_no) from kv.map_fleets fl where fl.user_id=p_user),
 'fleet',kv.s4_fleet_json(f,t,s,mods),
 'prizes',coalesce((select jsonb_build_object('wood',coalesce(sum(wood),0),'metal',coalesce(sum(metal),0),'crystal',coalesce(sum(crystal),0),'xp',coalesce(sum(xp),0)) from kv.map_prizes where user_id=p_user and wood+metal+crystal+xp>0),'{}'::jsonb),
 'targets',coalesce((select jsonb_agg(jsonb_build_object('node',n.id,'kind',m.kind,'config',m.config,
  'remaining',case when v.remaining is null or (v.remaining=0 and v.respawn_ms<=t) then coalesce((m.config->>'capacity')::int,(m.config->>'hp')::int) else v.remaining end,
  'respawn',case when v.respawn_ms>t then v.respawn_ms else 0 end))
  from kv.map_targets m join kv.map_nodes n on n.id=m.node_id join kv.map_regions r on r.id=n.region_id
  left join kv.map_target_state v on v.world_id=f.world_id and v.node_id=m.node_id
  where m.kind in ('resource','pirate','boss') and greatest(n.chapter,r.chapter,coalesce((m.config->>'chapter')::int,0))<=ch
   and (((n.x-(p->>'x')::numeric)^2+(n.z-(p->>'z')::numeric)^2<=sight^2) or ((n.x-hx)::bigint^2+(n.z-hz)::bigint^2<=home_sight^2))),'[]'::jsonb),
 'others',coalesce((select jsonb_agg(x.j) from (select jsonb_build_object('no',o.fleet_no,'home',o.home,'node',o.node_id,'name',os.state->>'name','school',os.state->>'school','hp',least(o.hp,ss.hp),'maxHp',ss.hp,'tier',o.tier,'status',o.status,'position',pos.v,'alliance',ga.tag,'hostile',a is not null and gm.alliance_id is not null and a<>gm.alliance_id) j
  from kv.map_fleets o join kv.authority_states os using(user_id) cross join lateral kv.s4_ship(o.user_id,o.fleet_no,o.tier,os.state,kv.tech_extras(o.user_id,t)) ss left join kv.map_members gm using(user_id) left join kv.map_alliances ga on ga.id=gm.alliance_id cross join lateral (select kv.map_position(o,t) v) pos
  where o.world_id=f.world_id and o.user_id<>p_user and o.status<>'season' and (o.node_id<>o.home or o.status in ('travel','tow','trade','contract','rescued','mission'))
  and (((pos.v->>'x')::numeric-(p->>'x')::numeric)^2+((pos.v->>'z')::numeric-(p->>'z')::numeric)^2<=sight^2
       or ((pos.v->>'x')::numeric-hx)^2+((pos.v->>'z')::numeric-hz)^2<=home_sight^2)
  order by o.home,o.fleet_no limit 60) x),'[]'::jsonb),
 'alliance', (select jsonb_build_object('tag',g.tag,'name',g.name,'role',m.role,'count',(select count(*) from kv.map_members mm where mm.alliance_id=g.id),
 'members',(select jsonb_agg(jsonb_build_object('home',cs.node_id,'name',st2.state->>'name','role',mm.role) order by mm.role,cs.node_id) from kv.map_members mm join kv.map_city_slots cs using(user_id) join kv.authority_states st2 using(user_id) where mm.alliance_id=g.id))
  from kv.map_members m join kv.map_alliances g on g.id=m.alliance_id where m.user_id=p_user),
 'alliances',coalesce((select jsonb_agg(x.j) from (select jsonb_build_object('tag',g.tag,'name',g.name,'count',(select count(*) from kv.map_members m where m.alliance_id=g.id)) j from kv.map_alliances g where g.world_id=f.world_id order by g.tag limit 100) x),'[]'::jsonb),
 'claims',coalesce((select jsonb_agg(jsonb_build_object('node',m.node_id,'radius',m.config->'radius','site',m.config->'site','owner',g.tag,'mine',c.owner=a)) from kv.map_targets m left join kv.map_claims c on c.world_id=f.world_id and c.node_id=m.node_id left join kv.map_alliances g on g.id=c.owner where m.kind='claim' and kv.map_allowed(m.node_id,ch)),'[]'::jsonb),
 'beacons',coalesce((select jsonb_agg(jsonb_build_object('id',b.id,'node',b.active_node,'owner',g.tag,'mine',b.owner=a,'candidates',bc.candidates,'voteUntil',b.vote_until,'towUntil',b.tow_until,'towTarget',b.tow_target,'voted',(select v.choice from kv.map_votes v where v.world_id=f.world_id and v.beacon_id=b.id and v.user_id=p_user))) from kv.map_beacons b join kv.map_beacon_catalog bc on bc.id=b.id left join kv.map_alliances g on g.id=b.owner where b.world_id=f.world_id and bc.chapter<=ch and kv.map_allowed(b.active_node,ch)),'[]'::jsonb),
 'capture',coalesce((select jsonb_agg(jsonb_build_object('node',c.node_id,'end',c.ends_ms,'scores',coalesce((select jsonb_object_agg(g.tag,(v.value)::bigint) from jsonb_each_text(c.scores) v join kv.map_alliances g on g.id=v.key::uuid),'{}'::jsonb))) from kv.map_capture c where c.world_id=f.world_id and kv.map_allowed(c.node_id,ch)),'[]'::jsonb),
 'shortcuts',coalesce((select jsonb_agg(jsonb_build_array(e.a,e.b,e.kind)) from kv.map_edges e join kv.map_beacons b on b.world_id=f.world_id and b.id||'|'||b.active_node=e.condition_id where e.condition='active_beacon_stop' and e.a<e.b and e.chapter<=ch and kv.map_allowed(e.a,ch) and kv.map_allowed(e.b,ch)),'[]'::jsonb)
 );
end $$;
create or replace function kv.s4_rally_command(p_user uuid,p_fleet int,t bigint,p_action text,p_args jsonb,s jsonb,f kv.map_fleets,a uuid) returns jsonb language plpgsql security invoker set search_path='' as $$
<<rally>>
declare r kv.s4_rallies;m kv.s4_rally_members;ff kv.map_fleets;enemy kv.map_fleets;st kv.map_ship_stats;est kv.map_ship_stats;ss jsonb;es jsonb;mods jsonb;emods jsonb;trg kv.map_targets;sp kv.map_target_state;
 route jsonb;d bigint;slow bigint:=0;damage int;lost int;total int:=0;loss int:=0;ehp int;cnt int:=0;bk kv.map_beacons;own uuid;beacon_kind text;
begin
 if a is null then perform kv.map_fail('JOIN_ALLIANCE');end if;
 if (s->>'chapter')::int<6 or coalesce((s->'b'->>'command')::int,0)<1 then perform kv.map_fail('RALLY_LOCKED');end if;
 if p_action='rally_create' then
  if f.status<>'idle' or f.hp<=0 or f.until_ms>t then perform kv.map_fail('FLEET_BUSY');end if;
  if exists(select 1 from kv.s4_rally_members where user_id=p_user and fleet_no=p_fleet) then perform kv.map_fail('RALLY_MEMBER');end if;
  if exists(select 1 from kv.s4_rallies where leader=p_user and status in ('forming','march','battle')) then perform kv.map_fail('RALLY_MEMBER');end if;
  if not exists(select 1 from kv.map_targets where node_id=p_args->>'node' and kind in ('pirate','boss','claim','beacon')) or not kv.map_allowed(p_args->>'node',(s->>'chapter')::int) then perform kv.map_fail('BAD_TARGET');end if;
  if exists(select 1 from kv.map_nodes where id=f.node_id and kind='city_slot') then perform kv.map_fail('RALLY_NEUTRAL');end if;
  insert into kv.s4_rallies(world_id,alliance_id,leader,leader_fleet,stage,target,created,deadline) values(f.world_id,a,p_user,p_fleet,f.node_id,p_args->>'node',t,t+600000) returning * into r;
  insert into kv.s4_rally_members values(r.id,p_user,p_fleet);
  return jsonb_build_object('ok',true,'code','RALLY_CREATED','rally',r.id);
 end if;
 select * into r from kv.s4_rallies where id::text=p_args->>'rally' and world_id=f.world_id and alliance_id=a and status in ('forming','march','battle') for update;
 if not found then perform kv.map_fail('RALLY_MISSING');end if;
 if p_action='rally_join' then
  if r.status<>'forming' or r.deadline<=t or f.node_id<>r.stage or f.status<>'idle' or f.hp<=0 or f.until_ms>t then perform kv.map_fail('RALLY_STAGE');end if;
  if exists(select 1 from kv.s4_rally_members where (user_id=p_user and fleet_no=p_fleet) or (rally_id=r.id and user_id=p_user)) then perform kv.map_fail('RALLY_MEMBER');end if;
  if (select count(*) from kv.s4_rally_members where rally_id=r.id)>=least(8,3+coalesce((select (state->'b'->>'alliance')::int from kv.authority_states where user_id=r.leader),0)) then perform kv.map_fail('RALLY_FULL');end if;
  if not kv.map_allowed(r.target,(s->>'chapter')::int) then perform kv.map_fail('MAP_LOCKED');end if;
  insert into kv.s4_rally_members values(r.id,p_user,p_fleet);
  return jsonb_build_object('ok',true,'code','RALLY_JOINED');
 end if;
 if p_action='rally_leave' then
  if r.status='march' then perform kv.map_fail('FLEET_BUSY');end if;
  if not exists(select 1 from kv.s4_rally_members where rally_id=r.id and user_id=p_user and fleet_no=p_fleet) then perform kv.map_fail('RALLY_MISSING');end if;
  if r.leader=p_user then update kv.s4_rallies set status='cancelled' where id=r.id;delete from kv.s4_rally_members where rally_id=r.id;
  else delete from kv.s4_rally_members where rally_id=r.id and user_id=p_user and fleet_no=p_fleet;end if;
  return jsonb_build_object('ok',true,'code','RALLY_LEFT');
 end if;
 if r.leader<>p_user then perform kv.map_fail('LEADER_ONLY');end if;
 if p_action='rally_launch' then
  if r.status<>'forming' or (select count(*) from kv.s4_rally_members where rally_id=r.id)<2 then perform kv.map_fail('RALLY_NEED_TWO');end if;
  for m in select * from kv.s4_rally_members where rally_id=r.id order by user_id loop
   select * into ff from kv.map_fleets where user_id=m.user_id and fleet_no=m.fleet_no for update;
   select state into ss from kv.authority_states where user_id=ff.user_id;
   if ff.node_id<>r.stage or ff.status<>'idle' or ff.hp<=0 or ff.until_ms>t or not exists(select 1 from kv.map_members mm where mm.user_id=ff.user_id and mm.alliance_id=a) then perform kv.map_fail('RALLY_STAGE');end if;
   if not kv.map_allowed(r.target,(ss->>'chapter')::int) then perform kv.map_fail('MAP_LOCKED');end if;
   if r.target<>r.stage then
    mods:=kv.tech_extras(ff.user_id,t);st:=kv.s4_ship(ff.user_id,ff.fleet_no,ff.tier,ss,mods);
    route:=kv.map_route(ff.world_id,ff.node_id,r.target,(ss->>'chapter')::int,st.speed*(1+kv.tech_bonus(ss,mods,'base_speed_bonus'))*(1+kv.tech_bonus(ss,mods,'peaceful_route_speed_bonus')),a);
    if route is null or jsonb_array_length(route)<2 then perform kv.map_fail('NO_ROUTE');end if;
    d:=(route->-1->>'ms')::bigint;slow:=greatest(slow,d);
    update kv.map_fleets set status='travel',started=t,until_ms=t+d,path=route,payload='{}' where user_id=ff.user_id and fleet_no=ff.fleet_no;
   end if;
  end loop;
  -- Keep all group arrivals synchronized to the slowest route, preserving route shape.
  if slow>0 then
   update kv.map_fleets f2 set path=(select jsonb_agg(jsonb_set(e.value,'{ms}',to_jsonb(ceil((e.value->>'ms')::numeric*slow/greatest(1,f2.until_ms-t))::bigint)) order by e.nr) from jsonb_array_elements(f2.path) with ordinality as e(value,nr)),until_ms=t+slow
    from kv.s4_rally_members mm where mm.rally_id=r.id and f2.user_id=mm.user_id and f2.fleet_no=mm.fleet_no;
  end if;
  update kv.s4_rallies set status=case when slow=0 then 'battle' else 'march' end,deadline=t+slow+1800000 where id=r.id;
  return jsonb_build_object('ok',true,'code','RALLY_LAUNCHED','duration',slow);
 end if;
 if r.status<>'battle' then perform kv.map_fail('RALLY_STAGE');end if;
 select * into trg from kv.map_targets where node_id=r.target;
 if p_action='rally_capture' then
  if trg.kind not in ('claim','beacon') then perform kv.map_fail('BAD_TARGET');end if;
  if trg.kind='beacon' then
   select * into bk from kv.map_beacons where world_id=r.world_id and active_node=r.target and id=trg.config->>'id';
   if not found or bk.vote_until is not null or bk.tow_until is not null then perform kv.map_fail('BEACON_BUSY');end if;own:=bk.owner;beacon_kind:=bk.id;
  else select owner into own from kv.map_claims where world_id=r.world_id and node_id=r.target;end if;
  if not exists(select 1 from kv.map_capture where world_id=r.world_id and node_id=r.target) then
   if own=a then perform kv.map_fail('ALREADY_OWNED');end if;
   insert into kv.map_capture(world_id,node_id,beacon_id,ends_ms,last_ms) values(r.world_id,r.target,beacon_kind,t+180000,t);
  end if;
  update kv.map_fleets f2 set status='capture',started=t,until_ms=0,payload='{}' from kv.s4_rally_members mm where mm.rally_id=r.id and f2.user_id=mm.user_id and f2.fleet_no=mm.fleet_no and f2.node_id=r.target and f2.status='idle' and f2.hp>0 and f2.until_ms<=t;
  get diagnostics cnt=row_count;if cnt=0 then perform kv.map_fail('FLEET_BUSY');end if;
  return jsonb_build_object('ok',true,'code','RALLY_CAPTURING','ships',cnt);
 end if;
 if p_action<>'rally_strike' then perform kv.map_fail('BAD_REQUEST');end if;
 if trg.kind in ('pirate','boss') then
  sp:=kv.map_spawn(r.world_id,r.target,t);ehp:=sp.remaining;if ehp<=0 then perform kv.map_fail('RESPAWNING');end if;
 elsif not exists(select 1 from kv.map_capture where world_id=r.world_id and node_id=r.target) then perform kv.map_fail('SAFE_ZONE');end if;
 for m in select * from kv.s4_rally_members where rally_id=r.id order by user_id loop
  select * into ff from kv.map_fleets where user_id=m.user_id and fleet_no=m.fleet_no for update;
  if ff.status not in ('idle','capture') or ff.node_id<>r.target or ff.hp<=0 or ff.until_ms>t then continue;end if;
  select state into ss from kv.authority_states where user_id=ff.user_id;
  mods:=kv.tech_extras(ff.user_id,t);st:=kv.s4_ship(ff.user_id,ff.fleet_no,ff.tier,ss,mods);
  if trg.kind in ('pirate','boss') then
   exit when ehp<=0;
   damage:=least(ehp,5*kv.map_damage(floor(st.attack*(1+kv.tech_bonus(ss,mods,case when trg.kind='boss' then 'boss_attack_bonus' else 'pirate_attack_bonus' end)))::int,(trg.config->>'armor')::int));
   lost:=least(ff.hp,5*kv.map_damage((trg.config->>'attack')::int,floor(st.armor*(1+kv.tech_bonus(ss,mods,'pve_armor_bonus')))::int));
   d:=ceil(5*greatest(st.shot_ms,(trg.config->>'shot')::int)*greatest(.25,1-kv.tech_bonus(ss,mods,'combat_recovery_reduction')))::bigint;
   ehp:=ehp-damage;
   insert into kv.map_contrib as mc(world_id,node_id,generation,user_id,damage,fleet_no) values(r.world_id,r.target,sp.generation,ff.user_id,damage,ff.fleet_no) on conflict(world_id,node_id,generation,user_id,fleet_no) do update set damage=mc.damage+excluded.damage;
  else
   select f2.* into enemy from kv.map_fleets f2 join kv.map_members mm using(user_id) where f2.world_id=r.world_id and f2.node_id=r.target and mm.alliance_id<>a and f2.hp>0 and f2.status in ('idle','capture','combat') and (f2.until_ms<=t or f2.started=t) order by f2.hp,f2.user_id,f2.fleet_no limit 1 for update of f2;
   if not found then continue;end if;
   select state into es from kv.authority_states where user_id=enemy.user_id;emods:=kv.tech_extras(enemy.user_id,t);est:=kv.s4_ship(enemy.user_id,enemy.fleet_no,enemy.tier,es,emods);
   damage:=least(enemy.hp,5*kv.map_damage(floor(st.attack*(1+kv.tech_bonus(ss,mods,'pvp_attack_bonus')))::int,floor(est.armor*(1+kv.tech_bonus(es,emods,'pvp_armor_bonus')))::int));
   lost:=least(ff.hp,5*kv.map_damage(floor(est.attack*(1+kv.tech_bonus(es,emods,'pvp_attack_bonus')))::int,floor(st.armor*(1+kv.tech_bonus(ss,mods,'pvp_armor_bonus')))::int));
   d:=ceil(5*greatest(st.shot_ms,est.shot_ms)*greatest(.25,1-kv.tech_bonus(ss,mods,'combat_recovery_reduction')))::bigint;
   perform kv.s5_war_damage(ff.user_id,enemy.user_id,t,damage,'rally:'||r.id||':'||t||':'||ff.user_id);
   if damage>=enemy.hp then perform kv.map_rescue_slot(enemy.user_id,t,enemy.fleet_no);
   else update kv.map_fleets set hp=hp-damage,status=case when status='capture' then 'capture' else 'combat' end,started=t,until_ms=t+d where user_id=enemy.user_id and fleet_no=enemy.fleet_no;end if;
  end if;
  if lost>=ff.hp then perform kv.map_rescue_slot(ff.user_id,t,ff.fleet_no);
  else update kv.map_fleets set hp=hp-lost,status=case when status='capture' then 'capture' else 'combat' end,started=t,until_ms=t+d where user_id=ff.user_id and fleet_no=ff.fleet_no;end if;
  perform kv.s4_captain_xp(ff.user_id,ff.fleet_no,greatest(1,damage/10));
  total:=total+damage;loss:=loss+lost;cnt:=cnt+1;
 end loop;
 if cnt=0 then perform kv.map_fail('RALLY_NO_TARGET');end if;
 if trg.kind in ('pirate','boss') then
  update kv.map_target_state set remaining=ehp,respawn_ms=case when ehp=0 then t+(trg.config->>'respawn')::int*1000 else 0 end where world_id=r.world_id and node_id=r.target;
  if ehp=0 then perform kv.map_award(r.world_id,r.target,sp.generation,trg.config);update kv.s4_rallies set status='finished' where id=r.id;delete from kv.s4_rally_members where rally_id=r.id;end if;
 end if;
 return jsonb_build_object('ok',true,'code',case when ehp=0 then 'RALLY_VICTORY' else 'RALLY_SALVO' end,'damage',total,'lost',loss,'ships',cnt,'enemyHp',ehp);
end $$;
create or replace function public.kv_map_play(p_user uuid,p_action text default null,p_id text default null,p_args jsonb default '{}'::jsonb)
returns jsonb language plpgsql security invoker set search_path='' as $$
<<play>>
declare home kv.map_city_slots;f kv.map_fleets;other kv.map_fleets;s jsonb;ch int;t bigint;count_req int;st kv.map_ship_stats;ost kv.map_ship_stats;
 req jsonb; previous kv.map_receipts;res jsonb:=jsonb_build_object('ok',true);cfg jsonb;target kv.map_targets;spawn kv.map_target_state;
 a uuid;oa uuid;guild kv.map_alliances;member kv.map_members;node text;path jsonb;duration bigint;q int;cost int;blocks int;metal int;loss int;dmg int;ret int;rounds int;hp int;ehp int;hit int;enemy_attack int;phase jsonb;
 beacon kv.map_beacons;bc kv.map_beacon_catalog; c kv.map_capture;rec record;action_args text[];n text;tag text;title text; mods jsonb; othermods jsonb; others jsonb;p_fleet int:=1;orig_args jsonb;flagship kv.map_fleets;
begin
 if p_args is null or jsonb_typeof(p_args)<>'object' or pg_column_size(p_args)>2000 then return jsonb_build_object('ok',false,'code','BAD_REQUEST');end if;
 orig_args:=p_args;
 if p_args?'fleet' then
  if jsonb_typeof(p_args->'fleet')<>'string' or (p_args->>'fleet')!~'^[1-3]$' then return jsonb_build_object('ok',false,'code','BAD_REQUEST');end if;
  p_fleet:=(p_args->>'fleet')::int;p_args:=p_args-'fleet';
 end if;
 if (p_action is null and (p_id is not null or p_args<>'{}'::jsonb)) or (p_action is not null and (p_id is null or p_id!~'^[A-Za-z0-9_-]{8,80}$')) then return jsonb_build_object('ok',false,'code','BAD_REQUEST');end if;
 select * into home from kv.map_city_slots where user_id=p_user;
 if not found then return jsonb_build_object('ok',false,'code','OPEN_MAP_FIRST');end if;
 -- Fixed lock order: world then own player. Never take another player's authority lock.
 perform pg_advisory_xact_lock(hashtextextended('kv_map_play:'||home.world_id,0));
 perform pg_advisory_xact_lock(hashtextextended('kv_authority:'||p_user::text,0));
 t:=kv.map_ms();select state into s from kv.authority_states where user_id=p_user;
 if not found then return jsonb_build_object('ok',false,'code','NO_PORT');end if;
 ch:=(s->>'chapter')::int;if ch<4 then return jsonb_build_object('ok',false,'code','MAP_LOCKED');end if;
 insert into kv.map_play_rate as mr(user_id,at,n) values(p_user,clock_timestamp(),1) on conflict(user_id) do update set n=case when mr.at<clock_timestamp()-interval '10 seconds' then 1 else mr.n+1 end,at=case when mr.at<clock_timestamp()-interval '10 seconds' then clock_timestamp() else mr.at end returning mr.n into count_req;
 if count_req>18 then return jsonb_build_object('ok',false,'code','RATE_LIMIT');end if;
 perform kv.tech_tick(p_user,t);perform kv.s4_story_captains(p_user,s);perform kv.s5_arena_tick_user(p_user,t);mods:=kv.tech_extras(p_user,t);
 -- One dedicated expedition frigate unlocked by campaign, mirrors paid ship tier only at home.
 select * into st from kv.s4_ship(p_user,1,(s->'ship'->>'tier')::int,s,mods);
 if not found then return jsonb_build_object('ok',false,'code','NO_SHIP');end if;
 insert into kv.map_fleets(user_id,world_id,home,node_id,tier,hp) values(p_user,home.world_id,home.node_id,home.node_id,st.tier,st.hp) on conflict do nothing;
 -- All fleet slots settle in world-wide completion order; only caller wallet changes.
 if exists(select 1 from kv.s4_season_deploy where user_id=p_user) or p_action like 'front_%' then perform kv.s4_season_settle(p_user,t);end if;
 for rec in select user_id,fleet_no from kv.map_fleets where world_id=home.world_id and status not in ('idle','capture','season') and until_ms<=t order by until_ms,user_id,fleet_no loop perform kv.map_settle_slot(rec.user_id,t,rec.fleet_no);end loop;
 perform kv.map_control_tick(home.world_id,t);perform kv.s4_rally_tick(home.world_id,t);perform kv.s4_trade_tick(home.world_id,t);
 for rec in select fleet_no from kv.map_fleets where user_id=p_user order by fleet_no loop perform kv.map_deposit_slot(p_user,rec.fleet_no);end loop;
 perform kv.s4_credit_deposit(p_user);perform kv.s4_contract_deposit(p_user,t);
 select state into s from kv.authority_states where user_id=p_user;
 select * into flagship from kv.map_fleets where user_id=p_user and fleet_no=1 for update;
 if flagship.tier<st.tier and flagship.node_id=flagship.home and flagship.status='idle' and flagship.hp>0 then
  select * into ost from kv.s4_ship(p_user,1,flagship.tier,s,mods);
  update kv.map_fleets set tier=st.tier,hp=least(st.hp,flagship.hp+st.hp-ost.hp) where user_id=p_user and fleet_no=1;
 end if;
 select * into f from kv.map_fleets where user_id=p_user and fleet_no=p_fleet for update;
 if not found then return jsonb_build_object('ok',false,'code','FLEET_MISSING','live',kv.map_live_slot(p_user,t,1));end if;
 select * into st from kv.s4_ship(p_user,p_fleet,f.tier,s,mods);
 if f.hp>st.hp and f.status<>'season' then update kv.map_fleets set hp=st.hp where user_id=p_user and fleet_no=p_fleet returning * into f;end if;
 select * into member from kv.map_members where user_id=p_user;a:=member.alliance_id;
 if p_action is null then return jsonb_build_object('ok',true,'live',kv.map_live_slot(p_user,t,p_fleet));end if;
 req:=jsonb_build_object('action',p_action,'args',orig_args);
 select * into previous from kv.map_receipts where user_id=p_user and id=p_id;
 if found then
  if previous.request<>req then return jsonb_build_object('ok',false,'code','ID_REUSED');end if;
  return previous.result||jsonb_build_object('repeat',true,'live',kv.map_live_slot(p_user,t,p_fleet));
 end if;
 -- Game errors roll back only the requested action, not legitimate timed settlement.
 begin
  action_args:=case p_action when 'move' then array['node'] when 'attack_player' then array['home','enemyFleet'] when 'alliance_create' then array['tag','name'] when 'alliance_join' then array['tag'] when 'alliance_promote' then array['home'] when 'alliance_transfer' then array['home'] when 'beacon_vote' then array['beacon','node'] when 'beacon_tow' then array['beacon'] when 'alliance_research' then array['tech'] when 'alliance_donate' then array['tech'] when 'season_research' then array['tech'] when 'fleet_build' then array[]::text[] when 'fleet_upgrade' then array[]::text[] when 'captain_hire' then array['captain'] when 'captain_assign' then array['captain'] when 'captain_unassign' then array[]::text[] when 'crew_train' then array['crew']
  when 'trade_offer' then array['scope','give','giveQty','ask','askQty'] when 'trade_accept' then array['offer'] when 'trade_cancel' then array['offer']
  when 'rally_create' then array['node'] when 'rally_join' then array['rally'] when 'rally_leave' then array['rally'] when 'rally_launch' then array['rally'] when 'rally_capture' then array['rally'] when 'rally_strike' then array['rally']
  when 'contract_start' then array['contract'] when 'front_deploy' then array['site'] when 'front_attack' then array['enemy'] when 'front_return' then array[]::text[] when 'front_claim' then array['cycle'] when 'goal_claim' then array['id'] when 'login_claim' then array[]::text[]
  when 'mission_start' then array['kind'] when 'port_supply' then array[]::text[] when 'captain_skill' then array['skill','target','targetFleet']
  when 'arena_queue' then array[]::text[] when 'arena_practice' then array[]::text[] when 'arena_cancel' then array[]::text[] when 'arena_leave' then array[]::text[] when 'arena_move' then array['station'] when 'arena_attack' then array['slot']
  when 'war_invite' then array['alliance'] when 'war_accept' then array['war'] when 'war_decline' then array['war'] when 'war_truce' then array['war'] when 'navigation_vote' then array['choice'] else array[]::text[] end;
  if p_action='attack_player' and not(p_args?'enemyFleet') then p_args:=p_args||jsonb_build_object('enemyFleet','1');end if;
  if (p_args-action_args)<>'{}'::jsonb or exists(select 1 from unnest(action_args) k where jsonb_typeof(p_args->k) is distinct from 'string') then perform kv.map_fail('BAD_REQUEST');end if;
  if exists(select 1 from kv.s4_rally_members where user_id=p_user and fleet_no=p_fleet) and p_action in ('move','return','gather','attack','repair','capture','capture_leave','beacon_tow','attack_player','fleet_upgrade','captain_assign','captain_unassign','crew_train','trade_accept','contract_start','front_deploy','mission_start') then perform kv.map_fail('RALLY_MEMBER');end if;
  if p_action in ('move','return','gather','attack','repair','capture','beacon_tow') and (f.status<>'idle' or f.until_ms>t) then perform kv.map_fail('FLEET_BUSY');end if;
  if p_action in ('move','gather','attack','capture','beacon_tow','attack_player') and f.hp<=0 then perform kv.map_fail('REPAIR_REQUIRED');end if;
  if p_action in ('goal_claim','login_claim') then res:=kv.s5_rewards(p_user,t,s,p_action,p_args);
  elsif p_action like 'arena_%' then res:=kv.s5_arena_command(p_user,t,s,p_action,p_args);
  elsif p_action='mission_start' then res:=kv.s5_mission_start(p_user,p_fleet,t,s,f,a,p_args->>'kind');
  elsif p_action='port_supply' then res:=kv.s5_front_supply(p_user,p_fleet,t,s);
  elsif p_action='captain_skill' then res:=kv.s5_skill(p_user,p_fleet,t,s,f,a,p_args);
  elsif p_action like 'war_%' then res:=kv.s5_war_command(p_user,t,s,a,p_action,p_args);
  elsif p_action='navigation_vote' then res:=kv.s5_vote(p_user,t,s,f,p_args->>'choice');
  elsif p_action in ('fleet_build','fleet_upgrade','captain_hire','captain_assign','captain_unassign','crew_train','trade_offer','trade_accept','trade_cancel','rally_create','rally_join','rally_leave','rally_launch','rally_capture','rally_strike','contract_start','front_deploy','front_attack','front_return','front_claim') then
   res:=kv.s4_command(p_user,p_fleet,t,p_action,p_args,s,f,a);
  elsif p_action in ('alliance_research','alliance_donate','season_research') then
   res:=kv.tech_command(p_user,t,p_action,p_args->>'tech',s);
  elsif p_action in ('move','return','beacon_tow') then
   node:=case when p_action='return' then f.home else p_args->>'node' end;
   if p_action='beacon_tow' then
    select * into beacon from kv.map_beacons where world_id=f.world_id and id=p_args->>'beacon' for update;
    if not found or a is null or beacon.owner is distinct from a or beacon.active_node<>f.node_id or beacon.tow_target is null or beacon.tow_until<t or beacon.towing is not null then perform kv.map_fail('NO_TOW');end if;
    node:=beacon.tow_target;
   end if;
   if node is null or length(node)>120 or not kv.map_allowed(node,ch) or node=f.node_id or exists(select 1 from kv.map_nodes where id=node and kind='city_slot' and id<>f.home) then perform kv.map_fail('BAD_TARGET');end if;
   path:=kv.map_route(f.world_id,f.node_id,node,ch,st.speed*(1+kv.tech_bonus(s,mods,'base_speed_bonus'))*case when p_action='beacon_tow' then .65*(1+kv.tech_bonus(s,mods,'tow_speed_bonus'))*kv.s5_tow_factor(p_user,p_fleet) else 1+kv.tech_bonus(s,mods,'peaceful_route_speed_bonus') end,a);
   if path is null or jsonb_array_length(path)<2 then perform kv.map_fail('NO_ROUTE');end if;
   duration:=(path->-1->>'ms')::bigint;
   if p_action='beacon_tow' and t+duration>beacon.tow_until then perform kv.map_fail('TOW_TOO_LATE');end if;
   update kv.map_fleets set status=case when p_action='beacon_tow' then 'tow' else 'travel' end,started=t,until_ms=t+duration,path=play.path,payload=case when p_action='beacon_tow' then jsonb_build_object('beacon',beacon.id) else '{}' end,updated_at=clock_timestamp() where user_id=p_user and fleet_no=p_fleet;
   if p_action='beacon_tow' then update kv.map_beacons set towing=p_user where world_id=f.world_id and id=beacon.id;end if;
   res:=jsonb_build_object('ok',true,'code','DEPARTED','duration',duration);
  elsif p_action='gather' then
   select * into target from kv.map_targets where node_id=f.node_id and kind='resource';if not found then perform kv.map_fail('BAD_TARGET');end if;cfg:=target.config;
   spawn:=kv.map_spawn(f.world_id,f.node_id,t);q:=least(spawn.remaining,st.cargo-kv.map_cargo_sum(f.cargo));
   if q<=0 then perform kv.map_fail(case when spawn.remaining=0 then 'DEPLETED' else 'CARGO_FULL' end);end if;
   duration:=ceil(ceil(q::numeric/(cfg->>'batch')::int)*(cfg->>'tick')::int*1000*greatest(.25,1-kv.tech_bonus(s,mods,'gather_time_reduction')-kv.tech_bonus(s,mods,'gather_'||(cfg->>'resource')||'_reduction')))::bigint;
   update kv.map_fleets set status='gather',started=t,until_ms=t+duration,payload=jsonb_build_object('amount',q,'gen',spawn.generation),updated_at=clock_timestamp() where user_id=p_user and fleet_no=p_fleet;
   res:=jsonb_build_object('ok',true,'code','GATHERING','duration',duration,'amount',q);
  elsif p_action='attack' then
   select * into target from kv.map_targets where node_id=f.node_id and kind in ('pirate','boss');if not found then perform kv.map_fail('BAD_TARGET');end if;cfg:=target.config;
   if ch<(cfg->>'chapter')::int then perform kv.map_fail('MAP_LOCKED');end if;
   spawn:=kv.map_spawn(f.world_id,f.node_id,t);if spawn.remaining=0 then perform kv.map_fail('RESPAWNING');end if;
   hp:=f.hp;ehp:=spawn.remaining;hit:=0;rounds:=0;duration:=0;
   for i in 1..5 loop
    exit when hp<=0 or ehp<=0;
    enemy_attack:=(cfg->>'attack')::int;
    if target.kind='boss' then select value into phase from jsonb_array_elements(cfg->'phases') where ehp::numeric/(cfg->>'hp')::int<=(value->>'hp')::numeric order by (value->>'hp')::numeric limit 1;enemy_attack:=coalesce((phase->>'attack')::int,enemy_attack);end if;
    dmg:=least(ehp,kv.map_damage(floor(st.attack*(1+kv.tech_bonus(s,mods,case when target.kind='boss' then 'boss_attack_bonus' else 'pirate_attack_bonus' end)))::int,(cfg->>'armor')::int));ret:=kv.map_damage(enemy_attack,floor(st.armor*(1+kv.tech_bonus(s,mods,'pve_armor_bonus')))::int);
    hp:=greatest(0,hp-ret);ehp:=ehp-dmg;hit:=hit+dmg;rounds:=rounds+1;
    duration:=duration+case when target.kind='boss' then greatest(st.shot_ms,coalesce((phase->>'cooldown')::int*1000,(cfg->>'shot')::int)) else greatest(st.shot_ms,(cfg->>'shot')::int) end;
   end loop;
   duration:=ceil(duration*greatest(.25,1-kv.tech_bonus(s,mods,'combat_recovery_reduction')))::bigint;
   insert into kv.map_contrib as mc(world_id,node_id,generation,user_id,damage,fleet_no) values(f.world_id,f.node_id,spawn.generation,p_user,hit,p_fleet) on conflict(world_id,node_id,generation,user_id,fleet_no) do update set damage=mc.damage+excluded.damage;
   update kv.map_target_state set remaining=ehp,respawn_ms=case when ehp=0 then t+(cfg->>'respawn')::int*1000 else 0 end where world_id=f.world_id and node_id=f.node_id;
   if ehp=0 then perform kv.map_award(f.world_id,f.node_id,spawn.generation,cfg);end if;
   if hp=0 then perform kv.map_rescue_slot(p_user,t,p_fleet);else update kv.map_fleets set hp=play.hp,status='combat',started=t,until_ms=t+duration,payload='{}' where user_id=p_user and fleet_no=p_fleet;end if;
   perform kv.s4_captain_xp(p_user,p_fleet,greatest(1,hit/10));
   res:=jsonb_build_object('ok',true,'code',case when ehp=0 then 'VICTORY' when hp=0 then 'DEFEAT' else 'SALVO' end,'damage',hit,'lost',f.hp-hp,'enemyHp',ehp,'rounds',rounds);
  elsif p_action='repair' then
   if f.node_id<>f.home then perform kv.map_fail('AT_HOME_REQUIRED');end if;
   blocks:=ceil((st.hp-f.hp)::numeric/100)::int;if blocks=0 then perform kv.map_fail('FULL_HP');end if;
   duration:=ceil(blocks*10000*greatest(.25,1-kv.tech_bonus(s,mods,'repair_time_reduction')-case when kv.s5_skill_level(p_user,p_fleet,'iva')>=1 then .15 else 0 end))::bigint;cost:=ceil(blocks*5*(1-kv.tech_bonus(s,mods,'repair_cost_reduction')))::int;metal:=(s->'w'->>'metal')::int;q:=greatest(0,cost-metal);
   if q>f.emergency_metal then perform kv.map_fail('NOT_ENOUGH_METAL');end if;
   update kv.authority_states set state=jsonb_set(s,'{w,metal}',to_jsonb(metal-(cost-q))),revision=revision+1,updated_at=clock_timestamp() where user_id=p_user;
   update kv.map_fleets set emergency_metal=emergency_metal-q,status='repair',started=t,until_ms=t+duration,payload='{}' where user_id=p_user and fleet_no=p_fleet;
   res:=jsonb_build_object('ok',true,'code','REPAIRING','cost',cost,'duration',duration);
  elsif p_action='alliance_create' then
   if a is not null then perform kv.map_fail('ALREADY_MEMBER');end if;
   tag:=upper(trim(p_args->>'tag'));title:=trim(p_args->>'name');
   if tag!~'^[A-Z0-9]{3,5}$' or char_length(title) not between 2 and 24 or title~'[[:cntrl:]]' then perform kv.map_fail('BAD_NAME');end if;
   if exists(select 1 from kv.map_alliances g where g.world_id=f.world_id and g.tag=play.tag) then perform kv.map_fail('TAG_TAKEN');end if;
   insert into kv.map_alliances(world_id,tag,name,leader) values(f.world_id,play.tag,play.title,p_user) returning * into guild;
   insert into kv.map_members(user_id,alliance_id,role) values(p_user,guild.id,'leader');res:=jsonb_build_object('ok',true,'code','ALLIANCE_CREATED');
  elsif p_action='alliance_join' then
   if a is not null then perform kv.map_fail('ALREADY_MEMBER');end if;
   select * into guild from kv.map_alliances g where g.world_id=f.world_id and g.tag=upper(trim(p_args->>'tag')) for update;
   if not found then perform kv.map_fail('NO_ALLIANCE');end if;
   if (select count(*) from kv.map_members where alliance_id=guild.id)>=30 then perform kv.map_fail('ALLIANCE_FULL');end if;
   insert into kv.map_members(user_id,alliance_id,role) values(p_user,guild.id,'member');res:=jsonb_build_object('ok',true,'code','ALLIANCE_JOINED');
  elsif p_action='alliance_leave' then
   if a is null then perform kv.map_fail('NO_ALLIANCE');end if;
   if exists(select 1 from kv.map_fleets where user_id=p_user and status in ('capture','tow')) or exists(select 1 from kv.s4_rally_members where user_id=p_user) then perform kv.map_fail('FLEET_BUSY');end if;
   if member.role='leader' and (select count(*) from kv.map_members where alliance_id=a)>1 then perform kv.map_fail('TRANSFER_LEADERSHIP');end if;
   delete from kv.map_members where user_id=p_user;
   if member.role='leader' then
    update kv.map_beacons set owner=null,vote_until=null,tow_until=null,tow_target=null,towing=null where world_id=f.world_id and owner=a;
    delete from kv.map_alliances where id=a;
   end if;res:=jsonb_build_object('ok',true,'code','ALLIANCE_LEFT');
  elsif p_action in ('alliance_promote','alliance_transfer') then
   if member.role is distinct from 'leader' then perform kv.map_fail('LEADER_ONLY');end if;
   select cs.user_id into rec from kv.map_city_slots cs join kv.map_members mm using(user_id) where cs.world_id=f.world_id and cs.node_id=p_args->>'home' and mm.alliance_id=a and cs.user_id<>p_user;
   if not found then perform kv.map_fail('BAD_TARGET');end if;
   update kv.map_members set role=case when p_action='alliance_transfer' then 'leader' else 'officer' end where user_id=rec.user_id;
   if p_action='alliance_transfer' then update kv.map_members set role='officer' where user_id=p_user;update kv.map_alliances set leader=rec.user_id where id=a;end if;
  elsif p_action='capture' then
   if a is null then perform kv.map_fail('JOIN_ALLIANCE');end if;if ch<6 then perform kv.map_fail('MAP_LOCKED');end if;
   select * into target from kv.map_targets where node_id=f.node_id and kind in ('claim','beacon');if not found then perform kv.map_fail('BAD_TARGET');end if;
   n:=null;
   if target.kind='beacon' then
    select * into beacon from kv.map_beacons where world_id=f.world_id and active_node=f.node_id and id=target.config->>'id';
    if not found then perform kv.map_fail('INACTIVE_BEACON');end if;
    if beacon.vote_until is not null or beacon.tow_until is not null then perform kv.map_fail('BEACON_BUSY');end if;
    n:=beacon.id;oa:=beacon.owner;
   else select owner into oa from kv.map_claims where world_id=f.world_id and node_id=f.node_id;end if;
   select * into c from kv.map_capture where world_id=f.world_id and node_id=f.node_id;
   if not found then
    if oa=a then perform kv.map_fail('ALREADY_OWNED');end if;
    insert into kv.map_capture(world_id,node_id,beacon_id,ends_ms,last_ms) values(f.world_id,f.node_id,n,t+180000,t);
   end if;
   update kv.map_fleets set status='capture',started=t,until_ms=0,payload='{}' where user_id=p_user and fleet_no=p_fleet;
   res:=jsonb_build_object('ok',true,'code','CAPTURING');
  elsif p_action='capture_leave' then
   if f.status<>'capture' then perform kv.map_fail('BAD_STATE');end if;
   update kv.map_fleets set status='idle',started=0,payload='{}' where user_id=p_user and fleet_no=p_fleet;res:=jsonb_build_object('ok',true,'code','CAPTURE_LEFT');
  elsif p_action='attack_player' then
   if ch<6 or a is null or f.status not in ('idle','capture') or f.until_ms>t then perform kv.map_fail('PVP_LOCKED');end if;
   if not exists(select 1 from kv.map_capture where world_id=f.world_id and node_id=f.node_id) then perform kv.map_fail('SAFE_ZONE');end if;
   select o.* into other from kv.map_fleets o where o.world_id=f.world_id and o.home=p_args->>'home' and o.fleet_no::text=p_args->>'enemyFleet' and o.node_id=f.node_id and o.user_id<>p_user and o.hp>0 and o.status in ('idle','capture') and o.until_ms<=t for update;
   if not found then perform kv.map_fail('BAD_TARGET');end if;
   select alliance_id into oa from kv.map_members where user_id=other.user_id;if oa is null or oa=a then perform kv.map_fail('FRIENDLY');end if;
   select state into others from kv.authority_states where user_id=other.user_id;othermods:=kv.tech_extras(other.user_id,t);select * into ost from kv.s4_ship(other.user_id,other.fleet_no,other.tier,others,othermods);hp:=least(f.hp,st.hp);ehp:=least(other.hp,ost.hp);rounds:=0;
   for i in 1..5 loop exit when hp<=0 or ehp<=0;hp:=greatest(0,hp-kv.map_damage(floor(ost.attack*(1+kv.tech_bonus(others,othermods,'pvp_attack_bonus')))::int,floor(st.armor*(1+kv.tech_bonus(s,mods,'pvp_armor_bonus')))::int));ehp:=greatest(0,ehp-kv.map_damage(floor(st.attack*(1+kv.tech_bonus(s,mods,'pvp_attack_bonus')))::int,floor(ost.armor*(1+kv.tech_bonus(others,othermods,'pvp_armor_bonus')))::int));rounds:=rounds+1;end loop;
   duration:=ceil(rounds*greatest(st.shot_ms,ost.shot_ms)*greatest(.25,1-kv.tech_bonus(s,mods,'combat_recovery_reduction')))::bigint;
   if hp=0 then perform kv.map_rescue_slot(p_user,t,p_fleet);else update kv.map_fleets set hp=play.hp,status=case when status='capture' then 'capture' else 'combat' end,until_ms=t+duration,started=t where user_id=p_user and fleet_no=p_fleet;end if;
   if ehp=0 then perform kv.map_rescue_slot(other.user_id,t,other.fleet_no);else update kv.map_fleets set hp=ehp,status=case when status='capture' then 'capture' else 'combat' end,until_ms=t+duration,started=t where user_id=other.user_id and fleet_no=other.fleet_no;end if;
   perform kv.s4_captain_xp(p_user,p_fleet,greatest(1,(other.hp-ehp)/10));
   res:=jsonb_build_object('ok',true,'code','PVP_SALVO','damage',other.hp-ehp,'lost',f.hp-hp,'rounds',rounds);
  elsif p_action='beacon_vote' then
   select * into beacon from kv.map_beacons where world_id=f.world_id and id=p_args->>'beacon';
   if not found or beacon.owner is distinct from a or a is null or beacon.vote_until is null or beacon.vote_until<=t then perform kv.map_fail('NO_VOTE');end if;
   select * into bc from kv.map_beacon_catalog where id=beacon.id;
   if not(p_args->>'node'=any(bc.candidates)) or not kv.map_allowed(p_args->>'node',ch) then perform kv.map_fail('BAD_TARGET');end if;
   insert into kv.map_votes(world_id,beacon_id,user_id,choice) values(f.world_id,beacon.id,p_user,p_args->>'node') on conflict(world_id,beacon_id,user_id) do update set choice=excluded.choice;
   res:=jsonb_build_object('ok',true,'code','VOTED');
  elsif p_action='unload' then
   if f.node_id<>f.home then perform kv.map_fail('AT_HOME_REQUIRED');end if;perform kv.map_deposit_slot(p_user,p_fleet);
  else perform kv.map_fail('BAD_REQUEST');
  end if;
 exception when no_data_found then res:=jsonb_build_object('ok',false,'code',SQLERRM);
 end;
 if coalesce((res->>'ok')::boolean,false) then
  if p_action='attack_player' then perform kv.s5_war_damage(p_user,other.user_id,t,coalesce((res->>'damage')::int,0),'pvp:'||p_user||':'||p_id);
  elsif p_action='front_attack' then perform kv.s5_war_damage(p_user,(select user_id from kv.s4_season_deploy where id::text=p_args->>'enemy'),t,coalesce((res->>'damage')::int,0),'front:'||p_user||':'||p_id);end if;
 end if;
 perform kv.s4_credit_deposit(p_user);
 insert into kv.map_receipts(user_id,id,request,result) values(p_user,p_id,req,res);
 -- Durable map command receipts; no time-based replay window during early access.
 return res||jsonb_build_object('live',kv.map_live_slot(p_user,t,p_fleet));
end $$;
do $$ declare x record;begin
 for x in select c.relname n from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='kv' and left(c.relname,3)='s5_' and c.relkind='r' loop
  execute format('alter table kv.%I enable row level security',x.n);
  execute format('revoke all on table kv.%I from public,anon,authenticated',x.n);
  execute format('grant all on table kv.%I to service_role',x.n);
 end loop;
 for x in select p.oid::regprocedure sig from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='kv' and left(p.proname,3)='s5_' loop
  execute 'revoke all on function '||x.sig||' from public,anon,authenticated';
  execute 'grant execute on function '||x.sig||' to service_role';
 end loop;
end $$;
revoke all on function public.kv_map_play(uuid,text,text,jsonb) from public,anon,authenticated;
grant execute on function public.kv_map_play(uuid,text,text,jsonb) to service_role;
notify pgrst,'reload schema';
commit;
