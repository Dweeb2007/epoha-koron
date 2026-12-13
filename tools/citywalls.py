"""Стены, башни и ворота народов -> единая геометрия для игры (docs/img/b/<civ>/wall_|wtower_|gate_<эпоха>.webp).

Исходники: PNG 1024x1024 с прозрачным фоном, постройка на плитке травы
  <src>/<civ>/wall_<e>.png    отрезок стены вдоль оси «\\»
  <src>/<civ>/wtower_<e>.png  башня с двумя короткими отрезками стены по бокам
  <src>/<civ>/gate_<e>.png    ворота с двумя крыльями
Что делает:
  wall   — находит линию низа стены и её концы, наклоняет до уклона 0.5, масштабирует до 452 px,
           ближний конец ставит в якорь (512,915), убирает траву перед стеной (мягкий край);
  wtower — срезает боковые отрезки стены, оставляет башню на клочке травы, центр основания в (512,829), ширина 300 px
           (широкие приземистые башни — крупнее, чтобы башня была выше стены);
  gate   — выравнивает ворота по линии стены (при необходимости зеркалит), длина 542.4 px (два отрезка стены),
           точка низа под проёмом в (512,779), трава плитки убрана.
Запуск:  python3 tools/citywalls.py <src> docs/img/b [эпохи через запятую] [народы через запятую]
В конце печатает таблицу GA (доля длины ворот слева от проёма) для index.html.
Нужны numpy и opencv-python."""
import os,sys,json
import numpy as np,cv2
AX,AY,LN=512,915,452
OVL=34            # перекрытие столбов соседних отрезков
TCX,TCY,TW,TWMAX=512,829,300,420
OX_,OY_,GLEN=512,779,542.4

def load(path):
    im=cv2.imread(path,cv2.IMREAD_UNCHANGED)
    a=im[:,:,3];core=cv2.dilate((a>200).astype(np.uint8),np.ones((3,3),np.uint8))     # убрать полупрозрачную дымку
    a=np.where(core>0,a,0).astype(np.uint8)
    n,lab,st,_=cv2.connectedComponentsWithStats((a>128).astype(np.uint8),8)
    if n>2:
        big=1+int(np.argmax(st[1:,cv2.CC_STAT_AREA]));keep=np.isin(lab,[i for i in range(1,n) if st[i,cv2.CC_STAT_AREA]>4000 or i==big])
        keep=cv2.dilate(keep.astype(np.uint8),np.ones((5,5),np.uint8))>0;a=np.where(keep,a,0).astype(np.uint8)
    im[:,:,3]=a;return im
def prof(m):
    any_=m.any(0);T=np.where(any_,m.argmax(0),-1);B=np.where(any_,m.shape[0]-1-m[::-1].argmax(0),-1);return T,B
def theil(xs,ys,mind=80):
    xs=np.asarray(xs,float);ys=np.asarray(ys,float);idx=np.arange(0,len(xs),4);sl=[]
    for i in idx:
        j=idx[(xs[idx]-xs[i])>mind]
        if len(j):sl.append((ys[j]-ys[i])/(xs[j]-xs[i]))
    return float(np.median(np.concatenate(sl)))

def lineprof(lab,m,slope,X,b0,b1,med=False):
    """цвет вдоль линий y=slope*x+b (среднее или медиана), b0<=b<b1; возвращает b, C[b], долю валидных"""
    bs=np.arange(b0,b1);ys=np.rint(slope*X[None,:]+bs[:,None]).astype(int);ok=(ys>=0)&(ys<1024)
    yc=np.clip(ys,0,1023);xx=np.broadcast_to(X[None,:],ys.shape);v=ok&m[yc,xx]
    L=lab[yc,xx]
    if med:
        Lm=np.where(v[:,:,None],L,np.nan)
        with np.errstate(all='ignore'):C=np.nanmedian(Lm,axis=1)
        C=np.nan_to_num(C)
    else:
        w=v[:,:,None].astype(np.float32);n=np.maximum(v.sum(1),1)[:,None];C=(L*w).sum(1)/n
    return bs,C,v.mean(1)
