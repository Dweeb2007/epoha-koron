# Таблицы баланса, версия правил 1.0.0-beta.1

Источник — набор `SkyCaravan_GameData` (папка владельца `epoha-img/uii/SkyCaravan_GameData`, каталог `JSON/`).
Набор построен по тому же `SkyCaravan_Claude.pdf`: контрольная сумма PDF в `catalog.json` совпадает с документом проекта
(`b44c7bc4…ee75`). Файлы лежат здесь без изменений, байт в байт.

Числа со страницами ТЗ помечены в таблицах `pdf_v1_pXX`, предложенные автором набора — `proposed_v1`
(«не утверждены живыми тестами, подлежат ревизии после М1–М5»).

## Что взято (31 таблица из 55)

Сюжет: `chapters`, `chapter_objectives`, `story_grants`, `rewards`, `seasons`, `season_outcomes`, `shared_ports`, `port_stages`,
`navigation_modes`, `captains`. Хозяйство: `resources`, `buildings`, `building_levels`, `tutorial_economy`, `items`, `recipes`,
`resource_nodes`, `player_levels`. Корабль и карта: `ship_classes`, `ship_levels`, `demo_nodes`, `demo_edges`. Общее: `settings`,
`formulas`, `commands`, `error_codes`, `test_vectors`, `schools`, `blueprints`, `milestones`, `provenance`.

Описание всех 55 таблиц (колонки, ключи, связи) — в `shared/schemas/catalog.json`.

## Что не взято и почему

- `enemies`, `boss_phases` — скрытые противники: в открытый репозиторий и в клиент не идут (CLAUDE.md набора, раздел 2, пункт 3).
- `contracts`, `repeatable_tasks`, `achievements`, `events`, `event_media`, `login_rewards`, `chests`, `skins`, `ranks`, `research`,
  `modules`, `specializations`, `captain_skills`, `captain_levels`, `fleet_slots`, `counters`, `effect_registry`, `alliance_buildings`,
  `alliance_roles`, `beacon_stops`, `api_routes`, `asset_registry` — системы, которых в игре ещё нет. Добавляются вместе со своим этапом.
- Схемы JSON Schema (`Schema/`) и Excel — остаются в наборе.

## Как этим пользуется игра

`node tools/gamedata.mjs` читает таблицы, проверяет ссылки и пишет `docs/js/gd.js` — открытый снимок для клиента: названия предметов,
рецепты, награды глав, сюжетные предметы, условия глав, узлы сбора, капитаны, шесть портов, исходы сезона, уровни профиля.
`node tests/gamedata.test.js` сверяет с таблицами числа, которые правила считают сами (цены зданий, корабль, склад, обучение, карта).

Правило набора: действующие стройки, рейсы и заказы фиксируют цену и срок на старте. Новая версия таблиц кладётся в новую папку
(`v1_0_0_beta_2`) и применяется только к новым заказам.
