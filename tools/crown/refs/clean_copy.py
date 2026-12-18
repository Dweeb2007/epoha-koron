# Копия игры «без надписей» для снимков-образцов (shots.py, shots_style.py, shots_far.py) и для сборки картины издалека (far_ground.py):
# папка /tmp/docs_clean, сервер на порту 8767.
# В копии index.html четыре функции (значки построек, значки на карте, таблички с именами, плашки) ничего не рисуют,
# когда на странице выставлено window.__noSites=1. Остальные файлы — ссылки на docs, так что копия всегда свежая.
# Запуск: python3 tools/crown/refs/clean_copy.py   (из корня репозитория; сервер остаётся работать в фоне)
import os, re, subprocess, sys, shutil
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..', 'docs')); DST = '/tmp/docs_clean'
shutil.rmtree(DST, ignore_errors=True); os.makedirs(DST)
for n in os.listdir(ROOT):
    if n != 'index.html': os.symlink(os.path.join(ROOT, n), os.path.join(DST, n))
s = open(os.path.join(ROOT, 'index.html'), encoding='utf-8').read()
for f in ['drawSites', 'mapOverlay', 'namePlate', 'pill']:
    s, k = re.subn(r'(function %s\([^)]*\)\{)' % f, r'\1if(window.__noSites)return;', s, count=1); assert k == 1, f
# для far_ground.py: при window.__far=1 куски земли строятся «голыми» — без деревьев, гор, крепостей врат, мостов и построек на площадях
for old, new in [("drawBridges(g,X0,Y0,C);drawTrees(g,X0-3,X0+C+2,Y0-1,Y0+C+1,L);", "if(!window.__far){drawBridges(g,X0,Y0,C);drawTrees(g,X0-3,X0+C+2,Y0-1,Y0+C+1,L)}"),
                 ("for(const q of STS){if(far(q.x,q.y-q.w*.3,q.w*.8))continue;", "for(const q of STS){if(window.__far)break;if(far(q.x,q.y-q.w*.3,q.w*.8))continue;"),
                 ("const LAND=unz(LANDZ),ZONE=", "const LAND=unz(LANDZ);window.__land=LAND;const ZONE=")]:      # сетку можно подменить строками (far_ground.py расширяет реки)
    assert s.count(old) == 1, old; s = s.replace(old, new)
open(os.path.join(DST, 'index.html'), 'w', encoding='utf-8').write(s)
if subprocess.run("ss -ltn | grep -q ':8767 '", shell=True).returncode:
    subprocess.Popen([sys.executable, '-m', 'http.server', '8767'], cwd=DST, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, start_new_session=True)
print('ок:', DST, 'порт 8767')
