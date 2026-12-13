"""Здания народов для игры: PNG 1024x1024 -> docs/img/b/<civ>/<type>_<эпоха>.webp (384x384).

Картинки зданий уже в нужной геометрии (плитка травы, передний угол основания около (512,912)),
поэтому их достаточно уменьшить. Стены, башни и ворота готовит tools/citywalls.py.
Запуск:  python3 tools/citybuildings.py <src> docs/img/b [эпохи через запятую] [народы через запятую] [типы через запятую]
В конце печатает таблицу BTC (верх картинки по y, для подписей над зданием) для index.html:
числа идут по типам в порядке TYPES (или в порядке, заданном пятым аргументом), по 5 эпох на тип.
Нужны numpy и opencv-python."""
import os,sys
import numpy as np,cv2
TYPES=['hall','farm','lumber','quarry','mine','barracks','range','stable','academy','tavern',
       'hospital','store','clan','trade','siege','warhall','watch']
if __name__=='__main__':
    src,dst=sys.argv[1],sys.argv[2]
    eras=[int(x) for x in sys.argv[3].split(',')] if len(sys.argv)>3 else [1,2]
    civs=sys.argv[4].split(',') if len(sys.argv)>4 and sys.argv[4] else sorted(d for d in os.listdir(src) if d!='vik' and os.path.isdir(os.path.join(src,d)))
    if len(sys.argv)>5:TYPES=sys.argv[5].split(',')
    tot=0;BTC={}
    for c in civs:
        tops=[];os.makedirs(os.path.join(dst,c),exist_ok=True)
        for t in TYPES:
            for e in eras:
                p=os.path.join(src,c,f'{t}_{e}.png')
                if not os.path.exists(p):print('нет',p);tops.append(300);continue
                im=cv2.imread(p,cv2.IMREAD_UNCHANGED);rows=np.where((im[:,:,3]>128).sum(1)>3)[0];tops.append(int(rows[0]))
                f=im.astype(np.float32);al=f[:,:,3:4]/255;f[:,:,:3]*=al
                s=cv2.resize(f,(384,384),interpolation=cv2.INTER_AREA);al=s[:,:,3:4]/255
                out=np.clip(np.dstack([np.where(al>0,s[:,:,:3]/np.maximum(al,1e-6),0),s[:,:,3]]),0,255).astype(np.uint8)
                o=os.path.join(dst,c,f'{t}_{e}.webp');cv2.imwrite(o,out,[cv2.IMWRITE_WEBP_QUALITY,80]);tot+=os.path.getsize(o)
        BTC[c]=','.join(map(str,tops));print(c,'готово',flush=True)
    print('всего',tot//1024,'KB')
    print('BTC={'+','.join(f"{c}:'{v}'" for c,v in BTC.items())+'}')
