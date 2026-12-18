# снимки карты без интерфейса и тумана: образцы стиля и места под постройки для запросов ChatGPT
import asyncio,base64,sys
from bigbase import *
SH=[('front',600,281.5,1008,672),('side',493.5,599.5,560,1120),('thr',600,599,1120,1120),('gem',699,428.03,728,728),
    ('st1',800,622,1008,672),('st2',520,738,1008,672),('st3',494,779,1008,672)]
async def main():
    async with async_playwright() as p:
        b,pg,errs,shot=await start(p,1008,672,1,8767)
        J=pg.evaluate
        await J("(()=>{const S=__game.S;S.objs=[];S.mar.length=0;fogOpen(600,600,900);window.__noSites=1;__game.setView('map')})()")
        for name,x,y,vw,vh in SH:
            await pg.set_viewport_size({'width':vw,'height':vh});await pg.wait_for_timeout(500)
            await J("(()=>{__game.setView('map');const c=__game.cam.map;c.z=1;c.x=(%s+.5)*56;c.y=(%s+.5)*56})()"%(x,y));await pg.wait_for_timeout(7000)
            d=await J("document.querySelector('canvas').toDataURL('image/png')");open(f'/tmp/ref_{name}.png','wb').write(base64.b64decode(d.split(',')[1]))
        print('errs',errs[:8])
        await b.close()
asyncio.run(main())
