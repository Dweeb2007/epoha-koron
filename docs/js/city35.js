/* City controls use the existing game buttons as the single source of actions. */
(() => {
  'use strict';
  const by = id => document.getElementById(id);
  const game=by('game'), hud=by('hud'), obj=by('obj'), side=by('side');
  const menu=by('portRow37'), world=by('worldButton'), quick=by('quick35');
  if (!hud || !menu || !obj || !side || !quick || !world || by('ordersCity35')) return;
  const sheet=document.createElement('style');
  sheet.textContent=`
  #game #hud.city35{
    --pad35:clamp(7px,1.1vw,16px);
    --left35:calc(var(--pad35) + var(--sl));
    --right35:calc(var(--pad35) + var(--sr));
    --top35:calc(6px + var(--st));
    --base35:calc(7px + var(--sb));
    --world35:clamp(66px,9vw,88px);
    --key35:clamp(47px,6.5vw,67px);
    --gap35:clamp(2px,.85vw,13px);
    --chatspace35:calc(var(--world35) + (var(--key35) + var(--gap35)) * 4 + 13px);
    --rim35:1px solid #ffda888f;
    --ink35:linear-gradient(120deg,#071829e8,#0c304bd4 65%,#0d3042bc);
    --shadow35:0 3px 7px #03173150,inset 0 1px 0 #fff1b51c;
    --type35:Rubik,system-ui,sans-serif;
    --bold35:"Russo One",Rubik,system-ui,sans-serif;
  }
  #hud:not(.city35) :is(#ordersCity35,#cityBar35,#foldCity35){display:none}
  #game #hud.city35 :is(#obj,#swap,.short37),#game #hud.city35 #side button:is([data-open=journal],[data-open=mail],[data-open=crew]){display:none}
  #game #hud.city35 button:focus-visible{outline:2px solid #ffe196;outline-offset:2px}
  #game #hud.city35 :is(#hero38,#res){
    top:var(--top35);border:var(--rim35);background:var(--ink35);box-shadow:var(--shadow35);
    font:700 13px/1.15 var(--type35);font-variant-numeric:tabular-nums;text-shadow:0 1px 2px #03101e;
    color:#fff8e3;white-space:nowrap;
  }
  #game #hud.city35 #hero38{left:var(--left35);padding:0 10px 0 0;height:49px;gap:8px;border-radius:27px 13px 13px 27px}
  #game #hud.city35 #hero38>:is(img,.badge38){
    height:49px;width:49px;background:radial-gradient(ellipse at 50% 35%,#338d96,#0e3152 75%);
    box-shadow:0 0 0 1px #673e1f,0 0 0 2px #ffda8d,0 2px 6px #06132c80;
    border-width:2px;overflow:hidden;
  }
  #game #hud.city35 #hero38 span{gap:1px 5px}
  #game #hud.city35 #hero38 i{font-size:12px;color:#ffdc87}
  #game #hud.city35 #hero38 strong{font-size:13px;color:#fff8dd}
  #game #hud.city35 #hero38 em{font:700 11px/17px var(--type35);background:linear-gradient(#ae4f44,#7b293c);border:1px solid #f8c570;border-radius:6px;color:#fff0b3}
  #game #hud.city35 #res{height:40px;gap:0;right:var(--right35);padding:0 4px;border-radius:12px 20px 20px 12px}
  #game #hud.city35 #res span{gap:4px;padding:0 8px}
  #game #hud.city35 #res span+span{border-left:1px solid #ffe4a536}
  #game #hud.city35 #res img{width:28px;height:28px;filter:drop-shadow(0 2px 2px #001129aa)}
  #game #hud.city35 #plate:empty{display:none}
  #game #hud.city35 #plate{
    top:var(--st);height:32px;width:auto;max-width:calc(100vw - var(--sl) - var(--sr) - 650px);
    border-radius:0 0 17px 17px;padding:0 28px;background:linear-gradient(#071b31dc,#153952c2);
    display:block;line-height:32px;border:var(--rim35);border-top:none;box-shadow:var(--shadow35);
    color:#fff2ca;font-size:14px;overflow:hidden;text-overflow:ellipsis;text-align:center;
  }
  #game #hud.city35 #side{
    right:var(--right35);left:auto;top:calc(var(--top35) + 45px);bottom:auto;
    flex-direction:row;gap:4px;padding:0;overflow:visible;pointer-events:none;
  }
  #game #hud.city35 :is(#side .nb,#foldCity35,#portZoom button){
    display:grid;place-items:center;width:42px;height:42px;min-width:0;
    pointer-events:auto;border:var(--rim35);background:var(--ink35);box-shadow:var(--shadow35);
    border-radius:50%;filter:none;padding:0;touch-action:manipulation;
  }
  #game #hud.city35 #side .nb{height:42px}
  #game #hud.city35 #side .nb img{width:31px;height:31px}
  #game #hud.city35 .nb .dot,#game #hud.city35 .dot35{
    position:absolute;min-width:18px;top:-4px;right:-4px;padding:0 4px;text-align:center;
    font:700 11px/16px var(--type35);color:white;border:1px solid #ffe3ab;
    background:linear-gradient(#ef7343,#b93226);border-radius:15px;box-shadow:0 1px 3px #17213a90;
  }
  #game #hud.city35 #chips{
    top:calc(var(--top35) + 45px);right:calc(var(--right35) + 94px);
    max-width:min(35vw,270px);overflow:auto;scrollbar-width:none;overscroll-behavior:contain;
    max-height:min(100px,29dvh);gap:3px;touch-action:pan-y;
  }
  #game #hud.city35 #chips:has(>.chip:nth-child(4)){pointer-events:auto}
  #game #hud.city35 #chips .chip{
    flex:none;min-height:27px;height:auto;font:700 12px/1.2 var(--type35);color:#ffedc2;
    max-width:100%;border:1px solid #f9de9245;background:#041b30bd;box-shadow:none;
    border-radius:12px;padding:2px 8px 2px 4px;overflow-wrap:anywhere;
  }
  #game #hud.city35 #chips .chip.ch{display:none}
  #game #hud.city35 #chips .chip img{width:22px;height:22px}
  #game #hud.city35 #chips [data-cd]{color:#9ee9eb;white-space:nowrap}
  #game #hud.city35 #quick35:not([hidden]){
    left:var(--left35);bottom:var(--base35);height:51px;
    width:min(390px,calc(100% - var(--left35) - var(--right35) - var(--chatspace35)));
  }
  #game #hud.city35.folded35 #quick35:not([hidden]){width:min(390px,calc(100% - var(--left35) - var(--right35) - var(--world35) - 12px))}
  #game #hud.city35 #quick35 #cityChat35{
    position:relative;display:flex;flex-direction:column;align-items:flex-start;justify-content:center;
    background:linear-gradient(90deg,#03172ec9,#08243894 65%,#03203d61);border:1px solid #ffdd952e;
    padding:3px 8px 3px 39px;font:500 13px/18px var(--type35);gap:3px;
    border-radius:6px 15px 15px 6px;box-shadow:inset 2px 0 #e7b968b0;text-shadow:0 1px 3px #00122e;
  }
  #game #hud.city35 #quick35 #cityChat35:before{
    display:block;position:absolute;inset:auto auto auto 8px;width:24px;height:24px;
    background:center/contain no-repeat url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 30 30'%3E%3Cpath d='M8 4H22Q28 4 28 10V16Q28 22 22 22H14L6 27L7 22Q2 22 2 16V10Q2 4 8 4Z' fill='%23ffe19a'/%3E%3Cpath d='M8 10H22M8 15H17' stroke='%23224a63' stroke-width='2.5' stroke-linecap='round'/%3E%3C/svg%3E");
  }
  #game #hud.city35 #cityChat35 .peekLine36:has(~.peekLine36~.peekLine36){display:none}
  #game #hud.city35 #cityChat35 .peekLine36 i{color:#91eeeb;font-weight:700}
  #game #hud.city35 #cityChat35 .peekLine36 b{color:#ffe196}
  #game #hud.city35 #cityChat35:active{background-color:#0b4466}
  #game #hud.city35 #cityBar35{
    position:absolute;right:calc(var(--right35) + var(--world35) + var(--gap35));
    bottom:var(--base35);display:flex;align-items:flex-end;gap:var(--gap35);pointer-events:none;
  }
  #game #hud.city35 #cityBar35 button,#game #hud.city35 #orderKey35{
    position:relative;padding:0;border:0;background:none;color:#fff7e2;pointer-events:auto;
    display:grid;place-items:center;width:var(--key35);gap:0;
  }
  #game #hud.city35 :is(#cityBar35 button,#orderKey35,#worldButton){
    font:700 clamp(10px,1.5vw,12px)/15px var(--type35);color:#fff8e1;
    text-shadow:0 1px 2px #001024,0 0 4px #001024;
  }
  #game #hud.city35 :is(#cityBar35 button,#orderKey35) img,#game #hud.city35 #worldButton img{
    width:var(--key35);height:var(--key35);padding:4px;object-fit:contain;pointer-events:none;
    border:2px solid #eabc65;border-radius:50%;margin:0;
    background:radial-gradient(ellipse at 45% 29%,#4887ad,#194d73 54%,#08253b 85%);
    box-shadow:0 0 0 1px #4a2f20,inset 0 2px 2px #fffece80,inset 0 -3px 3px #091728ad,0 3px 6px #06122a73;
  }
  #game #hud.city35 :is(#cityBar35 button,#orderKey35) span{
    display:block;min-width:90%;max-width:116%;margin-top:-6px;
    background:linear-gradient(90deg,#09172d00,#09172dde 16% 82%,#09172d00);
    padding:1px 0;position:relative;white-space:nowrap;text-align:center;
  }
  #game #hud.city35 #cityBar35 [data-icon=alliance] img{background:radial-gradient(ellipse at 45% 25%,#408d8c,#074460)}
  #game #hud.city35 #cityBar35 [data-icon=captain] img{background:radial-gradient(ellipse at 45% 25%,#c3854f,#622434)}
  #game #hud.city35 #cityBar35 [data-icon=chest] img{background:radial-gradient(ellipse at 45% 25%,#656ab5,#262657)}
  #game #hud.city35 #worldButton{
    width:var(--world35);height:var(--world35);right:var(--right35);bottom:var(--base35);
    background:none;filter:none;border:0;
  }
  #game #hud.city35 #worldButton img{
    width:100%;height:100%;padding:6% 7% 14%;border:3px solid #ffcf6f;
    background:radial-gradient(ellipse at 45% 32%,#7cdabd,#208392 49%,#0d3552 75%);
    box-shadow:0 0 0 1px #523421,inset 0 0 0 2px #f4e4a279,0 4px 7px #031d3466;
  }
  #game #hud.city35 #worldButton span{
    position:absolute;left:1px;right:1px;bottom:2px;border-radius:6px;
    background:linear-gradient(#18466b,#0a263e);border:1px solid #efc26d;
    color:#fff1c1;font:400 clamp(12px,1.65vw,15px)/19px var(--bold35);white-space:nowrap;
  }
  #game #hud.city35.locked35 #worldButton span{font:700 11px/18px var(--type35)}
  #game #hud.city35 #foldCity35{
    position:absolute;right:var(--right35);bottom:calc(var(--base35) + var(--world35) + 6px);
    width:40px;height:40px;
  }
  #game #hud.city35 #foldCity35 svg{width:21px;height:21px}
  #game #hud.city35 #foldCity35[aria-expanded=false] svg{transform:rotate(180deg)}
  #game #hud.city35 #portZoom{
    right:var(--right35);bottom:calc(var(--base35) + var(--world35) + 52px);gap:3px;
  }
  #game #hud.city35 #portZoom button{
    height:40px;width:40px;font:500 24px/1 var(--type35);
    color:#ffe7ab;border-radius:12px;background:#091e35b5;
  }
  #game #hud.city35 #portZoom button:disabled{opacity:.56}
  #game #hud.city35 #ordersCity35{
    position:absolute;left:var(--left35);top:calc(var(--top35) + 62px);z-index:4;
    color:#fff5d7;font:500 14px/1.3 var(--type35);
  }
  #game #hud.city35 #orderKey35{width:clamp(50px,7.6vw,64px);font-size:12px}
  #game #hud.city35 #orderKey35 img{height:auto;width:100%;aspect-ratio:1;padding:3px}
  #game #hud.city35 #orderKey35 .chapter35{
    position:absolute;top:0;right:-8px;padding:1px 5px;
    border-radius:9px;background:#12334c;border:1px solid #ffdb80;color:#ffe59e;
    font:700 11px/15px var(--type35);
  }
  #game #hud.city35 #orderKey35 .dot35{top:auto;bottom:13px;right:-4px}
  #game #hud.city35 :is(#cityBar35 button,#orderKey35,#foldCity35,#side button,#worldButton):active{transform:scale(.94)}
  #game #hud.city35 #orderPanel35{
    width:min(325px,calc(100vw - var(--left35) - var(--right35)));
    max-height:calc(100vh - var(--top35) - var(--sb) - 69px);
    max-height:calc(100dvh - var(--top35) - var(--sb) - 69px);
    overflow:auto;overscroll-behavior:contain;touch-action:pan-y;
    padding:8px 11px 11px;background:linear-gradient(140deg,#123955fa,#0a1c32f7);
    border:1px solid #e7bd70;box-shadow:inset 0 0 0 3px #08203399,0 4px 18px #05162f75;
    border-radius:17px;
  }
  #game #hud.city35 #orderPanel35 header{display:flex;align-items:center;justify-content:space-between;font:400 17px var(--bold35)}
  #game #hud.city35 #orderPanel35 button{
    position:relative;border-radius:11px;background:#204565;border:1px solid #ffe4a040;
    font:700 13px var(--type35);padding:2px 5px;min-height:42px;color:#fff3d0;
  }
  #game #hud.city35 #orderPanel35 [data-close35]{font-size:25px;width:42px;line-height:1;background:none;border:none}
  #game #hud.city35 #orderPanel35 small{display:block;font-weight:700;color:#ffce79;font-size:11px;letter-spacing:.02em}
  #game #hud.city35 #orderPanel35 p{margin:4px 0 10px;color:white;font-size:15px;overflow-wrap:anywhere}
  #game #hud.city35 #orderPanel35 [data-go35]{
    width:100%;color:white;font-size:15px;border-color:#f0c977;
    box-shadow:inset 0 1px #bffdf750,0 2px 3px #0005;
    background:linear-gradient(#239991,#08626a);
  }
  #game #hud.city35 #orderPanel35 nav{display:grid;grid-template-columns:repeat(4,1fr);gap:4px;margin-top:9px}
  #game #hud.city35 #orderPanel35 nav button{padding:4px 0;font-size:12px}
  #game #hud.city35 #orderPanel35 nav img{height:30px;width:30px;margin:auto;display:block;object-fit:contain}
  #game #hud.city35 #orderPanel35 button:active{background:#12667c}
  @media(max-width:875px){#game #hud.city35 #plate{display:none}}
  @media(max-height:335px){
    #game #hud.city35 #portZoom{bottom:calc(var(--base35) + var(--world35) + 6px);right:calc(var(--right35) + 45px);flex-direction:row}
    #game #hud.city35 #orderPanel35{padding-top:3px}
  }
  @media(max-width:680px){
    #game #hud.city35 #res span{padding:0 5px;gap:2px}
    #game #hud.city35 #res img{width:24px;height:24px}
    #game #hud.city35 #res{font-size:12px}
    #game #hud.city35 #quick35 #cityChat35{padding-left:8px;font-size:12px}
    #game #hud.city35 #quick35 #cityChat35:before{display:none}
    #game #hud.city35 #cityBar35 button{font-size:10px}
  }
  @media(max-width:525px){
    #game #hud.city35 #quick35:not([hidden]){
      bottom:calc(var(--base35) + var(--world35) + 4px);
      width:calc(100vw - var(--left35) - var(--right35) - 54px);
    }
    #game #hud.city35.folded35 #quick35:not([hidden]){bottom:var(--base35)}
    #game #hud.city35 #hero38{height:45px;gap:4px;padding-right:5px}
    #game #hud.city35 #hero38>:is(img,.badge38){width:42px;height:42px}
    #game #hud.city35 #hero38 :is(strong,i,em){font-size:11px}
    #game #hud.city35 #res{height:46px;font-size:11px;border-radius:13px}
    #game #hud.city35 #res span{flex-direction:column;gap:0;padding:0 4px}
    #game #hud.city35 #side,#game #hud.city35 #chips{top:calc(var(--top35) + 53px)}
    #game #hud.city35 #cityBar35{gap:clamp(2px,1.8vw,9px);right:calc(var(--right35) + var(--world35) + 10px)}
    #game #hud.city35 #portZoom{right:var(--right35);flex-direction:column;bottom:calc(var(--base35) + var(--world35) + 62px)}
  }
  @media(max-width:359px){
    #game #hud.city35 #res{font-size:10px;padding:0 2px;letter-spacing:-.3px}
    #game #hud.city35 #res span{padding:0 1px}
    #game #hud.city35 #hero38 :is(strong,i,em){font-size:10px}
  }
  `;
  document.head.append(sheet);
  const order=document.createElement('section');
  order.id='ordersCity35';
  order.innerHTML=`
    <button type="button" id="orderKey35" aria-expanded="false" aria-controls="orderPanel35" aria-label="Быстрый приказ">
      <img alt="" src="kv/ui/action_quests.webp"><span>Приказ</span>
      <b class="chapter35" hidden></b><b class="dot35" hidden></b>
    </button>
    <section id="orderPanel35" aria-label="Быстрый приказ" hidden>
      <header>Быстрый приказ<button type="button" aria-label="Закрыть приказ" data-close35>×</button></header>
      <small></small><p></p>
      <button type="button" data-go35>К заданию ›</button>
      <nav aria-label="Сюжет и задания"></nav>
    </section>`;
  const bar=document.createElement('nav'), fold=document.createElement('button');
  bar.id='cityBar35';bar.setAttribute('aria-label','Быстрый доступ');
  fold.type='button';fold.id='foldCity35';fold.setAttribute('aria-controls',bar.id);
  fold.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path stroke="#ffdf99" stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="M4 5l7 7-7 7M13 5l7 7-7 7" fill="none"/></svg>';
  hud.append(order,bar,fold);
  const key=by('orderKey35'),panel=by('orderPanel35'),go=panel.querySelector('[data-go35]');
  const chapter=key.querySelector('.chapter35'),dot=key.querySelector('.dot35');
  function showOrder(on,refocus=false){
    panel.hidden=!on;key.hidden=on;key.setAttribute('aria-expanded',String(on));
    if(on){updateOrder();panel.scrollTop=0;go.focus({preventScroll:true})}
    else if(refocus)key.focus({preventScroll:true});
  }
  function shortcut(parent,button,label,art){
    if(!button)return;
    const link=document.createElement('button'),image=new Image(),title=document.createElement('span');
    link.type='button';image.alt='';image.src=art?'kv/ui/'+art+'.webp':button.querySelector('img').src;
    link.dataset.icon=button.dataset.icon||button.dataset.open||'story';
    title.textContent=label||button.textContent;
    link.append(image,title);parent.append(link);
    link.onclick=()=>{showOrder(false);button.click()};
    return link;
  }
  for(const button of menu.querySelectorAll('[data-icon]:not([data-icon=more])'))shortcut(bar,button,button.dataset.icon==='chest'?'Сумка':null);
  const links=panel.querySelector('nav');
  const story=id=>side.querySelector('[data-open='+id+']');
  shortcut(links,story('journal'),'Журнал');
  shortcut(links,by('swap'),'Сюжет','item_compass');
  shortcut(links,story('crew'),'Экипаж');
  const letters=shortcut(links,story('mail'),'Письма');
  const count=dot.cloneNode();letters.append(count);
  function updateOrder(){
    const caption=obj.querySelector('small')?.textContent||'';
    const task=obj.querySelector('b')?.textContent||'';
    const number=by('chips').querySelector('.ch')?.textContent.match(/\d+/)?.[0]||caption.match(/ГЛАВА\s+(\d+)/i)?.[1];
    chapter.hidden=!number;chapter.textContent=number?'Гл. '+number:'';
    for(const badge of [dot,count]){
      badge.hidden=by('mailDot').hidden;badge.textContent=by('mailDot').textContent;
      badge.setAttribute('aria-label','Непрочитанных писем '+badge.textContent);
    }
    key.title=task||'Быстрый приказ';
    if(panel.hidden)return;
    panel.querySelector('small').textContent=caption.replace(/ · НАЖМИТЕ$/i,'');
    panel.querySelector('p').textContent=task||'Откройте журнал, чтобы выбрать задание.';
    go.textContent=!task||/СЮЖЕТ ПРОЙДЕН/i.test(caption)?'Открыть журнал ›':'К заданию ›';
  }
  key.onclick=()=>showOrder(true);
  panel.querySelector('[data-close35]').onclick=()=>showOrder(false,true);
  go.onclick=()=>{showOrder(false);obj.click()};
  document.addEventListener('pointerdown',e=>{if(!panel.hidden&&!order.contains(e.target))showOrder(false)},true);
  document.addEventListener('keydown',e=>{
    if(!panel.hidden&&e.key==='Escape'){e.stopPropagation();showOrder(false,true)}
  },true);
  let collapsed=false;
  function updateBar(){
    bar.hidden=collapsed||quick.hidden;
    fold.hidden=quick.hidden;
    fold.setAttribute('aria-expanded',String(!bar.hidden));
    fold.setAttribute('aria-label',collapsed?'Показать быстрые кнопки':'Скрыть быстрые кнопки');
    hud.classList.toggle('folded35',collapsed);
    hud.classList.toggle('locked35',quick.hidden);
  }
  fold.onclick=()=>{collapsed=!collapsed;updateBar()};
  function sync(){
    const active=!game.hidden&&!by('port').hidden&&by('mission').hidden&&!world.hidden;
    if(active!==hud.classList.contains('city35')){
      hud.classList.toggle('city35',active);
      if(!active){showOrder(false);return}
      updateOrder();
    }
    if(active)updateBar();
  }
  const visibility=new MutationObserver(sync);
  for(const el of [game,by('port'),by('mission'),world,quick]){
    visibility.observe(el,{attributes:true,attributeFilter:['hidden']});
  }
  const progress=new MutationObserver(()=>{if(hud.classList.contains('city35'))updateOrder()});
  progress.observe(obj,{subtree:true,childList:true,characterData:true});
  progress.observe(by('mailDot'),{attributes:true,attributeFilter:['hidden'],childList:true});
  sync();
})();
