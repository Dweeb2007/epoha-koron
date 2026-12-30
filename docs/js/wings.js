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
  if(kind==='gun')mesh(-19,3,d*13,23,4,4,steel);
  if(kind==='bomb')mesh(0,10,d*17,15,9,8,steel);
  if(tank)mesh(0,4,d*12,26,7,5,team,true);
  if(med)mesh(0,-4,d*16,20,8,7,gem);
  if(tier>=4)mesh(18,1,d*19,13,6,6,gold);
 }
 mesh(0,-10,0,jet?39:34,jet?9:16,14,tier===5?gold:team);
 for(let j=0;j<tier;j++)mesh((j-(tier-1)/2)*10,-10,0,2,jet?10:17,15,med?gem:j%2?silk:gold);
 mesh(34,-8,0,3,17,3,gold,true);
 mesh(-27,-11,0,8,9,10,med?gem:silk);
 faces.sort((a,b)=>a[0]-b[0]);
 for(const [,p,col] of faces){ctx.beginPath();for(const q of p)ctx.lineTo(q[0],q[1]);ctx.closePath();ctx.fillStyle=ctx.strokeStyle=col;ctx.fill();ctx.stroke()}
 frames.set(id,pic);return pic
}
const types={guard:'Броненосцы',jet:'Перехватчики',gun:'Артиллерия',bomb:'Бомбардировщики',medic:'Ремонтные'};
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
 box.innerHTML=`<canvas aria-label="Поле боя эскадр"></canvas><header><button data-x>‹ Карта</button><strong></strong><button data-arm>Верфь и строй</button></header><div class="w8fleet"><img src="kv/cap/nika.webp" alt=""><div><b></b><progress></progress><small></small></div></div><div class="w8nav"><button data-auto>Авто</button><button data-fire>Залп</button><button data-power="shield">Щит</button><button data-power="boost">Форсаж</button><button data-back>Отход</button></div><aside hidden><button data-done>Готово</button><h3>Эскорт флагмана</h3><p></p><label>Класс в порту<select id="wingKind"></select></label><label>Вторая половина<select id="wingAux"></select></label><label>Построение<select id="wingForm"></select></label><div><button data-build></button><button data-fix></button></div><em></em><small>Коснитесь свободного места на своей половине для манёвра. Ближе к центру залп сильнее. Второй класс занимает половину эскорта. Смена основного класса сбрасывает второй. Броненосцы сдерживают перехватчиков, перехватчики бьют артиллерию, артиллерия пробивает броню. Бомбардировщики сильны против боссов. Ремонтные спасают больше кораблей. Щит и форсаж действуют 15 с, общая перезарядка 45 с.</small></aside>`;
 const $=q=>box.querySelector(q),canvas=$('canvas'),c=canvas.getContext('2d'),panel=$('aside');
 for(const [id,items] of [['#wingKind',types],['#wingAux',{none:'Один класс',...types}],['#wingForm',forms]])for(const [k,v] of Object.entries(items))$(id).add(new Option(v,k));
 const positions=new Map();
 let raf,aim='',auto=false,units=[],last=0,after=0,point=null,from='',page=0;
 function close(){positions.clear();box.hidden=true;cancelAnimationFrame(raf);auto=false;point=null;aim='';panel.hidden=true}
 function open(){if(!get()?.fleet?.wing)return tell('Эскадра загружается');close();box.hidden=false;from=get().fleet.node;page=0;last=0;raf=requestAnimationFrame(render)}
 function fire(){const o=units.find(z=>z.id===aim&&z.red);if(!o||busy())return;
  after=performance.now()+3000;send(o.f.wall?'siege':o.npc?'attack':'attack_player',o.npc?{}:{home:o.f.home,enemyFleet:String(o.f.no)})}
 $('[data-x]').onclick=close;$('[data-arm]').onclick=()=>{panel.hidden=false;auto=false};$('[data-done]').onclick=()=>panel.hidden=true;
 $('[data-fire]').onclick=fire;$('[data-auto]').onclick=()=>auto=!auto;
 for(const b of box.querySelectorAll('[data-power]'))b.onclick=()=>send('wing_power',{power:b.dataset.power});
 $('[data-back]').onclick=()=>{auto=false;const f=get().fleet;if(f.status==='capture'){send('capture_leave');tell('После выхода из захвата нажмите «Отход» ещё раз')}else send('return')};
 $('#wingAux').onchange=e=>send('wing_aux',{kind:e.target.value});
 $('#wingKind').onchange=e=>send('wing_kind',{kind:e.target.value});$('#wingForm').onchange=e=>send('wing_form',{form:e.target.value});
 $('[data-build]').onclick=()=>send('wing_build');$('[data-fix]').onclick=()=>send('wing_fix');
 function xy(e){const b=canvas.getBoundingClientRect();return [e.clientX-b.left,e.clientY-b.top]}
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);point=xy(e)};
 canvas.onpointermove=e=>{if(point)point=xy(e)};
 canvas.onpointercancel=()=>point=null;
 canvas.onpointerup=e=>{const [x,y]=xy(e);point=null;const z=units.filter(z=>z.red&&Math.hypot(z.x-x,z.y-y)<z.s*.85).sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y))[0];if(z){aim=z.id;auto=false}
 else if(x<box.clientWidth*.51&&!busy()&&get().fleet.wing.maneuver<=srv()){
 const pos=(v,l,h)=>String(Math.max(l,Math.min(h,Math.round(v*100))));
 send('maneuver',{x:pos(x/box.clientWidth,15,45),y:pos(y/box.clientHeight,30,70)})}};
 function tag(x,y,str,red,hp){
  c.font='bold 12px system-ui';c.textAlign='center';const w=Math.max(62,c.measureText(str).width+18);
  c.fillStyle='#071e39ee';c.strokeStyle=red?'#ff766d':'#ffd677';c.beginPath();c.roundRect(x-w/2,y-14,w,21,6);c.fill();c.stroke();c.fillStyle='#fff';c.fillText(str,x,y);
  c.fillStyle='#122138';c.fillRect(x-w/2,y+8,w,5);c.fillStyle=red?'#ff6754':'#69ed86';c.fillRect(x-w/2,y+8,w*hp,4)
 }
 function render(t){
  if(box.hidden)return;raf=requestAnimationFrame(render);if(t-last<33||document.hidden)return;last=t;
  const j=get(),f=j?.fleet,w=f?.wing;if(!w)return close();
  const W=box.clientWidth,H=box.clientHeight,d=Math.min(2,devicePixelRatio||1);
  if(canvas.width!==Math.round(W*d)||canvas.height!==Math.round(H*d)){canvas.width=Math.round(W*d);canvas.height=Math.round(H*d)}
  c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,W,H);
  const now=srv(),here=f.node,stationary=['idle','capture','combat'].includes(f.status),cap=j.capture?.find(x=>x.node===here&&x.end>now);
  if(here!==from||!stationary){auto=false;from=here}
  const local=stationary?j.others.filter(o=>o.node===here&&['idle','capture','combat'].includes(o.status)&&o.hp>0):[];
  const allies=local.filter(o=>!o.hostile&&o.alliance&&o.alliance===j.alliance?.tag),foes=local.filter(o=>o.hostile);
  const npc=j.targets.find(o=>o.node===here&&['pirate','boss'].includes(o.kind)&&o.remaining>0);
  if(j.fort&&!j.fort.own&&j.fort.hp>0&&stationary)foes.unshift({wall:true,npc:true,name:'Бастион '+j.fort.hp,hp:j.fort.hp,maxHp:3000,tier:1,home:here,no:0});
  if(npc&&stationary)foes.push({npc:true,name:npc.config.name||'Пираты',hp:npc.remaining,maxHp:npc.config.hp,tier:3,home:here,no:0});
  units=[];const sz=Math.min(W*.185,H*.30),y=H*.49;
  function add(o,x,y,s,red,mine){
   if(o.wing?.px){x=W*(red?1-o.wing.px/100:o.wing.px/100);y=H*o.wing.py/100;
    if(!mine&&units.some(z=>Math.hypot(z.x-x,z.y-y)<s*.78))x=red?W*.89:W*.105}
   const k=key(o),prev=positions.get(k);
   if(prev){const blend=Math.min(1,(t-prev.t)/170);x=prev.x+(x-prev.x)*blend;y=prev.y+(y-prev.y)*blend}
   positions.set(k,{t,x,y});
   units.push({id:key(o),f:o,x,y,s,red,mine,npc:o.npc})}
  add(f,W*.307,y,sz,false,true);
  function pack(list,red){const rows=Math.min(3,list.length);list.slice(0,6).forEach((o,i)=>add(o,W*(red?.74+(i>=3?.16:0):.105+(i>=3?.24:0)),H*(.51+((i%3)-(rows-1)/2)*.24),Math.min(sz*(list.length===1&&red?1:.60),W*.13),red,false))}
  pack(allies,false);pack(foes,true);
  let target=units.find(x=>x.red&&x.id===aim);if(!target){if(aim)auto=false;target=units.find(x=>x.red);aim=target?.id||''}
  const can=stationary&&!!target&&(target.npc?f.status==='idle':(!!cap||!!j.fort)&&j.chapter>=6)&&f.status!=='combat'&&target.f.status!=='combat'&&f.until<=now&&f.hp>0&&!busy();
  if(auto&&can&&t>after&&!document.hidden&&panel.hidden)fire();
  const loc=node(here)?.name||'Небесный путь';
  $('strong').textContent=!stationary?'Флот в пути':j.fort?(j.fort.hp?'Стены · '+j.fort.hp+'/3000':'Порт под защитой'):cap?loc+' · '+Math.ceil((cap.end-now)/1000)+' с':target&&!target.npc?'Откройте захват для PvP':target?loc:'Нет противников · '+loc;
  $('b').textContent='Флот '+f.no+' · '+f.hp+' / '+f.maxHp+' HP';$('progress').max=f.maxHp;$('progress').value=f.hp;
  $('.w8fleet small').textContent=(w.aux?types[w.kind].slice(0,3)+' + '+types[w.aux].slice(0,3):types[w.kind])+' T'+w.tier+' · '+w.count+'/'+w.cap;
  $('[data-fire]').textContent=target?.f.wall?'Осада':'Залп';$('[data-fire]').disabled=!can;$('[data-auto]').disabled=!auto&&!can;$('[data-auto]').textContent=auto?'Стоп':'Авто';
  $('[data-back]').disabled=busy()||here===f.home||!['capture','idle'].includes(f.status);
  for(const b of box.querySelectorAll('[data-power]')){b.disabled=busy()||w.ready>now||!stationary;b.textContent=(b.dataset.power==='shield'?'Щит':'Форсаж')+(w.ready>now?' '+Math.ceil((w.ready-now)/1000):'')}
  if(!panel.hidden){
   const dock=f.home===here&&f.status==='idle'&&!busy(),n=Math.min(100,w.cap-w.count-w.damaged),r=Math.min(100,w.damaged);
   $('aside p').textContent='В строю '+w.count+' · на ремонте '+w.damaged+' · вместимость '+w.cap+(dock?'':' · Пополнение в порту');
   $('#wingAux').disabled=$('#wingKind').disabled=!dock;
   for(const opt of $('#wingAux').options)opt.disabled=opt.value===w.kind;
   if(!busy()&&document.activeElement!==$('#wingAux'))$('#wingAux').value=w.aux||'none';
   $('aside em').textContent=({nika:'Ника · манёвр каждую секунду',bram:'Брам · перезарядка 35 с',iva:'Ива · −10% входящего урона',klim:'Клим · +10% урона',tikhon:'Тихон · ремонт дешевле',mira:'Мира · +18% урона с фланга'})[w.pilot]||'Назначьте капитана в порту';
   $('#wingForm').disabled=busy()||!['capture','idle'].includes(f.status);
   if(!busy()){if(document.activeElement!==$('#wingKind'))$('#wingKind').value=w.kind;if(document.activeElement!==$('#wingForm'))$('#wingForm').value=w.form}
   $('[data-build]').disabled=!dock||n<=0;$('[data-build]').textContent='Построить '+n+' · '+n+' дер. '+Math.ceil(n/2)+' мет.';
   $('[data-fix]').disabled=!dock||!r;$('[data-fix]').textContent='Ремонт '+r+' · '+Math.ceil((w.pilot==='tikhon'?.1:.15)*r)+' мет.'
  }
  for(const z of units){
   const {x,s,f:o,red,mine}=z,Y=z.y+Math.sin(t*.002+x)*2,img=sprite(o.tier);
   if(mine||aim===z.id||o.wing?.shield>now){
    c.strokeStyle=red?'#ff7056':'#83ffff';c.lineWidth=o.wing?.shield>now?5:2;c.beginPath();c.ellipse(x,Y,s*1.09,s*.63,0,0,7);c.stroke()
   }
   escort(c,sprite(Math.max(2,o.wing?.tier||1)),o,x,Y,s,red,t);
   if(o.wall){
    c.save();c.translate(x,Y);c.scale(s/100,s/100);c.fillStyle='#553738';c.strokeStyle='#ffd56b';c.lineWidth=3;
    c.beginPath();c.moveTo(-48,14);c.lineTo(48,14);c.lineTo(0,55);c.closePath();c.fill();c.stroke();
    for(const a of [-30,30,0]){let b=a?-20:-36;c.fillStyle='#6e7690';c.fillRect(a-13,b,26,44);c.strokeRect(a-13,b,26,44);c.fillStyle='#d33240';c.beginPath();c.moveTo(a-19,b);c.lineTo(a,b-20);c.lineTo(a+19,b);c.closePath();c.fill();c.stroke();c.fillStyle='#261936';c.fillRect(a-4,b+8,8,13)}c.restore()
   }else if(img.complete&&img.naturalWidth){c.save();c.translate(x,Y);if(!red)c.scale(-1,1);c.drawImage(painted(img,red),-s*.5,-s*.42,s,s*.84);c.restore()}
   tag(x,Math.max(60,Y-s*.67),mine?'Вы':String(o.name).slice(0,15),red,o.hp/o.maxHp);
   const age=now-o.wing?.shot;
   if(age>=0&&age<3000&&o.wing.loss){const k=age/3000;c.save();c.globalAlpha=1-k;c.fillStyle='#ffdc68';c.font='bold 15px system-ui';c.fillText('−'+o.wing.loss,x+s*.5,Y-k*45);c.translate(x+s*.6,Y+k*80);c.rotate(k*4);if(img.naturalWidth)c.drawImage(painted(img,red),-12,-10,24,20);c.restore()}
  }
  const me=units[0];
  if(point||target){
   const [x,y]=point||[target.x,target.y];c.strokeStyle='#a9ffff';c.lineWidth=2;c.setLineDash([6,7]);c.lineDashOffset=-t/40;c.beginPath();c.moveTo(me.x+sz*.46,me.y);c.lineTo(x,y);c.stroke();c.setLineDash([]);
   if(target&&w.target===target.f.home&&now-w.shot<2800){
    for(let i=0;i<6;i++){const k=((now-w.shot+i*360)%1300)/1300,rev=i%2,X=me.x+(target.x-me.x)*(rev?1-k:k),Y=me.y+(target.y-me.y)*(rev?1-k:k)-Math.sin(k*Math.PI)*(15+i*5);c.save();c.shadowColor='#ff5900';c.shadowBlur=10;c.fillStyle='#fff6a3';c.beginPath();c.ellipse(X,Y,k>.91?13:7,k>.91?13:2,0,0,7);c.fill();c.restore()}
   }
  }
 }
 return {open,close,shown:()=>!box.hidden}
}
window.Wings={setup,escort}
})();
