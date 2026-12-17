import numpy as np, json
from PIL import Image
from scipy import ndimage
P=1024
pa=np.asarray(Image.open('cw1024.png').convert('RGB')).astype(int)
cr,cg,cb=pa[...,0],pa[...,1],pa[...,2]
mx=pa.max(-1);mn=pa.min(-1);sat=(mx-mn)/(mx+1)
water=(cb>cr+45)&(cb>=cg-25)&(cb>110)                    # море, реки, озёра
exec(open('crown.py').read().split('# ---------- картинки ----------')[0].replace("ok = report()","ok=True"))
lw=(T==0)|(T==5)                                     # вода по схеме (острова не вода)
print('вода: IoU',round((water&lw).sum()/(water|lw).sum(),3),'| схема-вода, а на картине суша:',int((lw&~water).sum()),'| наоборот:',int((water&~lw).sum()))
# лучший общий сдвиг
best=None
for sy in range(-12,13,2):
    for sx in range(-12,13,2):
        w2=np.roll(np.roll(water,sy,0),sx,1);iou=(w2&lw).sum()/(w2|lw).sum()
        if best is None or iou>best[0]:best=(iou,sy,sx)
print('лучший сдвиг (iou,dy,dx):',best)
# площади: бежевые круги
stone=(sat<.36)&(mx>205)&(cr>cg)&(cg>cb)&(cr-cb>35)&(cr-cb<95)
lab,n=ndimage.label(ndimage.binary_opening(stone,iterations=2))
objs=[(int((lab==i).sum()),ndimage.center_of_mass(lab==i)) for i in range(1,n+1)]
objs=[o for o in objs if o[0]>150]
meta=json.load(open('crown_meta.json'))
print('каменных пятен:',len(objs))
S=P/200
for k,c in meta['sites']:
    px,py=c[0]*S,c[1]*S
    d=min(objs,key=lambda o:(o[1][1]-px)**2+(o[1][0]-py)**2)
    print(' ',k,'схема',(round(px),round(py)),'картина',(round(d[1][1]),round(d[1][0])),'сдвиг кл.',round((d[1][1]-px)/S,1),round((d[1][0]-py)/S,1),'пл.',d[0])
for k,a,c in meta['gates']:
    px,py=c[0]*S,c[1]*S
    d=min(objs,key=lambda o:(o[1][1]-px)**2+(o[1][0]-py)**2)
    print(' врата',k,a,'сдвиг кл.',round((d[1][1]-px)/S,1),round((d[1][0]-py)/S,1),'пл.',d[0])
Image.fromarray((np.stack([lw&~water,water&lw,water&~lw],-1)*255).astype(np.uint8)).save('/tmp/align_water.png')
Image.fromarray((stone*255).astype(np.uint8)).save('/tmp/align_stone.png')
