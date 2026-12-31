(()=>{
'use strict';
const node=(tag,text,parent)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;parent?.append(n);return n};
const style=node('style',`
#desk32{width:min(760px,96vw);height:92dvh;box-sizing:border-box;padding:0;color:#fff6d9;background:linear-gradient(#163d64,#081f37);border:2px solid #dfa949;border-radius:18px;font:15px/1.45 system-ui;touch-action:pan-y;overflow:auto;overscroll-behavior:contain}
#desk32::backdrop{background:#001428b8}
#desk32 header{position:sticky;top:0;background:#092745;z-index:2;padding:8px;display:flex;align-items:center;justify-content:space-between}
#desk32 section{padding:10px;overflow-wrap:anywhere}
#desk32 article{background:#ffffff0d;border:1px solid #78c9ef44;border-radius:13px;margin:8px 0;padding:12px;white-space:pre-line}
#desk32 button,#desk32 input{font:600 15px system-ui;min-height:44px;max-width:100%;box-sizing:border-box;margin:3px;padding:8px;border:1px solid #dbb669;border-radius:11px;background:#164c73;color:white;touch-action:manipulation}
#desk32 input{background:#fff6df;color:#13273d;font-size:16px;width:96%}
#desk32 button[aria-current=true]{background:#ffcf72;color:#092745}
#desk32 button:disabled{opacity:.5}
#desk32 small{display:block;color:#aee3fa}
#msg32{position:fixed;bottom:calc(6px + env(safe-area-inset-bottom));left:50%;transform:translateX(-50%);background:#082645f5;color:#ffdf88;padding:9px;border-radius:10px;z-index:99999;max-width:90%;overflow-wrap:anywhere}
#msg32.lock{inset:0;transform:none;max-width:none;display:grid;place-content:center;text-align:center;font:600 18px system-ui}
`,document.head);
const dialog=node('dialog',null,document.body);dialog.id='desk32';
const header=node('header',null,dialog),title=node('b','⚓ Управление миром',header);
const main=node('section',null,dialog),note=node('div',null,document.body);note.id='msg32';note.hidden=true;
let call,user,admin=false,busy=false,tab=0,q='',skip=0,seq=0,checking=false,prev='';
function button(el,label,fn){const b=node('button',label,el);b.onclick=fn;return b}
button(header,'Закрыть',()=>dialog.close());
dialog.oncancel=e=>{if(busy)e.preventDefault()};
dialog.onclose=()=>{seq++;main.replaceChildren()};
const card=(s)=>node('article',s,main),when=s=>s?new Date(s).toLocaleString('ru-RU'):'—';
const res=w=>'🪵 '+w.wood+'   ⚙ '+w.metal+'   💎 '+w.crystal;
function input(el,label,value=''){const x=node('input',null,el);x.placeholder=label;x.setAttribute('aria-label',label);x.value=value;return x}
async function check(){
 if(checking||document.hidden)return;if(!user?.()){note.hidden=true;note.classList.remove('lock');admin=false;return}
 checking=true;
 try{
 const id=user(),s=await call('status',{});if(id!==user())return;
 admin=s.admin?id:false;
 if(!admin&&dialog.open)dialog.close();
 note.classList.toggle('lock',!s.allowed);
 note.hidden=!s.notice&&s.allowed;
 note.replaceChildren();
 if(!s.allowed)node('p',s.maintenance?'Идут технические работы':'Доступ к игре приостановлен',note);
 if(s.notice)node('span',s.notice,note);
 if(s.allowed&&s.notice){note.hidden=prev===s.notice;button(note,'×',()=>{prev=s.notice;note.hidden=true})}
 else prev='';
 if(!s.allowed)button(note,'Проверить доступ',check);
 }catch{}finally{checking=false}
}
function confirm32(label,op,args,initial,editable=false){
 if(busy)return;
 const panel=card(label);main.replaceChildren(panel);
 const value=editable?input(panel,'Новое значение',initial):null;
 const why=input(panel,'Причина · минимум 8 символов');why.maxLength=250;
 const feedback=node('small','Действие попадёт в журнал.',panel);
 const cancel=button(panel,'Отмена',()=>load());
 let payload;
 const ok=button(panel,'Подтвердить',async()=>{
 if(busy)return;
 if(why.value.trim().length<8){feedback.textContent='Укажите причину подробнее';return}
 payload??={...args,rid:crypto.randomUUID(),why:why.value.trim(),value:value?value.value:initial};
 busy=true;ok.disabled=cancel.disabled=why.disabled=header.lastChild.disabled=true;if(value)value.disabled=true;
 try{await call(op,payload);busy=false;await check();if(dialog.open)await load(null,'✓ Изменения сохранены')}
 catch(e){feedback.textContent=/STALE|progress changed/.test(e.message)?'Данные изменились. Откройте карточку заново.':'Проверьте данные и связь. При потере ответа повторите эту же команду.';ok.textContent='Повторить';ok.disabled=cancel.disabled=false}
 finally{busy=false;header.lastChild.disabled=false}
 });
 dialog.scrollTop=0;
}
async function load(u,notice){
 const turn=++seq;main.replaceChildren();dialog.scrollTop=0;
 if(notice)card(notice);
 const wait=card('Синхронизация…');
 try{
 const data=await call(u?'player':'list',u?{u}:{q,skip});
 if(turn!==seq||!dialog.open)return;
 wait.remove();
 if(u){
 button(main,'‹ К списку',()=>load());
 const x=card(data.nick+' · версия '+data.rev+'\n'+res(data.w));node('small',u,x);
 for(const [no,t,hp,status,loc] of data.ships||[])node('div','Армия '+no+' · T'+t+' · '+hp+' HP · '+status+' · '+loc,x);
 if(!data.admin)button(x,data.blocked?'Разблокировать':'Заблокировать',()=>confirm32(data.nick+' · '+(data.blocked?'разблокировка':'блокировка'),data.blocked?'unban':'ban',{u},''));
 node('h3','Компенсация · от 1 до 10 000',main);
 for(const [resource,label] of Object.entries({wood:'Дерево',metal:'Металл',crystal:'Кристаллы'}))button(main,label,()=>confirm32(data.nick+' · '+label,'grant',{u,resource,rev:data.rev},'1',true));
 node('h3','Копии порта',main);
 card('Только при технических работах. Будет заменено состояние порта. Карта, сделки и полученные награды отдельно не откатываются. Сверьте их до подтверждения.');
 for(const b of data.copies||[]){const el=card(when(b.saved)+' · версия '+b.rev+'\n'+res(b.w));button(el,'Восстановить порт',()=>confirm32(data.nick+' · заменить порт на копию от '+when(b.saved)+'? Все последующие изменения порта будут отменены.','restore',{u,rev:data.rev},String(b.id)))}
 return;
 }
 node('b','Онлайн за 2 мин · '+data.online+'   /   Портов · '+data.total,main);
 const nav=node('div',null,main);
 ['Игроки','Альянсы','События','Нарушения','Журнал','Сервер'].forEach((n,i)=>button(nav,n,()=>{tab=i;q='';skip=0;load()}).setAttribute('aria-current',i===tab));
 if(tab<2){const field=input(main,tab?'Название или тег':'Ник или ID',q);const find=()=>{q=field.value;skip=0;load()};field.onkeydown=e=>{if(e.key==='Enter')find()};button(main,'Поиск',find)}
 if(tab===0){
 for(const p of data.players||[]){const el=card(p.nick+' · глава '+p.chapter+(p.blocked?' · заблокирован':''));node('small',p.id+' · '+when(p.seen),el);button(el,'Порт и армия',()=>load(p.id))}
 if(skip)button(main,'Назад',()=>{skip-=30;load()});if(data.players?.length===30)button(main,'Далее',()=>{skip+=30;load()})
 }
 if(tab===1)for(const g of data.guilds||[])button(card('['+g.tag+'] '+g.name+'\nКазна · 🪵 '+g.wood+'   ⚙ '+g.metal),'Переименовать',()=>confirm32(g.name+' · новое название (3–24 символа)','rename',{u:g.id,old:g.name},g.name,true));
 if(tab===2)for(const e of data.events||[])button(card(e.name_ru+'\n'+res(e.reward)),'Изменить награду',()=>confirm32(e.name_ru+' · кристаллы для следующих выдач (1–500)','event',{event:e.id,old:e.reward},e.reward.crystal,true));
 if(tab===3)for(const c of data.cases||[]){const el=card('#'+c.id+' · '+c.kind+' · '+c.detail);node('small',when(c.at_time)+' · '+c.player,el);button(el,'Игрок',()=>load(c.player));button(el,'Закрыть обращение',()=>confirm32('Проверка №'+c.id,'review',{},String(c.id)))}
 if(tab===4)for(const l of data.audit||[])card(when(l.ts)+' · '+l.op+' · '+l.actor+'\n'+(l.args.u||l.args.event||'')+' '+(l.args.resource||'')+' '+l.args.value+'\n'+l.args.why);
 if(tab===5){const c=data.control;card((c.maintenance?'Технические работы':'Игра открыта')+'\n'+(c.notice||'Объявлений нет'));button(main,'Объявление',()=>confirm32('До 220 символов. Очистите поле для снятия объявления.','notice',{rev:c.ver},c.notice,true));button(main,c.maintenance?'Открыть игру':'Технические работы',()=>confirm32(c.maintenance?'Открыть игру всем?':'Приостановить игровые команды всех обычных игроков?','maintenance',{rev:c.ver},String(!c.maintenance)))}
 if(tab<5&&![data.players,data.guilds,data.events,data.cases,data.audit][tab]?.length)card('Нет записей');
 button(main,'Обновить',()=>load())
 }catch{if(turn===seq)wait.textContent='Не удалось загрузить. Проверьте доступ и сеть.'}
}
window.Desk32={init(fn,id){call=fn;user=id;check();setInterval(check,30000);addEventListener('online',check);document.addEventListener('visibilitychange',check)},check,allowed:()=>admin&&admin===user(),open(){if(!this.allowed())return;dialog.showModal();load()}};
})();