# Сетка, зоны и точки карты-короны -> кусок JS для docs/index.html
import numpy as np, json
g = np.array([[int(c) for c in l.strip()] for l in open('crown_grid.txt')])
z = np.loadtxt('crown_zone.txt', dtype=int)
CH = '~.f^*wbgpi'
land = [''.join(CH[v] for v in row) for row in g]
zone = [''.join('0123456789a'[v] for v in row) for row in z]
meta = json.load(open('crown_meta.json'))
sites = [[k, c[0], c[1]] for k, c in meta['sites']]
# запасное место для города: луг 5x5 в зубце 1
home0 = None
for y in range(20, 40):
    for x in range(90, 110):
        if all(land[y + dy][x + dx] == '.' and zone[y + dy][x + dx] == '1' for dy in range(-2, 3) for dx in range(-2, 3)): home0 = [x, y]; break
    if home0: break
js = '/* карта-корона 200×200 (17.12.2026): 6 зубцов (стартовые земли) → Обод (три части, между ними реки) → Трон в центре.\n   Схему делает tools/crown.py, по ней ChatGPT нарисовал img/world_map.webp. Клетки: ~ море, . луг (можно строить), f лес, ^ горы, * снег, w река/озеро, b мост, g врата, p каменная площадь, i островок */\n'
js += 'const LAND=' + json.dumps(land, separators=(',', ':')) + ';\n'
js += '/* зоны: 1–6 зубцы, 7–9 части Обода, a тронные земли, 0 вне суши */\nconst ZONE=' + json.dumps(zone, separators=(',', ':')) + ';\n'
js += 'const SITES=' + json.dumps(sites, separators=(',', ':')) + ',HOME0=' + json.dumps(home0, separators=(',', ':')) + ';\n'
open('crown_data.js', 'w').write(js)
print(len(js), sites[:3], home0)