def cdist(C,G):
    d=C-G;return np.sqrt((0.6*d[...,0])**2+d[...,1]**2+d[...,2]**2)
def basefind(lab,m,slope,X,btop,G,med=False):
    """смещение линии низа стены (граница стена/трава) для линий с уклоном slope"""
    bs,C,val=lineprof(lab,m,slope,X,int(btop)+40,int(btop)+520,med)
    D=cdist(C,G);D[val<0.6]=0
    good=np.where(val>=0.6)[0]
    if len(good)<30:return None
    hi=good[-1]
    # снизу вверх: первая устойчивая «не трава»
    thr=6.0;i=hi;run=0;b1=None
    while i>0:
        run=run+1 if D[i]>thr else 0
        if run>=20:b1=i+run-1;break
        i-=1
    if b1 is None:return None
    pl=float(np.median(D[max(0,b1-45):max(1,b1-10)]))
    t2=max(thr,0.5*pl);i=min(hi,b1+25);run=0
    while i>0:
        run=run+1 if D[i]>t2 else 0
        if run>=10:return float(bs[i+run-1]),pl
        i-=1
    return float(bs[b1]),pl

def grassness(C):
    """насколько цвет похож на траву (жёлто-зелёный): b высокий, a низкий"""
    return (C[...,2]-128.0)-2.0*(C[...,1]-128.0)

# ---------- стена ----------
def wall_analyze(im):
    a=im[:,:,3];m=a>128;T,B=prof(m);cols=np.where(B>=0)[0];x0,x1=int(cols[0]),int(cols[-1]);xC=int(np.argmax(B));yC=int(B[xC])
    xs=np.arange(x0,x1+1)
    farline=B[x0]-0.5*(xs-x0);up=farline-T[xs];xa=int(xs[np.argmax(up>35)])
    nearline=yC-0.5*(xs-xC);upn=nearline-T[xs];tall=np.where(upn>45)[0];xr=int(xs[tall[-1]])
    cx=np.arange(xa+30,xr-30);mt=theil(cx,T[cx]);btop=float(np.median(T[cx]-mt*cx))
    lab=cv2.cvtColor(im[:,:,:3],cv2.COLOR_BGR2LAB).astype(np.float32)
    G=np.concatenate([lab[B[x]-22:B[x]-5,x] for x in range(x0+60,xC-20)]).mean(0)
    X=np.arange(xa+25,xr-60);mid=(X[0]+X[-1])//2
    r0=basefind(lab,m,mt,X,btop,G);bb,pl=r0;mb=mt
    # протяжённость низа: полоса 4..30 px над линией низа
    d=np.zeros(1024,np.float32)
    for x in range(x0,x1+1):
        y=mb*x+bb;ya,yb2=int(y-30),int(y-4)
        if ya<0 or yb2>1023:continue
        mm=m[ya:yb2,x]
        if mm.sum()>=10:d[x]=cdist(lab[ya:yb2,x][mm].mean(0),G)
    ds=cv2.blur(d[None,:],(9,1))[0]
    body=(ds>max(5.0,0.45*pl)).astype(np.uint8)
    bc=cv2.morphologyEx(body[None,:],cv2.MORPH_CLOSE,np.ones((1,25),np.uint8))[0]
    n,labl,st,_=cv2.connectedComponentsWithStats(bc[None,:],8)
    j=1+int(np.argmax(st[1:,cv2.CC_STAT_AREA]));xA=int(st[j,cv2.CC_STAT_LEFT]);xE=xA+int(st[j,cv2.CC_STAT_WIDTH])-1
    xc=xE-20;xJ=xc-OVL
    r=dict(xJ=xJ,x0=x0,x1=x1,xC=xC,yC=yC,xa=xa,xr=xr,mt=round(mt,3),mb=round(mb,3),btop=round(btop,1),bb=round(bb,1),pl=round(pl,1),xA=xA,xE=xE,xc=xc,L=xJ-xA,
           H=round(float(bb-btop),1),th=xr-xc)
    return r,ds

