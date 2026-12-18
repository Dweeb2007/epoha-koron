# снимки новой карты без интерфейса — образец стиля для перерисовки «картины издалека» (world_map.webp)
# перед запуском: python3 tools/crown/refs/clean_copy.py ; запускать из папки с тестовой обвязкой (bigbase.py)
import asyncio,base64
from bigbase import *
async def main():
    async with async_playwright() as p:
        b,pg,errs,shot=await start(p,672,672,1,8767)
        J=pg.evaluate
        await J("(()=>{const S=__game.S;S.objs=[];S.mar.length=0;fogOpen(600,600,900);window.__noSites=1;__game.setView('map')})()")
        cx,lk=249,[659,367]   # берег моря на строке 640 и озеро — найдены по сетке карты (mapgen/big/big_grid.npy)
        SH=[('n_wild',529,744,.75),('n_br',556.92,213.6,.6),('n_gate',600,281.5,.6),('n_coast',cx,640,.6),('m_a',502,786,.17),('m_b',600,330,.17),('m_c',lk[0],lk[1],.3),('m_d',809,620,.17)]
        for name,x,y,z in SH:
            await J("(()=>{__game.setView('map');const c=__game.cam.map;c.z=%s;c.x=(%s+.5)*56;c.y=(%s+.5)*56})()"%(z,x,y));await pg.wait_for_timeout(9000)
            d=await J("document.querySelector('canvas').toDataURL('image/png')");open(f'/tmp/ref_{name}.png','wb').write(base64.b64decode(d.split(',')[1]))
        print('errs',errs[:8])
        await b.close()
asyncio.run(main())
