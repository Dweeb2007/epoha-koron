// Original modular sculpted-in-mesh character family. One procedural scene per selected commander.
// Hierarchical skeleton: pelvis, torso, head, articulated shoulders/elbows/hips/knees, cape.
import * as T from 'three';
const palette=[['#294c70','#bd975b'],['#385e46','#efcb84'],['#863b3a','#bdb4a3'],['#49395e','#d1a55f'],['#286966','#d3ae68'],['#6c462d','#d4b68d'],['#3f4a59','#9dadbc'],['#7c5c2c','#e1c56a'],['#6f354f','#bb997b'],['#3d5557','#d7cbbc'],['#b2814b','#3b5453']];
const women=new Set(['eira','astrid','iva','maren','mira','nika','realm2','realm4','realm6','realm7','sky8','sky9','sky11','sky13','sky15','sky17','sky19','sky21','sky23','sky25','sky27','sky29','sky32','sky34','sky35','sky36','sky38','sky41','sky45','sky47','sky49','yara']);
const skin=['#e0a87b','#f2c5a0','#bb835e','#9c6449','#754b38','#d09b75'],hair=['#352722','#4f3025','#b97741','#cfb16f','#23262a','#a9a2a1','#703c2c'];
export function character47(h){
 const n=h.idx,w=women.has(h.id),r=(n*17+9)%palette.length,cols=palette[r],seed=(n*53+13),type=h.affinity||0,rare=h.rarity>=4,gears=h.gear||[],helmet=(n+type)%6;
 const materials=new Map(),M=(v,metal=0,rough=.68)=>{let k=v+metal+rough;if(!materials.has(k))materials.set(k,new T.MeshStandardMaterial({color:v,metalness:metal,roughness:rough}));return materials.get(k)};
 const fabric=M(cols[0]),gold=M(gears[0]>=4?'#e9c46a':cols[1],.62,.35),steel=M(gears[2]>=4?'#cfac5b':'#9faeb5',.72,.28),dark=M('#312b29'),leather=M('#654331'),skinM=M(skin[(n*5+Math.floor(n/6))%skin.length]),hairM=M(hair[(n*3+Math.floor(n/5))%hair.length]),ivory=M('#e7dbc4'),black=M('#222b29'),gem=M(['#4a9fa0','#b13d40','#65867d','#466fbb'][n%4],.35,.23);
 const root=new T.Group(),group=(p,x=0,y=0,z=0)=>{const o=new T.Group();o.position.set(x,y,z);p.add(o);return o};
 const mesh=(p,g,m,x,y,z,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.rotation.set(rx,ry,rz);p.add(o);o.castShadow=true;o.receiveShadow=true;return o};
 const ball=(p,m,x,y,z,sx,sy,sz)=>mesh(p,new T.SphereGeometry(1,16,12),m,x,y,z,sx,sy,sz);
 const box=(p,m,x,y,z,a,b,c,rx=0,ry=0,rz=0)=>mesh(p,new T.BoxGeometry(a,b,c),m,x,y,z,1,1,1,rx,ry,rz);
 const cyl=(p,m,x,y,z,r1,r2,len,rz=0,rx=0,seg=14)=>mesh(p,new T.CylinderGeometry(r1,r2,len,seg),m,x,y,z,1,1,1,rx,0,rz);
 const tor=(p,m,x,y,z,rad,tube,rx=0,ry=0,rz=0)=>mesh(p,new T.TorusGeometry(rad,tube,8,22),m,x,y,z,1,1,1,rx,ry,rz);
 const line=(p,m,a,b,rad)=>{const A=new T.Vector3(...a),B=new T.Vector3(...b),diff=B.clone().sub(A),o=mesh(p,new T.CylinderGeometry(rad,rad,diff.length(),10),m,...A.add(B).multiplyScalar(.5).toArray());o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),diff.normalize());return o};
 const pelvis=group(root,0,1.75),torso=group(pelvis,0,.10),waist=w?.34:.42,shoulder=w?.52:.61;
 ball(torso,fabric,0,.53,0,shoulder,.67,.33);ball(torso,fabric,0,.12,.01,waist,.33,.30);
 // layered cuirass, engraved belt, woven skirt over breeches
 if(type===0||rare){
  ball(torso,steel,0,.66,.205,shoulder*.86,.43,.21);
  for(let j=0;j<5;j++)box(torso,j===0?gold:steel,0,.28-j*.10,.306-.012*j,waist*1.8-j*.025,.086,.08,0,0,0);
  for(let x of [-1,1])line(torso,gold,[x*.09,.84,.404],[x*.40,.60,.30],.022);
 }else{
  box(torso,leather,0,.60,.28,.13,1.05,.055,0,0,-.46);box(torso,leather,0,.25,.32,.68,.17,.07);
  for(let k=0;k<5;k++)ball(torso,gold,.11,.28+k*.14,.355,.034,.034,.022);
 }
 cyl(torso,dark,0,.015,0,waist+.025,waist+.04,.16);box(torso,gold,0,.02,.328,.19,.17,.055);box(torso,gem,0,.02,.36,.085,.077,.035,0,0,.785);
 for(let j=0;j<8;j++){let ang=j*Math.PI/4;const skirt=box(torso,j%2?fabric:leather,Math.sin(ang)*.355,-.25,Math.cos(ang)*.29,.23,.42,.09,0,ang,.04*Math.sin(ang));skirt.rotation.x=-.1*Math.cos(ang);box(skirt,gold,0,-.18,.052,.195,.039,.023)}
 // Long mantle, bendable cape segments, trim and brooch.
 const cape=group(torso,0,.93,-.235);
 if(rare||n%3===1){for(let k=0;k<5;k++){let part=box(cape,fabric,(k-2)*.20,-.80,-.13-.04*Math.abs(k-2),.218,1.62,.055,.14,0,(k-2)*.055);box(part,gold,0,-.78,0,.218,.055,.068)}}
 const collar=cyl(torso,ivory,0,1.02,0,.26,.30,.18);
 const head=group(torso,0,1.12,.015);cyl(head,skinM,0,.10,0,.15,.17,.26);
 ball(head,skinM,0,.39,.012,.346,.415,.32);
 ball(head,skinM,0,.23,.067,.294,.25,.267);
 for(let side of [-1,1]){
  ball(head,skinM,side*.335,.36,.008,.067,.113,.068);
  ball(head,ivory,side*.119,.434,.273,.102,.060,.058);ball(head,black,side*.119+.012,.435,.323,.047,.048,.018);ball(head,M('#fff4df'),side*.119+.001,.454,.341,.014,.014,.009);
  const brow=ball(head,hairM,side*.122,.52,.275,.109,.029,.048);brow.rotation.z=side*(w?.08:.13);
  if(w||rare)ball(head,gold,side*.37,.28,.023,.038,.046,.029);
 }
 ball(head,skinM,0,.357,.325,.075,.093,.078);ball(head,skinM,0,.308,.359,.086,.044,.048);
 ball(head,M('#975344'),0,.231,.303,.118,.024,.033);ball(head,skinM,0,.206,.303,.107,.033,.034);
 if(!w&&n%3!==1){ball(head,hairM,0,.103,.153,.275,.19,.23);for(let j=0;j<5;j++)ball(head,hairM,(j-2)*.075,.02,.24,.075,.13+(j===2?.05:0),.075);for(let side of [-1,1])ball(head,hairM,side*.092,.275,.30,.10,.037,.043)}
 ball(head,hairM,0,.57,-.055,.352,.29,.31);
 if(w){for(let side of [-1,1]){ball(head,hairM,side*.283,.48,-.08,.13,.34,.18);for(let j=0;j<6;j++)ball(head,hairM,side*(.28+.025*Math.sin(j)),.25-j*.112,-.13,.091,.09,.095)}}
 else if(n%4===0)for(let j=0;j<5;j++)ball(head,hairM,(j-2)*.115,.65,.10,.13,.20,.17);
 // Individually varied headgear: circlet, kettle helm, conical nasal helm, eastern layered guard, feather, hood.
 if(helmet===0){cyl(head,steel,0,.65,0,.23,.365,.32);cyl(head,gold,0,.511,0,.369,.375,.064);box(head,steel,0,.40,.323,.057,.22,.068)}
 else if(helmet===1){tor(head,gold,0,.61,0,.326,.035,Math.PI/2);ball(head,gem,0,.61,.327,.062,.076,.034)}
 else if(helmet===2){ball(head,steel,0,.665,-.009,.355,.26,.335);cyl(head,gold,0,.545,0,.40,.42,.053);for(let side of [-1,1])box(head,steel,side*.315,.36,-.13,.10,.34,.285,0,0,side*.12)}
 else if(helmet===3){ball(head,fabric,0,.62,-.09,.367,.29,.345);for(let j=0;j<3;j++)cyl(head,gold,0,.49+j*.095,-.04,.355-j*.024,.363-j*.024,.035);ball(head,gem,0,.69,.255,.07,.09,.05)}
 else if(helmet===4){cyl(head,leather,0,.65,0,.18,.36,.20);cyl(head,gold,0,.55,0,.38,.40,.050);for(let j=0;j<5;j++){let f=ball(head,fabric,.12+j*.035,.77+j*.055,-.08,.075,.19,.045);f.rotation.z=-.45}}
 else{ball(head,fabric,0,.56,-.09,.39,.31,.35);for(let side of [-1,1])ball(head,fabric,side*.31,.38,-.07,.11,.29,.25);tor(head,gold,0,.56,.015,.344,.022,Math.PI/2)}
 const arms=[],legs=[];
 for(let side of [-1,1]){
  const arm=group(torso,side*shoulder,.86,.015);arm.rotation.z=side*.16;
  ball(arm,rare?steel:fabric,side*.035,-.10,0,.245,.222,.226);ball(arm,gold,side*.055,-.16,.06,.245,.077,.210);cyl(arm,fabric,0,-.30,0,.145,.13,.42);
  const elbow=group(arm,0,-.47,0);elbow.rotation.x=-.18;ball(elbow,leather,0,-.17,0,.15,.25,.138);cyl(elbow,gold,0,-.29,0,.138,.137,.076);ball(elbow,skinM,0,-.385,.012,.128,.135,.106);
  arms.push({arm,elbow});
  const hip=group(pelvis,side*.235,-.13,0);ball(hip,dark,0,-.31,0,.208,.386,.208);const knee=group(hip,0,-.60,0);ball(knee,steel,0,-.006,.11,.165,.14,.15);cyl(knee,leather,0,-.31,0,.143,.174,.58);box(knee,gold,0,-.11,.132,.20,.08,.05);ball(knee,leather,0,-.61,.12,.177,.145,.29);legs.push({hip,knee});
 }
 // Right weapon. Actual different silhouette by specialty, plus left shield/quiver/banner.
 const hand=group(arms[0].elbow,0,-.38,.10);
 if(type===2){
  const bow=group(hand,0,-.04,.04);for(let j=0;j<12;j++){let a=-1.22+j*2.44/12,b=a+2.44/12;line(bow,gold,[Math.cos(a)*.30,Math.sin(a)*.87,0],[Math.cos(b)*.30,Math.sin(b)*.87,0],.035)}line(bow,ivory,[.3*Math.cos(1.22),-.87*Math.sin(1.22),0],[.3*Math.cos(1.22),.87*Math.sin(1.22),0],.012);const quiver=group(torso,.27,.36,-.40);quiver.rotation.z=-.3;cyl(quiver,leather,0,.24,0,.14,.10,.77);for(let j=0;j<5;j++){let xx=(j-2)*.045;line(quiver,ivory,[xx,.5,0],[xx,1.02,0],.012);box(quiver,fabric,xx,1.0,0,.055,.16,.018)}
 }else if(type===1){
  cyl(hand,leather,0,.45,0,.041,.045,2.5);cyl(hand,gold,0,1.64,0,.055,.055,.16);mesh(hand,new T.ConeGeometry(.11,.39,4),steel,0,1.91,0);
 }else if(type===3){
  cyl(hand,leather,0,.23,0,.058,.058,1.35);
  if(n%2){box(hand,steel,0,.83,0,.52,.27,.29);box(hand,gold,0,.83,.15,.36,.20,.05)}else{box(hand,steel,.18,.82,0,.37,.37,.11,0,0,.13);box(hand,gold,-.09,.82,0,.15,.21,.12)}
 }else{
  cyl(hand,dark,0,.06,0,.06,.06,.28);box(hand,gold,0,.23,0,.38,.07,.13);mesh(hand,new T.CylinderGeometry(.015,.121,1.14,4),steel,0,.82,0,1,1,.38,0,Math.PI/4);ball(hand,gold,0,-.10,0,.09,.074,.09);
  const shield=group(arms[1].elbow,.02,-.25,.18);shield.rotation.y=-.20;
  if(n%2){cyl(shield,leather,0,0,0,.36,.36,.115,0,Math.PI/2);cyl(shield,gold,0,0,.06,.32,.32,.05,0,Math.PI/2);cyl(shield,fabric,0,0,.09,.27,.27,.03,0,Math.PI/2);ball(shield,steel,0,0,.14,.086,.086,.06)}
  else{box(shield,gold,0,0,0,.60,.77,.10,0,0,.07);box(shield,fabric,0,0,.057,.51,.66,.035,0,0,.07);box(shield,gem,0,.04,.089,.18,.18,.04,0,0,.785)}
 }
 if(n%4===2||h.rarity===5){const banner=group(torso,-.33,.24,-.4);line(banner,leather,[0,-.25,0],[0,1.92,0],.034);ball(banner,gold,0,1.95,0,.063,.063,.063);box(banner,fabric,-.30,1.52,0,.60,.64,.035);box(banner,gold,-.30,1.52,.031,.15,.15,.02,0,0,.785)}
 const height=.94+(n%7)*.019,wide=w?.88:1+(n%5)*.022;root.scale.set(wide,height,wide);root.position.y=-.18;
 root.userData.animate=(t,attack=0,walk=false)=>{
  const b=Math.sin(t*1.75),k=Math.sin(t*2.1+seed);
  pelvis.position.y=1.75+.018*b;torso.rotation.y=.045*Math.sin(t*.84);torso.rotation.z=.019*k;head.rotation.y=.085*Math.sin(t*.95+seed);head.rotation.x=.025*b;
  cape.rotation.x=.07+.045*Math.sin(t*1.7);cape.rotation.z=.035*Math.sin(t*1.1);
  arms.forEach(({arm,elbow},i)=>{const side=i?1:-1;arm.rotation.z=side*(.36+.033*b);arm.rotation.x=.04*k;elbow.rotation.x=-.18-.055*b});
  legs.forEach(({hip,knee},i)=>{hip.rotation.z=(i?1:-1)*.06;hip.rotation.x=.025*k*(i?1:-1);knee.rotation.x=.025*b});
  if(walk){const stride=Math.sin(t*5);pelvis.position.y+=.045*Math.abs(stride);legs.forEach(({hip,knee},i)=>{const v=stride*(i?1:-1);hip.rotation.x=v*.34;knee.rotation.x=Math.max(0,-v)*.5;arms[i].arm.rotation.x=-v*.26})}
  if(attack>0){let swing=Math.sin(Math.PI*attack),strike=Math.sin(2*Math.PI*attack);arms[0].arm.rotation.x=-1.6*swing;arms[0].arm.rotation.z=-.18-.7*strike;arms[0].elbow.rotation.x=-.65*swing;torso.rotation.y=-.4*strike;legs[0].hip.rotation.x=-.20*swing}
 };
 return root;
}
