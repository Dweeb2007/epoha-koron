// Stage 28. Purely visual, clocked from the game server. No writes to saves.
(()=>{
'use strict';
const groups={
 quality:['Качество',{auto:'Авто',eco:'Экономия',rich:'Высокое'}],
 light:['Освещение',{auto:'По циклу',day:'День',dusk:'Закат',night:'Ночь'}],
 weather:['Погода',{auto:'Смена',clear:'Ясно',mist:'Дымка',rain:'Дождь',storm:'Гроза'}],
 motion:['Движение эффектов',{auto:'Как в системе',off:'Уменьшить'}]
};
const cfg={},media=matchMedia('(prefers-reduced-motion: reduce)'),$=id=>document.getElementById(id);
let saved;
try{saved=JSON.parse(localStorage.sky28)}catch{}
for(const [k,[,opts]] of Object.entries(groups))cfg[k]=Object.hasOwn(opts,saved?.[k])?saved[k]:'auto';
const still=()=>media.matches||cfg.motion==='off',busy=()=>cfg.quality!=='eco'&&!still();
function menu(){
 return Object.entries(groups).map(([k,[label,opts]])=>`<h3>${label}</h3><div class="acts">${Object.entries(opts).map(([v,n])=>`<button style="min-height:44px" class="btn ${cfg[k]===v?'go':'lnk'}" aria-pressed="${cfg[k]===v}" data-a="pref28" data-v="${k}:${v}">${cfg[k]===v?'✓ ':''}${n}</button>`).join('')}</div>`).join('')+'<p class="note">Сутки длятся 24 минуты. Экономия снижает частоту кадров и число частиц. Уменьшение движения отключает молнии, частицы и дополнительный трафик. Настройки действуют на этом устройстве.</p>';
}
function set(value){
 const [k,v]=value.split(':');
 if(!Object.hasOwn(groups,k)||!Object.hasOwn(groups[k][1],v))return;
 cfg[k]=v;try{localStorage.sky28=JSON.stringify(cfg)}catch{}
 last=-1000;
}
const cv=document.createElement('canvas'),c=cv.getContext('2d'),tau=Math.PI*2;
cv.id='sky28';cv.setAttribute('aria-hidden','true');
cv.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
const clamp=x=>Math.max(0,Math.min(1,x)),fract=x=>x-Math.floor(x);
function glow(g,x,y,r,color,a){
 if(a<=0)return;
 g.save();g.globalAlpha=clamp(a);
 const grad=g.createRadialGradient(x,y,0,x,y,r);grad.addColorStop(0,color);grad.addColorStop(1,color+'00');
 g.fillStyle=grad;g.fillRect(x-r,y-r,2*r,2*r);g.restore();
}
function tier(g,x,y,r,n=1,t){
 const col=['','#dcedff','#71ffa7','#51eaff','#ce8aff','#ffce49'][n]||'#dcedff';
 g.save();g.globalCompositeOperation='lighter';
 glow(g,x,y,r*.69,col,.14+.044*n);
 if(!still())for(let i=0;i<n;i++){
  const a=t*1.3+i*tau/n,X=x+Math.cos(a)*r*.51,Y=y+Math.sin(a)*r*.33;
  g.fillStyle=col;g.globalAlpha=.7+.3*Math.sin(a*3);g.fillRect(X-2,Y-.6,5,1.2);g.fillRect(X,Y-2.5,1,5);
 }
 g.restore();
}
let climate={};
let last=-1000,wardId,fire=0,burning=false,flashes=[],rate=0;
function burst(k){if(k&&!still())flashes=[...flashes.slice(-7),[k,performance.now()]]}
function event(e){burst(e.type==='build.done'?e.p?.kind:({'shipyard.restored':'shipyard','dock.repaired':'pier','market.done':'market','craft.done':'workshop','ship.upgraded':'ship'})[e.type])}
function ward(id,d){if(!d)return;if(id!==wardId)burning=false;wardId=id;fire=d.fire||0}
const skies=['clear','mist','clear','rain','storm','rain','clear','mist'];
function frame(ms,S,view,gl,cam,plots,R,now,clouds,id,p2w,ship3){
 if(document.hidden||ms-last<32)return;
 const atlas=!$('atlas').hidden,quiet=still(),eco=window.Mobile30?.eco()||cfg.quality==='eco'||(cfg.quality==='auto'&&gl&&G3D.stat().q>=2);
 const gap=atlas?180:cfg.quality==='eco'?48:30;
 if(gl&&gap!==rate){G3D.rate(gap);rate=gap}
 if(ms-last<(quiet?90:eco?65:40))return;
 if(atlas&&(!$('atlasStage4').hidden||!$('atlasAlliance').hidden||$('wing8')&&!$('wing8').hidden)){cv.hidden=true;last=ms;return;}
 last=ms;
 cv.hidden=!atlas&&!$('mission').hidden;if(cv.hidden)return;
 const root=$(atlas?'atlas':'game');
 if(cv.parentNode!==root){root.insertBefore(cv,$(atlas?'atlasHeader':'hud'));cv.style.zIndex=atlas?'auto':'1'}
 const w=root.clientWidth,h=root.clientHeight;if(!w||!h)return;
 const d=Math.min(Math.sqrt(1250000/(w*h)),eco?.75:cfg.quality==='rich'?1.4:1);
 if(cv.width!==Math.round(w*d)||cv.height!==Math.round(h*d)){cv.width=Math.round(w*d);cv.height=Math.round(h*d)}
 c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,w,h);
 const t=quiet?0:ms/1000,clock=now/1000,phase=Math.cos(clock*tau/1440);
 const night=cfg.light==='auto'?clamp(.5-phase*2):+(cfg.light==='night');
 const sunset=cfg.light==='auto'?clamp(1-Math.abs(phase)*3):+(cfg.light==='dusk');
 const step=clock/240,i=Math.floor(step)%skies.length,b=clamp(fract(step)*20);
 const weight=k=>cfg.weather==='auto'?b*(skies[i]===k)+(1-b)*(skies[(i+7)%8]===k):+(cfg.weather===k);
 const storm=weight('storm'),rain=weight('rain')*.62+storm,mist=weight('mist');
 climate={night:night>=.5,dusk:sunset>.25,morning:Math.sin(clock*tau/1440)<0,weather:storm>.5?'amb_storm':rain>.3?'amb_rain':mist>.5?'amb_high_altitude':null};
 const shade=c.createLinearGradient(0,0,0,h);
 shade.addColorStop(0,`rgba(12,19,76,${.56*night+.23*rain})`);shade.addColorStop(1,`rgba(23,43,98,${.37*night+.12*rain})`);
 c.fillStyle=shade;c.fillRect(0,0,w,h);
 if(sunset){c.fillStyle=`rgba(255,123,68,${.14*sunset})`;c.fillRect(0,0,w,h);glow(c,0,0,w*.82,'#ffc35b',sunset*.43)}
 if(mist){c.fillStyle=`rgba(191,229,255,${mist*.13})`;c.fillRect(0,0,w,h)}
 for(let j=0;j<(eco?3:8);j++){
  const x=(fract(j*.381+t*.011)*1.6-.3)*w,y=(j%2?h:0)+Math.sin(j*9+t*.13)*h*.09;
  c.save();c.translate(x,y);c.scale(2,1);glow(c,0,0,h*.23,'#ddf5ff',(.26+mist*.32)*(1-night*.65));c.restore()
 }
 if(!atlas&&view==='port'){
  const project=p=>gl?G3D.px('port',p):[cam.x+(720+p[0]*32)*cam.s,cam.y+(500+p[2]*18.35-p[1]*26)*cam.s];
  const ship=[17.6,4.745,13.6],pier=[11.8,0,17];
  const point=k=>{
   if(k==='pier')return pier;if(k==='ship')return ship;
   if(k==='mast'&&gl)return [15.68,0,6.1];
   if(!R.KIND[k])return null;const a=plots[R.plots26(S,k)];return a&&p2w(...a)
  };
  if(gl){
   clouds.forEach(([x,y,z],j)=>G3D.move('port','cl'+j,[x+(quiet?0:3*Math.sin(t*.1+j)),y,z]));
   const u=t*tau/46;
   G3D.move('port','merchant28',[19+5*(1+Math.cos(u)),3+.25*Math.sin(t),8+2*Math.sin(u)],Math.atan2(-5*Math.sin(u),2*Math.cos(u))*180/Math.PI)
  }
  const scale=Math.max(.42,Math.min(1.8,cam.s));
  const hot=id===wardId&&fire>now;
  if(burning&&!hot&&id===wardId)burst('hall');burning=hot;
  function particles(x,y,type,age){
   if(quiet)return;
   for(let j=0;j<(eco?4:12);j++){
    const f=age??fract(t*(type==='smoke'?.52:1.15)+j*.618),a=j*2.4;
    const X=x+scale*(Math.cos(a)*(age==null?16:55*f)+8*f),Y=y+scale*(type==='debris'?55*f*f-32*f:age==null?-46*f:Math.sin(a)*48*f-16*f);
    c.globalAlpha=1-f;c.fillStyle=({smoke:'#727389',debris:'#ba7944',fire:'#ff7229',energy:'#78fff7'})[type]||'#ffe788';
    if(type==='smoke'){c.globalAlpha*=.45;c.beginPath();c.arc(X,Y,(4+10*f)*scale,0,tau);c.fill()}
    else c.fillRect(X,Y,type==='debris'?5:2.5,3)
   }c.globalAlpha=1
  }
  for(const k of new Set([...Object.keys(S.b),S.job?.kind,S.job2?.kind,'pier','ship'])){
   if(!k)continue;
   const building=S.job?.kind===k||S.job2?.kind===k||(k==='shipyard'&&S.job?.k==='restore')||(k==='pier'&&S.job?.k==='pier');
   const p=point(k);if(!p)continue;
   const q=project(p);if(!q)continue;
   const [x,y]=q;
   if(k==='ship'){if(S.ship.at==='H'&&!S.ship.trip)tier(c,x,y,130*scale,S.ship.tier,t);continue}
   if(building)particles(x,y,'build');
   if((k==='hall'&&hot)||(k==='shipyard'&&S.b[k]===0&&!building)){
    particles(x,y-20*scale,'smoke');particles(x,y,'debris');
    if(hot){glow(c,x,y,50*scale,'#ff6600',.75);particles(x,y,'fire')}continue
   }
   if(!S.b[k]&&!(k==='pier'&&S.pier))continue;
   if(night||sunset){
    const a=(night+.45*sunset)*(.86+.07*Math.sin(t*3+x));
    glow(c,x,y-14*scale,46*scale,'#ff982c',a*.63);glow(c,x,y-14*scale,10*scale,'#fff398',a)
   }
   if(!building&&(['sawmill','generator','farm','windmill'].includes(k)||k==='workshop'&&S.cj))particles(x,y-22*scale,k==='generator'?'energy':'gold')
  }
  flashes=flashes.filter(([,at])=>ms-at<1400);
  for(const [k,at] of flashes){const p=point(k),q=p&&project(p);if(q){const f=clamp((ms-at)/1400);glow(c,...q,65*scale,'#68ffde',1-f);particles(...q,'energy',f)}}
 }else if(!atlas&&gl&&view==='map'){const q=G3D.px('map',ship3().p);if(q)tier(c,...q,70,S.ship.tier,t)}
 if(quiet)return;
 if(rain){
  c.strokeStyle=`rgba(204,240,255,${rain*.58})`;c.beginPath();
  for(let j=0;j<(eco?32:105);j++){const y=h*fract(j*.413+t*(.83+(j%5)*.08)),x=fract(j*.618-t*.05-y*.22/w)*w;c.moveTo(x,y);c.lineTo(x-3,y+13)}
  c.stroke()
 }
 if(storm&&!eco&&t%17<.72){
  const x=w*(.14+.72*fract(Math.floor(t/17)*.618)),a=storm*(1-t%17/.72);
  glow(c,x,0,h*.6,'#cceaff',a*.48);c.strokeStyle=`rgba(245,250,255,${a})`;c.lineWidth=2;c.beginPath();c.moveTo(x,0);c.lineTo(x-22,h*.12);c.lineTo(x-6,h*.11);c.lineTo(x-38,h*.23);c.stroke();c.lineWidth=1
 }
}
window.Sky28={quality:()=>cfg.quality,climate:()=>climate,frame,menu,set,event,ward,busy,tier,flicker:i=>still()?0:.08*Math.sin(performance.now()*.008+i),stop(){cv.remove();window.G3D?.rate(30)}};
})();
