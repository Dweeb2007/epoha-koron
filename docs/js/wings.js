(()=>{
// Parametric 3D escort meshes. Cache five projected angles per hull for the map.
const frames=new Map();
function craft(kind,tier,red,angle){
 const id=[kind,tier,red,angle].join('/');
 if(frames.has(id))return frames.get(id);
 const pic=document.createElement('canvas');pic.width=pic.height=96;
 const ctx=pic.getContext('2d'),faces=[],team=red?[234,49,32]:[26,111,237],gold=[255,184,48],wood=[127,66,36],steel=[63,77,96],silk=[255,234,182],gem=[25,231,215];
 function mesh(x,y,z,l,h,b,color,box=false){
  const v=[],n=box?4:8;
  for(const k of box?[-1,1]:[-1,-.58,.4,1]){
   const r=box?1.414:Math.abs(k)===1?.28:1;
   for(let i=0;i<n;i++){
    const a=(i+(box?.5:0))*Math.PI*2/n,X=x+k*l,Y=y+r*Math.sin(a)*h,Z=z+r*Math.cos(a)*b,
     u=.24+angle*.105,P=X*Math.cos(u)-Z*Math.sin(u),Q=X*Math.sin(u)+Z*Math.cos(u);
    v.push([48+P,48+Y*.79-Q*.61,Q*.79+Y*.61]);
   }
  }
  function poly(p){
   const [a,b,c]=p,A=b.map((x,i)=>x-a[i]),B=c.map((x,i)=>x-a[i]),nx=A[1]*B[2]-A[2]*B[1],ny=A[2]*B[0]-A[0]*B[2],nz=A[0]*B[1]-A[1]*B[0];
   if(nz<0)return;
   const light=.67+.58*(-nx*.45-ny*.8+nz*.4)/Math.max(1,Math.hypot(nx,ny,nz));
   faces.push([p.reduce((s,q)=>s+q[2],0)/p.length,p,'rgb('+color.map(x=>Math.round(x*light)).join(',')+')'])
  }
  for(let i=0;i<v.length-n;i++){const j=i%n===n-1?i-n+1:i+1;poly([v[i],v[i+n],v[j+n],v[j]])}
  poly(v.slice(0,n));poly(v.slice(-n).reverse());
 }
 const jet=kind==='jet',tank=kind==='guard',med=kind==='medic';
 mesh(0,9,0,32,tank?14:9,11,tier===5?gold:wood);
 for(const d of [-1,1]){
  mesh(6,3,d*15,jet?12:7,3,jet?22:10,tier>=3?gold:team,true);
  if(kind==='gun')mesh(-20,6,d*19,23,5,5,steel);
  if(kind==='bomb')mesh(0,13,d*20,15,10,9,[60,70,94]);
  if(kind==='scout'){mesh(-16,-13,d*14,19,3,3,gold);mesh(-33,-13,d*14,4,6,6,gem)}
  if(kind==='haul'){mesh(2,10,d*13,23,11,8,wood,true);mesh(2,10,d*13,3,12,9,gold,true)}
  if(kind==='board'){mesh(-16,6,d*19,24,3,3,steel);mesh(-34,4,d*19,4,8,4,gold,true)}
  if(tank)mesh(0,6,d*17,26,9,5,team,true);
  if(med)mesh(0,-4,d*16,20,8,7,gem);
  if(tier>=4)mesh(18,1,d*19,13,6,6,gold);
 }
 mesh(0,-10,0,jet?39:34,jet?9:16,14,tier===5?gold:red?team:[null,wood,[32,184,120],team,[149,80,228]][tier]);
 for(let j=0;j<tier;j++)mesh((j-(tier-1)/2)*10,-10,0,2,jet?10:17,15,med?gem:j%2?silk:gold);
 mesh(34,-8,0,3,17,3,gold,true);
 mesh(-27,-11,0,8,9,10,med?gem:silk);
 faces.sort((a,b)=>a[0]-b[0]);
 for(const [,p,col] of faces){ctx.beginPath();for(const q of p)ctx.lineTo(q[0],q[1]);ctx.closePath();ctx.fillStyle=ctx.strokeStyle=col;ctx.fill();ctx.stroke()}
 // Painted insignia on the near side of the hull.
 const marks={
  guard:'M-9 -9L0 -12L9 -9V0Q9 6 0 11Q-9 6 -9 0Z',
  jet:'M-12 0L10 -10L4 0L10 10Z',
  gun:'M-10 -7H10V-2H-10ZM-8 3H12V8H-8Z',
  bomb:'M0 -11L9 -2L6 7L0 11L-6 7L-9 -2Z',
  medic:'M-3 -10H3V-3H10V3H3V10H-3V3H-10V-3H-3Z',
  scout:'M-13 0Q0 -16 13 0Q0 16 -13 0Z M-4 0A4 4 0 1 0 4 0A4 4 0 1 0 -4 0',
  haul:'M-10 -8H10V8H-10Z M-6 -4V4H6V-4Z',
  board:'M-10 -7L-7 -10L0 -3L7 -10L10 -7L3 0L10 7L7 10L0 3L-7 10L-10 7L-3 0Z'
 };
 ctx.save();ctx.translate(49,44);ctx.rotate(-.25-angle*.065);ctx.scale(.81,.72);
 ctx.fillStyle=red?'#8c1e28':'#0c3960';ctx.strokeStyle='#ffd675';ctx.lineWidth=2;
 ctx.beginPath();ctx.arc(0,0,14,0,Math.PI*2);ctx.fill();ctx.stroke();
 ctx.fillStyle=med?'#65ffbf':'#ffefb3';ctx.fill(new Path2D(marks[kind]||marks.guard),'evenodd');ctx.restore();
 frames.set(id,pic);return pic
}
const types={guard:'Тяжёлая пехота',jet:'Кавалерия',gun:'Артиллерия',bomb:'Осадные войска',medic:'Ремонтные',scout:'Разведчики',haul:'Транспортники',board:'Штурмовые'};
const forms={ring:'Кольцо · защита',shield:'Щит · броня',arrow:'Стрела · скорость',line:'Линия · огонь',wedge:'Клин · атака',spread:'Рассеивание · меньше потерь'};
const key=f=>f.home+'#'+f.no;
const skins=new WeakMap();
function painted(img,red){
 if(!img.naturalWidth)return img;
 if(!skins.has(img)){
 const versions=[false,true].map(enemy=>{
 const a=document.createElement('canvas');a.width=220;a.height=220;
 const g=a.getContext('2d');g.drawImage(img,0,0,220,220);
 const pixels=g.getImageData(0,0,220,220),d=pixels.data;
 for(let i=0;i<d.length;i+=4){
 const y=Math.floor(i/880)/220,x=(i/4%220)/220;
 const r=d[i],b=d[i+2],v=d[i+1],l=(r+v+b)/3;
 if(!d[i+3]||l<33||l>222)continue;
 if((b>r*1.2&&v<b*.93)||(y>.17&&y<.51&&x>.19&&x<.84&&r>v&&v>b&&l>85&&l<192&&v>r*.55)||(y>.58&&y<.81&&l>65&&l<140&&r>v)){
 const k=Math.min(255,l*1.63);
 d[i]=enemy?k:k*.14;d[i+1]=enemy?k*.16:k*.4;d[i+2]=enemy?k*.2:k;
 }}
 g.putImageData(pixels,0,0);return a});
 skins.set(img,versions)}
 return skins.get(img)[red?1:0]
}
function escort(c,img,f,x,y,size,enemy,t=0,map=false){
 const w=f.wing;if(!w?.count||!img.complete||!img.naturalWidth)return;
 let n=Math.min(map?6:14,Math.ceil((8+Math.log2(Math.max(1,w.count/100)))*Math.min(1,w.count/100))),s=size*(map?.43:.30);
 c.save();c.translate(x,y);if(!enemy)c.scale(-1,1);
 img=painted(img,enemy);
 for(let i=0;i<n;i++){
  const a=2*Math.PI*i/n,side=i%2?1:-1,k=Math.floor(i/2),r=k/Math.max(1,Math.ceil(n/2)-1);
  let u=.89*Math.cos(a),v=.49*Math.sin(a);
  if(w.form==='line'){u=(i%2?1:-1)*.68;v=(r-.5)*1.4}
  if(w.form==='shield'){u=-.63-.24*Math.cos(a);v=.6*Math.sin(a)}
  if(w.form==='spread'){u*=1.22;v*=1.23}
  if(w.form==='arrow'||w.form==='wedge'){u=-.94+r*1.63;v=side*(.17+.58*r)}
  c.drawImage(craft(i%2&&w.aux?w.aux:w.kind,w.tier,enemy,Math.round(Math.sin(t/850+i)*2)),u*size-s/2,v*size-s/2+Math.sin(t*.002+i)*s*.07,s,s)
 }
 c.restore()
}
function setup({root,get,send,srv,sprite,node,busy,tell}){
 const box=document.createElement('div');box.id='wing8';box.hidden=true;root.append(box);
 box.innerHTML=`<canvas aria-label="Поле боя армий"></canvas><header><button data-x>‹ Карта</button><strong></strong><button data-arm>Казармы и строй</button></header><div class="w8fleet"><img src="kv/cap/nika.webp" alt=""><div><b></b><progress></progress><small></small></div></div><div class="w8nav"><button data-auto>Авто</button><button data-fire>Залп</button><button data-power="shield">Щит</button><button data-power="boost">Форсаж</button><button data-back>Отход</button></div><aside hidden role="dialog" aria-label="Казармы и строй"></aside>`;
 const $=q=>box.querySelector(q),canvas=$('canvas'),c=canvas.getContext('2d'),panel=$('aside');
 const ships=Object.keys(types);
 const roles=['Против перехватчиков','Скорость и охота на пушки','Против тяжёлой пехоты','Против стен и боссов','Спасают эскорт','Больше обзор','Больше обоз','Против транспорта и пушек'];
 const names=['Тяжёлый пехотинец','Перехватчик','Артиллерия','Осадный мастер','Ремонтник','Разведчик','Транспорт','Штурмовик'];
 function diagram(k){
  const dots=Array.from({length:8},(_,i)=>{
   const a=i*Math.PI/4,h=i%2?1:-1,j=Math.floor(i/2);
   let x=Math.cos(a)*34,y=Math.sin(a)*20;
   if(k==='shield'){x=23+18*Math.cos((i-3.5)*.4);y=(i-3.5)*7}
   if(k==='line'){x=h*25;y=j*14-21}
   if(k==='spread'){x=[-46,-12,14,46][j];y=h*(j===0||j===3?14:26)}
   if(k==='wedge'||k==='arrow'){x=39-j*26;y=h*(6+j*7);if(k==='arrow'&&j>1){x=32-j*24;y=h*6}}
   return `<path transform="translate(${60+x} ${34+y})" d="M-5 -4L6 0L-5 4L-3 0Z" fill="#82fafa" stroke="#ebffff"/>`
  }).join('');
  return `<svg viewBox="0 0 120 68" aria-hidden="true"><ellipse cx="60" cy="34" rx="51" ry="28" fill="#062c51" stroke="#4886ae" stroke-dasharray="3 4"/>${dots}<path d="M50 26L72 34L50 42L54 34Z" fill="#ffae34" stroke="#fff2ac" stroke-width="2"/></svg>`
 }
 panel.innerHTML=`<div class="wdHead"><span>Казармы и строй</span><output></output><button data-done>Готово</button></div>
 <div class="wdTabs"><button data-tab="kind">Класс</button><button data-tab="aux">Второй</button><button data-tab="form">Строй</button><button data-tab="dock">Док</button><button data-tab="sets">Составы</button><button data-tab="log">Отчёты</button></div>
 <div class="wdBody"><div id="grade12"></div><div id="dock12"></div><div id="wingKind" class="wdGrid">${ships.map((k,i)=>`<button data-ship="${k}"><img alt=""><span>${names[i]}</span><small>${roles[i]}</small></button>`).join('')}<button data-ship="none"><span>Один класс</span><small>Убрать второй</small></button></div>
 <div id="wingForm" class="wdGrid">${Object.entries(forms).map(([k,v])=>`<button data-form="${k}">${diagram(k)}<span>${v.split(' · ')[0]}</span><small>${v.split(' · ')[1]}</small></button>`).join('')}</div>
 <p></p><em></em>
 <details><summary>Как управлять армией</summary>Коснитесь своей половины поля, чтобы сменить позицию. Ближе к центру залп сильнее. Щит и форсаж действуют 15 секунд и перезаряжаются вместе. Золотая стрелка на схеме — флагман.</details></div>`;
 let tab='form',stamp='';
 let batch=100,preview=0;
 const grades=['','Учебный','Патрульный','Военный','Имперский','Королевский'];
 function yard(op,value=0){send('yard',{op,value:String(value)})}
 function draw12(j,w,dock){
  const y=j.yard,area=$('#dock12'),extra=['dock','sets','log'].includes(tab);
  area.hidden=!extra;$('#grade12').hidden=extra||tab==='form';
  if(!y){area.hidden=false;area.textContent='Синхронизация казарм…';$('#wingKind').hidden=true;return}
  const lock=!dock||busy(),rank=preview||w.tier;
  const make=(parent,tag,label)=>{const z=document.createElement(tag);z.textContent=label;parent.append(z);return z};
  const btn=(p,label,fn,disabled=lock,active=false)=>{const b=make(p,'button',label);b.disabled=disabled;b.onclick=fn;b.setAttribute('aria-pressed',active);return b};
  const row=p=>{const r=make(p,'div','');r.className='row12';return r};
  const grade=$('#grade12');grade.replaceChildren();area.replaceChildren();
  if(!extra){
   if(tab==='form')return;
   const r=row(grade);
   for(let i=1;i<=5;i++)btn(r,'T'+i+(i>y.max?' 🔒':''),()=>{preview=i;stamp='';drawDock()},false,rank===i);
   const req=[0,0,5,10,18,25][rank];
   make(grade,'div',grades[rank]+' · '+(rank>y.max?'Нужны академия '+req+' и флагман Т'+rank:rank===w.tier?'В строю':'Предпросмотр')+' · Академия '+y.academy+' · Флагман T'+j.fleet.tier);
   if(rank!==w.tier){
    if(rank<=y.max)btn(grade,'Оснастить весь эскорт Т'+rank,()=>{preview=0;yard('grade',rank)});
    btn(grade,'К текущему Т'+w.tier,()=>{preview=0;stamp='';drawDock()},false);
   }
   panel.querySelectorAll('[data-ship] img').forEach((img,i)=>{
    const frame=craft(ships[i],rank,false,1);
    img.src=frame.thumb||(frame.thumb=frame.toDataURL());
    img.closest('button').disabled=lock||rank!==w.tier||tab==='aux'&&ships[i]===w.kind;
   });
   return;
  }
  if(tab==='dock'){
   make(area,'div','Резерв '+y.reserve+' · Лёгкие '+y.light+' · Тяжёлые '+w.damaged+' · Очередь '+y.jobs.length+'/3');
   const r=row(area);
   btn(r,'Пополнить из резерва',()=>yard('load'),lock||!y.reserve||w.count+w.damaged>=w.cap);
   btn(r,'Автопополнение '+(y.auto?'вкл.':'выкл.'),()=>yard('auto',y.auto?'off':'on'),lock,y.auto);
   const sizes=row(area);
   for(const n of [100,500,1000,5000,10000])btn(sizes,String(n),()=>{batch=n;stamp='';drawDock()},false,n===batch);
   const actions=row(area);
   for(const op of ['build','repair']){
    const build=op==='build',queued=y.jobs.filter(o=>o.op===op).reduce((a,b)=>a+b.qty,0);
    const q=Math.max(0,Math.min(batch,(build?2*w.cap-w.count-w.damaged-y.reserve:w.damaged)-queued));
    const metal=Math.ceil(q*(build?.5:w.pilot==='tikhon'?.10:.15)),wood=build?q:0;
    const poor=j.wallet.wood<wood||j.wallet.metal<metal;
    btn(actions,!q?(build?'Резерв заполнен':'Нет тяжёлых повреждений'):(build?'Построить ':'Ремонт ')+q+' · '+wood+' дер. / '+metal+' мет. · '+Math.ceil(5+q*(build?.1:.05))+' с'+(poor?' · Мало ресурсов':''),()=>yard(op,batch),lock||!q||poor||y.jobs.length>=3);
   }
   for(const job of y.jobs)make(area,'div',(job.op==='build'?'Постройка':'Ремонт')+' × '+job.qty+' · '+Math.max(0,Math.ceil((job.end-srv())/1000))+' с до готовности');
   make(area,'small','Казармы и ремонтный док отправляют отряды в резерв. Пополнение в городе. Лёгкие повреждения устраняются там бесплатно. В PvP, перехватах и осадах часть отрядов теряется навсегда. Зал 5 и академия 25 дают 200 000 мест.');
  }else if(tab==='sets'){
   make(area,'div','Сохраняются оба класса, поколение и построение текущего армии.');
   for(let i=1;i<=3;i++){
    const s=y.sets[i],r=row(area);
    make(r,'div',i+' · '+(s?types[s.kind]+(s.aux?' + '+types[s.aux]:'')+' T'+s.tier+' · '+forms[s.form].split(' · ')[0]:'Свободно'));
    btn(r,s?'Перезаписать':'Сохранить',()=>yard('save',i));btn(r,'Применить',()=>yard('use',i),lock||!s);
   }
  }else{
   make(area,'div',y.log.length?'Последние боевые обмены · '+y.log.length+'/20':'У этого армии ещё нет боевых отчётов.');
   for(const e of y.log){
    const d=make(area,'details','');
    make(d,'summary',new Date(e.ts).toLocaleString('ru-RU')+' · '+({intercept:'Перехват',siege:'Осада',pvp:'Бой армий',boss:'Босс',pirate:'Разбойники'}[e.mode]||'Бой')+' · Урон '+e.out+' / −'+e.hp+' HP');
    make(d,'div',e.enemy+' · '+types[e.kind]+(e.aux?' + '+types[e.aux]:'')+' · '+forms[e.form]+' · В строю '+e.before+' → '+e.after+' · Лёгкие '+e.light+' · Тяжёлые '+e.heavy+' · Потеряно '+e.lost);
   }
  }
 }
 function choose(next){preview=0;tab=next;stamp='';$('.wdBody').scrollTop=0;drawDock()}
 panel.onclick=e=>{
  const b=e.target.closest('button');if(!b||b.disabled)return;
  const {ship,form,tab:next}=b.dataset;
  if(next)choose(next);
  if(b.getAttribute('aria-pressed')==='true')return;
  if(ship)send(tab==='aux'?'wing_aux':'wing_kind',{kind:ship});
  if(form)send('wing_form',{form})
 };
 function drawDock(){
  const j=get(),f=j.fleet,w=f.wing,wait=f.until>srv(),dock=f.home===f.node&&f.status==='idle'&&!wait,ready=['idle','capture'].includes(f.status)&&!wait;
  const sig=JSON.stringify([tab,w,f.status,dock,ready,busy(),j.wallet,j.yard,tab==="dock"&&j.yard?.jobs.length?Math.floor(srv()/1000):0]);
  if(sig===stamp)return;stamp=sig;
  const aux=tab==='aux',formation=tab==='form';
  $('aside output').textContent='В строю '+w.count+' / '+w.cap+'  ·  Повреждено '+(w.damaged+(j.yard?.light||0));
  for(const b of panel.querySelectorAll('[data-tab]'))b.setAttribute('aria-pressed',b.dataset.tab===tab);
  $('#wingForm').hidden=!formation;$('#wingKind').hidden=!['kind','aux'].includes(tab);$('#wingKind').classList.toggle('mixed',aux);
  for(const b of panel.querySelectorAll('[data-ship],[data-form]')){
   const k=b.dataset.ship||b.dataset.form;
   b.hidden=k==='none'&&!aux;
   b.disabled=busy()||(b.dataset.form?!ready:!dock||aux&&k===w.kind);
   b.setAttribute('aria-pressed',k===(b.dataset.form?w.form:aux?w.aux||'none':w.kind))
  }
  $('aside p').textContent=busy()?'Сохраняем…':formation?(!ready?'Сменить строй можно после остановки и перезарядки.':'Выберите строй. Золотая стрелка — ваш флагман.') : !dock?'Сменить класс можно в родном порту после остановки.':aux?'Второй получает половину эскорта.':'Смена основного класса уберёт второй. Выбор сохраняется сразу.';
  draw12(j,w,dock);
  if(['log','sets','dock'].includes(tab))$('aside p').textContent=!dock&&tab!=='log'?'Для изменений вернитесь в город.':'';
  const roster=j.stage4?.captains||[],lead=roster.find(r=>r.id===w.pilot),mate=roster.find(r=>r.assistant===f.no);
  $('aside em').textContent=(({nika:'Ника · манёвр каждую секунду',bram:'Брам · перезарядка 35 с',iva:'Ива · −10% входящего урона',klim:'Клим · +10% урона',tikhon:'Тихон · ремонт дешевле',mira:'Мира · +18% урона с фланга'})[w.pilot]|| (lead?lead.name+' · ур. '+lead.level:'Полководца можно назначить в городе'))+(mate?' · Помощник '+mate.name:'');
 }
 const positions=new Map();
 let raf,aim='',auto=false,units=[],last=0,after=0,point=null,from='',page=0;
 function close(){positions.clear();box.hidden=true;canvas.width=canvas.height=1;cancelAnimationFrame(raf);auto=false;point=null;aim='';panel.hidden=true}
 function open(){if(!get()?.fleet?.wing)return tell('Армия загружается');close();box.hidden=false;from=get().fleet.node;page=0;last=0;raf=requestAnimationFrame(render)}
 let flare=-10000;
 function fire(){const o=units.find(z=>z.id===aim&&z.red);if(!o||busy())return;
  after=performance.now()+3000;flare=performance.now();send(o.f.wall?'siege':o.npc?'attack':'attack_player',o.npc?{}:{home:o.f.home,enemyFleet:String(o.f.no)})}
 $('[data-x]').onclick=close;$('[data-arm]').onclick=()=>{document.getElementById('atlasMessage').hidden=true;panel.hidden=false;auto=false;choose(get().fleet.home===get().fleet.node?"kind":"form")};$('[data-done]').onclick=()=>panel.hidden=true;
 $('[data-fire]').onclick=fire;$('[data-auto]').onclick=()=>auto=!auto;
 for(const b of box.querySelectorAll('[data-power]'))b.onclick=()=>send('wing_power',{power:b.dataset.power});
 $('[data-back]').onclick=()=>{auto=false;const f=get().fleet;if(f.status==='capture'){send('capture_leave');tell('После выхода из захвата нажмите «Отход» ещё раз')}else send('return')};

 function xy(e){const b=canvas.getBoundingClientRect();return [e.clientX-b.left,e.clientY-b.top]}
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);point=xy(e)};
 canvas.onpointermove=e=>{if(point)point=xy(e)};
 canvas.onpointercancel=()=>point=null;
 canvas.onpointerup=e=>{const [x,y]=xy(e);point=null;const z=units.filter(z=>z.red&&Math.hypot(z.x-x,z.y-y)<Math.max(23,z.s*.85)).sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y))[0];if(z){aim=z.id;auto=false}
 else if(x<box.clientWidth*.51&&!busy()&&get().fleet.wing.maneuver<=srv()){
 const pos=(v,l,h)=>String(Math.max(l,Math.min(h,Math.round(v*100))));
 send('maneuver',{x:pos(x/box.clientWidth,15,45),y:pos(y/box.clientHeight,30,70)})}};
 function tag(x,y,str,red,hp){
  c.font='bold 12px system-ui';c.textAlign='center';const w=Math.max(62,c.measureText(str).width+18);
  c.fillStyle='#071e39ee';c.strokeStyle=red?'#ff766d':'#ffd677';c.beginPath();c.roundRect(x-w/2,y-14,w,21,6);c.fill();c.stroke();c.fillStyle='#fff';c.fillText(str,x,y);
  c.fillStyle='#122138';c.fillRect(x-w/2,y+8,w,5);c.fillStyle=red?'#ff6754':'#69ed86';c.fillRect(x-w/2,y+8,w*hp,4)
 }
 function render(t){
  if(box.hidden)return;raf=requestAnimationFrame(render);if(t-last<(window.Mobile30?.eco()?48:33)||document.hidden)return;last=t;
  const j=get(),f=j?.fleet,w=f?.wing;if(!w)return close();
  const W=box.clientWidth,H=box.clientHeight,d=window.Mobile30?.ratio(W,H)||Math.min(2,devicePixelRatio||1);
  if(canvas.width!==Math.round(W*d)||canvas.height!==Math.round(H*d)){canvas.width=Math.round(W*d);canvas.height=Math.round(H*d)}
  c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,W,H);
  const now=srv(),here=f.node,stationary=['idle','capture','combat'].includes(f.status),cap=j.capture?.find(x=>x.node===here&&x.end>now);
  if(here!==from||!stationary){auto=false;from=here}
  const local=stationary?j.others.filter(o=>o.node===here&&['idle','capture','combat'].includes(o.status)&&o.hp>0):[];
  const allies=local.filter(o=>!o.hostile&&o.alliance&&o.alliance===j.alliance?.tag),foes=local.filter(o=>o.hostile);
  const npc=j.targets.find(o=>o.node===here&&['pirate','boss'].includes(o.kind)&&o.remaining>0);
  if(j.fort&&!j.fort.blocked&&!j.fort.own&&j.fort.hp>0&&stationary)foes.unshift({wall:true,npc:true,name:'Бастион '+j.fort.hp,hp:j.fort.hp,maxHp:3000,tier:1,home:here,no:0});
  if(npc&&stationary)foes.push({npc:true,name:npc.config.name||'Разбойники',hp:npc.remaining,maxHp:npc.config.hp,tier:3,home:here,no:0});
  const mass=allies.length>=6||foes.length>6;units=[];const sz=Math.min(W*.185,H*.30),y=H*.49;
  function add(o,x,y,s,red,mine){
   if(!mass&&o.wing?.px){x=W*(red?1-o.wing.px/100:o.wing.px/100);y=H*o.wing.py/100;
    if(!mine&&units.some(z=>Math.hypot(z.x-x,z.y-y)<s*.78))x=red?W*.89:W*.105}
   const k=key(o),prev=positions.get(k);
   if(prev){const blend=Math.min(1,(t-prev.t)/170);x=prev.x+(x-prev.x)*blend;y=prev.y+(y-prev.y)*blend}
   positions.set(k,{t,x,y});
   units.push({id:key(o),f:o,x,y,s,red,mine,npc:o.npc})}
  if(mass){
   const side=(group,red)=>{
    const cols=group.length>10?5:3,rows=Math.ceil(group.length/cols),cw=.46*W/cols,rh=.64*H/rows;
    group.forEach((o,i)=>add(o,(red?.52:.02)*W+cw*(i%cols+.5),H*.17+rh*(Math.floor(i/cols)+.5),Math.min(cw*.46,rh*.69),red,o===f))
   };
   side([f,...allies],false);side(foes,true)
  }else add(f,W*.307,y,sz,false,true);
  function pack(list,red){const rows=Math.min(3,list.length);list.slice(0,6).forEach((o,i)=>add(o,W*(red?.74+(i>=3?.16:0):.105+(i>=3?.24:0)),H*(.51+((i%3)-(rows-1)/2)*.24),Math.min(sz*(list.length===1&&red?1:.60),W*.13),red,false))}
  if(!mass){pack(allies,false);pack(foes,true)}
  let target=units.find(x=>x.red&&x.id===aim);if(!target){if(aim)auto=false;target=units.find(x=>x.red);aim=target?.id||''}
  const can=stationary&&!j.fort?.blocked&&!!target&&(target.npc?f.status==='idle':(!!cap||!!j.fort)&&j.chapter>=6)&&f.status!=='combat'&&target.f.status!=='combat'&&f.until<=now&&f.hp>0&&!busy();
  if(auto&&can&&t>after&&!document.hidden&&panel.hidden)fire();
  const loc=node(here)?.name||'Королевский путь';
  $('strong').textContent=!stationary?'Армия в пути':j.fort?(j.fort.blocked?(j.fort.fire>now?'Пожар · порт защищён':'Порт под защитой'):j.fort.hp?'Стены · '+j.fort.hp+'/3000':'Порт под защитой'):cap?loc+' · '+Math.ceil((cap.end-now)/1000)+' с':target&&!target.npc?'Откройте захват для PvP':target?loc:'Нет противников · '+loc;
  if(mass)$('strong').textContent=(1+allies.length)+' × '+foes.length+' · '+(target?.f.name||'')+(cap?' · '+Math.ceil((cap.end-now)/1000)+' с':'');
  const face=$('.w8fleet img');
  if(face.dataset.pilot!==(w.pilot||'-')){
   face.dataset.pilot=w.pilot||'-';
   face.src=/^(nika|bram|iva|tikhon|klim|mira|maren|yara)$/.test(w.pilot)?'kv/cap/'+w.pilot+'.webp':'kv/ui/action_captain.webp';
   face.alt=j.stage4?.captains?.find(r=>r.id===w.pilot)?.name||'Армия';
  }
  $('b').textContent='Армия '+f.no+' · '+f.hp+' / '+f.maxHp+' HP';$('progress').max=f.maxHp;$('progress').value=f.hp;
  $('.w8fleet small').textContent=(w.aux?types[w.kind].slice(0,3)+' + '+types[w.aux].slice(0,3):types[w.kind])+' T'+w.tier+' · '+w.count+'/'+w.cap;
  $('[data-fire]').textContent=target?.f.wall?'Осада':'Залп';$('[data-fire]').disabled=!can;$('[data-auto]').disabled=!auto&&!can;$('[data-auto]').textContent=auto?'Стоп':'Авто';
  $('[data-back]').disabled=busy()||here===f.home||!['capture','idle'].includes(f.status);
  for(const b of box.querySelectorAll('[data-power]')){b.disabled=busy()||w.ready>now||!stationary;b.textContent=(b.dataset.power==='shield'?'Щит':'Форсаж')+(w.ready>now?' '+Math.ceil((w.ready-now)/1000):'')}
  if(!panel.hidden)drawDock();
  for(const z of units){
   const {x,s,f:o,red,mine}=z,Y=z.y+Math.sin(t*.002+x)*2,img=sprite(o.tier);
   if(mine||aim===z.id||o.wing?.shield>now){
    c.strokeStyle=red?'#ff7056':'#83ffff';c.lineWidth=o.wing?.shield>now?5:2;c.beginPath();c.ellipse(x,Y,s*1.09,s*.63,0,0,7);c.stroke()
   }
   if(mine&&w.pilot&&t>=flare&&t-flare<850&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
    const captain=j.stage4?.captains?.find(r=>r.id===w.pilot);
    if(captain?.growth?.stars>=2){
     const seed=[...w.pilot].reduce((a,b)=>a*31+b.charCodeAt(0),0)%359,k=(t-flare)/850;
     const rays=4+captain.branches[0],awakened=captain.level===60&&captain.growth.stars===6;
     c.save();c.translate(x,Y);c.scale(s,s*.62);c.rotate(k*(1+seed/180));c.globalAlpha=Math.sin(k*Math.PI)*.85;
     c.fillStyle=awakened?'#ffdb51':'hsl('+seed+',95%,72%)';
     for(let i=0;i<rays;i++){c.rotate(2*Math.PI/rays);c.beginPath();c.moveTo(.52+k,0);c.lineTo(.7+k,.04);c.lineTo(1+k,0);c.lineTo(.7+k,-.04);c.fill()}
     c.restore();
    }
   }
   escort(c,sprite(Math.max(2,o.wing?.tier||1)),o,x,Y,s,red,t);
   if(o.wall){
    c.save();c.translate(x,Y);c.scale(s/100,s/100);c.fillStyle='#553738';c.strokeStyle='#ffd56b';c.lineWidth=3;
    c.beginPath();c.moveTo(-48,14);c.lineTo(48,14);c.lineTo(0,55);c.closePath();c.fill();c.stroke();
    for(const a of [-30,30,0]){let b=a?-20:-36;c.fillStyle='#6e7690';c.fillRect(a-13,b,26,44);c.strokeRect(a-13,b,26,44);c.fillStyle='#d33240';c.beginPath();c.moveTo(a-19,b);c.lineTo(a,b-20);c.lineTo(a+19,b);c.closePath();c.fill();c.stroke();c.fillStyle='#261936';c.fillRect(a-4,b+8,8,13)}c.restore()
   }else if(img.complete&&img.naturalWidth){c.save();c.translate(x,Y);if(!red)c.scale(-1,1);c.drawImage(painted(img,red),-s*.5,-s*.42,s,s*.84);c.restore()}
   if(mass){
    c.fillStyle='#09203d';c.fillRect(x-s*.5,Y+s*.42,s,5);c.fillStyle=red?'#ff655d':'#59f5c4';c.fillRect(x-s*.5,Y+s*.42,s*o.hp/o.maxHp,4);
    if(mine||aim===z.id){c.fillStyle='#062040';c.fillRect(x-32,Y-s*.54-10,64,14);c.font='bold 11px system-ui';c.textAlign='center';c.fillStyle='#fff';c.fillText(mine?'Вы':String(o.name),x,Y-s*.54+1,60)}
   }else tag(x,Math.max(60,Y-s*.67),mine?'Вы':String(o.name).slice(0,15),red,o.hp/o.maxHp);
   const age=now-o.wing?.shot;
   if(age>=0&&age<3000&&o.wing.loss){const k=age/3000;c.save();c.globalAlpha=1-k;c.fillStyle='#ffdc68';c.font='bold 15px system-ui';c.fillText('−'+o.wing.loss,x+s*.5,Y-k*45);c.translate(x+s*.6,Y+k*80);c.rotate(k*4);if(img.naturalWidth)c.drawImage(painted(img,red),-12,-10,24,20);c.restore()}
  }
  const me=units[0];
  if(point||target){
   const [x,y]=point||[target.x,target.y];c.strokeStyle='#a9ffff';c.lineWidth=2;c.setLineDash([6,7]);c.lineDashOffset=-t/40;c.beginPath();c.moveTo(me.x+me.s*.46,me.y);c.lineTo(x,y);c.stroke();c.setLineDash([]);
   if(target&&w.target===target.f.home&&now-w.shot<2800){
    for(let i=0;i<6;i++){const k=((now-w.shot+i*360)%1300)/1300,rev=i%2,X=me.x+(target.x-me.x)*(rev?1-k:k),Y=me.y+(target.y-me.y)*(rev?1-k:k)-Math.sin(k*Math.PI)*(15+i*5);c.save();c.shadowColor='#ff5900';c.shadowBlur=10;c.fillStyle='#fff6a3';c.beginPath();c.ellipse(X,Y,k>.91?13:7,k>.91?13:2,0,0,7);c.fill();c.restore()}
   }
  }
 }
 return {open,close,shown:()=>!box.hidden}
}
window.Wings={setup,escort}
})();