def wall_norm(im,r):
    mw,bb,xJ,xA=r['mt'],r['bb'],r['xJ'],r['xA'];yJ=mw*xJ+bb;s=LN/(xJ-xA);k=0.5-mw
    # x'=s*(x-xJ)+AX ; y'=s*((y-yJ)+k*(x-xJ))+AY
    M=np.array([[s,0,AX-s*xJ],[s*k,s,AY-s*(yJ+k*xJ)]],np.float32)
    f=im.astype(np.float32);al=f[:,:,3:4]/255;f[:,:,:3]*=al
    w=cv2.warpAffine(f,M,(1024,1024),flags=cv2.INTER_AREA if s<1 else cv2.INTER_LINEAR,borderMode=cv2.BORDER_CONSTANT,borderValue=0)
    al=w[:,:,3:4]/255;rgb=np.where(al>0,w[:,:,:3]/np.maximum(al,1e-6),0)
    yy,xx=np.mgrid[0:1024,0:1024].astype(np.float32)
    d=yy-(AY+0.5*(xx-AX))               # >0 ниже линии низа (трава перед стеной)
    f1=np.clip(1-(d-10*s)/(26*s),0,1);f1=f1*f1*(3-2*f1)
    H=r['H']*s;xfar=AX-LN
    cut=(xx<xfar+1)&(yy>(AY-LN*0.5)-max(0.5*H,105*s))   # слева от дальнего конца остаётся только свес крыши
    f2=np.where(cut,0,1).astype(np.float32)
    out=np.dstack([rgb,(w[:,:,3]*f1*f2)]);return np.clip(out,0,255).astype(np.uint8),s


# ---------- башня ----------
def stubline(T,xs):
    """прямая по верху бокового отрезка: (slope, intercept)"""
    k=theil(xs,T[xs],mind=25);b=float(np.median(T[xs]-k*xs));return k,b
def tower_analyze(im):
    a=im[:,:,3];m=a>128;T,B=prof(m);cols=np.where(B>=0)[0];x0,x1=int(cols[0]),int(cols[-1]);xb=int(np.argmax(B));yb=int(B[xb])
    cy=(float(np.median(B[x0+2:x0+8]))+float(np.median(B[x1-7:x1-1])))/2      # горизонтальная ось плитки
    # левый и правый отрезки: от столба у края плитки до свеса крыши башни
    def stub(side):
        xs=np.arange(x0,512) if side<0 else np.arange(x1,512,-1);xe0=x0 if side<0 else x1
        tile=B[xe0]-0.5*np.abs(xs-xe0);up=tile-T[xs];i0=int(np.argmax(up>35));xp=int(xs[i0])   # начало столба
        vals=[];xend=None
        for j,x in enumerate(xs[i0+3:]):
            if len(vals)>=20 and T[x]<np.median(vals[-40:])-28:
                # свес крыши — устойчивый подъём; узкий шпиль или шар на столбе отрезка пропускаем
                if np.median(T[xs[i0+3+j:i0+3+j+40]])<np.median(vals[-40:])-28:xend=int(x);break
                continue
            vals.append(T[x])
        if xend is None:xend=int(xs[min(len(xs)-1,i0+120)])
        z=np.arange(min(xp,xend)+4,max(xp,xend)-3)
        if len(z)>40:k,b_=stubline(T,z)
        else:k=0.0;b_=float(np.median(T[z])) if len(z) else float(T[xp])
        return xp,xend,k,b_
    xpl,xel,kl,bl=stub(-1);xpr,xer,kr,br=stub(1)
    xx=np.arange(1024)
    tentL=kl*xx+bl-8;tentR=kr*xx+br-8
    # полоса корпуса: столбцы, где прямо над линией отрезка (6..30 px) есть башня
    def edge(tent,rng):
        for x in rng:
            t=int(tent[x])
            if t-30<0:continue
            if m[t-30:t-6,x].mean()>0.7:return x
        return None
    Lb=edge(tentL,range(xel-6,512));Rb=edge(tentR,range(xer+6,512,-1))
    return dict(xpl=xpl,xel=xel,xpr=xpr,xer=xer,x0=x0,x1=x1,xb=xb,yb=yb,cy=round(cy,1),kl=round(kl,3),bl=round(bl,1),kr=round(kr,3),br=round(br,1),Lb=Lb,Rb=Rb)
