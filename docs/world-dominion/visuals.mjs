// Original World Dominion assets. All geometry is generated from reusable
// architectural details; materials and sunlight are shared by terrain and props.
export const team=[0xb4ac82,0x378aca,0x4b9e79,0xca5e51,0x9a78bc];
export const palette=team.map(c=>'#'+c.toString(16).padStart(6,'0'));
export const rgb=c=>typeof c==='number'?[(c>>16&255)/255,(c>>8&255)/255,(c&255)/255]:c;
export const tint=(c,k)=>rgb(c).map(v=>Math.min(1,Math.max(0,v*k)));
export const mix=(a,b,t)=>rgb(a).map((v,i)=>v*(1-t)+rgb(b)[i]*t);
export function hash(a,b,k=123){let n=Math.imul(a+876,374761393)^Math.imul(b+345,668265263)^k;n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967296}
const norm=a=>{const l=Math.hypot(...a)||1;return a.map(v=>v/l)};
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const dot=(a,b)=>a.reduce((v,n,i)=>v+n*b[i],0);
const PI=Math.PI,T=PI*2;

export class Geometry{
 constructor(){this.v=[];this.shadows=[]}
 tri(a,b,c,col,mat=1,ns=null){
  const n=norm(cross(sub(b,a),sub(c,a))),color=rgb(col);
  for(const [i,p] of [a,b,c].entries())this.v.push(...p,...(ns?.[i]||n),...color,mat)
 }
 quad(a,b,c,d,col,mat=1,ns=null){this.tri(a,b,c,col,mat,ns&&[ns[0],ns[1],ns[2]]);this.tri(a,c,d,col,mat,ns&&[ns[0],ns[2],ns[3]])}
 box(x,z,h,w,d,ht,col,rot=0,mat=1){
  if(w<=0||d<=0||ht<=0)return;
  const c=Math.cos(rot),s=Math.sin(rot),p=(a,b,y)=>[x+a*c-b*s,h+y,z+a*s+b*c];
  const a=p(-w/2,-d/2,0),b=p(w/2,-d/2,0),e=p(w/2,d/2,0),f=p(-w/2,d/2,0),A=p(-w/2,-d/2,ht),B=p(w/2,-d/2,ht),E=p(w/2,d/2,ht),F=p(-w/2,d/2,ht);
  this.quad(A,F,E,B,col,mat);this.quad(a,A,B,b,col,mat);this.quad(b,B,E,e,col,mat);this.quad(e,E,F,f,col,mat);this.quad(f,F,A,a,col,mat)
 }
 // Footprint polygon in local X/Z, counter-clockwise when viewed from above.
 prism(x,z,h,points,ht,col,rot=0,mat=1,topCol=col){
  const c=Math.cos(rot),s=Math.sin(rot),p=(a,k)=>[x+a[0]*c-a[1]*s,h+k,z+a[0]*s+a[1]*c];
  const top=points.map(a=>p(a,ht)),bottom=points.map(a=>p(a,0));
  const mid=top.reduce((a,b)=>a.map((v,i)=>v+b[i]/top.length),[0,0,0]);
  for(let i=0;i<top.length;i++){
   let j=(i+1)%top.length;this.tri(mid,top[j],top[i],topCol,mat);
   this.quad(bottom[i],top[i],top[j],bottom[j],col,mat)
  }
 }
 rod(a,b,r,r2,col,n=8,mat=1){
  const axis=norm(sub(b,a)),basis=norm(cross(axis,Math.abs(axis[1])>.94?[1,0,0]:[0,1,0])),v=norm(cross(axis,basis));
  const p=(pt,R,i)=>pt.map((x,j)=>x+(basis[j]*Math.cos(i*T/n)+v[j]*Math.sin(i*T/n))*R);
  for(let i=0;i<n;i++){
   const A=p(a,r,i),B=p(a,r,i+1),C=p(b,r2,i+1),D=p(b,r2,i);this.quad(A,B,C,D,col,mat);
   this.tri(b,D,C,col,mat)
  }
 }
 cylinder(x,z,h,r,r2,ht,col,n=10,mat=1){this.rod([x,h,z],[x,h+ht,z],r,r2,col,n,mat)}
 ellipsoid(x,z,h,rx,rz,ry,col,n=8,rings=4,mat=1,jitter=0,seed=0){
  const p=(j,i)=>{const theta=j/rings*PI,phi=i/n*T,rad=Math.sin(theta),k=1+jitter*(hash(i%n,j,seed)-.5);
   const v=[Math.cos(phi)*rad,Math.cos(theta),Math.sin(phi)*rad];return {p:[x+rx*v[0]*k,h+ry*v[1]*k,z+rz*v[2]*k],n:norm([v[0]/rx,v[1]/ry,v[2]/rz])}};
  for(let j=0;j<rings;j++)for(let i=0;i<n;i++){const a=p(j,i),b=p(j+1,i),c=p(j+1,i+1),d=p(j,i+1),shade=mat===2?tint(col,.9+hash(i,j,seed)*.2):col;
   if(j>0)this.tri(a.p,b.p,d.p,shade,mat,[a.n,b.n,d.n]);if(j<rings-1)this.tri(b.p,c.p,d.p,shade,mat,[b.n,c.n,d.n])}
 }
 disc(x,z,h,r,col,n=18,mat=1,rz=r){for(let i=0;i<n;i++){const a=i*T/n,b=(i+1)*T/n;this.tri([x,h,z],[x+r*Math.cos(b),h,z+rz*Math.sin(b)],[x+r*Math.cos(a),h,z+rz*Math.sin(a)],col,mat)}}
 // Ridge-roof mesh, useful on offices and residential modules.
 roof(x,z,h,w,d,rise,col,rot=0){
  const c=Math.cos(rot),s=Math.sin(rot),p=(a,b,k)=>[x+a*c-b*s,h+k,z+a*s+b*c];
  const A=p(-w/2,-d/2,0),B=p(w/2,-d/2,0),C=p(w/2,d/2,0),D=p(-w/2,d/2,0),E=p(-w/2,0,rise),F=p(w/2,0,rise);
  this.quad(A,E,F,B,col,7);this.quad(E,D,C,F,col,7);
  this.tri(A,D,E,0xb7ae99);this.tri(C,B,F,0xb7ae99);
 }
}
export function tree(g,x,z,h,t,seed,conifer=false){
 const ht=.78+t*.98,rad=.23+t*.22,trunk=0x79634b;
 const tx=x+(hash(seed,2,11)-.5)*.15,tz=z+(hash(seed,3,11)-.5)*.15;
 g.rod([x,h,z],[tx,h+ht*.79,tz],.045+t*.018,.022,trunk,6);
 if(conifer){
  const col=mix(0x345747,0x577c52,hash(seed,4,12));
  for(let j=0;j<4;j++){
   const H=h+ht*(.24+j*.18),r=rad*(1.30-j*.24);
   // Tiered irregular boughs, not a single cone.
   g.ellipsoid(tx,tz,H+ht*.13,r,r*.90,ht*.23,tint(col,1+j*.035),7,3,2,.28,seed+j)
  }
 }else{
  const col=mix(0x56763b,0x80a344,hash(seed,3,12)),wide=rad*1.1;
  for(let j=0;j<4;j++){
   const a=j*T/4+seed*.03,r=j===3?.03:rad*.45;
   const X=tx+Math.cos(a)*r,Z=tz+Math.sin(a)*r,Y=h+ht*(j===3?.90:.67+hash(seed,j,72)*.15);
   if(j<3)g.rod([tx,h+ht*.38,tz],[X,Y,Z],.026,.013,trunk,5);
   g.ellipsoid(X,Z,Y,wide*(j===3?.86:.82),wide*.78,ht*.27,tint(col,.88+j*.07),7,3,2,.35,seed+j*79)
  }
 }
}
export function rock(g,x,z,h,r,seed,col=0x92918a){
 const points=Array.from({length:6},(_,i)=>{const a=i*T/6,k=r*(.7+hash(seed,i,71)*.45);return[Math.cos(a)*k,Math.sin(a)*k]});
 const top=points.map(([a,b],i)=>[x+a*.56,h+r*(.34+hash(seed,i,91)*.55),z+b*.54]);
 const bottom=points.map(([a,b])=>[x+a,h-.05,z+b]);
 for(let j=0;j<6;j++){const i=(j+1)%6;g.quad(bottom[j],top[j],top[i],bottom[i],tint(col,.82+hash(seed,j,1)*.25),8);g.tri([x,h+r*.75,z],top[i],top[j],tint(col,.92+hash(seed,j,3)*.17),8)}
}
const iron=0x5b6768,steel=0x879595,concrete=0xb4b9ac,plaster=0xc0bca9,glass=0x344f60,window=0x527682,asphalt=0x656c66,dark=0x3e4846,wood=0x876b4c,rubber=0x283333,light=0xe8d5a4;
export function buildingModel(g,b,h,now=0,detail=true){
 const {x,y,type,pid}=b,col=team[pid]||team[0],f=Math.max(.07,b.progress??1),at=(X,Y,H)=>[x+X,h+H*f,y+Y];
 const box=(X,Y,H,W,D,T,C,R=0,M=1)=>g.box(x+X,y+Y,h+H*f,W,D,T*f,C,R,M);
 const cyl=(X,Y,H,r,r2,T,C,n=12,M=1)=>g.cylinder(x+X,y+Y,h+H*f,r,r2,T*f,C,n,M);
 const rod=(a,d,r,c,M=4)=>g.rod(at(...a),at(...d),r,r,c,7,M);
 const flag=(X,Y,H=1.12)=>{
  rod([X,Y,0],[X,Y,H],.011,steel);const wave=Math.sin(now*2.2+X*17)*.025;
  for(let i=0;i<5;i++){let a=i/5,b=(i+1)/5,xt=X+a*.24,xb=X+b*.24,za=Y+wave*Math.sin(a*T),zb=Y+wave*Math.sin(b*T);
   g.quad([x+xt,h+(H-.02)*f,y+za],[x+xt,h+(H-.15)*f,y+za],[x+xb,h+(H-.15)*f,y+zb],[x+xb,h+(H-.02)*f,y+zb],col,1)}
 };
 const windows=(row=0,count=3,front=.33,w=.14,span=.67)=>{
  for(let i=0;i<count;i++){let X=(i-(count-1)/2)*span/count;
   box(X,front,row,.17,.018,.15,0xd1d3c8);box(X,front+.012,row+.024,w,.02,.104,window,0,3);
   if(detail)box(X,front+.026,row+.025,.012,.01,.105,0x283a42)}
 };
 const vents=(X,Y,H,w,d)=>{
  box(X,Y,H,w,d,.07,steel,0,4);
  if(detail)for(let j=0;j<4;j++)box(X+(j-1.5)*w*.21,Y,H+.072,w*.09,d*.87,.009,dark,0,4)
 };
 const door=(X,Y,H,w=.21,hh=.22)=>{
  box(X,Y,H,w+.035,.025,hh+.015,concrete);
  box(X,Y+.016,H+.014,w,.024,hh,iron,0,4);
  for(let i=1;i<4;i++)box(X,Y+.030,H+.014+i*hh/4,w,.008,.007,dark)
 };
 const crates=(X,Y,H,c=0x839589)=>{box(X,Y,H,.15,.13,.12,c);box(X,Y,H+.112,.16,.14,.018,tint(c,.8));for(const k of [-.055,.055])box(X+k,Y+.071,H,.012,.01,.12,0x515851)};
 if(type==='bridge'){
  g.box(x,y,.08,.99,.99,.12,0x7d8580,0,1);
  g.box(x,y,.198,.82,.97,.017,0x666d6a,0,7);
  for(const z of [-.45,.45]){g.box(x,y+z,.20,.99,.03,.15,0xa4ada9,0,4);
   for(let i=0;i<4;i++)g.box(x+(i-1.5)*.28,y+z,.17,.025,.05,.21,steel,0,4)}
  for(let k=0;k<3;k++)g.box(x+(k-1)*.30,y,.219,.12,.027,.004,light,0,1);
  return
 }
 // Foundations, curb and paved apron. Every footprint remains one gameplay cell.
 box(0,0,0,.98,.98,.022,0x747d6b);
 box(0,0,.02,.94,.94,.023,0xa5aaa0);
 box(0,0,.045,.89,.89,.009,asphalt,0,7);
 box(0,.424,.054,.87,.12,.012,concrete,0,7);
 for(const X of [-.43,.43])box(X,0,.053,.035,.89,.025,0xb8b8ad);
 if(type==='hq'){
  box(0,-.025,.052,.78,.68,.055,0x929e9a);
  box(0,-.03,.107,.69,.61,.47,plaster);
  box(0,-.03,.28,.72,.64,.025,0xe4ded0);
  box(0,-.03,.48,.72,.64,.032,0xb2b9b6);
  windows(.22,4,.286,.105,.62);windows(.39,4,.286,.105,.62);
  for(const side of [-1,1]){for(let j=0;j<3;j++){box(side*.346,-.24+j*.21,.22,.018,.12,.11,window,0,3);box(side*.346,-.24+j*.21,.38,.018,.12,.105,window,0,3)}}
  door(.00,.304,.105,.21,.225);box(0,.37,.08,.32,.15,.045,0xd3ceba);
  for(let j=0;j<3;j++)box(0,.397+j*.025,.052,.30,.044,.015+j*.011,0x9fa7a0);
  box(0,-.03,.577,.77,.69,.065,0x566b72,0,7);
  for(const X of [-.361,.361])box(X,-.03,.642,.035,.67,.032,0xa6b0aa);
  for(const Y of [-.345,.285])box(0,Y,.642,.72,.035,.032,0xa6b0aa);
  box(-.17,-.13,.644,.34,.34,.25,0x9aa8ab);
  box(-.17,-.13,.86,.37,.37,.048,0x6a8085,0,7);
  windows(.71,2,.055,.096,.30);
  box(-.17,-.13,.912,.32,.32,.022,col,0,4);
  vents(.17,.03,.644,.18,.17);vents(.18,-.22,.644,.17,.14);
  rod([.24,-.24,.72],[.24,-.24,1.23],.012,iron);rod([.12,-.24,1.10],[.35,-.24,1.10],.008,steel);
  cyl(-.15,-.14,.934,.09,.035,.07,0xc5ccca,12,4);flag(.36,.36,1.13);
  // Distinctive blue/ochre/etc. identity bands, not full saturated buildings.
  box(0,.326,.541,.58,.023,.047,col);box(-.346,-.03,.542,.023,.51,.046,col);
 }else if(type==='house'){
  box(0,-.035,.055,.66,.59,.44,0xc9bfaa);
  box(0,-.035,.13,.68,.61,.034,0x968c77);
  windows(.29,3,.273,.1,.51);
  for(const X of [-.33,.33])for(let j=0;j<2;j++)box(X,-.18+j*.27,.29,.018,.17,.13,window,0,3);
  door(.18,.29,.083,.14,.21);box(.18,.352,.05,.24,.14,.024,concrete);
  g.roof(x,y-.035,h+.495*f,.75,.68,.18*f,0x8c5b4c);
  for(let j=0;j<5;j++){const X=-.30+j*.15;rod([X,-.365,.49],[X,-.035,.674],.005,0x5f4940,7);rod([X,-.035,.674],[X,.295,.49],.005,0x695047,7)}
  box(0,-.035,.676,.76,.033,.022,0x634e45,0,7);
  box(-.22,-.21,.555,.14,.13,.25,0x8e8579);box(-.22,-.21,.79,.17,.155,.028,0x505754);
  box(-.23,.336,.51,.22,.032,.065,col);
  vents(.28,-.32,.055,.15,.16);crates(.32,.32,.055,0x9d9680);
 }else if(type==='barracks'){
  box(0,-.05,.055,.75,.64,.35,0xa9ada2);
  box(0,-.05,.40,.82,.71,.055,roofMetal(),0,7);
  for(let j=0;j<5;j++)box((j-2)*.13,-.05,.457,.035,.66,.026,steel,0,4);
  door(0,.292,.065,.22,.23);windows(.24,3,.285,.12,.67);
  box(0,.37,.34,.38,.17,.047,iron);for(const X of [-.17,.17])box(X,.40,.07,.023,.023,.28,iron,0,4);
  box(0,.306,.37,.63,.022,.045,col);vents(-.23,-.08,.47,.22,.17);
  box(.27,-.20,.45,.17,.12,.15,0x84908d);flag(.38,.36,.92);
  for(let i=0;i<3;i++)crates(-.33+i*.17,.39,.054,0x808c69)
 }else if(type==='factory'){
  box(0,-.05,.055,.79,.68,.49,0x9ca8a6);
  box(0,-.05,.32,.80,.69,.038,0x657c83);
  box(0,-.05,.545,.87,.75,.065,0x66787c,0,7);
  for(let j=0;j<6;j++)box((j-2.5)*.135,-.05,.611,.026,.70,.019,0xa1aaa7,0,4);
  door(0,.306,.065,.41,.365);
  for(const X of [-.29,.29])box(X,.314,.39,.16,.025,.105,window,0,3);
  for(const X of [-.41,.41])for(let j=0;j<3;j++)box(X,-.28+j*.21,.35,.025,.15,.12,window,0,3);
  box(0,.306,.477,.72,.021,.055,col);
  for(const j of [0,1]){cyl(-.28+j*.19,-.27,.612,.061,.045,.43+j*.11,0x828b84,12,4);cyl(-.28+j*.19,-.27,1.04+j*.11,.071,.071,.027,dark,12,4)}
  vents(.20,.0,.612,.24,.26);box(.11,-.15,.615,.27,.12,.11,0x9ea7a5);
  crates(.31,.38,.055,0x7c8d80);box(-.28,.38,.06,.19,.12,.14,0x697d6d);flag(.38,.35,1.13);
 }else if(type==='depot'||type==='market'){
  const market=type==='market';
  box(0,-.07,.055,.76,.58,.35,market?0xb5b4a2:0x9eaeb0);
  box(0,-.07,.405,.84,.65,.055,roofMetal(),0,7);
  for(const X of [-.30,.0,.30])box(X,-.07,.46,.029,.62,.026,steel,0,4);
  door(-.14,.235,.06,.25,.265);door(.18,.235,.06,.22,.265);
  box(0,.253,.36,.69,.023,.04,col);
  if(market){for(const X of [-.26,0,.26]){box(X,.33,.32,.23,.26,.035,col);for(let j=0;j<3;j++)box(X+(j-1)*.065,.33,.357,.026,.245,.009,0xe2d5af);box(X-.1,.39,.055,.025,.025,.28,iron);box(X+.1,.39,.055,.025,.025,.28,iron);crates(X,.37,.06,0x987a54)}}
  else for(const [i,j] of [[0,0],[1,0],[2,0],[0,1],[2,1]])crates((i-1)*.24,.34+j*.09,.055,0x7b8d80)
  vents(.22,-.24,.46,.19,.14);flag(.39,-.38,.83);
 }else if(type==='farm'){
  box(0,.07,.055,.84,.73,.018,0x786346,0,7);
  for(let j=0;j<7;j++){
   const X=(j-3)*.115;box(X,.07,.075,.085,.67,.018,0x9d8854,0,7);
   for(let k=0;k<7;k++){const Z=(k-3)*.094+.07,Y=.105;g.ellipsoid(x+X,y+Z,h+Y*f,.038,.043,.06,0x8b9f45,6,2,2,.24,j*11+k);if(detail)g.cylinder(x+X,y+Z,h+(Y+.03)*f,.012,.003,.06,0xd4b75c,4,2)}
  }
  box(-.31,-.31,.055,.22,.21,.18,plaster);g.roof(x-.31,y-.31,h+.235*f,.25,.24,.075*f,0x6c7463);
  cyl(.31,-.32,.055,.07,.06,.22,0x9fa8a1,10,4);box(-.03,-.36,.057,.17,.115,.1,col);
 }else if(type==='refinery'){
  for(const X of [-.22,.22]){
   cyl(X,-.07,.055,.195,.195,.44,0x929d9e,16,4);
   cyl(X,-.07,.495,.195,.08,.105,0xc3cbc8,16,4);
   for(let j=0;j<4;j++)cyl(X,-.07,.13+j*.103,.20,.20,.017,0x677c82,16,4);
   for(let j=0;j<6;j++)box(X-.17,-.07,.11+j*.062,.035,.025,.009,0xd3cbb2,0,4);
  }
  box(0,-.36,.055,.77,.15,.18,steel);
  rod([-.22,-.07,.60],[-.22,.22,.60],.025,0x83918b);rod([-.22,.22,.60],[.22,.22,.60],.026,0x83918b);
  rod([.22,.22,.60],[.22,.22,.18],.025,0x83918b);box(0,.32,.055,.54,.20,.15,0x61777b,0,4);
  for(const X of [-.12,.12])cyl(X,.30,.22,.067,.067,.08,col,10,4);flag(.40,.35,.78)
 }else if(type==='tower'){
  const lo=.16,hi=.87;
  for(const X of [-.16,.16])for(const Y of [-.16,.16]){box(X,Y,.055,.11,.11,.84,steel,0,4);rod([X,Y,.18],[-X,Y,.80],.019,iron);rod([X,Y,.18],[X,-Y,.80],.019,iron)}
  box(0,0,hi,.63,.63,.12,concrete);
  box(0,0,.99,.5,.49,.28,0x9ba9a5);for(const X of [-.25,.25])box(X,0,1.08,.025,.38,.12,glass,0,3);
  for(const Y of [-.25,.25])box(0,Y,1.08,.40,.025,.12,glass,0,3);
  box(0,0,1.27,.62,.61,.055,iron,0,7);box(0,0,1.325,.47,.47,.027,col,0,4);
  rod([.19,-.19,1.35],[.19,-.19,1.67],.012,steel);flag(-.28,-.28,1.56);
  for(let j=0;j<7;j++)box(.26,0,.10+j*.112,.035,.12,.017,light,0,4);
 }else if(type==='port'){
  box(0,-.16,.055,.79,.48,.34,0x9faeaa);
  box(0,-.16,.395,.84,.53,.045,0x587279,0,7);door(0,.09,.06,.30,.24);
  box(0,.112,.32,.69,.018,.042,col);
  for(let j=0;j<8;j++)box(0,.15+j*.09,.055,.76,.086,.05,0x8f9081,0,7);
  for(const k of [-.30,.30]){box(k,.43,.055,.04,.04,.09,iron,0,4);box(k,.70,.055,.045,.045,.08,iron,0,4)}
  box(-.30,.21,.10,.16,.15,.09,0x7f8478);rod([-.30,.21,.15],[-.30,.21,.88],.035,col);rod([-.30,.21,.88],[.25,.63,1.16],.024,0xb6a36b);rod([.25,.63,1.16],[.25,.63,.40],.009,iron);crates(.24,.33,.105);
 }else if(type==='wall'){
  box(0,0,.055,.92,.34,.38,0xa8a18d);
  for(let i=0;i<5;i++)box((i-2)*.174,.0,.432,.162,.37,.09,0xb2b29e);
  for(const k of [-.39,0,.39])box(k,0,.055,.105,.40,.48,0x979b8b);
  for(let j=0;j<2;j++)box(0,-.22,.055,.94,.075,.08,0x665e4b)
 }
 if(f<1){
  for(const X of [-.43,.43])for(const Y of [-.43,.43]){
   g.rod([x+X,h,y+Y],[x+X,h+.8,y+Y],.011,.011,0xd5aa51,6);
   g.rod([x+X,h+.48,y+Y],[x-X,h+.48,y+Y],.009,.009,0xc69a45,6);
  }
  for(let j=0;j<4;j++)g.box(x-.33+j*.18,y+.42,h+.056,.15,.095,.04,0x989489)
 }
}
function roofMetal(){return 0x596d73}

