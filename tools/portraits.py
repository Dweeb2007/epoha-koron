#!/usr/bin/env python3
"""Портреты войск для «Эпохи корон»: из картинок ChatGPT делает файлы игры.

Запуск:  python3 tools/portraits.py <папка с исходниками> [docs/img/ui]

Понимает два вида исходников:
  * отдельные портреты 1024x1024:  unit_<род>_<уровень>.png (викинги) или unit_<народ>_<род>_<уровень>.png
  * широкие картинки, пять портретов в ряд T1..T5:
      <народ>_infantry.png / <народ>_archers.png / <народ>_cavalry.png   (как называет ChatGPT)
      units_<код>_<inf|arc|cav|sie>.png     (sie — осадные машины; у них значок — машина целиком)
На выходе для каждого портрета два файла:
  unit_<код>_<род>_<уровень>.webp   — портрет целиком, 200 px
  uniti_<код>_<род>_<уровень>.webp  — значок: голова и плечи, 112 px
После этого код народа нужно добавить в набор UPC в docs/index.html.
Нужны пакеты: pillow, numpy, scipy.
"""
import sys,os,re,glob
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
CIV={'viking':'vik','vikings':'vik','england':'eng','english':'eng','france':'fra','franks':'fra','french':'fra','hre':'hre','germany':'hre','german':'hre','holy_roman_empire':'hre',
     'mongol':'mon','mongols':'mon','mongolia':'mon','mongol_empire':'mon','china':'chn','chinese':'chn','delhi':'del','delhi_sultanate':'del','india':'del','abbasid':'abb','abbasids':'abb','abbasid_caliphate':'abb',
     'ottoman':'ott','ottomans':'ott','ottoman_empire':'ott','mali':'mal','mali_empire':'mal','byzantine':'byz','byzantium':'byz','byzantine_empire':'byz','japan':'jap','japanese':'jap'}
CODES=set(CIV.values());CLS={'infantry':'inf','archers':'arc','archer':'arc','cavalry':'cav','siege':'sie','inf':'inf','arc':'arc','cav':'cav','sie':'sie'}
def split_row(path,n=5):
    """Широкая картинка с n портретами -> список RGBA слева направо. Фигуры могут заходить друг за друга
    по горизонтали, поэтому делим по связным областям, а не по вертикальным линиям."""
    im=Image.open(path).convert('RGBA');arr=np.array(im);a=arr[:,:,3];H,W=a.shape
    m=a>40;lab,k=ndi.label(ndi.binary_dilation(m,iterations=2))
    if k>=n:
        sl=ndi.find_objects(lab);area=ndi.sum(m,lab,range(1,k+1))
        big=sorted(np.argsort(area)[::-1][:n],key=lambda i:(sl[i][1].start+sl[i][1].stop)/2)
        cx=[(sl[i][1].start+sl[i][1].stop)/2 for i in big]
        if all(area[i]>area.sum()*.04 for i in big) and all(W*.08<sl[i][1].stop-sl[i][1].start<W*.34 for i in big):
            owner={int(i)+1:j for j,i in enumerate(big)}
            for i in range(k):
                if i+1 not in owner:
                    c=(sl[i][1].start+sl[i][1].stop)/2;owner[i+1]=int(np.argmin([abs(c-x) for x in cx]))
            lut=np.zeros(k+1,int)-1
            for l,j in owner.items():lut[l]=j
            own=lut[lab];out=[]
            for j in range(n):
                p=arr.copy();p[:,:,3]=np.where(own==j,a,0);out.append(clean(Image.fromarray(p,'RGBA')))
            return out
    print('  !! фигуры слиплись, режу по самым узким местам:',os.path.basename(path));col=(a>40).sum(0);cuts=[0]
    for i in range(1,n):
        c=int(i*W/n);lo,hi=c-int(W*.09),c+int(W*.09);seg=col[lo:hi];xs=np.where(seg<=seg.min()+2)[0]+lo;cuts.append(int(xs.mean()))
    cuts.append(W);return [clean(im.crop((x0,0,x1,H))) for x0,x1 in zip(cuts,cuts[1:])]