def tower_cut(im,r):
    a=im[:,:,3].astype(np.float32);H,W=a.shape;yy,xx=np.mgrid[0:H,0:W].astype(np.float32)
    Lb,Rb=r['Lb'],r['Rb'];cxb=(Lb+Rb)/2;hw=(Rb-Lb)/2
    tent=np.where(xx<cxb,r['kl']*xx+r['bl']-12,r['kr']*xx+r['br']-12)
    above=yy<tent
    band=(xx>=Lb)&(xx<=Rb)
    # фартук травы вокруг основания: мягкий низ и мягкие бока
    foot=r['cy']+(hw-np.abs(xx-cxb))*0.5            # нижняя граница основания корпуса
    yap=r['cy']+(1.32*hw-np.abs(xx-cxb))*0.5+10
    fa=np.clip(1-(yy-yap)/16,0,1);fa=fa*fa*(3-2*fa)
    fs=np.clip((hw-np.abs(xx-cxb))/22,0,1);fs=fs*fs*(3-2*fs)
    fs=np.where(yy>foot+3,fs,1.0)
    keep=np.where(above,1.0,np.where(band,fa*fs,0.0))
    al=a*keep
    # тонкие остатки верха отрезков по бокам башни
    K=(al>128).astype(np.uint8);Ko=cv2.morphologyEx(K,cv2.MORPH_OPEN,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(15,15)))
    Z=(~band)&(yy>tent-50)
    al=np.where(Z&(Ko==0),0,al)
    out=im.copy();out[:,:,3]=np.clip(al,0,255).astype(np.uint8)
    n,lab,st,_=cv2.connectedComponentsWithStats((out[:,:,3]>60).astype(np.uint8),8)
    if n>2:
        big=1+int(np.argmax(st[1:,cv2.CC_STAT_AREA]));out[:,:,3]=np.where((lab==big)|(lab==0),out[:,:,3],0)
    return out
def tower_norm(im,r,Hn=None):
    """Hn — высота стены этого народа и эпохи после нормализации. Башня не должна быть ниже стены:
    широкую приземистую башню уменьшаем меньше (до 1.35 высоты стены, но не шире TWMAX и не крупнее 0.95 исходника)."""
    Lb,Rb=r['Lb'],r['Rb'];cxb=(Lb+Rb)/2;w=Rb-Lb;s=TW/w
    if Hn:
        wid=(im[:,:,3]>128).sum(1);top=int(np.argmax(wid>=40));Ht=r['cy']-top
        s=max(s,min(0.95,1.35*Hn/Ht,TWMAX/w))
    M=np.array([[s,0,TCX-s*cxb],[0,s,TCY-s*r['cy']]],np.float32)
    f=im.astype(np.float32);al=f[:,:,3:4]/255;f[:,:,:3]*=al
    w=cv2.warpAffine(f,M,(1024,1024),flags=cv2.INTER_AREA if s<1 else cv2.INTER_LINEAR,borderValue=0)
    al=w[:,:,3:4]/255;rgb=np.where(al>0,w[:,:,:3]/np.maximum(al,1e-6),0)
    return np.clip(np.dstack([rgb,w[:,:,3]]),0,255).astype(np.uint8),s

# ---------- ворота ----------
def gmap(lab,m):
    """сглаженная «травянистость» по непрозрачным пикселям"""
    g=grassness(lab).astype(np.float32);mf=m.astype(np.float32)
    num=cv2.blur(g*mf,(9,9));den=cv2.blur(mf,(9,9));return np.where(den>0.05,num/np.maximum(den,1e-3),0)
def colbase(S,T,B,xs,run=14):
    """по столбцам: низ постройки — идём сверху вниз по «не траве» до первых run px травы подряд"""
    out=np.full(1024,-1.0)
    for x in xs:
        t,b=int(T[x]),int(B[x])
        if t<0 or b-t<30:continue
        col=S[t:b+1,x];seen=0;gr=0;last=-1
        for i,v in enumerate(col):
            if v:seen+=1;gr=0;last=i
            else:
                gr+=1
                if seen>=25 and gr>=run:break
        if seen>=25 and last>=0:out[x]=t+last
    return out
