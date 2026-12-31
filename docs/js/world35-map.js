;(()=>{'use strict';
/* Atlas miniatures. Internal viewBox 0..128, shadow baked separately for the small icons. */
const mapIcon=(()=>{
 const atlas=new Map(), neutral=new Set(['peak','tree','grain','timber','gold','camp']);
 function icon(k,hue,land){
  const surf=document.createElement('canvas');surf.width=surf.height=192;
  const c=surf.getContext('2d');c.scale(1.5,1.5);c.lineJoin='round';c.lineCap='round';
  const ink='#433129',night='#1e2b3b',sun='#ffcf50',cream='#ffeaac',rock='#635039';
  if(k==='throne')hue='#e99822';
  const adjust=(p,l)=>{if(!/^#[0-9a-f]{6}$/i.test(hue))return hue;let x=parseInt(hue.slice(1),16);
   return 'rgb('+[16,8,0].map(i=>Math.round(((x>>i)&255)*(1-p)+l*p)).join(',')+')'};
  const light=adjust(.34,255),dark=adjust(.52,25);
  function grad(x,y,u,v,...colors){const g=c.createLinearGradient(x,y,u,v);colors.forEach((z,i)=>g.addColorStop(i/(colors.length-1),z));return g}
  function paint(f,s=ink,w=2){if(f){c.fillStyle=f;c.fill()}if(s){c.lineWidth=w;c.strokeStyle=s;c.stroke()}}
  function poly(p,f,s=ink,w=2){c.beginPath();c.moveTo(...p.slice(0,2));for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);c.closePath();paint(f,s,w)}
  function line(p,s,w=2){c.beginPath();c.moveTo(...p.slice(0,2));for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);paint(null,s,w)}
  function oval(x,y,a,b,f,s=null,w=2){c.beginPath();c.ellipse(x,y,a,b,0,0,Math.PI*2);paint(f,s,w)}
  function rect(x,y,b,h,f,s=ink,w=2){c.beginPath();c.rect(x,y,b,h);paint(f,s,w)}
  function place(x,y,z,fn){c.save();c.translate(x,y);c.scale(z,z);fn();c.restore()}
  function base(y=92){oval(66,y+5,56,16,'#271e2680');oval(62,y,54,16,'#896138',ink);oval(62,y-4,54,16,grad(64,y-17,64,y+6,'#edd18b','#bb9855'),rock)}
  function flag(x,y,z=1){place(x,y,z,()=>{
    line([0,28,0,0],ink,4);line([0,26,0,0],cream,1.8);
    poly([1,2,14,1,32,4,24,11,30,18,17,15,1,17],grad(0,0,5,14,light,hue,dark),night,2);
    line([2,3,14,2,28,5],cream,1.8);poly([7,9,12,4,17,9,12,14],sun,null);oval(0,0,2.6,2.6,sun,ink,1.3)
  })}
  function pine(x,y,z){place(x,y,z,()=>{
   oval(4,0,16,5,'#19362b65');line([0,0,0,-14],'#593923',5);
   for(let i=0;i<3;i++)place(0,-6-10*i,1-.165*i,()=>{
    poly([-16,-2,-3,-26,3,-27,16,-3,0,3],grad(-10,-10,7,-4,i===2?'#b1d46c':'#769f38','#337044','#164a39'),'#1d4c31',1.8);
    poly([-15,-3,-1,-23,-5,-7,-9,-9],i===2?'#d4dd7a':'#adbd54',null)
   })
  })}
  function peak(x,y,z){place(x,y,z,()=>{
   poly([-33,3,-53,-5,-39,-34,-33,-36,-20,-58,-13,-59,-4,-80,4,-84,21,-54,25,-53,33,-28,45,-21,53,-3,18,2],grad(-15,-65,4,1,'#b3b4b4','#787578','#52555f','#6d6756'),'#474848',2.1);
   poly([-52,-6,-39,-33,-34,-35,-19,-57,-14,-58,-3,-79,2,-82,-11,-24,-17,-28,-29,-10,-39,-14], '#c2bba8',null);
   poly([3,-77,11,-28,6,-32,5,-11,28,-1,52,-3,43,-20,31,-27,25,-51,19,-52],'#444e62',null);
   poly([-34,-35,-20,-58,-14,-58,-3,-80,3,-85,21,-54,25,-52,32,-31,16,-44,14,-38,1,-54,-11,-36,-9,-51,-20,-42,-20,-48], '#fff8e0',null);
   poly([2,-82,20,-54,24,-52,30,-34,16,-44,14,-38,2,-53], '#bdd6ec',null);
   poly([-45,-17,-34,-33,-22,-31,-24,-23,-34,-28], '#fff4d5',null);
  })}
  function stone(x,y,w,h){rect(x,y,w,h,grad(x,y,x+w,y,'#fdefc4','#dbc39c','#c5a589','#726258'),rock,2.4)}
  function arch(x,y,z=1,door=false){place(x,y,z,()=>{
   c.beginPath();c.moveTo(-7,0);c.lineTo(-7,-11);c.arc(0,-11,7,Math.PI,2*Math.PI);c.lineTo(7,0);c.closePath();paint(door?'#512d21':night,cream,2.3);
   if(door){line([-5,-10,5,-10,-5,-4,5,-4],'#281521',1);line([0,-15,0,-1],'#d78839',2)}
  })}
  function roof(x,y,z=1){place(x,y,z,()=>{
   poly([-22,0,-14,-8,0,-39,14,-8,22,0,0,5],grad(-15,-8,15,-3,light,hue,dark),night,2.7);
   poly([-20,0,-12,-9,0,-35,-5,-4],light,null);
   line([-19,0,0,4,19,0],sun,2.4);line([-12,-10,0,-8,12,-10],dark,1.8);oval(0,-38,2.6,3,sun,ink,1)
  })}
  function turret(x,y,z=1,flat=false){place(x,y,z,()=>{
   stone(-12,-34,24,34);rect(-14,-38,28,8,'#d6ab71');arch(0,-11,.7);
   line([-10,-4,10,-4],'#8f7455',2);
   if(flat){for(let i=-12;i<=12;i+=8)rect(i-3,-44,6,9,'#f1d29c',rock,1.6)}
   else roof(0,-37,.79)
  })}
  function hall(x,y,z=1){place(x,y,z,()=>{
   stone(-27,-23,54,23);poly([-26,-23,-15,-43,15,-43,26,-23],hue);
   poly([-33,-21,-21,-43,16,-43,31,-21],grad(-11,-40,0,-18,light,hue,dark),night);
   poly([-11,-21,7,-42,28,-21],cream);
   line([-15,-21,7,-44,31,-21],dark,4);arch(9,0,1,true);arch(-14,-5,.55)
  })}
  // Silhouettes share heraldry and masonry, while the skyline reflects the local architecture.
  function landmark(n,big){
   const marble=grad(20,0,108,0,'#fffef0','#e5d7ba','#b3a79a');
   const gold=grad(32,20,90,75,'#ffffce','#ffca33','#bf6116');
   const dome=(x,y,r,f,onion=false)=>{
    c.beginPath();c.moveTo(x-r,y);
    if(onion){
     c.bezierCurveTo(x-1.6*r,y-r,x-.3*r,y-r,x,y-1.85*r);
     c.bezierCurveTo(x+.3*r,y-r,x+1.6*r,y-r,x+r,y);
    }else c.arc(x,y,r,Math.PI,Math.PI*2);
    c.closePath();paint(f,ink,2.2);
    oval(x-r*.47,y-r*.46,r*.18,r*.28,'#ffffdeb0');
    oval(x,y-r*(onion?1.85:1),2.7,3.7,sun,ink,1.3);
    rect(x-r-2,y,2*r+4,4,cream,rock,1.6)
   };
   const cols=(a,b,y,h,count)=>{
    rect(a-3,y,b-a+6,h,'#454354');
    const step=(b-a)/(count-1);
    for(let i=0;i<count;i++){let x=a+step*i;rect(x-3.6,y,7.2,h,marble,'#746253',1.1);rect(x-5,y,10,4,cream,rock,1)}
    rect(a-7,y+h,b-a+14,6,marble)
   };
   const palace=(x,y,t,f,onion)=>{
    stone(x-t,y,t*2,33);arch(x,y+23,.86);dome(x,y,t,f,onion)
   };
   if(n===0){
    stone(18,55,92,35);rect(12,51,104,8,marble);cols(20,108,59,31,9);
    cols(44,84,36,25,5);dome(64,36,21,marble);
    rect(59,9,10,8,cream);poly([24,62,64,41,104,62],marble);poly([43,58,64,48,85,58],hue);
    cols(37,91,63,30,5)
   }else if(n===1){
    rect(46,16,15,59,marble);rect(67,11,15,64,marble);
    for(let j=20;j<58;j+=6)for(let x of [48,69])line([x,j,x+10,j],hue,2.7);
    poly([8,54,51,54,47,63,40,69,23,69,13,63],marble);
    dome(96,67,19,marble);rect(11,69,106,10,marble);cols(20,108,79,13,8)
   }else if(n===2){
    turret(31,78,.95);turret(96,78,.95);hall(64,81,1.04);
    stone(47,39,34,39);arch(64,60,.66);roof(64,41,.9);
    for(const x of [22,106])turret(x,97,.88)
   }else if(n===3){
    for(let x of [22,106])palace(x,55,13,'#128d80',true);
    palace(64,39,17,gold,true);
    for(let x of [39,89])palace(x,62,14,gold,true);
    palace(64,73,15,'#138878',true)
   }else if(n===4){
    oval(63,39,52,25,marble,ink);oval(63,39,41,17,'#814737',ink);
    for(let row=0;row<3;row++){
     let v=40+row*18;
     c.beginPath();c.moveTo(11,v);c.bezierCurveTo(11,v+28,116,v+28,116,v);c.lineTo(116,v+18);c.bezierCurveTo(116,v+49,11,v+49,11,v+18);c.closePath();paint(marble);
     for(let i=-4;i<=4;i++)arch(63+i*11,v+37-i*i*.53,.74)
    }
   }else if(n===5){
    for(const [x,y,z] of [[28,74,.54],[90,67,.66],[60,87,1]])place(x,y,z,()=>{
     poly([-50,0,0,-78,53,-4,2,12],gold);
     poly([0,-78,53,-4,2,12],'#a15d24');
     poly([-10,-62,0,-78,11,-63,0,-60],cream);
     for(let j=0;j<5;j++)line([-13-j*7,-55+j*12,0,-52+j*13,16+j*7,-54+j*12],'#75421966')
    });
    for(let x of [17,111])poly([x-5,94,x-4,62,x,52,x+4,62,x+5,94],cream)
   }else if(n===6){
    for(let x of [16,112]){stone(x-5,37,10,57);dome(x,38,7,gold,true)}
    for(let x of [36,92])palace(x,59,14,'#df8555',true);
    palace(64,50,22,marble,true);arch(64,86,1.55);rect(38,76,52,6,marble)
   }else if(n===7){
    for(let j=0;j<3;j++)place(64,31+j*23,.65+j*.23,()=>{
     rect(-34,0,68,24,'#ac3533');for(let x=-27;x<=27;x+=18)rect(x-4,5,8,12,cream);
     poly([-52,-10,-30,-9,-9,-21,9,-21,30,-9,52,-10,39,1,0,6,-39,1],grad(0,-22,0,3,'#ffdc65','#bb3b20','#8d251e'));
     line([-47,-6,-37,-1,0,3,37,-1,47,-6],sun,3)
    })
   }else{
    for(let j=0;j<4;j++)place(24+j*24,81+j*1.5,[.89,1,.83,.6][j],()=>{
     c.beginPath();c.moveTo(-14,0);c.quadraticCurveTo(-8,-41,-27,-67);c.quadraticCurveTo(14,-58,28,0);c.closePath();paint(marble);
     line([-23,-62,5,-36,20,-4],'#aba295',2.3)
    });rect(12,81,104,12,'#b67338')
   }
   flag(n===0||n===5?91:64,4,big?.85:.64)
  }
  if(k==='peak'){
   oval(67,87,58,15,'#18282b55');peak(88,83,.69);peak(49,91,.87);peak(80,99,.63);pine(18,100,.56);pine(101,102,.54)
  }else if(k==='tree'){
   pine(42,77,1.16);pine(85,70,.96);pine(98,89,1.15);pine(23,98,.92);pine(60,103,1.61);pine(81,107,.87);
  }else if(k==='castle'||k==='capital'||k==='throne'||k==='fort'){
   const big=k==='capital'||k==='throne',fort=k==='fort';
   base(99);stone(19,62,90,35);
   const local=!fort&&land>=0;
   if(local)landmark(land,big);
   else if(big){turret(34,79,.89);turret(92,74,.84)}
   if(fort){stone(32,44,64,47);flag(64,19,1);for(let i=0;i<6;i++)rect(32+i*11,37,7,11,cream)}
   else if(!local){hall(64,87,1.21);turret(63,76,big?1.03:.9);flag(63,4,big?1:.86)}
   stone(13,77,102,26);for(let i=0;i<10;i++)rect(14+10*i,71,7,11,cream,rock,1.5);
   line([15,87,111,87],'#95744e',2);
   if(!local||land===2){turret(22,101,big?1.02:.86,fort);turret(106,101,big?1.02:.86,fort)}
   stone(44,72,40,38);if(fort){rect(41,66,46,8,'#d7b577');for(let i=0;i<4;i++)rect(42+12*i,59,8,9,cream)}
   else if(big&&!local)roof(64,73,1.03);else{rect(42,66,44,9,hue);line([44,68,83,68],sun,2)}
   arch(64,110,1.55,true);
   for(let j of [33,95]){poly([j-6,77,j+6,77,j+6,94,j,100,j-6,94],hue,night,1.6);line([j-5,78,j+5,78],sun,2)}
   if(k==='throne'){
    poly([43,61,53,66,64,50,74,66,85,61,80,79,48,79],sun,ink,2);
    line([51,75,77,75],cream,3);oval(64,67,4,5,'#1ab5c8',ink,1.4)
   }
  }else if(k==='village'){
   base();pine(26,74,1.24);pine(95,63,1.1);hall(61,70,1.14);hall(38,92,.92);hall(87,92,.89);
  }else if(k==='beacon'){
   base(103);pine(94,98,1);pine(31,100,.78);
   poly([41,103,50,53,79,53,88,103],grad(40,58,78,62,'#fbe2ad','#c3936b','#796356'),ink,3);
   arch(64,104,1.1,true);rect(36,47,56,14,'#ad7c47');line([38,49,90,49],cream,3);
   poly([48,49,39,29,51,33,55,7,68,19,75,13,88,37,79,49],'#f4491c',ink);
   poly([51,47,48,35,56,39,61,21,71,35,77,31,73,47],sun,null);oval(62,42,6,6,cream)
  }else if(k==='grain'){
   base(94);for(let i=0;i<9;i++)line([15+i*9,96,51+i*7,73],i%2?'#eea226':'#ffdc69',6);
   poly([44,90,55,37,84,37,94,90],grad(44,36,90,36,cream,'#f7d89c','#937055'));
   poly([43,41,68,17,94,41],'#ad4f24');arch(73,90,1,true);
   place(63,51,1,()=>{c.rotate(.59);for(let i=0;i<4;i++){poly([0,-12,0,-46,12,-43,7,-13],cream);line([0,0,0,-47],ink,3);c.rotate(Math.PI/2)}oval(0,0,5,5,sun,ink)})
  }else if(k==='gold'){
   base();peak(59,88,.85);arch(60,93,2.2,true);
   for(let [x,y] of [[31,64],[51,37],[83,48],[95,65],[32,87],[86,93],[101,86]]){
    poly([x-11,y+4,x-6,y-8,x+5,y-11,x+12,y,x+7,y+7],grad(x-3,y-8,x+3,y+6,'#fff6a0','#ffca28','#bf6016'));
    line([x-8,y,x-3,y-7,x+4,y-8],cream,2.5)
   }
  }else if(k==='timber'){
   base();pine(89,81,1.35);pine(36,75,1.4);pine(60,66,1.24);
   for(let [x,y] of [[54,92],[34,83],[42,68]]){
    poly([x-3,y-11,x+52,y-19,x+56,y,x,y+11],grad(x,y-12,x,y+8,'#e19a45','#955027','#492619'));
    oval(x,y,11,11,'#ffcb78',ink,2.4);oval(x,y,6,6,'#e7a457',rock,1)
   }
  }else{
   base(96);flag(64,12,1);for(let i of [0,1,2])place([67,31,91][i],[86,98,96][i],i?.79:1.2,()=>{
    poly([-30,0,-4,-50,4,-50,30,0],grad(-18,0,20,0,'#ffecc0','#df793d','#8a2922'),ink,3);
    poly([-12,0,0,-29,10,0],night);line([-7,-54,8,-42],ink,3)
   });oval(59,101,13,5,'#5a3024');poly([53,100,50,88,57,91,62,78,68,93,64,101],'#ff8624');oval(59,95,3,6,sun)
  }
  return surf
 }
 return function mapIcon(ctx,kind,x,y,size,color='#2868b5',land=-1){
  if(!(size>0))return;
  const hue=neutral.has(kind)?'#a54229':color||'#2868b5';
  const key=kind+':'+hue+':'+land;let s=atlas.get(key);
  if(!s){s=icon(kind,hue,land);if(atlas.size>150)atlas.delete(atlas.keys().next().value);atlas.set(key,s)}
  ctx.drawImage(s,x-size/2,y-size/2,size,size)
 }
})();
function drawSquad(ctx,x,y,t,team,kind,facing,mode,size=1) {
  const c=ctx, red=team==='red', march=mode==='walk', combat=mode==='fight',
    ink='#24182a', gold='#ffbf3e', light='#fff5b7', white='#f3fcff', steel='#7996b0',
    base=red?'#c01b35':'#1158cc', shade=red?'#670e28':'#102864', high=red?'#ff6452':'#48b9ff',
    brown='#8d4320', oak='#d98a39', sin=Math.sin, cos=Math.cos;
  c.save();c.translate(x,y);c.scale(facing<0?-size:size,size);
  c.lineJoin='round';c.lineCap='round';
  function fill(color,line,w) {
    if(color){c.fillStyle=color;c.fill()}
    if(line){c.lineWidth=w;c.strokeStyle=line;c.stroke()}
  }
  function shape(color,line,w,...a){
    c.beginPath();c.moveTo(a[0],a[1]);for(let i=2;i<a.length;i+=2)c.lineTo(a[i],a[i+1]);
    if(color)c.closePath();fill(color,line,w)
  }
  function stroke(line,w,...a){shape(null,line,w,...a)}
  function oval(a,b,u,v,color,line,w=1.4){
    c.beginPath();c.ellipse(a,b,u,v,0,0,Math.PI*2);fill(color,line,w)
  }
  function banner() {
    const flap=sin(t*5)*2;
    stroke(ink,4,0,0,0,-69);stroke(oak,2,0,-4,0,-69);
    shape(gold,ink,1,-4,-67,0,-75,4,-67,0,-63);
    shape(light,null,0,-3,-67,0,-73,0,-65);
    shape(shade,ink,2,0,-63,-19,-66+flap,-39,-62-flap,-31,-48,-39,-32-flap,-19,-35+flap,0,-33);
    shape(base,gold,2,-1,-62,-19,-65+flap,-38,-61-flap,-30,-48,-37,-33-flap,-19,-36+flap,-1,-34);
    shape(high,null,0,-3,-60,-19,-63+flap,-34,-60-flap,-19,-58+flap,-3,-59);
    c.save();c.translate(-17,-50+flap);
    shape(gold,null,0,-14,-6,-5,-3,0,-9,5,-3,14,-6,11,0,5,2,0,11,-5,2,-11,0);
    shape(light,null,0,-4,0,0,-7,4,0,0,6);c.restore()
  }
  function horse(phase,action) {
    const step=march?sin(phase)*4:0;
    for (const side of [-1,1]) for(const a of [-1,1]){
      const hip=a*9+side*2,knee=hip+side*a*step,h=side===1?'#a85223':'#632e1d';
      const toe=march?Math.min(0,side*a*cos(phase)*4):0;
      stroke(ink,5,hip,-12,knee,-5,knee+a,0+toe);
      stroke(h,3,hip,-12,knee,-6,knee+a,-3+toe)
    }
    c.save();c.translate(0,march?Math.abs(step)*-.45:-action*2);
    shape(ink,null,0,-12,-17,-19,-17,-25,-10+step,-20,-6+step,-15,-12);
    oval(-1,-15,15,8,'#a45228',ink);
    shape('#c26932',ink,1.7,5,-13,9,-26,15,-32,16,-27,23,-20,21,-15,14,-16,10,-10);
    shape(ink,null,0,5,-21,11,-30,14,-30,10,-18);
    stroke(gold,1.6,11,-22,18,-17,21,-21);
    oval(16,-24,1.3,1.3,white);oval(20,-18,2,1.6,ink);
    shape(base,gold,1.5,-11,-18,5,-18,4,-9,-4,-6,-11,-10);
    c.restore()
  }
  function engine(phase,action){
    const rock=march?sin(phase):0;
    c.save();c.translate(0,rock-6);
    shape(brown,ink,2,-16,-7,16,-7,19,-2,-17,2);
    shape(oak,ink,2,-10,-5,-3,-21,2,-21,10,-5,5,-4,-1,-17,-6,-4);
    c.save();c.translate(0,-20);c.rotate((combat?1.3*action:0)+.18);
    stroke(ink,6,-19,0,11,0);stroke(oak,3,-19,0,11,0);
    oval(-18,-4,6,6,steel,ink);oval(-19,-6,3,1.5,white);
    shape(base,ink,1.5,-27,-3,-10,-3,-14,2,-23,2);
    oval(10,2,4.5,5,base,gold);c.restore();
    stroke(gold,1,-13,-6,14,-6);
    for(const dx of [-10,11]){
      c.save();c.translate(dx,0);c.rotate(march?t*9:0);
      oval(0,0,6.5,6.5,brown,ink,2);stroke(oak,2,-4,0,4,0);stroke(oak,2,0,-4,0,4);oval(0,0,2.5,2.5,gold);c.restore()
    }
    c.restore()
  }
  function actor(px,py,unit,i) {
    const phase=t*(unit===1?12:10)+i*1.25, gait=march?sin(phase):0;
    const action=combat?Math.pow((1+sin(8*t+i*1.7))/2,4):0;
    c.save();c.translate(px,py);
    if(unit===3){engine(phase,action);c.restore();return}
    if(unit===1){horse(phase,action);c.translate(-2,-9)}
    else for(const s of [-1,1]){
      const d=4*s+gait*3*s;
      stroke(ink,4,3*s,-9,d,-1-Math.max(0,gait*s*2),d+1,-1-Math.max(0,gait*s*2));
      stroke(steel,2,3*s,-9,d,-5)
    }
    c.translate(action*2,(march?-1.7*Math.abs(gait):.65*sin(t*2+i))-action*1.6);
    shape(shade,ink,1.5,-4,-21,-11,-9+gait,-4,-7,5,-9,4,-19);
    shape(base,ink,1.8,-6,-19,6,-20,7,-8,-6,-8);
    stroke(gold,2,-4,-12,5,-12);
    if(unit===2) {
      stroke(ink,3,-5,-14,-10,-24);stroke(white,1,-6,-17,-11,-25);
      const pull=6*(1-action);
      c.save();c.translate(10,-16);c.rotate(-.18);
      stroke(light,1,0,-12,-pull-3,0,0,12);
      stroke(ink,3,0,-12,4,-5,4,5,0,12);
      stroke(oak,1.6,0,-12,4,-5,4,5,0,12);
      stroke(ink,1.5,-pull-4,0,10+action*5,0);
      shape(white,ink,.6,9+action*5,-2,15+action*5,0,9+action*5,2);
      c.restore();stroke(gold,4,2,-14,10,-15)
    } else {
      c.save();c.translate(8,-15);c.rotate(.27+action*1.1+gait*.08);
      stroke(ink,3.4,0,12,0,-24);stroke(oak,1.7,0,11,0,-23);
      shape(white,ink,1,0,-31,-3,-24,0,-21,3,-24);
      stroke(gold,2,-1,-20,1,-20);c.restore();
      shape(base,ink,1.6,-9,-19,-3,-21,4,-18,3,-9,-3,-5,-9,-10);
      shape(base,gold,1.6,-8,-18,-3,-20,3,-17,2,-10,-3,-6,-8,-11);
      shape(white,null,0,-6,-16,-3,-13,1,-16,-3,-9)
    }
    oval(0,-25,7,7,unit===2?shade:steel,ink);
    if(unit!==2){
      shape(base,ink,1,-1,-30,-2,-35,-7,-36+gait,-12,-32+gait,-6,-33,-3,-29);
      stroke(high,2,-8,-34+gait,-5,-35+gait,-3,-34);
      stroke(white,2,-5,-28,-3,-30,0,-30)
    }else {stroke(high,2,-5,-28,-2,-31,1,-30)}
    shape(ink,null,0,-1,-25,7,-25,5,-20,0,-20);
    stroke(gold,2,-6,-24,3,-26,8,-25);
    stroke(white,1.5,2,-23,5,-23);
    c.restore()
  }
  const troops=[];
  if(kind===3) {
    for(let r=0;r<2;r++){troops.push([-37+r*6,r*26-12,0],[-2+r*6,r*26-12,3],[34+r*6,r*26-12,0])}
  }else if(kind===1) {
    for(let r=0;r<3;r++)for(let i=0;i<2;i++)troops.push([-28+47*i+r*8,r*20-20,1])
  }else {
    for(let r=0;r<3;r++)for(let i=0;i<3;i++)troops.push([-38+i*30+r*9,r*18-18-i*2,kind])
  }
  for(const [a,b,u] of troops)oval(a-2,b,u===1?19:u===3?22:11,u===0||u===2?4:6,'#1c100d78');
  troops.forEach(([a,b,u],i)=>actor(a,b,u,i));
  c.translate(-27,17);banner();c.restore()
}
// Земля · Coordinates are server map units. The camera never rounds its world position.
const borders=['#3975c7','#279857','#5849bd','#1772ae','#cd762c','#d4a226','#dc7344','#ce403c','#2b9887'];
const worldWidth=36000,worldHeight=18000;
const bounded=(x,a,b)=>Math.min(b,Math.max(a,x));
const project=([lon,lat])=>[18000+100*lon,9000-100*lat];
const terrain=['#92b483','#64b66a','#9fbb79','#b4c65f','#b5af70','#deb86d','#c9b563','#bdac68','#caae6b'];
const ring=[3,2,0,1,5,6,7,8];
const lands=['США','Бразилия','Франция','Украина','Рим','Египет','Индия','Китай','Австралия'];
function random35(n){return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296}}
let landscape;
function generate(earth){
 const r=random35(4817),size=512,s=document.createElement('canvas');
 s.width=s.height=size;const g=s.getContext('2d');
 const layer=document.createElement('canvas');
 g.fillStyle='#808080';g.fillRect(0,0,size,size);
 for(const [d,a]of [[9,.4],[22,.25],[71,.23],[256,.17],[512,.12]]){
  layer.width=layer.height=d;const l=layer.getContext('2d'),img=l.createImageData(d,d);
  for(let i=0;i<img.data.length;i+=4) {const t=24+r()*202;img.data[i]=img.data[i+1]=img.data[i+2]=t;img.data[i+3]=255}
  l.putImageData(img,0,0);g.globalAlpha=a;g.drawImage(layer,0,0,size,size)
 }
 // Mirrored edges avoid visible seams between texture tiles.
 layer.width=layer.height=size*2;
 const tex=layer.getContext('2d');for(const fx of [1,-1])for(const fy of [1,-1]){
  tex.setTransform(fx,0,0,fy,size*(1-fx),size*(1-fy));tex.drawImage(s,0,0)
 }
 const countries=[];
 for(const [land,rings]of earth){
  const path=new Path2D();
  let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;
  for(const points of rings){
   if(points.length<3)continue;
   path.moveTo(points[0][0],points[0][1]);
   for(const [x,y]of points){
    x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);
    path.lineTo(x,y)
   }
   path.closePath()
  }
  if(x0<x1)countries.push({land,path,x0,x1,y0,y1})
 }
 // Generalized relief and river courses for the illustrated atlas.
 const peaks=[],mountains=[
  [[-129,62],[-117,51],[-110,44],[-105,39],[-106,33],[-104,25]],
  [[-72,8],[-76,-6],[-72,-15],[-68,-23],[-70,-40],[-73,-49]],
  [[5.6,44.7],[8,46],[13,47],[15,47]],
  [[20,49.3],[24,48.5],[26,46],[24,45.8]],
  [[66,35],[76,36],[80,31],[87,28],[96,29],[105,32]],
  [[147,-37],[149,-35],[151,-31],[149,-25],[146,-20]],
  [[-83,34],[-80,38],[-78,40],[-76,42]],
  [[-5,31],[2,35],[8,35]],[[38,43],[47,42]],[[100,50],[110,52],[119,53]]
 ];
 for(let ridge of mountains)for(let i=1;i<ridge.length;i++){
  const [x,y]=project(ridge[i-1]),[a,b]=project(ridge[i]);
  const count=Math.ceil(Math.hypot(a-x,b-y)/46);
  for(let j=0;j<count;j++)peaks.push([x+(a-x)*j/count+30*r()-15,y+(b-y)*j/count+47*r()-23,36+66*r()])
 }
 const streams=[
  [[31.4,52.3],[30.49,51.4],[30.4,50.9],[30.55,50.44],[30.62,50.3],[31.5,49.9],[32.12,49.47],[33.47,49.05],[35.1,48.45],[35.15,47.86],[33.5,47],[32.3,46.55]],
  [[31,23],[32.9,24],[32.6,25.7],[31.7,27.2],[30.78,28.1],[31.2,29.75],[31.23,30.05],[31.14,30.4],[30.55,31.42]],
  [[4.2,47.9],[3.3,48.5],[2.36,48.86],[2.1,49],[1.06,49.44],[.2,49.47]],
  [[-79.5,39.4],[-78.2,39.6],[-77.5,39.1],[-77.06,38.88],[-77.02,38.52],[-76.4,38]],
  [[-73,-4],[-68,-3],[-62,-4],[-59,-3],[-55,-2],[-50,-1]],
  [[77.9,30.8],[77.3,29.2],[77.26,28.64],[77.37,28.4],[78.1,27.2],[81.84,25.45],[85.2,25.6],[88.5,24],[90.45,23.5],[90.7,22]],
  [[103,29],[106.5,29.6],[111,30.7],[113,29.5],[114.3,30.6],[116,30],[118.9,32.1],[121.3,31.8]],
  [[12.4,43],[12.63,42.35],[12.46,41.92],[12.48,41.89],[12.27,41.8]],
  [[148,-36.6],[146,-36],[144.8,-36],[142.3,-34.2],[140,-34.1],[139.2,-35.5]]
 ].map(path=>path.map(project));
 return {earth,countries,peaks,streams,texture:layer}
}
window.Map35=function(canvas,onPick=()=>{},onMove=()=>{}){
 const ctx=canvas.getContext('2d',{alpha:false}),buffer=document.createElement('canvas'),back=buffer.getContext('2d',{alpha:false});
 let earth=window.Earth35||[];
 let {countries,peaks,streams,texture}=landscape?.earth===earth?landscape:(landscape=generate(earth));
 const pattern=back.createPattern(texture,'repeat');
 let w=1,h=1,dpr=1,ox=18000,oy=9000,span=19500,z=1,layer='all',data={},now0=0,time0=0;
 let dirty=true,frameId=0,timer=0,dead=false,flight=null,pan=null,lastMove=-1000,moveDue=0,cameraChanged=true;
 let hits=[],marchHits=[],selected='',objects=[],marches=[],self,account;
 const touches=new Map(),listeners=[];
 const xy=(x,y)=>[(x-ox)*z+w/2,(y-oy)*z+h/2],world=(x,y)=>[(x-w/2)/z+ox,(y-h/2)/z+oy];
 const inside=(x,y,p=60)=>Math.abs((x-ox)*z)<w/2+p&&Math.abs((y-oy)*z)<h/2+p;
 function drawSoon(){if(dead||frameId)return;clearTimeout(timer);frameId=requestAnimationFrame(draw)}
 function invalidate(){dirty=true;drawSoon()}
 const maxSpan=()=>Math.min(38000,Math.max(19100,38000*Math.min(1,h/w)));
 function adjust(){
  span=bounded(span,20,maxSpan());z=Math.min(w,h)/span;
  const rim=(length,windowSize)=>Math.min(length*.5,Math.max(0,(windowSize*.5-50)/z));
  const rx=rim(worldWidth,w),ry=rim(worldHeight,h);
  ox=bounded(ox,rx,worldWidth-rx);oy=bounded(oy,ry,worldHeight-ry);
  cameraChanged=true;invalidate()
 }
 function resize(){
  if(dead)return;
  const box=canvas.getBoundingClientRect();
  dpr=Math.min(2,window.devicePixelRatio||1);w=Math.max(1,box.width);h=Math.max(1,box.height);
  buffer.width=canvas.width=Math.round(w*dpr);buffer.height=canvas.height=Math.round(h*dpr);
  ctx.setTransform(dpr,0,0,dpr,0,0);back.setTransform(dpr,0,0,dpr,0,0);adjust()
 }
 function focus(x,y,size=100){
  if(!Number.isFinite(+x+ +y+ +size)||dead)return;
  flight={x:+x,y:+y,span:bounded(+size,20,maxSpan()),a:ox,b:oy,c:span,t:performance.now(),duration:440};drawSoon()
 }
 function magnify(f,u,v,a=u,b=v){
  const [px,py]=world(a,b);
  flight=null;span=bounded(span/f,20,maxSpan());z=Math.min(w,h)/span;
  ox=px-(u-w/2)/z;oy=py-(v-h/2)/z;adjust()
 }
 function add(target,ev,fn,opt){target.addEventListener(ev,fn,opt);listeners.push(()=>target.removeEventListener(ev,fn,opt))}
 const prevTouch=canvas.style.touchAction;canvas.style.touchAction='none';
 const finger=e=>{const b=canvas.getBoundingClientRect();return {x:e.clientX-b.left,y:e.clientY-b.top}};
 function pinch(){
  const [p,q]=touches.values();
  return {x:(p.x+q.x)/2,y:(p.y+q.y)/2,d:Math.max(1,Math.hypot(p.x-q.x,p.y-q.y))}
 }
 add(canvas,'pointerdown',e=>{
  if(e.button!==0)return;
  flight=null;const p=finger(e);touches.set(e.pointerId,p);
  try{canvas.setPointerCapture(e.pointerId)}catch{}
  pan=touches.size===1?{...p,a:ox,b:oy,moved:false}:null;
 });
 add(canvas,'pointermove',e=>{
  if(!touches.has(e.pointerId))return;
  const first=touches.size===2?pinch():null,p=finger(e);touches.set(e.pointerId,p);
  if(first){const next=pinch();magnify(next.d/first.d,next.x,next.y,first.x,first.y);return}
  if(!pan)return;
  const dx=p.x-pan.x,dy=p.y-pan.y;
  if(pan.moved||Math.hypot(dx,dy)>5){pan.moved=true;ox=pan.a-dx/z;oy=pan.b-dy/z;adjust()}
 });
 add(canvas,'pointerup',e=>{
  if(!touches.delete(e.pointerId))return;
  if(touches.size===1){pan={...touches.values().next().value,a:ox,b:oy,moved:true};return}
  if(!pan||pan.moved){pan=null;return}
  const {x,y}=finger(e);pan=null;
  const hit=[...hits,...marchHits].reverse().find(t=>t.w?Math.abs(x-t.x)<t.w&&Math.abs(y-t.y)<13:Math.hypot(t.x-x,t.y-y)<t.r);
  const [a,b]=world(x,y);if(!hit&&(a<0||b<0||a>=worldWidth||b>=worldHeight))return;
  selected=hit?key(hit.obj):'';invalidate();
  onPick(hit?.obj||{type:'point',x:Math.round(Math.min(worldWidth-1,a)),y:Math.round(Math.min(worldHeight-1,b))})
 });
 for(const e of ['pointercancel','lostpointercapture'])add(canvas,e,ev=>{if(touches.delete(ev.pointerId))pan=null});
 add(canvas,'wheel',e=>{
  e.preventDefault();
  if(touches.size)return;
  const p=finger(e),f=Math.exp(bounded(e.deltaY*(e.deltaMode===1?.03:.0028),-.65,.65));
  const end=bounded((flight?.anchor?flight.span:span)*f,20,maxSpan());
  const a=world(p.x,p.y),k=end/Math.min(w,h);
  flight={x:a[0]-(p.x-w/2)*k,y:a[1]-(p.y-h/2)*k,span:end,a:ox,b:oy,c:span,t:performance.now(),duration:140,anchor:true};
  drawSoon()
 },{passive:false});
 const ro=typeof ResizeObserver==='function'?new ResizeObserver(resize):null;
 ro?.observe(canvas);add(window,'resize',resize);add(document,'visibilitychange',drawSoon);
 function line(c,points,col,width,dash=[]){
  c.beginPath();for(const [x,y]of points)c.lineTo(...xy(x,y));c.strokeStyle=col;c.lineWidth=width;c.setLineDash(dash);c.stroke();c.setLineDash([])
 }
 function spot(c,x,y,size,color){c.fillStyle=color;c.beginPath();c.arc(x,y,size,0,Math.PI*2);c.fill()}
 function tag(c,x,y,text,col,font=12){
  c.font='bold '+font+'px system-ui';c.textAlign='center';const width=c.measureText(text).width+14;
  c.lineWidth=1.5;c.strokeStyle=col;c.fillStyle='#041b32eb';c.beginPath();
  if(c.roundRect)c.roundRect(x-width/2,y-10,width,20,8);else c.rect(x-width/2,y-10,width,20);c.fill();c.stroke();
  c.fillStyle='#fff5d8';c.fillText(text,x,y+4);return width/2
 }
 const resources=new Set(['grain','timber','wood','gold']);
 const key=o=>(o.pid!=null?'m':o.nick!=null?'p':'s')+o.id;
 const friendly=o=>o.id===account&&o.nick!=null||o.pid===account||!!self?.team&&self.team===(o.team||o.owner);
 const ownerColor=n=>self?.team&&n===self.team?'#1f91e5':borders[(Math.abs(+n)*7+2)%9];
 function allowed(i){
  const s=Number(data.season)||1;
  if(!self||s>=4||self.land===i)return true;
  const n=2**(s-1);return i!==4&&Math.floor(ring.indexOf(i)/n)===Math.floor(ring.indexOf(self.land)/n)
 }
 function underlay(){
  let c=back;
  if(!earth.length&&window.Earth35?.length){
   earth=window.Earth35;landscape=generate(earth);countries=landscape.countries
  }
  const [left,top]=xy(0,0),dx=worldWidth*z,dy=worldHeight*z;
  // Borders remain visible at every scale; decorations never produce a hit target.
  const ocean=c.createRadialGradient(w*.44,h*.44,0,w*.5,h*.5,Math.max(w,h)*.7);
  ocean.addColorStop(0,'#235b78');ocean.addColorStop(1,'#061d33');c.fillStyle=ocean;c.fillRect(0,0,w,h);
  c.save();c.beginPath();c.rect(left,top,dx,dy);c.clip();
  const sea=c.createLinearGradient(0,0,w*.28,h);
  sea.addColorStop(0,'#237a98');sea.addColorStop(.55,'#15567e');sea.addColorStop(1,'#0b3e62');
  c.fillStyle=sea;c.fillRect(0,0,w,h);
  const [xa,ya]=world(-40,-40),[xb,yb]=world(w+40,h+40);
  const step=span>8000?3000:span>2000?1000:span>500?200:span>200?100:span>95?25:10;
  c.beginPath();
  for(let x=Math.ceil(xa/step)*step;x<xb;x+=step){let u=xy(x,0)[0];c.moveTo(u,0);c.lineTo(u,h)}
  for(let y=Math.ceil(ya/step)*step;y<yb;y+=step){let v=xy(0,y)[1];c.moveTo(0,v);c.lineTo(w,v)}
  c.strokeStyle='#b6ffff20';c.lineWidth=1;c.stroke();
  const waveGrid=step*(span>13000?.73:.95);
  c.beginPath();
  for(let i=Math.floor(xa/waveGrid);i<=xb/waveGrid;i++)for(let j=Math.floor(ya/waveGrid);j<=yb/waveGrid;j++){
   const r=random35(i*6521397+j*123791);r();
   if(r()<.46)continue;
   const [u,v]=xy((r()+i)*waveGrid,(r()+j)*waveGrid);
   for(let m=0;m<2;m++){
    const a=u+m*4,b=v+m*4;
    c.moveTo(a,b);c.bezierCurveTo(a+4,b+3,a+5,b-3,a+9,b);c.bezierCurveTo(a+12,b+3,a+14,b-3,a+17,b)
   }
  }
  c.lineWidth=1.15;c.strokeStyle='#aeedff40';c.stroke();
  const visible=countries.filter(e=>e.x0<xb&&e.x1>xa&&e.y0<yb&&e.y1>ya&&(e.x1-e.x0+e.y1-e.y0)*z>1.4);
  const mask=new Path2D();
  c.save();c.translate(left,top);c.scale(z,z);c.lineJoin='round';
  for(let {path}of visible)mask.addPath(path);
  c.strokeStyle='#359baf82';c.lineWidth=10/z;c.stroke(mask);
  c.strokeStyle='#78d3cebd';c.lineWidth=5/z;c.stroke(mask);
  const neutral=c.createLinearGradient(0,0,0,18000);
  for(const [pos,color]of [[0,'#d9e8ed'],[.09,'#c5d7d4'],[.22,'#8b9a71'],[.37,'#c7ae78'],[.48,'#88a464'],[.6,'#b8a46a'],[.8,'#839f75'],[.85,'#cadae0'],[1,'#dfebe5']])neutral.addColorStop(pos,color);
  for(let {land,path}of visible){
   c.fillStyle=terrain[land]||neutral;c.fill(path,'evenodd');
   if(land>=0){
    c.fillStyle=borders[land]+(span>2300?'a5':span>560?'42':'0f');c.fill(path,'evenodd');
    if(!allowed(land)){c.fillStyle='#1d33443b';c.fill(path,'evenodd')}
   }
  }
  c.strokeStyle='#42332873';c.lineWidth=1.8/z;c.stroke(mask);
  c.strokeStyle='#fff4b3bc';c.lineWidth=.85/z;c.stroke(mask);
  for(let {land,path}of visible)if(land>=0){
   c.lineWidth=2.3/z;c.strokeStyle='#382e31';c.stroke(path);
   c.lineWidth=1.4/z;c.strokeStyle=allowed(land)?'#ffdf8a':'#dfc891';c.stroke(path)
  }
  c.clip(mask,'evenodd');c.setTransform(dpr,0,0,dpr,0,0);
  c.save();c.globalCompositeOperation='overlay';
  for(const [tile,a]of [[3000,.37],[260,.55],[30,.25]]){
   if(tile*z<35||tile*z>10000)continue;
   c.globalAlpha=a;
   pattern.setTransform(new DOMMatrix().translate(left,top).scale(tile*z/1024));
   c.fillStyle=pattern;c.fillRect(0,0,w,h)
  }
  c.restore();
  const roads=[],bridges=[];
  if(span<3200){
   const main=objects.filter(o=>o.type==='capital'||o.type==='throne');
   for(let {x,y,land}of main){
    const next=objects.filter(o=>o.land===land&&o.type==='fort'&&Math.hypot(o.x-x,o.y-y)<1800);
    for(let p of next){
     const a=p.x,b=p.y;
     roads.push([[x,y],[x*.8+a*.2+(y-b)*.042,y*.8+b*.2+(a-x)*.035],[(x+a)/2+(b-y)*.027,(y+b)/2+(x-a)*.032],[a,b]])
    }
    if(span<650&&inside(x,y,z*215)){
     const hub=objects.filter(o=>o.land===land&&o.type==='beacon'&&Math.hypot(o.x-x,o.y-y)<210);
     for(let p of hub)roads.push([[x,y],[(x+p.x)/2+5,(y+p.y)/2-7],[p.x,p.y]])
    }
   }
   if(span<1000)for(const road of roads)for(let i=1;i<road.length;i++){
    const [x,y]=road[i-1],[a,b]=road[i],mx=a-x,my=b-y;
    for(const river of streams)for(let j=1;j<river.length;j++){
     const [u,v]=river[j-1],[q,t]=river[j],rx=q-u,ry=t-v;
     const den=mx*ry-my*rx;if(!den)continue;
     const f=((u-x)*ry-(v-y)*rx)/den,p=((u-x)*my-(v-y)*mx)/den;
     if(f>=0&&f<1&&p>=0&&p<1)bridges.push([x+f*mx,y+f*my,Math.atan2(my,mx)])
    }
   }
  }
  // Local field texture, generated from the same seed at every zoom.
  if(span<620){
   const [x0,y0]=world(0,0),[x1,y1]=world(w,h);
   const grid=span<150?20:span<300?37:65;
   for(let ix=Math.floor(x0/grid);ix<=x1/grid;ix++)for(let iy=Math.floor(y0/grid);iy<=y1/grid;iy++){
    const r=random35((ix*18731383^iy*12038129)>>>0);r();
    const x=(ix+r())*grid,y=(iy+r())*grid;
    const [a,b]=xy(x,y),f=bounded(z,1,12);
    if(r()<.055){
     c.save();c.translate(a,b);c.rotate(r()*.84-.42);
     c.fillStyle='#74522b92';c.fillRect(-3*f,-2*f,6*f,4*f);
     for(let j=0;j<6;j++){c.fillStyle=j%2?'#e6be53':'#ffe07b';c.fillRect((j-2.9)*f,-1.9*f,.77*f,3.8*f)}
     c.restore()
    }else{
     const n=2+Math.floor(r()*4);
     for(let j=0;j<n;j++){
      const u=a+f*(r()-.5)*7,v=b+f*(r()-.5)*5;
      mapIcon(c,'tree',u,v,Math.max(7,3.8*f+r()*3.6*f))
     }
    }
    for(let j=0;j<4;j++){
     const u=a+(r()-.5)*grid*z,v=b+(r()-.5)*grid*z;
     spot(c,u,v,.45+r()*.15*f,j===2?'#ffffcfb0':'#30542466')
    }
   }
  }
  if(span>290&&span<5000){
   const grid=span<1100?68:span<2600?162:303;
   c.save();c.globalAlpha=bounded((span-290)/320,0,.85)*bounded((5000-span)/1800,0,1);
   for(let i=Math.floor(xa/grid);i<=xb/grid;i++)for(let j=Math.floor(ya/grid);j<=yb/grid;j++){
    const r=random35(i*9823519+j*954871);r();
    const a=(i+r())*grid,b=(j+r())*grid;
    if((b>5840&&b<7460&&a>16500&&a<24000)||r()<.52)continue;
    const size=bounded(grid*z*.6,7,26);
    for(let n=0;n<3;n++)mapIcon(c,'tree',...xy(a+grid*.22*(r()-.5),b+grid*.23*(r()-.5)),size*(.45+.42*r()))
   }
   c.restore()
  }
  if(span<10500)for(const [x,y,size]of peaks)if(inside(x,y,80))mapIcon(c,'peak',...xy(x,y),bounded(size*z,8,91));
  for(const p of roads){
   if(!p.some(([x,y])=>inside(x,y,1700*z)))continue;
   line(c,p,'#80512682',bounded(z*2.25,1.4,30));line(c,p,'#fed18ad1',bounded(z*1.8,1,27));
   if(span<150)line(c,p,'#aa7c43b5',1.1,[4,5])
  }
  if(span<4200)for(const p of streams)if(p.some(([x,y])=>inside(x,y,90+1000*z))){
   line(c,p,'#ddca8c',bounded(z*5.9,2,104));line(c,p,'#215767',bounded(z*5.2,1.7,98));line(c,p,'#38a3cf',bounded(z*4.4,1,90));
   if(span<520)line(c,p,'#9ae5e8',1.3,[8,13])
  }
  for(const [x,y,r]of bridges)if(inside(x,y,100)&&span<1300){
   const size=bounded(z,1.1,20);c.save();c.translate(...xy(x,y));c.rotate(r);c.scale(size,size);
   c.fillStyle='#613d20';c.fillRect(-3.8,-1.4,7.6,2.8);
   for(let i=0;i<12;i++){c.fillStyle=i%2?'#c7a064':'#eebd7b';c.fillRect(-3.7+i*.62,-1.09,.55,2.18)}
   c.restore()
  }
  // Territory tint is derived solely from occupied server objectives.
  for(let o of objects)if(o.owner>0&&['capital','fort','throne','beacon'].includes(o.type)){
   const size=o.type==='fort'?190:o.type==='beacon'?51:175;
   if(!inside(o.x,o.y,size*z))continue;
   const [x,y]=xy(o.x,o.y);
   c.beginPath();for(let j=0;j<8;j++){
    const a=j*Math.PI/4;c.lineTo(x+Math.cos(a)*size*z,y+Math.sin(a)*size*z)
   }
   c.closePath();c.fillStyle=ownerColor(o.owner)+(layer==='clan'?'63':'27');c.fill();c.lineWidth=layer==='clan'?2.5:1.7;c.strokeStyle=ownerColor(o.owner);c.stroke()
  }
  c.restore();c.restore();
  c.strokeStyle='#709ea6';c.lineWidth=1;c.strokeRect(left,top,dx,dy);
  const labels=[],occupied=[],capitals=new Map(objects.filter(o=>o.type==='capital').map(o=>[o.land,o]));hits=[];
  const sorted=[];
  for(const o of objects){
   const {x,y}=o;if(!inside(x,y,115))continue;
   const worldView=span>3900,player=o.nick!=null,mine=player&&o.id===account;
   const type=player?'castle':o.type==='wood'?'timber':o.type;
   const royal=type==='capital'||type==='throne',resource=resources.has(type);
   const active=key(o)===selected;
   let [u,v]=xy(x,y);
   if(!active&&!mine){
    if(layer==='res'&&!resource&&!royal)continue;
    if((layer==='war'||layer==='clan')&&resource)continue;
    if(layer==='clan'&&type==='camp')continue;
    if(worldView&&!royal)continue;
    if(span>650&&!royal&&type!=='fort'&&!player&&!(layer==='res'&&resource))continue;
    if(span>305&&(type==='camp'||resource)&&layer!=='res'&&layer!=='war')continue;
   }
   const hue=player?(mine?'#1851cf':friendly(o)?'#1fabb6':'#da392e'):o.owner?ownerColor(o.owner):borders[o.land??4];
   const capital=capitals.get(o.land);
   if(player&&span>540&&capital&&Math.hypot(capital.x-x,capital.y-y)*z<42&&!active)continue;
   if(!active&&!mine&&(player&&span>260||resource&&span>295||type==='camp'&&span>330)){
    spot(c,u,v,5,'#162b37');spot(c,u,v,3.8,player?hue:type==='camp'?'#ff6451':'#ffdd60');
    hits.push({obj:o,x:u,y:v,r:7});continue
   }
   if(mine&&worldView){spot(c,u,v,5,'#fff9bd');spot(c,u,v,3,'#0849d3');continue}
   let size=royal?bounded(510*z,Math.min(w,h)*.13,Math.min(140,Math.max(31,Math.min(w,h)*.145+z*15))):
    type==='fort'?bounded(82*z,30,105):player?bounded(14*z,29,114):bounded(9.6*z,21,76);
   if(royal&&span<=1800){
    const close=self&&self.land===o.land?Math.hypot(o.x-self.x,o.y-self.y)*z:Infinity;
    size=Math.min(size,Math.max(37,close*1.03))
   }
   if(royal&&span>1800){
    const gap=bounded(1-1650*z/80,0,1);
    size=bounded(1550*z,23,48);
    if(gap>0){
     const displacement=[[0,0],[0,0],[-33,-20],[28,-30],[-20,23],[23,29],[14,0],[9,-9],[0,0]][o.land];
     if(displacement){
      spot(c,u,v,2.9,'#fff3af');
      c.beginPath();c.moveTo(u,v);u+=displacement[0]*gap;v+=displacement[1]*gap;
      c.lineTo(u,v);c.lineWidth=1.6;c.strokeStyle='#ffedb4';c.stroke()
     }
    }
   }
   if(mine)size=Math.max(36,size*1.12);
   const rank=(active?22:mine?19:royal?10:player?8:type==='fort'?6:type==='beacon'?3:resource?1:2);
   sorted.push({o,u,v,hue,size,type,mine,player,active,royal,rank})
  }
  for(const m of sorted.sort((a,b)=>a.rank-b.rank||a.v-b.v)){
   const {o,u,v,hue,size,type,mine,player,active,royal,rank}=m;
   if(active||mine||o.owner){
    c.beginPath();c.ellipse(u,v+.28*size,size*.57,size*.22,0,0,2*Math.PI);
    c.lineWidth=active?4:2.5;c.strokeStyle=active||mine?'#fff49b':hue;c.stroke()
   }
   const dormant=+o.until_ms>time0;
   if(dormant)c.globalAlpha=.49;
   mapIcon(c,type==='fort'?'castle':type,u,v,size,hue,player||royal||type==='fort'?Number(o.land??4):-1);
   c.globalAlpha=1;
   if(dormant){spot(c,u+size*.32,v-size*.28,6,'#152538');c.strokeStyle='#ffe79d';c.lineWidth=1.4;c.beginPath();c.moveTo(u+size*.32,v-size*.28-4);c.lineTo(u+size*.32,v-size*.28);c.lineTo(u+size*.32+3,v-size*.28);c.stroke()}
   hits.push({obj:o,x:u,y:v,r:Math.max(14,size*.48)});
   if(o.hp>=0&&o.maxhp>0&&o.hp<o.maxhp&&!player&&span<325){
    c.fillStyle='#37192c';c.fillRect(u-size*.45,v-size*.56,size*.9,6);
    c.fillStyle='#ed5652';c.fillRect(u-size*.45+1,v-size*.56+1,(size*.9-2)*o.hp/o.maxhp,4)
   }
   if(active||royal||player||span<146||type==='fort'&&span<2500||layer==='res'&&span<300){
    let text=mine&&span>270?'Мой город':player?(o.nick||'Город').slice(0,18)+(o.level?' · '+o.level:''):royal&&span>3400?(type==='throne'?'Рим':lands[o.land]||o.name):o.name;
    if(text)labels.push({o,x:u,y:v+size*.47+6,alt:v-size*.51-7,text,rank,col:active||mine?'#ffe29e':hue})
   }
  }
  for(let {x,y,alt,text,col,o}of labels.sort((a,b)=>b.rank-a.rank)){
   if(x<0||x>w)continue;
   const font=span>4800?10:12;
   c.font='bold '+font+'px system-ui';const sw=c.measureText(text).width/2+8;
   x=bounded(x,sw+2,w-sw-2);
   const blocked=t=>t<9||t>h-8||occupied.some(p=>Math.abs(p.x-x)<p.w+sw&&Math.abs(p.y-t)<22)
    ||sorted.some(p=>p.o!==o&&Math.abs(p.u-x)<sw+p.size*.33&&Math.abs(p.v-t)<p.size*.33+7);
   if(blocked(y)){
    if(!blocked(alt))y=alt;
    else if(key(o)!==selected&&!(o.nick!=null&&o.id===account)&&o.type!=='capital'&&o.type!=='throne')continue
   }
   if(y<6||y>h-5)continue;
   tag(c,x,y,text,col,font);const entry={obj:o,x,y,w:sw};hits.push(entry);occupied.push(entry)
  }
 }
 function renderMarch(ms){
  marchHits=[];
  if(layer==='res')return false;
  const t=time0+ms-now0,screenArmies=[];
  for(const o of marches){
   const moving=o.mode==='walk'||o.mode==='back',waiting=o.mode==='rally',fighting=o.mode==='fight';
   const f=moving?bounded((t-o.started)/Math.max(1,o.eta-o.started),0,1):waiting?0:1;
   const dx=o.tx-o.x,dy=o.ty-o.y,dist=Math.hypot(dx,dy);
   const transit=dist>500||o.land!==undefined&&o.target_land!==undefined&&o.land!==o.target_land;
   if(span>1300&&!transit)continue;
   const bow=transit?Math.min(1900,.16*dist):0;
   const a=+o.x+dx*f,b=+o.y+dy*f-4*bow*f*(1-f);
   const own=o.pid===account,active=key(o)===selected;
   const color=own?'#0f67eb':friendly(o)?'#05898d':'#d73b43';
   if(moving&&f<1&&transit){
    const [x,y]=xy(a,b),[p,q]=xy(o.tx,o.ty);
    const [u,v]=xy(o.x,o.y);
    if(Math.max(p,u)<-70||Math.min(p,u)>w+70||Math.max(v,q)<-70||Math.min(v,q)-bow*z>h+70)continue;
    ctx.save();ctx.lineCap='round';ctx.beginPath();ctx.moveTo(u,v);
    ctx.quadraticCurveTo((u+p)/2,(v+q)/2-2*bow*z,p,q);
    ctx.strokeStyle=own?'#fff7cbbf':'#fff7cb85';ctx.lineWidth=3.8;ctx.stroke();
    ctx.strokeStyle=color;ctx.lineWidth=2;ctx.setLineDash([5,8]);ctx.lineDashOffset=-ms*.018;ctx.stroke();ctx.setLineDash([]);
    if(inside(a,b)){
     ctx.translate(x,y);ctx.scale(dx>=0?1:-1,1);
     spot(ctx,0,0,4,'#fff1a3');ctx.lineWidth=2.5;ctx.strokeStyle='#fff4a8';
     ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(0,-19);ctx.stroke();ctx.beginPath();
     ctx.moveTo(0,-19);ctx.lineTo(17,-15+Math.sin(ms/153)*1.2);ctx.lineTo(0,-9);ctx.closePath();
     ctx.fillStyle=color;ctx.fill();ctx.lineWidth=1.2;ctx.stroke();
     marchHits.push({obj:o,x,y:y-10,r:14})
    }
    ctx.restore();
    if(span<320){
     for(const [x,y,from]of [[u,v,true],[p,q,false]]){
      if(x< -90||x>w+90||y< -90||y>h+90)continue;
      const r=bounded(17*z,34,73)/140;
      if(from||f>.94){
       const ax=x+((dx>=0)===from?1:-1)*r*102;
       drawSquad(ctx,ax,y,ms/1000,friendly(o)?'blue':'red',o.kind,dx>=0?1:-1,'idle',r);
       marchHits.push({obj:o,x:ax,y:y-7,r:16})
      }
     }
    }
    continue
   }
   if(moving&&f<1){
    line(ctx,[[a,b],[o.tx,o.ty]],'#fff7c699',4);
    ctx.lineDashOffset=-ms*.018;line(ctx,[[a,b],[o.tx,o.ty]],color,2.6,[4,6]);ctx.lineDashOffset=0
   }
   if(!inside(a,b))continue;
   const [x,y]=xy(a,b);
   screenArmies.push({o,x,y,own,fighting,waiting,moving:!!moving&&f<1,active,color})
  }
  const packed=[];
  for(const {o,x,y,own,fighting,moving,waiting,active,color}of screenArmies.sort((a,b)=>Number(b.own)-Number(a.own))){
   if(span>375||packed.length>26){
    spot(ctx,x,y,5.2,'#fffac9');spot(ctx,x,y,4,color);
    marchHits.push({obj:o,x,y,r:9});
    continue
   }
   let u=x,v=y;
   if(!moving&&o.target)u+=(o.tx>=o.x?-1:1)*bounded(13*z,32,88);
   for(let i=0;i<8&&packed.some(p=>Math.hypot(u-p[0],v-p[1])<33);i++){
    const sign=i%2===0?1:-1;
    u=x+sign*(35+14*Math.floor(i/2));v=y+(i%3-1)*27
   }
   packed.push([u,v]);
   if(u!==x||v!==y){ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.lineWidth=1.5;ctx.strokeStyle=color;ctx.stroke()}
   const size=bounded(22*z,39,104),r=size/140;
   if(own||active){ctx.strokeStyle=active?'#fff495':'#84e3ff';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(u,v,r*80,r*32,0,0,Math.PI*2);ctx.stroke()}
   drawSquad(ctx,u,v,ms/1000,friendly(o)?'blue':'red',o.kind,o.tx>=o.x?1:-1,fighting?'fight':moving?'walk':'idle',r);
   marchHits.push({obj:o,x:u,y:v-8,r:Math.max(17,size*.41)});
   if(span<200||own||active){
    const text=(fighting?'⚔ ':waiting?'Сбор · ':'')+Number(o.count).toLocaleString('ru-RU');
    const ty=v-r*73-10;
    const tw=tag(ctx,u,ty,text,own?'#99e3ff':'#ffb577',11);
    marchHits.push({obj:o,x:u,y:ty,w:tw})
   }
  }
  return !!screenArmies.length||marches.some(o=>o.mode==='walk'||o.mode==='back')
 }
 function draw(ms){
  frameId=0;if(dead||document.hidden||w<8||h<8)return;
  if(flight){
   const t=bounded((ms-flight.t)/flight.duration,0,1),f=flight.anchor?1-(1-t)**3:t*t*(3-2*t);
   ox=flight.a+(flight.x-flight.a)*f;oy=flight.b+(flight.y-flight.b)*f;
   span=flight.anchor?flight.c+(flight.span-flight.c)*f:Math.exp(Math.log(flight.c)*(1-f)+Math.log(flight.span)*f);
   if(t>=1)flight=null;
   adjust()
  }
  if(dirty){underlay();dirty=false}
  ctx.drawImage(buffer,0,0,w,h);
  const moving=renderMarch(ms);
  if(cameraChanged){
   if(ms-lastMove>=75||!flight&&touches.size===0){
    cameraChanged=false;lastMove=ms;
    onMove(Math.round(ox),Math.round(oy),Math.round(span))
   }else if(!flight){clearTimeout(moveDue);moveDue=setTimeout(drawSoon,80)}
  }
  if(!frameId&&moving&&!dead)timer=setTimeout(drawSoon,42)
 }
 resize();
 return {
  update(snap){
   if(dead||!snap)return;
   data=snap;time0=Number(data.now)||Date.now();now0=performance.now();
   account=data.me;self=data.players?.find(p=>p.id===account);
   objects=[...(data.sites||[]),...(data.players||[])];marches=data.marches||[];invalidate()
  },
  focus,
  zoom(f){if(Number.isFinite(f)&&f>0)focus(ox,oy,(flight?.span||span)/f)},
  layer(name){layer=name;invalidate()},
  destroy(){
   dead=true;ro?.disconnect();canvas.style.touchAction=prevTouch;for(const off of listeners)off();
   cancelAnimationFrame(frameId);clearTimeout(timer);clearTimeout(moveDue);
   buffer.width=buffer.height=1;touches.clear();objects=[];marches=[];hits=[];marchHits=[]
  }
 }
}
})();
