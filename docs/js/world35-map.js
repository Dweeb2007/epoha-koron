;(()=>{'use strict';
/* Atlas miniatures. Internal viewBox 0..128, shadow baked separately for the small icons. */
const mapIcon=(()=>{
 const atlas=new Map(), neutral=new Set(['peak','tree','grain','timber','gold','stone','metal','camp']);
 function icon(k,hue,land,season){
  const surf=document.createElement('canvas');
  const city=k==='capital'||k==='castle'||k==='throne', winter=season==='winter';
  surf.width=surf.height=city?288:k==='grove'||k==='trees'?144:192;
  const c=surf.getContext('2d');c.scale(surf.width/128,surf.height/128);c.lineJoin='round';c.lineCap='round';
  const ink='#533727',night='#24304d',sun='#ffcf50',cream='#ffeaac',rock='#635039';
  if(k==='throne')hue='#e99822';
  const adjust=(p,l)=>{if(!/^#[0-9a-f]{6}$/i.test(hue))return hue;let x=parseInt(hue.slice(1),16);
   return 'rgb('+[16,8,0].map(i=>Math.round(((x>>i)&255)*(1-p)+l*p)).join(',')+')'};
  const light=adjust(.34,255),dark=adjust(.52,25);
  function grad(x,y,u,v,...colors){const g=c.createLinearGradient(x,y,u,v);colors.forEach((z,i)=>g.addColorStop(i/(colors.length-1),z));return g}
  function paint(f,s=ink,w=2){if(city)w*=.64;if(f){c.fillStyle=f;c.fill()}if(s){c.lineWidth=w;c.strokeStyle=s;c.stroke()}}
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
   const gold=grad(42,24,73,43,'#fff9a9','#ffdb35','#ffa727','#d17f08','#ffe688');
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
    dome(96,67,19,'#24aba8');rect(11,69,106,10,marble);cols(20,108,79,13,8)
   }else if(n===2){
    turret(31,78,.95);turret(96,78,.95);hall(64,81,1.04);
    stone(47,39,34,39);arch(64,60,.66);roof(64,41,.9);
    for(const x of [22,106])turret(x,97,.88)
   }else if(n===3){
    for(let x of [22,106])palace(x,55,13,grad(33,32,72,56,'#73b5ff','#1851cb','#183277'),true);
    palace(64,39,17,gold,true);
    for(let x of [39,89])palace(x,62,14,gold,true);
    palace(64,73,15,'#1d4dd9',true)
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
  function shade(x,y,a,b,opacity=.62){
   c.save();c.translate(x,y);c.scale(a,b);
   const g=c.createRadialGradient(0,0,.06,0,0,1);
   g.addColorStop(0,'rgba(25,21,30,'+opacity+')');g.addColorStop(.64,'rgba(31,24,32,'+opacity*.63+')');g.addColorStop(1,'#17212500');
   oval(0,0,1,1,g);c.restore()
  }
  // The lower ring and the keep have separate light-facing planes.
  function citadel(){
   const rr=random35(230+land),big=k!=='castle';
   const tiles=[['#8bceee','#2b7097','#1d4259'],['#99ffdc','#1aabb6','#216067'],['#73b6ff','#2054ba','#17274d'],['#669dff','#1c50d9','#12266e'],['#ffbd7d','#c76d3a','#6e3329'],['#fff7b0','#ffb33d','#c57321'],['#ffd395','#da783e','#772d25'],['#ffad60','#ae2e21','#552128'],['#fffde8','#ebbe89','#9b5138']][land]||[light,hue,dark];
   const roofColor=(x,w)=>grad(x-w,0,x+w,0,...tiles);
   function tower(x,y,v,standard=false){place(x,y,v,()=>{
    const marble=grad(-8,0,8,0,'#f5d59d','#fff2cc','#e9c79d','#b69180','#73595a');
    oval(1,0,10,3,'#47322f8c');
    rect(-7,-17,14,17,marble,'#75564d',.95);
    oval(0,0,7,2.4,marble,null);oval(0,-17,8.6,2.8,'#95604b');
    rect(-8.5,-21,17,5,marble,'#89664d',.8);
    for(let a of [-5,0,5])rect(a-1,-18,1.6,2.5,'#594042',null);
    rect(-1,-11,1.7,5,'#503c3d',null);
    const f=roofColor(0,10);
    if(land===5){
     for(let i=-8;i<8;i+=5)rect(i,-25,3.2,5,marble,ink,.8);
     poly([-9,-20,-5,-25,6,-25,10,-20],f)
    }else if(land===6||land===0||land===1){
     c.beginPath();c.arc(0,-21,9,Math.PI,2*Math.PI);c.closePath();paint(f,ink,1.2);
     line([-8,-21,8,-21],sun,1.6)
    }else{
     const top=land===7?-30:-37;
     poly([-11,-21,-5,-26,0,top,5,-26,11,-21,5,-19,-5,-19],f,'#332945',1.5);
     line([-10,-21,-3,-19,4,-19,10,-21],winter?'#f0f9ff':'#ffdf8e',winter?2.5:1.2);
     line([-6,-23,0,top+2],'#ffeda97b',1);
     if(land===7)poly([-11,-27,-3,-31,0,-34,3,-31,11,-27,0,-25],f)
    }
    const top=[0,1,6,7,5].includes(land)?-30:-36;
    oval(0,top,1.5,1.6,sun,'#815112',.5);
    if(standard)flag(0,top-10,.36)
   })}
   shade(65,89,63,32,.74);
   oval(64,86,60,25,'#514732');oval(64,84,59,25,'#dfc08b');
   oval(64,82,58,25,winter?'#d4ebff':'#8aab4e','#5e532d',1);
   for(let i=0;i<87;i++){
    let a=rr()*Math.PI*2;
    oval(64+56*Math.cos(a),83+24*Math.sin(a),1+rr()*2,1.7,winter?'#fbffff':i%3?'#365532':'#bdcb45')
   }
   oval(64,77,55,22,'#aa8362','#684131',1.2);oval(64,77,53,20,'#eddaa9');
   for(let a of [21,36,92,107])tower(a,66+Math.abs(a-64)*.21,.75,big);
   for(let i=0;i<12;i++){
    const x=16+rr()*98,y=69+rr()*20;
    shade(x+4,y,10,5);
    place(x,y,.27+rr()*.14,()=>{
     stone(-16,-24,32,24);
     poly([-21,-22,-10,-37,10,-37,21,-22],roofColor(0,18));
     rect(-5,-14,8,14,'#594338',null)
    })
   }
   shade(67,83,44,16);
   rect(32,51,64,32,grad(32,0,96,0,'#e6c18b','#ffffd1','#b08265'),'#795a50');
   for(let x=39;x<94;x+=10)arch(x,78,.5);
   place(64,0,big?.87:.77,()=>{c.translate(-64,big?2:9);landmark(land,big)});
   for(let j=0;j<8;j++)rect(55-j,79+j*2,18+j*2,2,j%2?'#947363':'#ffe9ba',null);
   for(let x of [28,100])tower(x,88,.8,true);
   for(let x of [20,35,42,86,92,111]){
    const y=88+rr()*6;
    poly([x-2,y,x-2,y-6,x,y-14,x+2.6,y-5,x+3,y],grad(x-3,0,x+2,0,'#b7c854','#44793a','#193c25'),null);
    oval(x+3,y,3,2,winter?'#e7f2fe':'#e598b0')
   }
   // Curved illuminated stone wall, raised crenels and gate.
   const arc=x=>78+21*Math.sqrt(Math.max(0,1-((x-64)/55)**2));
   const wall=grad(10,80,105,109,'#8b7169','#efd1ab','#fff3cd','#dbb792','#8d6d5d');
   c.beginPath();for(let x=9;x<=119;x++)c.lineTo(x,arc(x)-7);
   for(let x=119;x>=9;x--)c.lineTo(x,arc(x)+6);c.closePath();paint(wall,'#6c544d',1.5);
   for(let i=0;i<3;i++){
    c.beginPath();for(let x=10;x<=118;x++)c.lineTo(x,arc(x)-7+i*5);
    paint(null,i?'#77453559':winter?'#fdfdff':'#fff5d4',i?.8:3)
   }
   for(let i=11;i<119;i+=4){
    rect(i-1,arc(i)-10,2.6,4,winter?'#fff':cream,'#87654d',.6);
    if(i%12===3)rect(i-1,arc(i)-3,1.5,4,'#654c4b',null)
   }
   for(let x of [12,116,32,96])tower(x,arc(x)+6,.73,true);
   stone(51,86,26,23);rect(49,84,30,4,'#ffdb89',ink,1.2);
   arch(64,110,1,true);
   for(let x of [51,77]){
    tower(x,108,.8);
    poly([x-3,91,x+3,91,x+3,100,x,103,x-3,100],hue,sun,.9);
    oval(x,95,1.45,1.5,sun)
   }
   for(let i=0;i<4;i++)rect(57-i,110+i*1.25,14+2*i,1.5,i%2?'#a27d68':'#eacda0',null)
  }
  // Small living landscape stamps. Seeded leaf clusters keep detail stable during zoom.
  function grove(){
   const r=random35(3671+893*land),blossom=season==='spring'&&land===2;
   const palette=winter?['#344c5e','#5f818d','#b8d3db','#e7f7ff','#fffef7']:
    blossom?['#6b4343','#ae4e66','#e789a3','#ffb7be','#fff0dc']:
    season==='autumn'?(land===2?['#501f2b','#8f3421','#df5926','#f99232','#ffce5a']:['#55472e','#886024','#ce8a1d','#fcbe26','#ffe584']):
    land===1?['#183a31','#255f3b','#548432','#a4bd31','#dcde57']:['#213816','#466623','#7fa334','#afc938','#f5e768'];
   function crown(x,y,q){
    shade(x+q*.47,y+q*.08,q*1.24,q*.48,.69);
    line([x,y,x+q*.09,y-q*.79], '#503622',q*.2);
    line([x-q*.04,y,x+q*.03,y-q*.73],'#b8894a',q*.077);
    for(let sign of [-1,1])line([x,y-q*.18,x+q*.51*sign,y-q*.91],'#543923',q*.14);
    y-=q*1.17;
    const clumps=[[.23,-.24,.63],[.54,.03,.45],[-.5,.08,.49],[.02,.19,.61],[-.21,-.36,.51]];
    for(let [a,b,h]of clumps){
     const u=x+q*a,v=y+q*b,radius=q*h;
     const g=c.createRadialGradient(u-radius*.34,v-radius*.56,.2,u,v,radius*1.1);
     g.addColorStop(0,palette[3]);g.addColorStop(.46,palette[2]);g.addColorStop(.74,palette[1]);g.addColorStop(1,palette[0]);
     oval(u,v,radius,radius,g);
     for(let p=0;p<65;p++){
      const t=r()*Math.PI*2,d=r()*radius,dx=Math.cos(t)*d,dy=Math.sin(t)*d;
      const l=bounded(Math.round((1.16-(dx+dy*1.5)/radius)+r()*1.47),0,4);
      const j=(.052+r()*.16)*radius;
      oval(u+dx,v+dy,j,j*1.1,palette[l]);
      if(p%2===0)oval(u+dx-j*.2,v+dy-j*.55,j*.5,j*.57,palette[Math.min(4,l+1)])
     }
    }
   }
   function evergreen(x,y,q){
    shade(x+q*.49,y+q*.07,q*.91,q*.34);
    line([x,y,x,y-q*.92],'#37291d',q*.12);
    for(let i=0;i<5;i++){
     let u=y-q*(.12+i*.31),b=q*(.49-i*.073);
     poly([x-b,u,x-b*.65,u-b*.74,x-b*.74,u-b*.67,x,u-q*.96,x+b*.63,u-b*.6,x+b*.52,u-b*.72,x+b,u,x+b*.2,u-b*.18,x,u+b*.06],grad(x-b,u,x+b,u,winter?'#b4d3dd':'#99ac39',winter?'#355869':'#315422','#153638'),null);
     if(winter)poly([x-b,u,x,u-q*.96,x+b*.86,u-b*.22,x+b*.19,u-b*.41,x,u-b*.26,x-b*.15,u-b*.5],'#e6f6ff',null)
    }
   }
   if(land===3){
    evergreen(42,80,23);evergreen(91,97,28);evergreen(66,108,34);evergreen(23,99,18)
   }else if(land===4)crown(58,102,37);
   else {
    crown(28,81,22);crown(81,78,31);crown(97,97,20);crown(51,101,31);
    if(land===1)evergreen(23,102,29)
   }
  }
  function farm(){
   const r=random35(2014+land);
   shade(66,85,58,25);
   const g=grad(1,34,120,86,winter?'#ffffff':'#fff799',winter?'#d3e3ee':'#ffbf37',winter?'#a8c0d0':'#a86126');
   for(let j=0;j<8;j++){
    let x=12+j*10,y=78+j*3.4;
    poly([x,y,x+31,y-30,x+40,y-27,x+8,y+3],g,'#86522a',.9);
    for(let i=0;i<36;i++){
     const a=r(),u=x+a*31+r()*6,v=y-a*30;
     line([u,v+1,u+r()*2,v-4-r()*3],winter?(i%2?'#effaff':'#c5d8e3'):i%2?'#f0aa27':'#ffe56b',1.5)
    }
   }
   for(let i=0;i<5;i++){
    const x=9+i*19,y=79+i*6.5;
    if(i<4)line([x,y-7,x+19,y-.5],'#614326',2);
    line([x,y+1,x,y-11],'#583827',2.7)
   }
   if(land===1){
    place(54,62,.64,()=>{hall(0,0,1);rect(-17,-52,7,16,'#855036',ink,1.2)});
    for(let i=0;i<6;i++)oval(50-i*3,28-i*4,2+i*.8,2+i*.7,'#fffbdf59')
   }
  }
  if(k==='grove'){grove();return surf}
  if(k==='fields'){farm();return surf}
  if(k==='ridge'){
   shade(66,91,60,24,.47);
   const r=random35(1831+land);
   for(let [x,y,q] of [[27,81,.7],[82,84,.88],[54,97,1],[91,99,.54]])place(x,y,q,()=>{
    const g=grad(-27,0,19,-12,winter?'#efffff':'#d7bea0',winter?'#bccfdf':'#928789','#625a65','#545462');
    poly([-36,0,-26,-10,-14,-39,-8,-46,1,-50,17,-36,20,-28,25,-22,30,-5,40,1,29,4,18,0,10,5,-12,4,-21,1],g,'#4d473e',1.2);
    for(let j=0;j<14;j++){
     const a=r()*32-11,b=r()*12-43;
     poly([a,b,a-4-r()*13,-r()*9,a-1,-r()*14,a+3,b+5],j%2?'#362b374f':'#ffe7c192',null)
    }
    poly([-31,-2,-22,-18,-14,-39,-8,-46,1,-50,16,-36,2,-40,-6,-26,-9,-35,-19,-10,-16,-26],winter?'#f4ffff':'#ffecd6',null)
   });
   return surf
  }
  if(city&&land>=0&&land<9){citadel();return surf}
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
  }else if(['gold','stone','metal'].includes(k)){
   base();peak(59,88,.85);arch(60,93,2.2,true);
   for(let [x,y] of [[31,64],[51,37],[83,48],[95,65],[32,87],[86,93],[101,86]]){
    poly([x-11,y+4,x-6,y-8,x+5,y-11,x+12,y,x+7,y+7],grad(x-3,y-8,x+3,y+6,...(k==='gold'?['#fff6a0','#ffca28','#bf6016']:k==='stone'?['#f1eddf','#b8b8b3','#636d6d']:['#d5f3ff','#849db6','#3c4d62'])));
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
 return function mapIcon(ctx,kind,x,y,size,color='#2868b5',land=-1,season='summer'){
  if(!(size>0))return;
  const hue=neutral.has(kind)?'#a54229':color||'#2868b5';
  const key=kind+':'+hue+':'+land+':'+season;let s=atlas.get(key);
  if(!s){s=icon(kind,hue,land,season);if(atlas.size>68)atlas.delete(atlas.keys().next().value);atlas.set(key,s)}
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
const terrain=['#84b55d','#6eb957','#96bc5b','#8fbc4b','#a7bb65','#dcbc78','#c9b66a','#a6ba61','#c6ae6d'];
const ring=[3,2,0,1,5,6,7,8];
const lands=['США','Бразилия','Франция','Украина','Рим','Египет','Индия','Китай','Австралия'];
function random35(n){return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296}}
// A stable curve through each actual waypoint, shared by roads, rivers and bridge intersections.
function spline(p,drift=0){
 const out=[p[0]];
 for(let i=0;i<p.length-1;i++){
  const a=p[i-1]||p[i],b=p[i],d=p[i+1],e=p[i+2]||d;
  const dx=d[0]-b[0],dy=d[1]-b[1],size=Math.hypot(dx,dy)||1;
  const len=bounded(Math.ceil(size/5),6,36),u=Math.min(28,size/3);
  const ab=Math.min(.2,u/(Math.hypot(d[0]-a[0],d[1]-a[1])||1));
  const de=Math.min(.2,u/(Math.hypot(e[0]-b[0],e[1]-b[1])||1));
  for(let j=1;j<=len;j++){
   const t=j/len,k=1-t,offset=drift*Math.sin(t*Math.PI)*Math.sin((b[1]+b[0]+t*size)*.068)*Math.min(2.6,size*.06);
   const v=q=>k*k*k*b[q]+3*k*k*t*(b[q]+(d[q]-a[q])*ab)+3*k*t*t*(d[q]-(e[q]-b[q])*de)+t*t*t*d[q];
   out.push([v(0)-offset*dy/size,v(1)+offset*dx/size])
  }
 }
 return out
}
const seasonal={
 spring:['#8fbb52','#72b34b','#91bd54','#95c557','#acbd67','#d0b975','#b4bb61','#8fb85a','#b6b877'],
 summer:['#82ad47','#5fa441','#88b04a','#86af4c','#afbb59','#c7aa68','#b8b35f','#8daf4e','#aeb16a'],
 autumn:['#9cad50','#89a54c','#a7ae51','#b3b85c','#b7ad63','#d2b871','#b6a35c','#a5aa55','#bda96a'],
 winter:['#beccd8','#bacfbf','#d6d9e0','#d2dfea','#d9d8d3','#e6dcc7','#cecfbd','#c7d2de','#ddd7d2']
};
let landscape;
function generate(earth){
 const r=random35(4817),size=512,s=document.createElement('canvas');
 s.width=s.height=size;const g=s.getContext('2d');
 const layer=document.createElement('canvas');
 g.fillStyle='#808080';g.fillRect(0,0,size,size);
 for(const [d,a]of [[9,.46],[22,.29],[71,.26],[256,.22],[512,.19]]){
  layer.width=layer.height=d;const l=layer.getContext('2d'),img=l.createImageData(d,d);
  for(let i=0;i<img.data.length;i+=4) {const t=24+r()*202;img.data[i]=img.data[i+1]=img.data[i+2]=t;img.data[i+3]=255}
  l.putImageData(img,0,0);g.globalAlpha=a;g.drawImage(layer,0,0,size,size)
 }
 // Relief derived from the same height field at several wavelengths.
 const image=g.getImageData(0,0,size,size),pixels=image.data,density=pixels.slice();
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const sample=(u,v)=>density[4*((u&511)+((v&511)*512))];
  const idx=4*(x+y*size);
  const relief=(sample(x+7,y+4)-sample(x-7,y-4))*.52+
               (sample(x+21,y+17)-sample(x-21,y-17))*.24;
  const m=bounded(129+(density[idx]-128)*1.28+relief,28,237);
  pixels[idx]=pixels[idx+1]=pixels[idx+2]=m
 }
 g.putImageData(image,0,0);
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
  if(x0<x1)countries.push({land,path,rings,x0,x1,y0,y1})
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
 ].map(path=>spline(path.map(project),1));
 return {earth,countries,peaks,streams,texture:layer}
}
window.Map35=function(canvas,onPick=()=>{},onMove=()=>{}){
 const ctx=canvas.getContext('2d',{alpha:true}),buffer=document.createElement('canvas'),back=buffer.getContext('2d',{alpha:true});
 let earth=window.Earth35||[];
 let {countries,peaks,streams,texture}=landscape?.earth===earth?landscape:(landscape=generate(earth));
 const pattern=back.createPattern(texture,'repeat');let grassPattern=null,grassTile=null;
 let sky={season:'summer',night:0,dusk:0,weather:'clear',light:'day',reduced:false,eco:false,land:3},climateKey='';
 let w=1,h=1,dpr=1,ox=18000,oy=9000,span=19500,z=1,layer='all',data={},now0=0,time0=0;
 let dirty=true,frameId=0,timer=0,dead=false,flight=null,pan=null,lastMove=-1000,moveDue=0,cameraChanged=true;
 let hits=[],marchHits=[],selected='',objects=[],marches=[],self,account,signature='',waitingMini=false;
 const touches=new Map(),listeners=[];
 const xy=(x,y)=>[(x-ox)*z+w/2,(y-oy)*z+h/2],world=(x,y)=>[(x-w/2)/z+ox,(y-h/2)/z+oy];
 const inside=(x,y,p=60)=>Math.abs((x-ox)*z)<w/2+p&&Math.abs((y-oy)*z)<h/2+p;
 function drawSoon(){if(dead||frameId)return;clearTimeout(timer);frameId=requestAnimationFrame(draw)}
 function invalidate(){dirty=true;drawSoon()}
 const view3=window.World3D37?.(canvas,invalidate);let use3=false;
 const minSpan=()=>view3?.ready?12:20;
 const maxSpan=()=>Math.min(38000,Math.max(19100,38000*Math.min(1,h/w)));
 function adjust(){
  span=bounded(span,minSpan(),maxSpan());z=Math.min(w,h)/span;
  const rim=(length,windowSize)=>Math.min(length*.5,Math.max(0,(windowSize*.5-50)/z));
  const rx=rim(worldWidth,w),ry=rim(worldHeight,h);
  ox=bounded(ox,rx,worldWidth-rx);oy=bounded(oy,ry,worldHeight-ry);
  cameraChanged=true;invalidate()
 }
 function resize(){
  if(dead)return;
  const box=canvas.getBoundingClientRect();
  dpr=Math.min(sky.eco?1.25:2,window.devicePixelRatio||1);w=Math.max(1,box.width);h=Math.max(1,box.height);
  buffer.width=canvas.width=Math.round(w*dpr);buffer.height=canvas.height=Math.round(h*dpr);
  ctx.setTransform(dpr,0,0,dpr,0,0);back.setTransform(dpr,0,0,dpr,0,0);adjust()
 }
 function focus(x,y,size=100){
  if(!Number.isFinite(+x+ +y+ +size)||dead)return;
  flight={x:+x,y:+y,span:bounded(+size,minSpan(),maxSpan()),a:ox,b:oy,c:span,t:performance.now(),duration:sky.reduced?1:440};drawSoon()
 }
 function magnify(f,u,v,a=u,b=v){
  const [px,py]=world(a,b);
  flight=null;span=bounded(span/f,minSpan(),maxSpan());z=Math.min(w,h)/span;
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
  const end=bounded((flight?.anchor?flight.span:span)*f,minSpan(),maxSpan());
  const a=world(p.x,p.y),k=end/Math.min(w,h);
  flight={x:a[0]-(p.x-w/2)*k,y:a[1]-(p.y-h/2)*k,span:end,a:ox,b:oy,c:span,t:performance.now(),duration:sky.reduced?1:140,anchor:true};
  drawSoon()
 },{passive:false});
 const ro=typeof ResizeObserver==='function'?new ResizeObserver(resize):null;
 ro?.observe(canvas);add(window,'resize',resize);add(window,'terrain41',invalidate);add(document,'visibilitychange',drawSoon);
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
 const resources=new Set(['grain','timber','wood','gold','stone','metal']);
 const key=o=>(o.pid!=null?'m':o.nick!=null?'p':'s')+o.id;
 const friendly=o=>o.id===account&&o.nick!=null||o.pid===account||!!self?.team&&self.team===(o.team||o.owner);
 const ownerColor=n=>self?.team&&n===self.team?'#1f91e5':borders[(Math.abs(+n)*7+2)%9];
 function allowed(i){
  const s=Number(data.season)||1;
  if(!self||s>=4||self.land===i)return true;
  const n=2**(s-1);return i!==4&&Math.floor(ring.indexOf(i)/n)===Math.floor(ring.indexOf(self.land)/n)
 }
 // Diffuse illumination and emissive windows are composited before the labels and armies.
 const lampSprite=document.createElement('canvas');
 lampSprite.width=lampSprite.height=72;
 {
  const l=lampSprite.getContext('2d'),g=l.createRadialGradient(36,37,0,36,36,36);
  for(const [p,v]of [[0,'#fffddd'],[.09,'#fff29d'],[.19,'#ffb434ec'],[.35,'#ff730eb7'],[.64,'#ff530748'],[1,'#ff550000']])g.addColorStop(p,v);
  l.fillStyle=g;l.fillRect(0,0,72,72);l.fillStyle='#ffffdb';l.fillRect(32,27,8,15)
 }
 function illuminate(c,lights,onlyLights=false){
  const closeness=bounded(1.15-span/6900,.26,1);
  const n=sky.night*closeness,d=sky.dusk*closeness;
  const clouds=({cloud:.035,storm:.14,rain:.075,snow:.045,mist:.035})[sky.weather]||0;
  c.save();
  if(!onlyLights&&clouds){c.fillStyle='rgba(23,46,72,'+clouds*closeness+')';c.fillRect(0,0,w,h)}
  if(!onlyLights&&d>0){
   const g=c.createLinearGradient(sky.light==='dawn'?w:0,0,w*.36,h);
   g.addColorStop(0,sky.light==='dawn'?'#ffcba3':'#ffb462');g.addColorStop(.57,sky.light==='dawn'?'#ec9183':'#d97845');g.addColorStop(1,'#472958');
   c.fillStyle=g;c.globalAlpha=d*.34;c.fillRect(0,0,w,h)
  }
  if(!onlyLights&&n>0){
   const g=c.createLinearGradient(0,0,w*.45,h);
   g.addColorStop(0,'#1a3155');g.addColorStop(.35,'#0c1e42');g.addColorStop(1,'#0c1133');
   c.globalAlpha=n*.48;c.fillStyle=g;c.fillRect(0,0,w,h)
  }
  if(d>.05||n>.05){
   c.globalCompositeOperation='lighter';c.globalAlpha=bounded(.37*d+.89*n,0,.93);
   for(let [x,y,r]of lights){
    r=Math.max(3.2,r);
    c.drawImage(lampSprite,x-r,y-r,2*r,2*r)
   }
  }
  if(!onlyLights&&!sky.eco&&span<3500){
   c.globalCompositeOperation='source-over';c.globalAlpha=1;
   c.translate(w/2,h/2);c.scale(w*.5,h*.5);
   const vignette=c.createRadialGradient(0,0,.57,0,0,1.5);
   vignette.addColorStop(0,'#101b3200');vignette.addColorStop(1,'#24341a2b');
   c.fillStyle=vignette;c.fillRect(-1,-1,2,2)
  }
  c.restore()
 }
 function climate(s){
  if(!s||dead)return;
  const eco=!!s.eco,steps=eco?12:32;
  const val=x=>Math.round(bounded(Number(x)||0,0,1)*steps)/steps;
  const next={season:Object.hasOwn(seasonal,s.season)?s.season:'summer',night:val(s.night),dusk:val(s.dusk),
   weather:s.weather||'clear',light:s.light||'day',reduced:!!s.reduced,eco,land:s.land};
  const newKey=[next.season,next.night,next.dusk,next.weather,next.light,+next.reduced,+eco,s.land].join('/');
  if(newKey===climateKey)return;
  const redraw=eco!==sky.eco;sky=next;climateKey=newKey;
  if(redraw)resize();else invalidate()
 }
 function underlay(){
  let c=back;waitingMini=false;use3=!!view3?.start(w,h,dpr,{...sky,overview:span>850});
  const scenic=(kind,u,v,size,variant=0,rot=0)=>use3?view3.add(kind,u,v,size,-1,variant,rot):mapIcon(c,kind,u,v,size,'#fff',variant,sky.season);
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
   c.fillStyle=(span<5000?seasonal[sky.season]:terrain)[land]||neutral;c.fill(path,'evenodd');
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
  // Inland views can skip a costly nonrectangular clip. Keep the exact coastline at the shore.
  const inland=span<280&&visible.length===1&&c.isPointInPath(mask,w*.5*dpr,h*.5*dpr,'evenodd')
   &&!visible[0].rings.some(r=>r.some(([x,y],i)=>{
    const [u,v]=r[(i+1)%r.length];
    return Math.min(x,u)<xb&&Math.max(x,u)>xa&&Math.min(y,v)<yb&&Math.max(y,v)>ya
   }));
  if(!inland)c.clip(mask,'evenodd');
  c.setTransform(dpr,0,0,dpr,0,0);
  c.save();c.globalCompositeOperation='overlay';
  for(const [tile,a]of [[3000,.18],[260,.36],[45,.24]]){
   if(sky.eco&&tile===45)continue;
   if(tile*z<35||tile*z>10000)continue;
   c.globalAlpha=a;
   pattern.setTransform(new DOMMatrix().translate(left,top).scale(tile*z/1024));
   c.fillStyle=pattern;c.fillRect(0,0,w,h)
  }
  c.restore();
  const grass=window.CrownGrass41?.tile;
  if(grass&&span<1800){
   if(grassTile!==grass){grassTile=grass;grassPattern=c.createPattern(grass,'repeat')}
   if(grassPattern){
    c.save();c.globalCompositeOperation='soft-light';c.globalAlpha=(sky.season==='winter'?.32:.98)*bounded((1800-span)/600,0,1);
    const tile=64*z;grassPattern.setTransform(new DOMMatrix().translate(left,top).scale(tile/grass.width));c.fillStyle=grassPattern;c.fillRect(0,0,w,h);c.restore()
   }
  }
  // World anchored meadow detail: irregular clover, wild grass, worn soil and pebbles.
  if(span<520){
   const spacing=sky.eco?9:4.5,detail=Math.min(1.0,Math.max(.16,(520-span)/280)),winter=sky.season==='winter';
   c.save();c.globalAlpha=detail;
   for(let ix=Math.floor(xa/spacing);ix<=xb/spacing;ix++)for(let iy=Math.floor(ya/spacing);iy<=yb/spacing;iy++){
    const rnd=random35((Math.imul(ix,39806399)^Math.imul(iy,724723))>>>0);
    const ax=(ix+rnd())*spacing,ay=(iy+rnd())*spacing,[x,y]=xy(ax,ay),size=Math.min(7,Math.max(.65,z*.53))*(.6+rnd()*.85);
    const m=Math.sin(ax*.11)*Math.cos(ay*.094)+Math.sin((ax+ay)*.17)*.35;
    if(rnd()>.57+m*.25)continue;
    const q=rnd();
    if(q<.13){
     c.beginPath();for(let j=0;j<7;j++){const a=j*Math.PI*2/7,r=size*(.52+rnd()*.68);c.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r*.52)}c.closePath();c.fillStyle=winter?'#bfc3b168':'#ae9b6061';c.fill();
    }else if(q<.22){
     c.beginPath();c.ellipse(x,y,size*.7,size*.37,0,0,Math.PI*2);c.fillStyle=winter?'#899da368':'#6c716150';c.fill();c.beginPath();c.ellipse(x-.3,y-.45,size*.46,size*.25,0,0,Math.PI*2);c.fillStyle='#c3c4ae89';c.fill();
    }else{
     c.beginPath();for(let j=0;j<3;j++){const sx=x+(j-1)*size*.38;c.moveTo(sx,y);c.quadraticCurveTo(sx+(rnd()-.5)*size,y-size*.5,sx+(rnd()-.5)*size*1.4,y-size*(.5+rnd()*.68))}
     c.lineWidth=Math.min(.9,size*.24);c.strokeStyle=winter?'#c4c9b592':m>.05?'#47772d90':'#6a923d6f';c.stroke();
     if(!winter&&q>.88){spot(c,x-size*.13,y-size*.16,Math.max(.65,size*.18),'#fff6c6');spot(c,x+size*.27,y-size*.3,Math.max(.55,size*.13),'#f3d756')}
    }
   }
   c.restore()
  }
  // Preserve all server plot coordinates. At street scale, follow the river around
  // the visible footprint of its towns instead of drawing water through their walls.
  let riverPaths=streams;
  if(span<780){
   const built=objects.filter(o=>(o.nick!=null||o.type==='capital'||o.type==='throne')&&inside(o.x,o.y,170+60*z)).sort((a,b)=>+(b.type==='capital')-+(a.type==='capital')).slice(0,32);
   riverPaths=streams.map(path=>{
    if(!path.some(([x,y])=>inside(x,y,160+65*z)))return path;
    const out=path.map(p=>p.slice()),distance=[0];
    for(let i=1;i<path.length;i++)distance.push(distance[i-1]+Math.hypot(path[i][0]-path[i-1][0],path[i][1]-path[i-1][1]));
    for(const town of built){
     let closest=-1,best=Infinity;
     for(let i=1;i<out.length-1;i++){const d=Math.hypot(out[i][0]-town.x,out[i][1]-town.y);if(d<best){best=d;closest=i}}
     const clearance=town.nick!=null?14.5:21;if(closest<0||best>clearance+3)continue;
     const [x,y]=out[closest],p=out[closest-1],q=out[closest+1],dx=q[0]-p[0],dy=q[1]-p[1],m=Math.hypot(dx,dy)||1,nx=-dy/m,ny=dx/m;
     const signed=(x-town.x)*nx+(y-town.y)*ny;
     // Prefer the side that leaves neighboring settlements and their gates dry.
     let shift=0,cost=Infinity;
     for(const side of [-1,1]){
      const step=side*clearance-signed,px=x+step*nx,py=y+step*ny;let score=Math.abs(step)*.4;
      for(const other of built)if(other!==town){const dist=Math.hypot(px-other.x,py-other.y),free=other.nick!=null?15:20;score+=Math.max(0,free-dist)**2*.68}
      if(score<cost){cost=score;shift=step}
     }
     shift=bounded(shift,-33,33)*bounded((780-span)/350,0,1);
     for(let i=0;i<out.length;i++){const weight=Math.exp(-(((distance[i]-distance[closest])/28)**2));if(weight<.012)continue;out[i][0]+=nx*shift*weight;out[i][1]+=ny*shift*weight}
    }
    return out;
   });
  }
  const roads=[],bridges=[],lights=[],winter=sky.season==='winter';
  const lamp=(x,y,r)=>{if(sky.night+sky.dusk>.04&&x>=-r&&y>=-r&&x<=w+r&&y<=h+r)lights.push([x,y,r])};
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
   for(let i=0;i<roads.length;i++)roads[i]=spline(roads[i],.58);
   if(span<430){
    for(const {x,y,land}of main)if(inside(x,y,225*z)){
     const features=objects.filter(o=>o.land===land&&Math.hypot(o.x-x,o.y-y)<145&&(o.nick!=null&&o.id===account||o.type==='grain'));
     for(let p of features.slice(0,14)){
      const dx=p.x-x,dy=p.y-y;
      if(dx*dx+dy*dy<144)continue;
      let pt=[x,y],best=Infinity;
      for(const road of roads)for(let j=1;j<road.length;j++){
       const [u,v]=road[j-1],[e,f]=road[j],a=e-u,b=f-v;
       const t=bounded(((p.x-u)*a+(p.y-v)*b)/(a*a+b*b||1),0,1);
       const rx=u+t*a,ry=v+t*b,d=Math.hypot(p.x-rx,p.y-ry);
       if(d<best){best=d;pt=[rx,ry]}
      }
      if(best>7)roads.push(spline([pt,[(p.x+pt[0])*.5+(p.y-pt[1])*.088,(p.y+pt[1])*.5-(p.x-pt[0])*.082],[p.x,p.y]],.35))
     }
    }
   }
   // Filter the local pieces before testing intersections.
   const nearPaths=paths=>paths.filter(p=>p.some(([x,y])=>inside(x,y,180+100*z)));
   if(span<1000){
    const rivers=nearPaths(riverPaths);
    for(const road of nearPaths(roads))for(let i=1;i<road.length;i++){
     const [x,y]=road[i-1],[a,b]=road[i],mx=a-x,my=b-y;
     if(!inside(x,y,160+100*z))continue;
     for(const river of rivers)for(let j=1;j<river.length;j++){
      const [u,v]=river[j-1],[q,t]=river[j],rx=q-u,ry=t-v;
      if(Math.max(x,a)<Math.min(u,q)||Math.min(x,a)>Math.max(u,q)||Math.max(y,b)<Math.min(t,v)||Math.min(y,b)>Math.max(t,v))continue;
      const den=mx*ry-my*rx;if(!den)continue;
      const f=((u-x)*ry-(v-y)*rx)/den,p=((u-x)*my-(v-y)*mx)/den;
      if(f>=0&&f<1&&p>=0&&p<1){
       const cx=x+f*mx,cy=y+f*my;
       if(bridges.some(([bx,by])=>Math.hypot(bx-cx,by-cy)<16))continue;
       bridges.push([cx,cy,Math.atan2(ry,rx)+Math.PI/2])
      }
     }
    }
   }
  }
  // Staggered, overlapping levels of world-space detail prevent trees popping while pinching.
  const nearby=objects.filter(o=>inside(o.x,o.y,150));
  const protectedDots=use3?[...roads,...riverPaths].flat().filter(([x,y])=>inside(x,y,150)):[];
  const vegetation=(step,k)=>{
   const pixel=step*z;
   const opacity=bounded((pixel-8)/19,0,1)*bounded((270-pixel)/132,0,1);
   if(!opacity||span>5000||pixel<(sky.eco?27:15))return;
   const lim=sky.eco?64:k===0?96:k===1?110:78;
   c.save();c.globalAlpha=opacity;
   for(let ix=Math.floor(xa/step)-1;ix<=xb/step+1;ix++)for(let iy=Math.floor(ya/step)-1;iy<=yb/step+1;iy++){
    const rnd=random35((ix*18731383^iy*12038129^step*926453)>>>0);rnd();
    const a=(ix+rnd())*step,b=(iy+rnd())*step;
    if(!inside(a,b,96))continue;
    const [u,v]=xy(a,b),size=Math.min(lim,pixel*(.53+rnd()*.51));
    if(use3&&(!inland&&!c.isPointInPath(mask,a*dpr,b*dpr,'evenodd')||nearby.some(o=>Math.hypot(a-o.x,b-o.y)<Math.max(5,(size*.8+23)/z))||protectedDots.some(([x,y])=>Math.hypot(a-x,b-y)<Math.max(6,size*.35/z))))continue;
    const desert=b>5850&&b<7360&&a>16500&&a<23500;
    const zone=Math.sin(a*.038)*Math.cos(b*.061)+.52*Math.sin((a-b)*.114);
    const choice=rnd(),kind=rnd();
    if(!use3&&k===0&&choice<.025&&!desert){
     scenic('fields',u,v,size*1.37,rnd()<.42?1:0);
     continue
    }
    if(choice<.075&&k<2){
     scenic('ridge',u,v,size*(desert?1.30:1.44),rnd()<.5?0:1);
     continue
    }
    if(choice>(desert?.14:.69)+zone*.23)continue;
    const stamps=kind<.18?3:kind<.37?2:kind<.53?4:kind<.74?0:1;
    if(use3&&span<200&&kind>.53){
     scenic(kind>.83?'pine':'oak',u,v,size*(1.10+rnd()*.24),stamps);
     if(!sky.eco&&rnd()>.35)scenic('grove',u+size*.50,v+size*.14,size*.72,rnd()<.3?2:3);
    }else{
     scenic('grove',u,v,size*(use3?1.35:1),stamps);
     if(pixel>35&&rnd()>.47)scenic('grove',u+size*.46,v+size*.16,size*.70,rnd()<.3?2:3)
    }
   }
   c.restore()
  };
  if(span<5000){
   if(span<460)vegetation(15,0);
   if(span>55&&span<1250)vegetation(44,1);
   if(span>190)vegetation(136,2);
   if(span>700)vegetation(375,3)
  }
  if(use3&&!sky.eco&&span<190){
   let n=0;
   for(let ix=Math.floor(xa/7);ix<=xb/7&&n<135;ix++)for(let iy=Math.floor(ya/7);iy<=yb/7&&n<135;iy++){
    const rnd=random35((Math.imul(ix,7113149)^Math.imul(iy,2491123))>>>0),a=(ix+rnd())*7,b=(iy+rnd())*7;
    if(!inside(a,b)||rnd()<.52||!inland&&!c.isPointInPath(mask,a*dpr,b*dpr,'evenodd')||nearby.some(o=>Math.hypot(a-o.x,b-o.y)<7)||protectedDots.some(([x,y])=>Math.hypot(a-x,b-y)<4.6))continue;
    scenic(rnd()<.18?'boulder':'meadow',...xy(a,b),bounded(z*2.25,5,25),Math.floor(rnd()*4));n++
   }
  }
  if(span<10500)for(const [x,y,size]of peaks)if(inside(x,y,80))scenic('peak',...xy(x,y),bounded(size*z,8,112),Math.floor(x+y)%4);
  c.lineCap='round';c.lineJoin='round';
  for(const p of roads){
   if(!p.some(([x,y])=>inside(x,y,85+130*z)))continue;
   const scale=bounded(z*1.47,.85,use3?46:19);
   line(c,p,'#5d632e60',scale*1.83);line(c,p,winter?'#b6ab93':'#ad9863',scale*1.50);
   line(c,p,winter?'#e4d9c1':'#dbc28a',scale*1.13);
   if(use3&&span<750)view3.road(p.map(([x,y])=>xy(x,y)),scale*1.12);
   if(span<240){
    line(c,p,'#9e80585e',Math.max(.60,scale*.25),[1,3,7,2]);
    line(c,p,'#e5d8b162',Math.max(.40,scale*.13),[2,3,6,4]);
   }
  }
  if(span<4200)for(const path of riverPaths)if(path.some(([x,y])=>inside(x,y,110+100*z))){
   const width=bounded(z*5.5,1.3,use3?Math.min(220,Math.min(w,h)*.4):125);
   const blue=c.createLinearGradient(0,0,w*.21,h);
   blue.addColorStop(0,winter?'#b3d9df':'#36b2b5');blue.addColorStop(.52,winter?'#82b7ca':'#1c7798');blue.addColorStop(1,winter?'#9ccdd9':'#55bec1');
   line(c,path,'#53652a68',width*1.78);line(c,path,winter?'#dce0d8':'#c2b693',width*1.41);
   line(c,path,winter?'#a5c4c9':'#9fd6c5',width*1.10);line(c,path,blue,width);
   line(c,path,'#235a6a45',width*.65);
   if(use3)view3.river(path.map(([x,y])=>xy(x,y)),width*.90);
   if(sky.dusk>.05&&span<850){
    const x=sky.light==='dawn'?w*.68:w*.32;
    const burn=c.createLinearGradient(x-w*.4,0,x+w*.4,0);
    burn.addColorStop(0,'#ffcc8300');burn.addColorStop(.33,'#ffa3386d');
    burn.addColorStop(.51,'#ffd997');burn.addColorStop(.66,'#ffbb4b92');burn.addColorStop(1,'#ffc47300');
    c.save();c.globalAlpha=.9*sky.dusk;line(c,path,burn,width*.95);c.restore()
   }
   if(span<600&&!sky.eco){
    for(let i=1;i<path.length;i++){
     const [a,b]=path[i-1],[p,q]=path[i];
     if(!inside(a,b,140+55*z))continue;
     const [x,y]=xy(a,b),dx=(p-a)*z,dy=(q-b)*z,len=Math.hypot(dx,dy);
     if(!len)continue;
     const rnd=random35((i+2)*413333+Math.floor(a)*356);
     const max=Math.min(110,Math.ceil(len/11));
     for(let k=0;k<max;k++){
      const f=k/max,u=x+dx*f,v=y+dy*f;
      if(u< -width||v< -width||u>w+width||v>h+width)continue;
      const shore=rnd()<.54,side=rnd()>.5?1:-1;
      const t=side*width*(shore?.51+rnd()*.13:rnd()*.47);
      const xx=u-dy*t/len,yy=v+dx*t/len;
      if(shore){
       spot(c,xx,yy,1+rnd()*width*.055,rnd()<.6?'#c7c0a3':'#747b65');
       if(use3&&span<220&&k%2===0&&rnd()>.17&&!bridges.some(([x,y])=>Math.hypot(u-xy(x,y)[0],v-xy(x,y)[1])<width*1.25)){
        const [wx,wy]=world(xx,yy);
        if(!nearby.some(o=>Math.hypot(wx-o.x,wy-o.y)<8))scenic('shore',xx,yy,Math.min(35,Math.max(7,width*(.25+rnd()*.28))),Math.floor(rnd()*4))
       }
       if(k%4===0&&rnd()>.55)scenic(use3&&span<220?'oak':'grove',u-dy*t*1.69/len,v+dx*t*1.69/len,Math.min(55,width*(.54+rnd()*.67)),rnd()<.6?4:1)
      }
      for(let j=0;j<4;j++){
       const shift=(rnd()-.5)*width,cx=xx+(rnd()-.5)*width*.16-shift*dx/len,cy=yy+(rnd()-.5)*width*.16-shift*dy/len;
       c.fillStyle=sky.dusk>.24&&rnd()>.58?'#ffe9a5b8':rnd()<.72?'#c0dfdba2':'#3059638c';
       c.fillRect(cx,cy,1+width*.21*rnd(),.6+rnd()*1.2)
      }
     }
    }
   }
  }
  for(const [x,y,r]of bridges)if(inside(x,y,145)&&span<1000){
   // Three masonry arches oriented across the actual local river tangent.
   const scale=bounded(z,.74,use3?38:21),[u,v]=xy(x,y),angle=Math.cos(r)<0?r-Math.PI:r;
   if(use3){scenic('bridge',u,v,Math.min(Math.min(w,h)*.52,scale*11.3),0,-angle);continue}
   c.save();c.translate(u,v);c.rotate(angle);c.scale(scale,scale);
   c.fillStyle='#26415287';c.fillRect(-5.7,-.6,11.5,2.95);
   c.fillStyle='#514246';c.fillRect(-5.68,-.18,11.36,1.89);
   c.beginPath();c.moveTo(-5.68,1.72);c.lineTo(-5.68,-.6);c.lineTo(5.68,-.6);c.lineTo(5.68,1.72);
   for(let i=1;i>=-1;i--){
    c.lineTo(i*3.6+1.46,1.72);c.bezierCurveTo(i*3.6+1.46,-.32,i*3.6-1.46,-.32,i*3.6-1.46,1.72)
   }
   c.closePath();c.fillStyle='#d9b586';c.fill();c.strokeStyle='#f8dbad';c.lineWidth=.2;c.stroke();
   c.beginPath();c.moveTo(-5.7,-.6);c.quadraticCurveTo(0,-2.31,5.7,-.6);c.lineWidth=2.4;c.strokeStyle='#8b6847';c.stroke();
   c.lineWidth=2.05;c.strokeStyle='#ffecb9';c.stroke();c.lineWidth=1.45;c.strokeStyle='#c89f73';c.stroke();
   for(let j of [-5.32,-1.74,1.74,5.32]){
    c.fillStyle='#d7b47e';c.fillRect(j-.23,-.93,.46,.92);
    c.fillStyle='#644337';c.fillRect(j-.2,-1.21,.4,.39);
    c.fillStyle='#ffdf8d';c.fillRect(j-.14,-1.56,.28,.37);
    lamp(u+(j*Math.cos(angle)+1.45*Math.sin(angle))*scale,v+(j*Math.sin(angle)-1.45*Math.cos(angle))*scale,scale*1.56)
   }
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
   c.closePath();c.fillStyle=ownerColor(o.owner)+(layer==='clan'?'52':'1a');c.fill();c.lineWidth=layer==='clan'?5:3.2;
   c.strokeStyle='#fff0c0b0';c.stroke();c.lineWidth=layer==='clan'?3.7:2.5;c.strokeStyle=ownerColor(o.owner);c.setLineDash([9,4]);c.stroke();c.setLineDash([])
  }
  c.restore();c.restore();
  c.strokeStyle='#709ea6';c.lineWidth=1;c.strokeRect(left,top,dx,dy);
  if(use3){illuminate(c,[]);view3.ground(buffer,ox,oy,z,sky);c.clearRect(0,0,w,h)}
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
   const closeDetail=use3&&span<64,limit=Math.min(w,h);
   let size=royal?bounded(510*z,limit*.13,Math.min(closeDetail?limit*.64:212,Math.max(33,limit*.19+z*22))):
    type==='fort'?bounded(91*z,31,closeDetail?limit*.54:131):player?bounded(21*z,31,closeDetail?limit*.56:178):bounded(14.2*z,23,closeDetail?limit*.36:106);
   if(royal&&span<=1800){
    const close=self&&self.land===o.land?Math.hypot(o.x-self.x,o.y-self.y)*z:Infinity;
    size=Math.min(size,Math.max(37,close*1.21))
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
   if(mine)size=Math.max(36,size*1.07);
   const rank=(active?22:mine?19:royal?10:player?8:type==='fort'?6:type==='beacon'?3:resource?1:2);
   sorted.push({o,u,v,hue,size,type,mine,player,active,royal,rank})
  }
  for(const m of sorted.sort((a,b)=>a.rank-b.rank||a.v-b.v)){
   const {o,u,v,hue,size,type,mine,player,active,royal,rank}=m;
   const isCity=player||royal||type==='fort';
   const use3D=!use3&&span<420&&isCity&&type!=='throne'&&o.land>=0&&o.land<=8;
   const mini=use3D&&window.Crown36?.mini?.(o.land);
   if(use3D&&!mini)waitingMini=true;
   if(!use3&&size>=28){
    c.save();c.translate(u+size*.079,v+size*.285);c.scale(.62,.21);
    const felt=c.createRadialGradient(0,0,size*.03,0,0,size);
    felt.addColorStop(0,'#241b1edb');felt.addColorStop(.63,'#251c22a4');felt.addColorStop(1,'#29271a00');
    c.fillStyle=felt;c.fillRect(-size,-size,2*size,2*size);c.restore()
   }
   if(active||mine||o.owner||mini){
    c.beginPath();c.ellipse(u,v+.28*size,size*.57,size*.22,0,0,2*Math.PI);
    c.fillStyle=hue+(use3?'10':'51');c.fill();c.lineWidth=active?3:mine?2.25:1.5;c.strokeStyle=active||mine?'#fff49b':hue;c.stroke()
   }
   const dormant=+o.until_ms>time0;
   if(dormant)c.globalAlpha=.49;
   if(use3)view3.add(type,u,v,size,isCity?Number(o.land??4):-1,royal?5:player?bounded(Math.ceil((Number(o.level)||1)/5),1,5):type==='fort'?3:0);
   else if(mini)c.drawImage(mini,u-size*.5,v-size*.51,size,size);
   else mapIcon(c,type==='fort'?'castle':type,u,v,size,hue,isCity?Number(o.land??4):-1,sky.season);
   if(isCity&&span<260&&size>39){
    const x=u+(mini?.24:.34)*size,y=v-.225*size,s=bounded(size/92,.65,1.6);
    c.save();c.translate(x,y);c.scale(s,s);
    c.strokeStyle='#694522';c.lineWidth=2.7;c.beginPath();c.moveTo(0,7);c.lineTo(0,-20);c.stroke();
    c.strokeStyle='#ffdf88';c.lineWidth=1;c.stroke();
    c.beginPath();c.moveTo(0,-18);c.bezierCurveTo(7,-23,13,-15,20,-17);c.lineTo(16,-12);c.lineTo(20,-7);
    c.bezierCurveTo(14,-4,8,-11,0,-6);c.closePath();c.fillStyle=hue;c.fill();c.stroke();
    spot(c,0,-20,1.6,'#ffe780');c.fillStyle='#ffea79';c.translate(7,-13);c.rotate(.785);c.fillRect(-2,-2,4,4);c.restore()
   }
   if(!dormant&&span<1700&&size>21){
    if(isCity){
     for(const [i,j,a]of [[0,36,12],[-14,32,8],[14,32,8],[-32,21,7],[32,21,7],[-11,1,6],[12,1,6],[0,-13,7],[-40,4,4],[40,4,4]]){
      lamp(u+size*i/128,v+size*j/128,size*a/100)
     }
    }else if(type==='camp'){lamp(u-size*.025,v+size*.24,size*.23);lamp(u+.21*size,v+.16*size,size*.1)}
    else if(type==='beacon')lamp(u,v-size*.19,size*.29);
    else lamp(u,v+size*.13,size*.13)
   }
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
  illuminate(c,lights,use3);if(use3)view3.complete();
  for(let {x,y,alt,text,col,o}of labels.sort((a,b)=>b.rank-a.rank)){
   if(x<0||x>w)continue;
   const herald=span<375&&(o.nick!=null||o.type==='capital'||o.type==='throne'||o.type==='fort');
   const font=span>4800?10:herald?12:11;
   c.font='bold '+font+'px system-ui';const sw=c.measureText(text).width/2+(herald?17:8);
   x=bounded(x,sw+2,w-sw-2);
   const blocked=t=>t<9||t>h-8||occupied.some(p=>Math.abs(p.x-x)<p.w+sw&&Math.abs(p.y-t)<22)
    ||sorted.some(p=>p.o!==o&&Math.abs(p.u-x)<sw+p.size*.33&&Math.abs(p.v-t)<p.size*.33+7);
   if(blocked(y)){
    if(!blocked(alt))y=alt;
    else if(key(o)!==selected&&!(o.nick!=null&&o.id===account)&&o.type!=='capital'&&o.type!=='throne')continue
   }
   if(y<6||y>h-5)continue;
   if(!herald)tag(c,x,y,text,col,font);
   else{
    const tab=c.createLinearGradient(x,y-11,x,y+12);
    tab.addColorStop(0,'#395066');tab.addColorStop(.22,'#182731f5');tab.addColorStop(1,'#16181df8');
    c.lineJoin='round';c.lineWidth=1.15;c.strokeStyle='#f1bf6b';c.fillStyle=tab;
    c.beginPath();c.moveTo(x-sw+3,y-10);c.lineTo(x+sw-5,y-10);c.lineTo(x+sw,y-4);c.lineTo(x+sw,y+4);c.lineTo(x+sw-5,y+10);c.lineTo(x-sw+3,y+10);c.closePath();c.fill();c.stroke();
    c.textAlign='center';c.fillStyle='#fffaeb';c.fillText(text,x+7,y+4);
    c.save();c.translate(x-sw+6,y-1);
    c.beginPath();c.moveTo(-9,-10);c.lineTo(0,-12);c.lineTo(9,-10);c.bezierCurveTo(9,3,8,7,0,12);c.bezierCurveTo(-8,7,-9,3,-9,-10);c.closePath();
    c.fillStyle=o.nick!=null?(o.id===account?'#1638a3':friendly(o)?'#067875':'#9b2424'):borders[o.land]||'#754835';c.fill();c.strokeStyle='#ffe486';c.stroke();
    c.beginPath();for(let z=0;z<16;z++){const a=z*Math.PI/8,r=z%2===0?6.4:2.45;c.lineTo(r*Math.sin(a),-1+r*Math.cos(a))}
    c.closePath();c.fillStyle='#ffe474';c.fill();c.restore()
   }
   const entry={obj:o,x,y,w:sw};hits.push(entry);occupied.push(entry)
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
   const transit=o.op!=='field'&&(dist>500||o.land!==undefined&&o.target_land!==undefined&&o.land!==o.target_land);
   if(span>1300&&!transit)continue;
   const bow=transit?Math.min(1900,.16*dist):0;
   const a=+o.x+dx*f,b=+o.y+dy*f-4*bow*f*(1-f);
   const own=o.pid===account,active=key(o)===selected;
   const color=sky.night>.45?(own?'#4eafff':friendly(o)?'#40dfdf':'#ff6264'):(own?'#0f67eb':friendly(o)?'#05898d':'#d73b43');
   if(moving&&f<1&&transit){
    const [x,y]=xy(a,b),[p,q]=xy(o.tx,o.ty);
    const [u,v]=xy(o.x,o.y);
    if(Math.max(p,u)<-70||Math.min(p,u)>w+70||Math.max(v,q)<-70||Math.min(v,q)-bow*z>h+70)continue;
    ctx.save();ctx.lineCap='round';ctx.beginPath();ctx.moveTo(u,v);
    ctx.quadraticCurveTo((u+p)/2,(v+q)/2-2*bow*z,p,q);
    ctx.strokeStyle=own?'#fff7cbbf':'#fff7cb85';ctx.lineWidth=3.8;ctx.stroke();
    ctx.strokeStyle=color;ctx.lineWidth=2;ctx.setLineDash([5,8]);ctx.lineDashOffset=sky.reduced?0:-ms*.018;ctx.stroke();ctx.setLineDash([]);
    if(inside(a,b)){
     ctx.translate(x,y);ctx.scale(dx>=0?1:-1,1);
     spot(ctx,0,0,4,'#fff1a3');ctx.lineWidth=2.5;ctx.strokeStyle='#fff4a8';
     ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(0,-19);ctx.stroke();ctx.beginPath();
     ctx.moveTo(0,-19);ctx.lineTo(17,-15+Math.sin(sky.reduced?0:ms/153)*1.2);ctx.lineTo(0,-9);ctx.closePath();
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
       if(use3)view3.army(ax,y,r*140,bounded(+o.kind||0,0,3),o.pid===account?'blue':friendly(o)?'ally':'red',Math.atan2(dx,dy),o,'idle',ms);
       else drawSquad(ctx,ax,y,sky.reduced?0:ms/1000,friendly(o)?'blue':'red',o.kind,dx>=0?1:-1,'idle',r);
       marchHits.push({obj:o,x:ax,y:y-7,r:16})
      }
     }
    }
    continue
   }
   if(moving&&f<1){
    line(ctx,[[a,b],[o.tx,o.ty]],'#fff7c699',4);
    ctx.lineDashOffset=sky.reduced?0:-ms*.018;line(ctx,[[a,b],[o.tx,o.ty]],color,2.6,[4,6]);ctx.lineDashOffset=0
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
   const size=bounded((use3?19:17)*z,31,use3?Math.min(Math.min(w,h)*.45,238):85),r=size/140;
   // Separate rally members and defenders by their projected formation size,
   // not a fixed 33px radius. The authoritative coordinates and routes stay intact.
   const gap=Math.max(33,size*.76),clear=(px,py)=>packed.every(p=>Math.hypot(px-p[0],(py-p[1])*1.45)>=gap);
   const pad=Math.min(size*.33,Math.min(w,h)*.12);
   let u=x,v=y;
   let heading=Math.atan2(o.tx-o.x,o.ty-o.y);
   if(o.battle46&&fighting){
    const b=(data.battles||[]).find(b=>b.id===o.battle46);
    if(b){const side=o.team===b.team_a?-1:1,peers=marches.filter(m=>m.battle46===o.battle46&&m.team===o.team).sort((a,b)=>a.id-b.id);
      u+=side*gap*.72;v+=(peers.findIndex(m=>m.id===o.id)-(peers.length-1)/2)*gap*.72;heading=-side*Math.PI/2;}
   }
   if(!moving&&o.target)u+=(o.tx>=o.x?-1:1)*bounded(13*z,32,88);
   if(!clear(u,v)){
    let found=false;
    for(let ring=1;ring<=4&&!found;ring++){
     const samples=8*ring;
     for(let i=0;i<samples;i++){
      const theta=i*Math.PI*2/samples;
      const px=x+Math.cos(theta)*gap*ring,py=y+Math.sin(theta)*gap*ring/1.45;
      if(px<pad||px>w-pad||py<pad||py>h-pad||!clear(px,py))continue;
      u=px;v=py;found=true;break
     }
    }
    // At extreme crowding a selectable marker is preferable to overlapping models.
    if(!found){spot(ctx,x,y,5.2,'#fffac9');spot(ctx,x,y,4,color);marchHits.push({obj:o,x,y,r:9});continue}
   }
   packed.push([u,v]);
   if(u!==x||v!==y){ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.lineWidth=1.5;ctx.strokeStyle=color;ctx.stroke()}
   if(own||active){ctx.strokeStyle=active?'#fff495':'#84e3ff';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(u,v,r*80,r*32,0,0,Math.PI*2);ctx.stroke()}
   if(use3){const shown=view3.army(u,v,size,bounded(+o.kind||0,0,3),own?'blue':friendly(o)?'ally':'red',heading,o,fighting?'fight':moving?'walk':'idle',ms);if(!shown){spot(ctx,u,v,5.2,'#fffac9');spot(ctx,u,v,4,color)}}
   else drawSquad(ctx,u,v,sky.reduced?0:ms/1000,friendly(o)?'blue':'red',o.kind,o.tx>=o.x?1:-1,fighting?'fight':moving?'walk':'idle',r);
   marchHits.push({obj:o,x:u,y:v-8,r:Math.max(17,size*.41)});
   if(span<200||own||active){
    const text=(fighting?'⚔ ':waiting?'Сбор · ':'')+Number(o.count).toLocaleString('ru-RU')+(fighting&&span<125?' · '+((data.players||[]).find(p=>p.id===o.pid)?.nick||'').slice(0,11):'');
    const ty=v-r*73-10;
    const tw=tag(ctx,u,ty,text,own?'#99e3ff':'#ffb577',11);
    marchHits.push({obj:o,x:u,y:ty,w:tw})
   }
  }
  return (!sky.reduced&&screenArmies.length>0)||marches.some(o=>(o.mode==='walk'||o.mode==='back')&&o.eta>t)
 }
 function draw(ms){
  frameId=0;if(dead||document.hidden||w<8||h<8||document.getElementById('battle46')?.open)return;
  if(flight){
   const t=bounded((ms-flight.t)/flight.duration,0,1),f=flight.anchor?1-(1-t)**3:t*t*(3-2*t);
   ox=flight.a+(flight.x-flight.a)*f;oy=flight.b+(flight.y-flight.b)*f;
   span=flight.anchor?flight.c+(flight.span-flight.c)*f:Math.exp(Math.log(flight.c)*(1-f)+Math.log(flight.span)*f);
   if(t>=1)flight=null;
   adjust()
  }
  if(dirty){underlay();dirty=false}
  ctx.clearRect(0,0,w,h);ctx.drawImage(buffer,0,0,w,h);
  if(use3)view3.clearArmies();const moving=renderMarch(ms);if(use3)view3.render();
  if(cameraChanged){
   if(ms-lastMove>=75||!flight&&touches.size===0){
    cameraChanged=false;lastMove=ms;
    onMove(Math.round(ox),Math.round(oy),Math.round(span))
   }else if(!flight){clearTimeout(moveDue);moveDue=setTimeout(drawSoon,80)}
  }
  if(!frameId&&!dead&&(moving||use3&&view3.waterMotion))timer=setTimeout(drawSoon,sky.reduced?180:sky.eco?95:moving?42:75)
 }
 resize();
 return {
  update(snap){
   if(dead||!snap)return;
   data=snap;time0=Number(data.now)||Date.now();now0=performance.now();
   account=data.me;self=data.players?.find(p=>p.id===account);
   objects=[...(data.sites||[]),...(data.players||[])];marches=data.marches||[];
   // A poll often changes only marching progress. Retain the expensive scenic layer in that case.
   const fields=[account,data.season];
   for(const o of objects)fields.push(o.id,o.land,o.type,o.team,o.owner,o.x,o.y,o.level,o.nick,o.name,o.hp,o.maxhp,+o.until_ms>time0);
   const next=JSON.stringify(fields);
   if(signature!==next||waitingMini&&window.Crown36?.mini){signature=next;invalidate()}
   else{
    const byId=new Map(objects.map(o=>[key(o),o]));
    for(const h of hits)h.obj=byId.get(key(h.obj))||h.obj;
    marchHits=[];drawSoon()
   }
  },
  focus,climate,
  zoom(f){if(Number.isFinite(f)&&f>0)focus(ox,oy,(flight?.span||span)/f)},
  layer(name){layer=name;invalidate()},
  destroy(){
   dead=true;ro?.disconnect();canvas.style.touchAction=prevTouch;for(const off of listeners)off();
   cancelAnimationFrame(frameId);clearTimeout(timer);clearTimeout(moveDue);
   view3?.destroy();buffer.width=buffer.height=1;touches.clear();objects=[];marches=[];hits=[];marchHits=[]
  }
 }
}
})();