def gate_analyze(im):
    a=im[:,:,3];m=a>128;T,B=prof(m);cols=np.where(B>=0)[0];x0,x1=int(cols[0]),int(cols[-1]);xb=int(np.argmax(B));yb=int(B[xb])
    lab=cv2.cvtColor(im[:,:,:3],cv2.COLOR_BGR2LAB).astype(np.float32);Gs=gmap(lab,m)
    ref=np.concatenate([Gs[B[x]-36:B[x]-10,x] for x in list(range(x0+70,xb-150))+list(range(xb+60,x1-70))]);gref=float(np.median(ref))
    S=(Gs<gref-16)&m
    Sc=cv2.morphologyEx(S.astype(np.uint8),cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(15,15)))>0
    ys=cv2.medianBlur(colbase(Sc,T,B,range(x0+4,x1-3)).astype(np.float32)[None,:],5)[0]
    v=np.where(ys>0)[0];xf,xl=int(v[0]),int(v[-1]);xi=np.arange(1024)
    # внешние нижние углы крыльев: максимум (низ - 0.27*расстояние от внешнего края)
    RL=xi[(xi>=xf)&(xi<=xf+120)&(ys>0)];RR=xi[(xi<=xl)&(xi>=xl-120)&(ys>0)]
    xc=int(RR[np.argmax(ys[RR]-0.27*(xl-RR))])
    # левое крыло: прямая по низу (устойчиво к дорожке и камням), угол = самый левый столбец на ней
    zl=xi[(xi>=xf+4)&(xi<=xf+130)&(ys>0)];kl=float(np.clip(theil(zl,ys[zl],mind=25),-0.1,0.45));bl=float(np.median(ys[zl]-kl*zl))
    inl=(ys>0)&(np.abs(ys-(kl*xi+bl))<9)&(xi>=xf)&(xi<=xf+130)
    runs=cv2.erode(inl.astype(np.uint8)[None,:],np.ones((1,7),np.uint8))[0]>0
    xA=int(xi[runs][0])-3 if runs.any() else int(zl[0])
    P1=(xA,kl*xA+bl);P4=(xc,float(ys[xc]))
    mg=(P4[1]-P1[1])/(P4[0]-P1[0]);bb=P1[1]-mg*P1[0]
    # надвратная башня: где контур заметно выше крыльев
    lw=float(np.median(T[xA+5:xA+60]));rw=float(np.median(T[xc-60:xc-5]));lev=min(lw,rw)-40
    hi=np.where((T<lev)&(T>=0)&(xi>xA)&(xi<xc))[0]
    xgl,xgr=(int(hi[0]),int(hi[-1])) if len(hi) else (xA+150,xc-150)
    xo=(xgl+xgr)/2-28*float(np.clip(mg/0.18,0,1.2))
    xJ=xc-OVL
    zt=np.arange(xA+10,xA+70);btl=float(np.median(T[zt]-mg*zt))
    return dict(x0=x0,x1=x1,xb=xb,yb=yb,xf=xf,xl=xl,gref=round(gref,1),mg=round(float(mg),3),bb=round(float(bb),1),btl=btl,xgl=xgl,xgr=xgr,
                xA=xA,xc=xc,xJ=xJ,xo=round(xo,1),L=xJ-xA,P1=[int(P1[0]),int(P1[1])],P4=[int(P4[0]),int(P4[1])]),ys,S
