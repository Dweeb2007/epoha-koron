# снимки нынешней карты без интерфейса и подписей — для пробной картинки «карта в стиле героев»
import asyncio,base64
from bigbase import *
async def main():
    async with async_playwright() as p:
        b,pg,errs,shot=await start(p,672,672,1,8767)
        J=pg.evaluate
        hx,hy=await J("[__game.S.hx,__game.S.hy]")
        await J("(()=>{const S=__game.S;S.mar.length=0;fogOpen(600,600,900);window.__noSites=1;__game.setView('map')})()")
        SH=[('gate',600,281.5,.75),('thr',600,595.5,.45),('gem',699,426.5,.75),('br',556.92,213.6,.75),('home',hx+1,hy,.75),('wild',529,744,.75)]
        for name,x,y,z in SH:
            await J("(()=>{__game.setView('map');const c=__game.cam.map;c.z=%s;c.x=(%s+.5)*56;c.y=(%s+.5)*56})()"%(z,x,y));await pg.wait_for_timeout(8000)
            d=await J("document.querySelector('canvas').toDataURL('image/png')");open(f'/tmp/ref_{name}.png','wb').write(base64.b64decode(d.split(',')[1]))
        print('home',hx,hy,'errs',errs[:8])
        await b.close()
asyncio.run(main())
