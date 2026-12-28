#!/usr/bin/env python3
"""«Небесный караван»: набор картинок ChatGPT (папки 01_backgrounds … 09_effects) -> docs/kv.

  python3 -B tools/kvpack.py <папка с набором> [docs]

Берёт файлы .png или .webp (что есть), проверяет размер и прозрачность, уменьшает до размера,
нужного игре, и пишет docs/kv/<группа>/<имя>.webp и docs/kv/manifest.json (путь, размер, назначение).
Файлы, которых в наборе нет, перечисляет в конце и в manifest.json («missing»).
"""
import sys, os, json
from PIL import Image

SRC = sys.argv[1]
DOCS = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'docs')
OUT = os.path.join(DOCS, 'kv')

B = ['academy', 'aether_generator', 'alliance_hall', 'captain_tavern', 'crystal_mine', 'farm', 'fleet_command', 'infirmary',
     'market', 'post_office', 'repair_workshop', 'sawmill', 'stone_quarry', 'warehouse', 'watchtower', 'windmill']
SHIPS = ['cargo_transport', 'heavy_cruiser', 'medical_support', 'pirate_frigate', 'recon_scout', 'repair_tug', 'siege_airship']
MARKS = ['blue', 'green', 'orange', 'pink', 'pirates', 'red', 'turquoise', 'violet']
CAPS = ['bram', 'iva', 'klim', 'mira', 'nika', 'tikhon']
MAP = ['ancient_ruins', 'capital_gold', 'city_blue', 'city_green', 'city_purple', 'city_red', 'crystal_node', 'lighthouse',
       'pirate_base', 'relay_beacon', 'stone_node', 'timber_node']
ISL = ['autumn', 'desert', 'forest', 'grass', 'rocky', 'snow']
DECO = ['boulders', 'flower_bush', 'fountain', 'tree_deciduous', 'tree_evergreen', 'wooden_fence']
EMB = ['black_skull', 'blue_wings', 'gold_sun', 'green_leaf', 'purple_moon', 'red_eagle']
FX = ['dust', 'explosion', 'healing', 'impact', 'lightning', 'muzzle_flash', 'shield', 'smoke', 'sonar']
ICONS = ['action_achievements', 'action_alliance', 'action_attack', 'action_captain', 'action_chat', 'action_defense', 'action_fleet',
         'action_home', 'action_inventory', 'action_mail', 'action_map', 'action_quests', 'action_rally', 'action_research',
         'action_retreat', 'action_scout', 'action_settings', 'action_trade', 'combat_ammo', 'combat_rank', 'combat_repair',
         'combat_rocket', 'item_chest', 'item_compass', 'item_experience', 'item_hammer', 'item_healing', 'item_repair', 'item_scroll',
         'item_speedup', 'item_star', 'map_alliance_icon', 'map_beacon_icon', 'map_fortress_icon', 'map_pirate_icon', 'resource_aether',
         'resource_crystal', 'resource_food', 'resource_gold', 'resource_leather', 'resource_metal', 'resource_stone', 'resource_wood',
         'stat_armor', 'stat_attack', 'stat_health', 'stat_speed', 'tech_crystal']

# (исходник без расширения, куда, сторона в пикселях или None, нужна ли прозрачность, назначение)
JOBS = [('01_backgrounds/kv_port_bg', 'bg/port', None, False, 'фон порта 1536x1024, якоря участков со стр. 7 ТЗ'),
        ('01_backgrounds/kv_world_bg', 'bg/sky', None, False, 'небо карты мира'),
        ('01_backgrounds/kv_battle_bg', 'bg/storm', None, False, 'небо сцены рейса и боя'),
        ('01_backgrounds/kv_loading_art', 'bg/title', None, False, 'заставка и экран входа'),
        ('01_backgrounds/kv_app_icon', 'bg/icon', 512, False, 'исходник значка приложения')]
JOBS += [('02_buildings/' + n, 'b/' + n, 384, True, 'здание порта') for n in B]
JOBS += [('02_buildings/town_hall_levels/town_hall_t%d' % i, 'b/town_hall_%d' % i, 384, True, 'зал порта, уровень %d' % i) for i in range(1, 6)]
JOBS += [('02_buildings/shipyard_levels/shipyard_t%d' % i, 'b/shipyard_%d' % i, 384, True, 'верфь, уровень %d' % i) for i in range(1, 6)]
JOBS += [('02_buildings/town_hall_levels/construction_site', 'b/construction_site', 384, True, 'стройка на участке'),
         ('02_buildings/shipyard_levels/dock_platform', 'b/dock_platform', 384, True, 'площадка дока')]