def clean(im):
    return im.crop(im.getchannel('A').point(lambda v:255 if v>24 else 0).getbbox())
def square(im,size,pad=.04):
    w,h=im.size;s=int(max(w,h)*(1+pad*2));c=Image.new('RGBA',(s,s),(0,0,0,0));c.paste(im,((s-w)//2,(s-h)//2));return c.resize((size,size),Image.LANCZOS)
def head(im):
    """Верх и центр головы: убираем тонкое оружие (древко, лук, тетива) и берём самую большую связную часть."""
    a=np.array(im.getchannel('A'))>60;H,W=a.shape
    k=max(7,int(W*.11));op=ndi.binary_opening(a,structure=np.ones((1,k),bool))
    lab,n=ndi.label(op)
    if n==0:return W/2,0
    sz=ndi.sum(op,lab,range(1,n+1));m=lab==(1+int(np.argmax(sz)))
    ys=np.where(m.any(1))[0];y0=int(ys[0]);band=m[y0:y0+max(4,int((H-y0)*.2))]
    cols=band.sum(0);xs=np.where(cols>0)[0];return float((cols[xs]*xs).sum()/cols[xs].sum()),y0
# ручная поправка значка, когда рядом с головой знамя или широкое оружие и голова уезжает к краю:
# (народ, род, уровень) -> (x центра головы, y макушки) в долях вырезанного портрета
HEAD_FIX={('eng','cav',5):(.70,.15),('fra','inf',4):(.61,.19),('fra','inf',5):(.62,.13),('hre','inf',4):(.53,.32),('hre','inf',5):(.56,.34),
          ('mon','inf',5):(.48,.06),('mal','arc',4):(.59,.16),('mal','arc',5):(.59,.19),('jap','inf',5):(.47,.10)}
def icon(im,size=112,fix=None):
    w,h=im.size;cx,y0=head(im)
    if fix:cx,y0=fix[0]*w,int(fix[1]*h)
    s=int((h-y0)*.62);c=Image.new('RGBA',(s,s),(0,0,0,0));c.paste(im,(-int(cx-s/2),-int(y0-s*.08)));return c.resize((size,size),Image.LANCZOS)
def main(src,out):
    got={}
    for f in sorted(glob.glob(os.path.join(src,'*.png'))):
        n=os.path.basename(f)[:-4].lower()
        m=re.fullmatch(r'unit_(?:([a-z]{3})_)?(inf|arc|cav|sie)_([1-5])',n)
        if m:got[(m.group(1) or 'vik',m.group(2),int(m.group(3)))]=clean(Image.open(f).convert('RGBA'));continue
        m=re.fullmatch(r'(?:units_)?([a-z_]+?)_(infantry|archers?|cavalry|siege|inf|arc|cav|sie)',n)
        if m:
            c=m.group(1);c=c if c in CODES else CIV.get(c)
            if not c:print('  ?? не знаю народ:',n);continue
            parts=split_row(f);print(n,'->',c,CLS[m.group(2)],[p.size for p in parts])
            for t,p in enumerate(parts,1):got[(c,CLS[m.group(2)],t)]=p
    tot=0
    for (c,u,t),im in got.items():
        for name,pic,q in ((f'unit_{c}_{u}_{t}',square(im,200),84),(f'uniti_{c}_{u}_{t}',square(im,112,.02) if u=='sie' else icon(im,fix=HEAD_FIX.get((c,u,t))),86)):
            p=os.path.join(out,name+'.webp');pic.save(p,'WEBP',quality=q,method=6);tot+=os.path.getsize(p)
    civs=sorted({k[0] for k in got});print('народы:',civs,'| портретов:',len(got),'| всего КБ:',tot//1024)
    for c in civs:
        us=sorted({k[1] for k in got if k[0]==c});miss=[f'{u}_{t}' for u in us for t in range(1,6) if (c,u,t) not in got]
        if miss:print('  !! у',c,'не хватает:',miss)
if __name__=='__main__':
    if len(sys.argv)<2:sys.exit(__doc__)
    main(sys.argv[1],sys.argv[2] if len(sys.argv)>2 else os.path.join(os.path.dirname(__file__),'..','docs','img','ui'))
