#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Переводы игры «Эпоха корон».

Как устроено:
  - в docs/index.html русский текст стоит внутри TX("…") и служит ключом перевода;
  - i18n/keys.tsv — все ключи с постоянными номерами:  номер <TAB> ключ в виде JSON-строки <TAB> 1 (используется) или 0 (уже нет в игре);
  - i18n/<язык>.tsv — перевод:  номер <TAB> текст  (в тексте те же {0}, {1}, что и в ключе; перенос строки пишется как \\n);
    множественное число: {0#воин|воина|воинов} — формы по правилам языка в порядке zero, one, two, few, many, other
    (только те, что есть в языке: в английском {0#gem|gems}, в польском три формы, в арабском до шести; в китайском, японском и др. не нужно);
    первой строкой может стоять «#en-ok: 188-374,375»: для этих номеров перевод можно не писать, берётся английский
    (так сделано для названий войск, которые в языках с латиницей пишутся одинаково);
  - docs/lang/<язык>.js — готовый словарь, который загружает игра. Его собирает команда build.

Команды:
  python3 tools/i18n.py sync            обновить keys.tsv по текущему index.html (новые ключи получают новые номера)
  python3 tools/i18n.py todo <язык>     показать ключи, у которых ещё нет перевода (номер, русский текст, английский текст)
  python3 tools/i18n.py list [язык]     показать все используемые ключи (номер и русский текст либо перевод)
  python3 tools/i18n.py build           проверить таблицы и собрать docs/lang/*.js, обновить список языков в index.html

Когда в игре появились новые русские строки:
  1) NODE_PATH=<node_modules с acorn> node tools/i18n_wrap.cjs docs/index.html --write   (обернуть их в TX)
  2) python3 tools/i18n.py sync && python3 tools/i18n.py todo en                           (что перевести)
  3) дописать строки в i18n/<язык>.tsv для каждого языка, затем python3 tools/i18n.py build
"""
import sys,os,re,json,hashlib,glob
ROOT=os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))
HTML=os.path.join(ROOT,'docs','index.html');DIR=os.path.join(ROOT,'i18n');OUT=os.path.join(ROOT,'docs','lang');KEYS=os.path.join(DIR,'keys.tsv')
CYR=re.compile(r'[\u0400-\u04ff]')
ORDER=['uk','en','de','fr','es','pt','it','pl','tr','id','ms','vi','th','ar','ja','ko','zh-CN','zh-TW']

def extract():
    """Ключи из игры в порядке появления: сначала разметка страницы, потом код."""
    s=open(HTML,encoding='utf-8').read();b=s.index('<body');sc=s.index('<script',b);static=s[b:sc];js=s[s.rindex('<script>'):]
    js=re.sub(r'/\*.*?\*/','',js,flags=re.S)  # в комментариях тоже встречается TX("…")
    keys=[]
    for m in re.finditer(r'>([^<>]+)<',static):
        t=m.group(1).strip()
        if t and CYR.search(t):keys.append(t)
    for m in re.finditer(r'(?:aria-label|placeholder|title|alt)="([^"]*)"',static):
        t=m.group(1).strip()
        if t and CYR.search(t):keys.append(t)
    for m in re.finditer(r'\bTX\(\s*"((?:[^"\\]|\\.)*)"',js):keys.append(json.loads('"'+m.group(1)+'"'))
    return list(dict.fromkeys(keys))

def load_keys():
    rows=[]
    if os.path.exists(KEYS):
        for l in open(KEYS,encoding='utf-8').read().split('\n'):
            if not l.strip():continue
            i,k,u=l.split('\t');rows.append([int(i),json.loads(k),u=='1'])
    return rows
def save_keys(rows):
    os.makedirs(DIR,exist_ok=True)
    open(KEYS,'w',encoding='utf-8').write(''.join('%d\t%s\t%d\n'%(i,json.dumps(k,ensure_ascii=False),1 if u else 0) for i,k,u in rows))
ENOK={}
def load_lang(code):
    p=os.path.join(DIR,code+'.tsv');d={};ENOK[code]=set()
    if not os.path.exists(p):return d
    for n,l in enumerate(open(p,encoding='utf-8').read().split('\n'),1):
        if l.startswith('#en-ok:'):
            for part in l[7:].replace(' ','').split(','):
                if part:a,_,b=part.partition('-');ENOK[code].update(range(int(a),int(b or a)+1))
        if not l.strip() or l.startswith('#'):continue
        if '\t' not in l:sys.exit('%s.tsv, строка %d: нет табуляции между номером и текстом: %r'%(code,n,l[:60]))
        i,t=l.split('\t',1)
        if not i.strip().isdigit():sys.exit('%s.tsv, строка %d: номер не число: %r'%(code,n,i))
        d[int(i)]=t.replace('\\n','\n')
    return d
def langs():return [c for c in ORDER if os.path.exists(os.path.join(DIR,c+'.tsv'))]+sorted(os.path.basename(p)[:-4] for p in glob.glob(os.path.join(DIR,'*.tsv')) if os.path.basename(p)[:-4] not in ORDER+['keys','manifest'])

def sync():
    cur=extract();rows=load_keys();have={k:r for r in rows for k in [r[1]]};nid=max([r[0] for r in rows],default=0)+1;new=0
    for r in rows:r[2]=False
    for k in cur:
        if k in have:have[k][2]=True
        else:rows.append([nid,k,True]);have[k]=rows[-1];nid+=1;new+=1
    save_keys(rows);used=sum(1 for r in rows if r[2])
    print('ключей в игре: %d | новых: %d | больше не используются: %d'%(used,new,len(rows)-used));return rows

PH=re.compile(r'\{\d+\}')
def check(code,key,tr):
    w=[]
    if sorted(set(PH.findall(key)))!=sorted(set(PH.findall(tr))):w.append('подстановки не совпадают')
    for ch in '<>"':
        if ch in tr and ch not in key:w.append('лишний знак %s'%ch)
    if '\t' in tr:w.append('табуляция в тексте')
    return w

def build():
    rows=[r for r in load_keys() if r[2]];os.makedirs(OUT,exist_ok=True);en=load_lang('en');lv={};bad=0
    for code in langs():
        d=load_lang(code);out={};miss=0;ids={r[0] for r in rows}
        for i in d:
            if i not in ids:pass  # перевод для ключа, которого уже нет в игре: не мешает
        for i,k,_ in rows:
            t=d.get(i)
            if t is None:
                t=en.get(i) if code!='en' else None
                if not(t is not None and i in ENOK.get(code,())):miss+=1
                if t is None:continue
            for w in check(code,k,t):bad+=1;print('  !! %s #%d: %s | %r -> %r'%(code,i,w,k[:50],t[:50]))
            if t!=k:out[k]=t
        body='window.I18N='+json.dumps(out,ensure_ascii=False,separators=(',',':'))+';\n'
        open(os.path.join(OUT,code+'.js'),'w',encoding='utf-8').write(body);lv[code]=hashlib.md5(body.encode('utf-8')).hexdigest()[:8]
        print('%-6s переведено %d из %d%s | %d КБ'%(code,len(rows)-miss,len(rows),'' if not miss else ' (нет перевода: %d)'%miss,len(body.encode('utf-8'))//1024))
    mf=os.path.join(DIR,'manifest.tsv')  # название и описание для установки на телефон, по языкам
    if os.path.exists(mf):
        base=json.load(open(os.path.join(ROOT,'docs','manifest.webmanifest'),encoding='utf-8'));os.makedirs(os.path.join(ROOT,'docs','manifest'),exist_ok=True)
        mn={}
        for l in open(mf,encoding='utf-8').read().split('\n'):
            if not l.strip() or l.startswith('#'):continue
            c,n,sn,d=l.split('\t');m=dict(base,name=n,short_name=sn,description=d,lang=c,start_url='../',scope='../',icons=[dict(i,src='../'+i['src']) for i in base['icons']])
            if c=='ar':m['dir']='rtl'
            mn[c]=sn
            if c=='ru':open(os.path.join(ROOT,'docs','manifest.webmanifest'),'w',encoding='utf-8').write(json.dumps(dict(base,name=n,short_name=sn,description=d),ensure_ascii=False,indent=2)+'\n')
            open(os.path.join(ROOT,'docs','manifest',c+'.webmanifest'),'w',encoding='utf-8').write(json.dumps(m,ensure_ascii=False,indent=1)+'\n')
    s0=s=open(HTML,encoding='utf-8').read()
    if os.path.exists(mf):
        m2=re.search(r'/\*MN\*/.*?/\*MN\*/',s)
        if m2:s=s[:m2.start()]+'/*MN*/'+json.dumps({k:v for k,v in mn.items() if k!='ru'},ensure_ascii=False,separators=(',',':'))+'/*MN*/'+s[m2.end():]
    m=re.search(r'/\*LV\*/.*?/\*LV\*/',s)
    if not m:sys.exit('в index.html не найдена метка /*LV*/')
    s=s[:m.start()]+'/*LV*/'+json.dumps(lv,separators=(',',':'))+'/*LV*/'+s[m.end():]
    if s!=s0:open(HTML,'w',encoding='utf-8').write(s)
    print('языков: %d | замечаний: %d'%(len(lv),bad));return bad

def todo(code):
    rows=[r for r in load_keys() if r[2]];d=load_lang(code);en=load_lang('en');n=0
    for i,k,_ in rows:
        if i in d or (i in ENOK.get(code,()) and i in en):continue
        n+=1;print('%d\t%s%s'%(i,k.replace('\n','\\n'),('\t|| '+en[i].replace('\n','\\n')) if code!='en' and i in en else ''))
    print('# без перевода: %d'%n,file=sys.stderr)
def lst(code=None):
    rows=[r for r in load_keys() if r[2]];d=load_lang(code) if code else None
    for i,k,_ in rows:print('%d\t%s'%(i,(d.get(i,'') if d is not None else k).replace('\n','\\n')))

if __name__=='__main__':
    a=sys.argv[1:]
    if not a:sys.exit(__doc__)
    if a[0]=='sync':sync()
    elif a[0]=='build':sys.exit(1 if build() else 0)
    elif a[0]=='todo':todo(a[1])
    elif a[0]=='list':lst(a[1] if len(a)>1 else None)
    else:sys.exit(__doc__)