export function unitModel(g,u,h,now=0,detail=true){
 const {x,y,type,pid}=u,col=team[pid]||team[0],a=u.yaw||0,cs=Math.cos(a),sn=Math.sin(a);
 const pt=(X,Y,H)=>[x+X*cs-Y*sn,h+H,y+X*sn+Y*cs];
 const box=(X,Y,H,W,D,T,C,R=0,M=1)=>{const p=pt(X,Y,H);g.box(p[0],p[2],p[1],W,D,T,C,a+R,M)};
 const rod=(a,b,r,r2,C,n=7,M=1)=>g.rod(pt(...a),pt(...b),r,r2,C,n,M);
 const ell=(X,Y,H,rx,rz,ry,C,n=8,rings=4,M=1)=>{const p=pt(X,Y,H);g.ellipsoid(p[0],p[2],p[1],rx,rz,ry,C,n,rings,M)};
 if(['inf','worker','eng'].includes(type)){
  const inf=type==='inf',eng=type==='eng',walk=u.moving?Math.sin(now*9+x*4)*.06:0;
  const uniform=inf?0x596b51:eng?0x6b7b75:0x75828b,vest=inf?0x394d42:eng?0xba994d:0x849393;
  for(const k of [-1,1]){
   const X=k*walk,legY=k*.046;
   rod([X,legY,.065],[0,legY,.17],.025,.025,uniform);rod([0,legY,.17],[0,legY,.26],.027,.03,uniform);box(X+.015,legY,.014,.086,.052,.055,0x33413c);
  }
  ell(0,0,.325,.078,.089,.105,uniform,9,4);
  box(.02,0,.272,.092,.138,.115,vest);box(-.062,0,.29,.057,.13,.12,0x596854);
  box(0,0,.244,.11,.145,.025,0x3d4940);box(.02,-.084,.338,.044,.021,.049,col);box(.02,.084,.338,.044,.021,.049,col);
  for(const k of [-1,1]){
   const e=[.043+k*walk*.5,k*.101,.282],hand=[inf?.13:.063+k*walk,k*.10,.236];
   rod([0,k*.07,.37],e,.027,.023,uniform);rod(e,hand,.023,.020,uniform);ell(...hand,.024,.022,.025,0xb89e82,6,3)
  }
  ell(.012,0,.437,.056,.053,.071,0xc7aa87,10,4);
  ell(.003,0,.482,.066,.064,.045,inf?0x58664a:eng?0xe1b354:0xd5b66b,10,4);
  box(.032,0,.459,.076,.13,.016,inf?0x46563c:eng?0xc59b3c:0xc7aa54);
  if(inf){
   rod([-.012,-.05,.30],[.198,.06,.27],.014,.011,0x333b37,7,4);box(.072,.01,.264,.10,.035,.037,0x554f44,.42);rod([.155,.05,.28],[.235,.085,.27],.009,.008,0x292e2b,6,4);
  }else if(eng){box(-.08,0,.255,.065,.15,.12,0x78816b);rod([.065,.1,.23],[.12,.10,.125],.015,.013,steel,6,4)}
  else{rod([.02,.11,.24],[.11,.115,.17],.014,.012,wood);box(.12,.115,.15,.095,.036,.025,steel,0,4)}
  return
 }
 if(type==='tank'){
  const hull=[[-.29,-.145],[.21,-.153],[.31,-.10],[.31,.10],[.21,.153],[-.29,.145]];
  const p=pt(0,0,0);g.prism(p[0],p[2],h+.05,hull,.14,0x68776c,a,4);
  for(const k of [-1,1]){
   box(0,k*.173,.018,.58,.115,.145,0x313a38,0,4);
   for(let i=0;i<6;i++){const X=-.23+i*.091;rod([X,k*.205,.088],[X,k*.241,.088],.06,.06,0x596763,10,4);rod([X,k*.242,.088],[X,k*.251,.088],.027,.027,0x384842,7,4)}
   for(let j=0;j<8;j++)box(-.255+j*.073,k*.174,.162,.052,.12,.015,0x66736a,0,4);
   box(0,k*.179,.18,.59,.10,.034,0x74856b);box(-.13,k*.233,.18,.15,.017,.035,col,0,4)
  }
  g.prism(x,y,h+.19,[[-.18,-.11],[.09,-.14],[.18,-.075],[.18,.075],[.09,.14],[-.18,.11]],.103,0x899487,a,4);
  box(-.08,0,.296,.19,.165,.025,0x50635c,0,4);ell(-.135,.058,.325,.045,.043,.016,0x667970,9,3,4);
  rod([.11,0,.248],[.44,0,.258],.028,.019,0x53645c,10,4);rod([.41,0,.258],[.455,0,.258],.028,.028,0x35443d,8,4);
  box(-.04,0,.324,.055,.14,.012,col);for(let j=0;j<5;j++)box(-.22+j*.028,-.07,.197,.015,.10,.012,0x3b4841);
  rod([-.21,.095,.287],[-.22,.095,.49],.006,.002,0x353b38,5,4);
  for(const k of [-1,1])box(.255,k*.115,.179,.04,.033,.03,0xe6d2a7,0,5);return
 }
 if(type==='boat'||type==='transport'){
  const hull=[[-.35,-.145],[.18,-.16],[.39,0],[.18,.16],[-.35,.145],[-.41,0]];
  g.prism(x,y,h+.008,hull,.12,0x536c79,a,4,0x819498);
  box(-.093,0,.133,.40,.25,.055,0x718589,0,4);
  if(type==='boat'){box(-.13,0,.19,.25,.22,.17,0xb3bfc0);box(-.07,0,.32,.14,.218,.044,glass,0,3);box(-.13,0,.36,.28,.25,.035,col);rod([-.17,0,.39],[-.17,0,.59],.012,.01,steel);rod([.13,0,.21],[.32,0,.23],.015,.013,iron);box(.14,0,.18,.1,.095,.075,0x485f65)}
  else{for(const k of [-1,1])box(.07,k*.12,.185,.47,.027,.085,0x879899,0,4);box(-.24,0,.185,.20,.23,.13,0xaab8b7);box(-.19,0,.282,.12,.21,.04,glass,0,3);box(-.24,0,.315,.24,.245,.032,col)}
  for(const k of [-1,1]){rod([-.34,k*.12,.14],[.15,k*.145,.14],.007,.007,steel,5,4);box(-.30,k*.10,.145,.075,.033,.035,col)}
  return
 }
 const truck=type==='trader',length=truck?.56:.45,width=truck?.29:.27;
 box(0,0,.055,length,width,.12,0x576a62,0,4);
 for(const X of [-.18,.17])for(const k of [-1,1]){
  rod([X,k*.105,.083],[X,k*.171,.083],.073,.073,rubber,12,4);rod([X,k*.171,.083],[X,k*.178,.083],.037,.037,0x67736f,10,4)
 }
 box(.13,0,.167,.22,.252,.16,truck?0x8e9d9b:0x748b75);
 box(.17,0,.27,.12,.256,.055,glass,0,3);box(.12,0,.325,.23,.27,.026,col,0,4);
 if(truck){box(-.14,0,.175,.29,.29,.21,0xa5a8a0,0,7);for(let i=0;i<4;i++)box(-.24+i*.067,.145,.188,.014,.014,.196,iron,0,4);box(-.14,0,.385,.29,.292,.014,0x829798,0,4)}
 else{box(-.11,0,.174,.24,.23,.093,0x7d897b);rod([-.10,0,.27],[.115,0,.30],.014,.013,iron,7,4);box(-.10,0,.286,.11,.11,.036,col);rod([-.18,-.10,.27],[-.18,-.10,.46],.006,.002,iron,5,4)}
 for(const k of [-1,1])box(.247,k*.084,.175,.019,.065,.032,0xe4d7bc,0,5)
}
export function resourceModel(g,n,h,detail=true){
 const {x,y,type}=n;if(n.amount<=0||type==='wood')return;
 if(type==='food'){
  for(let i=0;i<8;i++){const a=i*2.4,r=.1+hash(i,9,14)*.25,X=x+Math.cos(a)*r,Y=y+Math.sin(a)*r;
   g.ellipsoid(X,Y,h+.09,.11,.09,.12,0x6c8d4b,7,3,2,.3,i);
   for(let k=0;k<3;k++)g.ellipsoid(X+(k-1)*.04,Y+.035,h+.16,.025,.026,.026,0xb6a858,6,3,1)
  }
 }else if(type==='metal'){for(let i=0;i<6;i++){const a=i*2.4,r=.10+i*.026;rock(g,x+Math.cos(a)*r,y+Math.sin(a)*r,h+.015,.16+hash(i,9,14)*.09,i,0x9faaa5)}}
 else if(type==='fuel'){
  g.disc(x,y,h+.01,.35,0x505d4f,20,7);
  for(let i=0;i<3;i++){const X=x+(i-1)*.20,Y=y+(i%2)*.09;g.cylinder(X,Y,h+.03,.105,.105,.26,0x53666a,14,4);
   for(const H of [.06,.15,.24])g.cylinder(X,Y,h+H,.108,.108,.018,0x9aaca3,14,4);
   g.cylinder(X,Y,h+.29,.105,.105,.014,0x3e4e4e,14,4);g.cylinder(X+.035,Y,h+.305,.024,.024,.013,0xd4c38c,8,4)}
  g.box(x,y-.24,h+.03,.45,.12,.08,0x897e5b,0,7)
 }
}