JOBS += [('03_ships/frigate_t%d' % i, 'ship/frigate_%d' % i, 384, True, 'фрегат, ступень %d' % i) for i in range(1, 5)]
JOBS += [('03_ships/frigate_t5_gold', 'ship/frigate_5', 384, True, 'фрегат, ступень 5 (золотой флагман)')]
JOBS += [('03_ships/' + n, 'ship/' + n, 384, True, 'корабль') for n in SHIPS]
JOBS += [('03_ships/fleet_markers/fleet_' + n, 'ship/mark_' + n, 192, True, 'метка флота') for n in MARKS]
JOBS += [('04_captains/' + n, 'cap/' + n, 384, True, 'портрет') for n in CAPS]
JOBS += [('05_world_map/' + n, 'map/' + n, 384, True, 'объект карты') for n in MAP]
JOBS += [('05_world_map/terrain/island_' + n, 'map/island_' + n, 384, True, 'остров') for n in ISL]
JOBS += [('06_decorations/' + n, 'deco/' + n, 256, True, 'украшение') for n in DECO]
JOBS += [('07_alliance_emblems/' + n, 'em/' + n, 256, True, 'герб') for n in EMB]
JOBS += [('08_ui/icons/' + n, 'ui/' + n, 128, True, 'значок') for n in ICONS]
JOBS += [('09_effects/' + n, 'fx/' + n, 256, True, 'эффект') for n in FX]
JOBS += [('08_ui/frames/button_gold', 'ui/f_btn_gold', 320, True, 'кнопка: обычное действие'),
         ('08_ui/frames/button_green', 'ui/f_btn_green', 320, True, 'кнопка: главное действие'),
         ('08_ui/frames/button_red', 'ui/f_btn_red', 320, True, 'кнопка: опасное действие'),
         ('08_ui/frames/nav_button_blue', 'ui/f_nav', 160, True, 'квадратная кнопка слева'),
         ('08_ui/frames/resource_bar', 'ui/f_bar', 420, True, 'табличка названия экрана'),
         ('08_ui/frames/modal_panel', 'ui/f_panel', 420, True, 'рамка окна (образец)')]


def find(stem):
    for ext in ('.png', '.webp'):
        p = os.path.join(SRC, stem + ext)
        if os.path.isfile(p): return p
    return None


def main():
    man = {'files': [], 'missing': []}
    seen = set()
    for job in JOBS:
        stem, dst, side, alpha, use = job[:5]; box = job[5] if len(job) > 5 else None
        assert dst not in seen, dst
        seen.add(dst)
        p = find(stem)
        if not p:
            man['missing'].append(stem); continue
        im = Image.open(p)
        has_a = im.mode in ('RGBA', 'LA') and im.convert('RGBA').getchannel('A').getextrema()[0] < 250
        if alpha and not has_a: print('! нет прозрачности:', stem)
        im = im.convert('RGBA' if alpha else 'RGB')
        src_size = im.size
        if box: im = im.crop(box)
        elif alpha:   # пустые поля вокруг рисунка убираем: якорь участка — середина нижнего края самого рисунка
            bb = im.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox()
            if bb: im = im.crop((max(0, bb[0] - 2), max(0, bb[1] - 2), min(im.width, bb[2] + 2), min(im.height, bb[3] + 2)))
        if side and max(im.size) > side: im.thumbnail((side, side), Image.LANCZOS)
        o = os.path.join(OUT, dst + '.webp'); os.makedirs(os.path.dirname(o), exist_ok=True)
        im.save(o, quality=88, method=4)
        man['files'].append({'path': 'kv/' + dst + '.webp', 'from': stem, 'src': list(src_size), 'size': list(im.size), 'use': use})
    json.dump(man, open(os.path.join(OUT, 'manifest.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('готово:', len(man['files']), 'файлов; нет в наборе:', len(man['missing']))
    for m in man['missing']: print('  -', m)


if __name__ == '__main__':
    main()
