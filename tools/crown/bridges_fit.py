# Подгонка мостов-спрайтов под нарисованные мосты: спрайт должен закрыть «деревянные» пиксели картины при наименьшем размере.
import numpy as np, cv2, json
from PIL import Image
T='/home/claude/epoha-koron/docs/img/map/t/';PX=28   # px на клетку при подгонке (плитки 56 -> 28)
SPR={k:np.asarray(Image.open(f'/home/claude/epoha-koron/docs/img/map/br_{k}.webp').convert('RGBA')).astype(np.float32)/255 for k in 'hvd'}
MBW={'h':247,'v':236,'d':236};MBA={'h':(.492,.482),'v':(.473,.49),'d':(.491,.49)}
B=[('h',92.54,34.94,0,0,2.5),('h',107.53,164.32,0,0,2.75),('v',134.51,102.58,0,0,2.35),('d',48.16,138.71,0,-2,2.6),('d',152.21,60.69,0,-1,2.4),('d',84,131.07,0,-16,3.2),('d',40.51,73.85,1,8,2.5),('d',159.6,125.66,1,0,2.8),('d',80.95,70.44,1,14,2.9)]
R=7
def crop(cx,cy):
    x0,y0=int(np.floor(cx))-R,int(np.floor(cy))-R;W=2*R*56;im=Image.new('RGB',(W,W))
    for ty in range(y0//8,(y0+2*R)//8+1):
        for tx in range(x0//8,(x0+2*R)//8+1):
            try: t=Image.open(f'{T}{tx}_{ty}.webp').convert('RGB')
            except Exception: continue
            im.paste(t,((tx*8-x0)*56,(ty*8-y0)*56))
    return np.asarray(im.resize((2*R*PX,2*R*PX),Image.BILINEAR)).astype(int),x0,y0
def spr_mask(k,mir,rot,wc):
    a=SPR[k][...,3];s=wc*PX/MBW[k];h,w=a.shape
    if mir: a=a[:,::-1]
    ax=(1-MBA[k][0]) if mir else MBA[k][0];ay=MBA[k][1]
    N=2*R*PX;M=cv2.getRotationMatrix2D((w*ax,h*ay),-rot,s)   # cv2: +угол = против часовой, в игре rotate(+) = по часовой
    M[0,2]+=N/2-w*ax;M[1,2]+=N/2-h*ay
    return cv2.warpAffine(a,M,(N,N),flags=cv2.INTER_LINEAR)>.6
out=[];DBG=[]
for (k,cx,cy,mir,rot0,wc0) in B:
    A,x0,y0=crop(cx,cy);r,g,b=A[...,0],A[...,1],A[...,2];N=2*R*PX
    wood=((r>150)&(g>60)&(g<168)&(b<100)&(r-b>95)&(r-g>38)).astype(np.uint8)
    yy,xx=np.mgrid[0:N,0:N];px,py=(cx-x0)*PX,(cy-y0)*PX
    wood&=(np.hypot(xx-px,yy-py)<3.4*PX).astype(np.uint8);wood=cv2.morphologyEx(wood,cv2.MORPH_OPEN,np.ones((3,3),np.uint8))
    n,lab,st,_=cv2.connectedComponentsWithStats(wood);keep=np.zeros_like(wood)
    for j in range(1,n):
        if st[j,cv2.CC_STAT_AREA]>=40: keep[lab==j]=1
    wood=keep.astype(np.float32);tot=wood.sum();best=None
    for wc in np.arange(2.0,3.81,.1):
        cand=None
        for rot in (rot0-8,rot0-4,rot0,rot0+4,rot0+8) if k=='d' else (rot0-4,rot0,rot0+4):
            m=spr_mask(k,mir,rot,wc).astype(np.float32)
            # корреляция: сколько дерева закрыто при сдвиге маски спрайта на (dx,dy)
            S=int(.9*PX);pad=cv2.copyMakeBorder(wood,S,S,S,S,cv2.BORDER_CONSTANT,value=0)
            cov=cv2.matchTemplate(pad,m,cv2.TM_CCORR)      # (2S+1)x(2S+1)
            # центр спрайта сейчас в середине кадра; нужно, чтобы он стоял в (px,py): сдвиг базовый
            by,bx=np.unravel_index(np.argmax(cov),cov.shape);unc=(tot-cov[by,bx])/tot
            dx,dy=(bx-S)/PX,(by-S)/PX       # сдвиг относительно середины кадра
            if cand is None or unc<cand[0]: cand=(unc,rot,dx,dy)
        if best is None or cand[0]<best[0]-1e-9: best=(cand[0],wc,)+cand[1:]
        if cand[0]<=.012: best=(cand[0],wc,)+cand[1:];break
    unc,wc,rot,dx,dy=best;ncx=x0+R+dx;ncy=y0+R+dy
    print(k,(cx,cy),'->',(round(ncx,2),round(ncy,2)),'wc',round(float(wc),2),'rot',rot,'непокрыто %.1f%%'%(unc*100),'дерева px',int(tot))
    m=spr_mask(k,mir,rot,wc);S2=np.roll(np.roll(m,int(round(dy*PX)),0),int(round(dx*PX)),1)
    vis=A.astype(np.uint8).copy();vis[wood>0]=(vis[wood>0]*.4+np.array([255,0,255])*.6).astype(np.uint8)
    edge=cv2.morphologyEx(S2.astype(np.uint8),cv2.MORPH_GRADIENT,np.ones((3,3),np.uint8))>0;vis[edge]=(255,255,255)
    DBG.append(vis)
    out.append([{'h':0,'v':1,'d':2}[k],round(float(ncx),2),round(float(ncy),2),mir,int(rot),round(float(wc),2)])
print(json.dumps(out,separators=(',',':')))

rows=[np.concatenate(DBG[i:i+5]+[np.zeros_like(DBG[0])]*(5-len(DBG[i:i+5])),1) for i in (0,5)];Image.fromarray(np.concatenate(rows,0)).save('/tmp/fit_dbg.png')