def gate_norm(im,r):
    mg,bb,xo=r['mg'],r['bb'],r['xo'];yo=mg*xo+bb;s=GLEN/(r['xJ']-r['xA']);k=0.5-mg
    M=np.array([[s,0,OX_-s*xo],[s*k,s,OY_-s*(yo+k*xo)]],np.float32)
    f=im.astype(np.float32);al=f[:,:,3:4]/255;f[:,:,:3]*=al
    w=cv2.warpAffine(f,M,(1024,1024),flags=cv2.INTER_AREA if s<1 else cv2.INTER_LINEAR,borderValue=0)
    al=w[:,:,3:4]/255;rgb=np.where(al>0,w[:,:,:3]/np.maximum(al,1e-6),0)
    yy,xx=np.mgrid[0:1024,0:1024].astype(np.float32)
    d=yy-(OY_+0.5*(xx-OX_))
    dmax=12*s+78*s*np.exp(-((xx-OX_)/(125*s))**2)
    f1=np.clip(1-(d-dmax)/(26*s),0,1);f1=f1*f1*(3-2*f1)
    ax=OX_+s*(r['xA']-xo);ay=OY_+0.5*(ax-OX_)
    hw=(bb-r['btl'])*s if r['btl'] else 120
    f2=np.where((xx<ax+1)&(yy>ay-0.5*hw),0.0,1.0)
    cxn=OX_+s*(r['xc']-xo);cyn=OY_+0.5*(cxn-OX_)          # ближний передний угол правого крыла
    e=yy-(cyn-0.12*(xx-cxn)+12*s)
    f3=np.where(xx>cxn,np.clip(1-e/(14*s),0,1),1.0)
    xr=OX_+s*(r['xl']-xo);f4=np.where(xx>xr+2,0.0,1.0)
    out=np.dstack([rgb,w[:,:,3]*f1*f2*f3*f4]);r['aL']=round(float(OX_-ax),1);r['aR']=round(float(OX_+s*(r['xJ']-xo)-OX_),1)
    return np.clip(out,0,255).astype(np.uint8),s

def save(im,path,size):
    os.makedirs(os.path.dirname(path),exist_ok=True)
    f=im.astype(np.float32);al=f[:,:,3:4]/255;f[:,:,:3]*=al
    s=cv2.resize(f,(size,size),interpolation=cv2.INTER_AREA);al=s[:,:,3:4]/255
    rgb=np.where(al>0,s[:,:,:3]/np.maximum(al,1e-6),0);out=np.clip(np.dstack([rgb,s[:,:,3]]),0,255).astype(np.uint8)
    cv2.imwrite(path,out,[cv2.IMWRITE_WEBP_QUALITY,80]);return os.path.getsize(path)
if __name__=='__main__':
    src,dst=sys.argv[1],sys.argv[2]
    eras=[int(x) for x in sys.argv[3].split(',')] if len(sys.argv)>3 else [1,2]
    civs=sys.argv[4].split(',') if len(sys.argv)>4 else sorted(d for d in os.listdir(src) if d!='vik' and os.path.isdir(os.path.join(src,d)))
    GA={};tot=0
    for c in civs:
        GA[c]=[]
        for e in eras:
            p=lambda t:os.path.join(src,c,f'{t}_{e}.png')
            if not all(os.path.exists(p(t)) for t in ('wall','wtower','gate')):print(c,e,'нет файлов');continue
            im=load(p('wall'));r,_=wall_analyze(im);N,s=wall_norm(im,r);tot+=save(N,os.path.join(dst,c,f'wall_{e}.webp'),384)
            wl=dict(L=r['L'],slope=r['mt'],H=r['H'],th=r['th'])
            im=load(p('wtower'));r=tower_analyze(im);N,s=tower_norm(tower_cut(im,r),r,wl['H']*LN/wl['L']);tot+=save(N,os.path.join(dst,c,f'wtower_{e}.webp'),384)
            tl=dict(w=r['Rb']-r['Lb'],s=round(s,3))
            im=load(p('gate'));r,_,_=gate_analyze(im);fl=r['mg']<0
            if fl:im=np.ascontiguousarray(im[:,::-1]);r,_,_=gate_analyze(im)
            N,s=gate_norm(im,r);tot+=save(N,os.path.join(dst,c,f'gate_{e}.webp'),512)
            ga=round(r['aL']/GLEN,3);GA[c].append(ga)
            print(c,e,'стена',wl,'башня',tl,'ворота',dict(slope=r['mg'],flip=bool(fl),L=r['L'],ga=ga),flush=True)
    print('всего',tot//1024,'KB')
    print('GA='+json.dumps(GA,separators=(',',':')).replace('"',''))
