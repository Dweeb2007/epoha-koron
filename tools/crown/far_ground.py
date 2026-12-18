# Земля всей карты одной картинкой (4800x4800, 4 px на клетку) — основа «картины издалека» (docs/img/world_map.webp).
# Игра сама строит все куски земли уровня L1 (chunkBuild) в копии «без спрайтов» (window.__far), скрипт складывает их на большой холст
# и забирает полосами. Дальше far_map.py расставляет поверх крупные деревья, горы и мосты.
# Перед запуском: python3 tools/crown/refs/clean_copy.py ; запускать из папки с тестовой обвязкой (bigbase.py):
#   FAR_LAND=/tmp/far_land.json FAR_OUT=/путь/ground.png python3 far_ground.py      (порядок шагов — в шапке far_map.py)
import asyncio, base64, io, json
from bigbase import *      # обвязка затирает sys.argv и занимает имена OUT и PORT, поэтому путь берём из переменной окружения
import os
DSTP = os.environ.get('FAR_OUT', '/tmp/far_ground.png'); LANDP = os.environ.get('FAR_LAND')
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
async def main():
    async with async_playwright() as p:
        b, pg, errs, shot = await start(p, 800, 600, 1, 8767)
        J = pg.evaluate
        await J("(()=>{window.__far=1;fogOpen(600,600,900);__game.setView('map')})()")
        if LANDP:                                                          # сетка для картины (far_map.py --land): реки и озёра шире настоящих
            rows = json.load(open(LANDP)); await J("r=>{for(let y=0;y<r.length;y++)window.__land[y]=r[y]}", rows); print('land rows', len(rows))
        await pg.wait_for_timeout(4000)
        n = await J("""(()=>{const N=4800,c=document.createElement('canvas');c.width=c.height=N;const g=c.getContext('2d');g.imageSmoothingQuality='high';let n=0;
          for(let cy=0;cy<38;cy++)for(let cx=0;cx<38;cx++){const e=chunkBuild(1,cx,cy);g.drawImage(e,cx*128,cy*128,128,128);n++}window.__big=c;return n})()""")
        print('chunks', n)
        big = Image.new('RGB', (4800, 4800))
        for i in range(8):
            d = await J("(()=>{const s=document.createElement('canvas');s.width=4800;s.height=600;s.getContext('2d').drawImage(window.__big,0,%d,4800,600,0,0,4800,600);return s.toDataURL('image/png')})()" % (i * 600))
            big.paste(Image.open(io.BytesIO(base64.b64decode(d.split(',')[1]))).convert('RGB'), (0, i * 600))
        big.save(DSTP); print('saved', DSTP, big.size, 'errs', errs[:5])
        await b.close()
asyncio.run(main())
