// Sky-to-earth campaign. Local units, entrance toward +Z, origin at ground level.
const schemes=[
 // glazed roof, heraldry, dressed stone, architectural trim
 [0x3862a1,0xcc3547,0xfff6da,0xdac79f],
 [0xc85c34,0x177e68,0xfff1c5,0xe9aa46],
 [0x33549d,0x344adb,0xffe7bf,0xd7aa85],
 [0x285ca5,0x2654b8,0xfff4d2,0xd7ac73],
 [0xbc5036,0x931f32,0xffe2b3,0xc99872],
 [0x177f94,0x173f9a,0xffd281,0xb8753e],
 [0xc44136,0xd74a36,0xffc793,0xc57250],
 [0xbc2830,0xe53527,0xffebba,0x9c392a],
 [0x178785,0x177d85,0xffe4ae,0xc68b59]
];
const tau=Math.PI*2, gold=0xeab449, brass=0xb48042, light=0xf8ebd3, shade=0x735238,
 dark=0x332836, wood=0x81412a, glass=0x355574;

function atelier(T,land) {
 const [roof,flag,wall,trim]=schemes[land]||schemes[3];
 const rim=new T.Color(roof).multiplyScalar(.65).getHex();
 const gloss=new T.Color(roof).lerp(new T.Color(0xd9e4ff),.12).getHex();
 const cap=new T.Group(), materials=new Map();
 function mesh(g,c,x=0,y=0,z=0,r=0) {
  if(!materials.has(c)){
   const m=new T.MeshStandardMaterial({color:c,roughness:c===gold?.34:.8,metalness:c===gold?.24:0});
   if(c===glass)m.name='lit';
   materials.set(c,m);
  }
  const m=new T.Mesh(g,materials.get(c));m.userData.craft=[roof,rim,gloss].includes(c)?"roof":[wall,trim,light].includes(c)?"stone":c===wood?"wood":"";m.position.set(x,y,z);m.rotation.y=r;
  m.castShadow=true;m.receiveShadow=true;cap.add(m);return m;
 }
 function box(x,y,z,w,h,d,c,a=0){return mesh(new T.BoxGeometry(w,h,d),c,x,y,z,a)}
 function drum(x,y,z,b,h,t,c,n=12,a=0){return mesh(new T.CylinderGeometry(t,b,h,n),c,x,y+h*.5,z,a)}
 function face(p,c) {
  const a=[];for(let i=1;i<p.length-1;i++)a.push(...p[0],...p[i],...p[i+1]);
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(a,3));g.computeVertexNormals();return mesh(g,c);
 }
 function bar(x,y,z,X,Y,Z,d,c){
  const v=new T.Vector3(X-x,Y-y,Z-z),m=box((x+X)*.5,(y+Y)*.5,(z+Z)*.5,d,v.length(),d,c);
  m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return m;
 }
 function ramp(x,y,z,w,d,h,w2,d2,c,lift=0) {
  const ring=(W,D,Y,L)=>[[-1,1],[0,1],[1,1],[1,0],[1,-1],[0,-1],[-1,-1],[-1,0]]
   .map(([i,j])=>[x+W*i/2,Y+(i*j?L:0),z+D*j/2]);
  const lo=ring(w,d,y,lift),hi=ring(w2,d2,y+h,0);
  for(let i=0;i<8;i++){
   const j=(i+1)%8;face([lo[i],lo[j],hi[j],hi[i]],c);
  }
  face([hi[0],hi[2],hi[4],hi[6]],c);
 }
 // Stepped glazing, hip ribs, and a raised ridge.
 function hip(x,y,z,w,d,h,c=roof,shape=.32) {
  const pagoda=land===7, e=pagoda?h*.21:0, layers=pagoda?3:4;
  const rw=Math.max(.09,w*shape),rd=Math.max(.07,d*.105);
  box(x,y-.067,z,w*.98,.13,d*.98,shade);
  for(let k=0;k<layers;k++){
   const f=k/layers,g=(k+1)/layers;
   const W=w+(rw-w)*f,D=d+(rd-d)*f;
   ramp(x,y+h*f,z,W+(k?.045:0),D+(k?.045:0),h/layers,rw+(w-rw)*(1-g),rd+(d-rd)*(1-g),c,k?0:e);
  }
  // Shingle seams and copper standing ribs follow the slope of each face.
  if(w>1.82){
   for(let k=1;k<layers;k++){
    let f=k/layers,a=.5*(w+(rw-w)*f),b=.5*(d+(rd-d)*f);
    for(const j of [-1,1]){
     box(x,y+h*f+.007,z+j*b,2*a,.026,.053,rim);
     box(x+j*a,y+h*f+.007,z,.053,.026,2*b,rim);
    }
   }
   const n=Math.max(3,Math.round(w/.49));
   for(let k=1;k<n;k++)for(const j of [-1,1]){
    let f=k/n-.5;
    bar(x+f*w,y+.012+e*2*Math.abs(f),z+j*d*.5,x+f*rw,y+h+.012,z+j*rd*.5,.027,gloss);
   }
   for(let j of [-1,1])for(let f of [-.26,0,.26])
    bar(x+w*.5*j,y+.015+e*2*Math.abs(f),z+d*f,x+rw*.5*j,y+h+.015,z+rd*f,.026,gloss);
  }
  for(const i of [-1,1])for(const j of [-1,1]){
   const X=x+i*w*.5,Z=z+j*d*.5;
   bar(X,y+e+.015,Z,x+i*rw*.5,y+h+.015,z+j*rd*.5,.055,gold);
   if(e) bar(X,y+e,Z,X,y,z,.058,gold);
   bar(X,y+e,Z,x,y,z+j*d*.5,.06,gold);
   if(pagoda){bar(X,y+e,Z,X+i*.13,y+e+.18,Z+j*.08,.07,gold);drum(X,y+e,Z,.08,.18,.02,gold,5)}
  }
  box(x,y+h+.025,z,rw+.13,.08,rd+.015,gold);
 }
 function spire(x,y,z,r,h,c=roof){
  drum(x,y-.10,z,r*.88,.10,r,shade);
  drum(x,y,z,r,.07,r,gold);
  for(let i=0;i<4;i++){
   const b=r*(1-i*.2375),b2=r*(1-(i+1)*.2375);
   drum(x,y+.065+i*h*.25,z,b,h*.25,b2-.026,c,14);
  }
  for(let i=1;i<=3;i++){
   const R=r*(1-i*.2375);
   drum(x,y+.054+h*i*.25,z,R+.015,.022,R,rim,14);
  }
  for(let i=0;i<8;i++){
   const a=i*tau/8;
   bar(x+Math.sin(a)*r,y+.075,z+Math.cos(a)*r,x,y+h+.09,z,.022,trim);
  }
  drum(x,y+h+.05,z,.082,.26,0,gold,7);
 }
 // Profile of an onion dome or a ribbed civic cupola.
 function dome(x,y,z,r,h,c=gold,onion=true){
  const profile=onion?[[.76,0],[.98,.14],[1,.30],[.90,.47],[.50,.72],[.19,.87],[.035,1]]:
                     [[1,0],[.97,.24],[.89,.47],[.72,.68],[.48,.86],[.24,.96],[.14,1]];
  const n=18;
  for(let i=1;i<profile.length;i++){
   const [a,b]=profile[i-1],[A,B]=profile[i];
   drum(x,y+h*b,z,a*r,(B-b)*h,A*r,c,n);
   for(let k=0;k<6;k++){
    const u=Math.sin(k*tau/6)*r,v=Math.cos(k*tau/6)*r;
    bar(x+u*a,y+b*h,z+v*a,x+u*A,y+B*h,z+v*A,.025,c===gold?0xffdf78:gold);
   }
  }
  drum(x,y+h,z,.069,.23,0,gold,6);
 }
 function pennant(x,y,z,s=1,c=flag){
  drum(x,y,z,.036*s,s,.029*s,brass,7);
  drum(x,y+s,z,.07*s,.135*s,0,gold,7);
  const pts=[[0,.94,0],[.42,1,.10],[.75,.96,-.06],[1.1,.91,.02]];
  for(let i=0;i<3;i++){
   const point=(j,t)=>[x+pts[j][0]*s,y+s*(pts[j][1]-t*(.48-.068*j)),z+s*pts[j][2]];
   for(const [a,b,C] of [[0,.77,c],[.77,1,gold]]){
    const v=[point(i,b),point(i+1,b),point(i+1,a),point(i,a)];
    face(v,C);face(v.slice().reverse(),C);
   }
  }
 }
 // Pane / doorway, with an arched surround. Coordinates mark the sill centre.
 function arch(x,y,z,w,h,a=0,door=false) {
  const sn=Math.sin(a),cs=Math.cos(a);
  const B=(u,v,f,W,H,D,C)=>box(x+u*cs+f*sn,y+v,z-u*sn+f*cs,W,H,D,C,a);
  const P=(u,v,f)=>[x+u*cs+f*sn,y+v,z-u*sn+f*cs];
  const rise=h-w*.5;
  function disk(R,F,C){
   const pts=[];for(let i=0;i<=7;i++)pts.push(P(R*Math.cos(i*Math.PI/7),rise+R*Math.sin(i*Math.PI/7),F));
   face(pts,C);
  }
  B(0,rise*.5,.012,w*1.26,rise,.075,door?gold:trim);
  B(0,rise*.5,.052,w,rise,.026,dark);
  B(0,rise*.50,.071,w*.79,rise*.93,.015,door?wood:glass);
  disk(w*.63,.049,door?gold:trim);disk(w*.50,.065,dark);disk(w*.40,.08,door?wood:glass);
  B(0,rise*.5,.085,w*.085,rise,.025,door?gold:light);
  B(0,0,.05,w*1.35,.064,.128,light);
  if(!door)B(0,rise*.68,.086,w*.82,.034,.019,light);
  else{
   for(let i of [-1,1]){
    B(i*w*.58,rise*.53,.094,.071,rise*1.1,.092,trim);
    B(i*w*.58,rise,.094,.169,.114,.188,light);
    B(i*w*.125,rise*.53,.126,.08,.065,.074,gold);
   }
  }
  if(door)for(const f of [.22,.81])B(0,rise*f,.09,w*.9,.055,.04,brass);
 }
 function roundWindows(x,y,z,r,n=8,h=.61) {
  for(let i=0;i<n;i++){
   const a=tau*i/n;
   arch(x+Math.sin(a)*r,y,z+Math.cos(a)*r,Math.min(r*.45,.31),h,a);
  }
 }
 function col(x,y,z,h,r=.13,c=light) {
  drum(x,y,z,r*1.44,.13,r*1.44,trim,8);
  drum(x,y+.13,z,r,h-.29,r*.81,c,8);
  drum(x,y+h-.16,z,r,.155,r*1.42,gold,8);
 }
 function block(x,y,z,w,d,h,c=wall) {
  box(x,y+h*.5,z,w,h,d,c);
  box(x,y+.10,z,w+.1,.2,d+.1,trim);
  box(x,y+h-.115,z,w+.07,.1,d+.07,trim);
  box(x,y+h-.026,z,w+.18,.11,d+.18,light);
  if(w>2){
   for(let k=0,n=Math.round(w/.38);k<=n;k++)
    box(x+w*(k/n-.5),y+h-.153,z+d*.5+.065,.107,.137,.122,light);
   for(let j of [-1,1])for(let k=0,n=Math.round(d/.38);k<=n;k++)
    box(x+j*(w*.5+.065),y+h-.153,z+d*(k/n-.5),.122,.137,.107,light);
  }
  for(const i of [-1,1])for(const j of [-1,1])
   box(x+i*(w*.5-.04),y+h*.5,z+j*(d*.5-.04),.18,h-.16,.18,light);
 }
 function wings(w=7.15,d=3.2,h=1.63,z=-.44) {
  block(0,.42,z,w,d,h);
  for(const i of [-1,1]){
   for(let j=0;j<3;j++)arch(i*(1.68+j*.7),.81,z+d*.5,.31,.91);
   for(let j=-1;j<=1;j++)arch(i*w*.5,.81,z+j*.74,.32,.89,i*Math.PI/2);
  }
 }
 function steps(){
  box(0,.10,-.24,7.8,.20,4.78,shade);
  box(0,.24,-.24,7.94,.18,4.88,trim);
  box(0,.37,-.24,7.99,.12,4.92,light);
  for(let i=0;i<5;i++)box(0,.047*(i+1),3.04-i*.205,2.1,.094*(i+1),.31,i%2?wall:light);
  for(const i of [-1,1]){
   bar(i*1.06,.17,3.09,i*1.06,.56,2.16,.15,trim);
   box(i*1.06,.24,3.04,.24,.48,.25,wall);
   drum(i*1.06,.48,3.04,.16,.19,.02,gold,6);
   for(const j of [1.46,2.12,2.78,3.45]){
    box(i*j,.277,2.212,.623,.15,.037,wall);
   }
   const x=i*1.26;
   drum(x,.44,2.09,.14,.36,.115,trim,7);
   drum(x,.8,2.09,.17,.084,.15,gold,7);
   drum(x,.884,2.09,.10,.245,.109,glass,7);
   drum(x,1.13,2.09,.17,.18,0,gold,7);
   for(let k=0;k<4;k++){
    const a=k*Math.PI/2;
    box(x+.085*Math.sin(a),1.007,2.09+.085*Math.cos(a),.032,.26,.032,wood);
   }
  }
 }
 function banner(x,y,z,w,h,c=flag){
  const V=(u,v,d)=>[x+u*w,y-v*h,z+d];
  for(const side of [-1,1]){
   for(const [b,t,d,C] of [[.5,1,0,gold],[.445,.945,.008,c]]){
    const shape=[V(0,.015,d),V(0,t-.19,d),V(side*b,t,d),V(side*b,0,d)];
    face(side<0?shape.reverse():shape,C);
   }
  }
  const path=[];for(let i=0;i<24;i++){
   const a=i*tau/24,b=i%2?.129:i%6?.311:.402;
   path.push([x+w*b*Math.cos(a),y-h*.39+w*b*Math.sin(a),z+.018]);
  }
  for(let i=0;i<24;i++)face([V(0,.39,.018),path[i],path[(i+1)%24]],gold);
  box(x,y,z,w*1.28,.08,.08,gold);
 }
 function pediment(x,y,z,w,h,d=.15,c=wall){
  const l=[x-w*.5,y,z],r=[x+w*.5,y,z],a=[x,y+h,z];
  face([l,r,a],c);
  box(x,y,z,w+.12,.09,d,light);
  bar(...l,...a,.09,gold);bar(...r,...a,.09,gold);
 }
 function clock(x,y,z,r) {
  for(const [R,C,D] of [[1.15,brass,.022],[1,gold,.062],[.85,light,.102]])
    drum(x,y-.025,z+D,r*R,.05,r*R,C,16).rotation.x=Math.PI/2;
  for(let i=0;i<12;i++){
   const a=tau*i/12;
   box(x+r*.74*Math.sin(a),y+r*.74*Math.cos(a),z+.137,.035,.068,.024,shade).rotation.z=-a;
  }
  bar(x,y,z+.15,x+r*.46,y+r*.37,z+.15,.045,dark);
  bar(x,y,z+.15,x-r*.25,y+r*.23,z+.15,.05,dark);
 }
 return {cap,roof,flag,wall,trim,box,drum,face,bar,ramp,hip,spire,dome,pennant,arch,roundWindows,col,block,wings,steps,banner,pediment,clock};
}

export function palace(T,land,level=1) {
 land=Number(land);
 const {cap,roof,flag,wall,trim,box,drum,face,bar,ramp,hip,spire,dome,pennant,arch,
  roundWindows,col,block,wings,steps,banner,pediment,clock}=atelier(T,land);
 const pair=[-1,1],levelNum=Math.max(1,Number(level)||1);
 cap.name='Citadel '+land;
 steps();
 function flanker(x,z,base,r,h,top,kind){
  const y=base+h;
  drum(x,base,z,r*1.04,h,r*.97,wall,12);
  drum(x,base,z,r*1.12,.18,r*1.08,trim,12);
  drum(x,y-.29,z,r,.13,r*1.12,trim,12);
  drum(x,y-.16,z,r*1.12,.14,r*1.12,light,12);
  roundWindows(x,y-.97,z,r*.96,6,.52);
  if(h>2.4){
   drum(x,base+h*.43,z,r*1.04,.09,r*1.04,trim,12);
   for(const j of [-1,0,1]){
    const a=j*Math.PI/3;
    box(x+r*Math.sin(a),base+h*.272,z+r*Math.cos(a),.119,.428,.083,glass,a);
   }
  }
  for(let k=0;k<12;k++){
   const a=k*tau/12;
   box(x+r*1.049*Math.sin(a),y-.287,z+r*1.049*Math.cos(a),.121,.20,.154,light,a);
  }
  if(kind==='cone')spire(x,y,z,r*1.33,top);
  if(kind==='dome')dome(x,y,z,r*1.17,top,gold);
  if(kind==='bell')dome(x,y,z,r*1.18,top,roof,false);
  if(kind==='chhatri'){
   drum(x,y,z,r*1.17,.13,r*1.17,gold,12);
   dome(x,y+.13,z,r*1.07,top,light,true);
  }
 }
 function portico(x,z,w,h,n,roman=false) {
  const y=.46;
  for(let k=0;k<n;k++)col(x+(k/(n-1)-.5)*(w-.42),y,z,h,.133);
  box(x,y+h+.04,z-.34,w,.17,1.06,light);
  box(x,y+h+.18,z-.34,w+.13,.15,1.18,trim);
  ramp(x,y+h+.24,z-.34,w+.16,1.2,.67,.075,1.2,roman?roof:light);
  pediment(x,y+h+.26,z+.27,w+.19,.7,.11,wall);
  drum(x,y+h+.47,z+.29,.144,.06,.144,gold,10).rotation.x=Math.PI/2;
 }
 function crown(x,y,z,r,h,c,b=true){
  drum(x,y,z,r,.88,r,wall,16);
  drum(x,y+.03,z,r*1.16,.12,r*1.10,trim,16);
  roundWindows(x,y+.24,z,r*.988,8,.5);
  drum(x,y+.78,z,r*1.09,.14,r*1.13,gold,16);
  dome(x,y+.92,z,r*1.12,h,c,b);
 }
 function gate(w,h,z=2.05){arch(0,.48,z,w,h,0,true)}
 function stationFlags(x,y,z) {
  if(levelNum>=3)for(const s of pair)pennant(x*s,y,z,.55);
 }
 switch(land){
  case 0:{ // Capitol: broad steps, layered drum and colonnaded wings.
   wings(7.42,3.24,1.88,-.58);
   hip(0,2.36,-.58,7.95,3.63,.58,roof,.72);
   for(const i of pair){
    const x=i*2.83;
    block(x,.42,-.22,1.68,3.12,2.36);
    for(const j of [-1,0,1]){
     arch(x+j*.48,.75,1.34,.23,1.45);
     col(x+j*.62,.43,1.54,2.32,.104);
    }
    for(let j=-1;j<=1;j++)arch(i*3.67,.8,-.22+j*.87,.33,1.42,i*Math.PI/2);
    hip(x,2.85,-.2,2.08,3.82,.76,roof,.35);
   }
   block(0,.42,.06,3.16,3.49,2.42);
   gate(.74,1.79,1.805);
   portico(0,2.07,3.61,2.23,6);
   drum(0,2.84,-.21,1.54,.31,1.42,trim,24);
   drum(0,3.15,-.21,1.31,1.05,1.31,wall,24);
   roundWindows(0,3.28,-.21,1.316,12,.74);
   for(let i=0;i<16;i++){
    const a=tau*i/16;
    col(1.39*Math.cos(a),3.09,-.21+1.39*Math.sin(a),1.1,.078);
   }
   drum(0,4.19,-.21,1.53,.16,1.54,light,24);
   drum(0,4.35,-.21,1.46,.12,1.46,gold,24);
   dome(0,4.47,-.21,1.42,1.37,light,false);
   drum(0,5.78,-.21,.34,.43,.34,roof,10);
   drum(0,6.21,-.21,.38,.15,.2,gold,10);
   pennant(0,6.36,-.21,.87);
   stationFlags(2.82,3.65,-.2);
   break;
  }
  case 1:{ // Portuguese colonial façade with two lantern towers and scroll gable.
   wings(7.51,3.45,1.95,-.62);
   hip(0,2.43,-.62,8,3.89,1.21,roof,.72);
   for(const i of pair){
    const x=i*2.11;
    block(x,.42,.66,1.38,1.76,3.47);
    for(const j of [-1,1])box(x+j*.61,2.10,1.57,.17,3.34,.16,trim);
    for(const y of [1.02,2.62]){
     arch(x,y,1.55,.46,.92);
     arch(x+i*.69,y,.66,.4,.89,i*Math.PI/2);
    }
    box(x,2.25,.66,1.64,.16,1.97,trim);
    box(x,3.96,.66,1.73,.17,2,trim);
    ramp(x,4.04,.66,1.71,1.94,.45,1.02,1.09,roof);
    drum(x,4.48,.66,.55,.54,.49,light,8);
    roundWindows(x,4.51,.66,.49,6,.36);
    dome(x,5.02,.66,.56,.88,flag,true);
    drum(x,5.9,.66,.09,.35,.02,gold,6);
    banner(i*3.22,2.11,1.22,.56,1.16);
   }
   block(0,.42,.4,2.83,2.85,3.18);
   hip(0,3.67,.4,3.18,3.12,.74,roof,.32);
   gate(.92,1.68,1.825);
   for(const i of pair){
    col(i*.88,.43,1.976,2.94,.14,trim);
    for(let j=0;j<4;j++){
     const rad=.36-.038*j,X=i*(1.22-j*.23),Y=3.61+.24*j;
     drum(X,Y-.09,1.88,rad,.18,rad,trim,14).rotation.x=Math.PI/2;
     drum(X,Y-.09,1.972,rad*.68,.18,rad*.68,wall,14).rotation.x=Math.PI/2;
    }
   }
   box(0,3.59,1.846,2.76,.15,.26,trim);
   box(0,4.018,1.84,1.11,.94,.18,wall);
   pediment(0,4.42,1.98,1.56,.49,.12,wall);
   clock(0,2.86,1.96,.46);
   pennant(0,4.9,1.91,1.13);
   break;
  }
  case 2:{ // French château, corner turrets, tall mansard and dormers.
   wings(6.84,3.52,2.08,-.28);
   hip(0,2.56,-.28,7.35,3.94,1.61,roof,.72);
   for(const i of pair){
    for(const j of pair)flanker(i*3.12,j*1.69-.26,.41,.73,j<0?3.87:2.94,j<0?1.86:1.58,'cone');
    for(const k of [1.75,2.42]){
     const x=i*k;
     block(x,2.48,1.13,.48,.63,.65);
     arch(x,2.58,1.44,.22,.41);
     hip(x,3.16,1.13,.69,.72,.46,roof,.09);
    }
    box(i*1.83,3.9,-.91,.33,1.61,.41,trim);
    box(i*1.83,4.73,-.91,.48,.15,.54,wall);
   }
   block(0,.43,.34,2.41,3.35,3.56);
   gate(.81,1.59,2.015);
   for(const i of pair){
    arch(i*.79,1.05,2.015,.3,1);
    arch(i*.72,2.56,2.015,.35,.99);
   }
   clock(0,2.95,2.08,.35);
   ramp(0,4.02,.33,2.85,3.72,1.43,1.53,2.35,roof);
   for(const i of pair){
    for(let k=1;k<=3;k++){
     const f=k/4;
     box(0,4.02+1.43*f,.33+i*(1.86-.685*f),2.85-1.32*f,.025,.042,0x21376e);
     box(i*(1.425-.66*f),4.02+1.43*f,.33,.042,.025,3.72-1.37*f,0x21376e);
    }
    for(const k of [-2,-1,0,1,2]){
     bar(k*.484,4.02,.33+i*1.87,k*.255,5.45,.33+i*1.19,.023,0x7395ce);
     bar(i*1.43,4.02,.33+k*.625,i*.77,5.45,.33+k*.394,.023,0x7395ce);
    }
   }
   box(0,5.49,.33,1.59,.11,2.42,gold);
   hip(0,5.60,.33,1.62,2.46,.46,roof,.17);
   pennant(0,6.08,.33,1.09);
   stationFlags(3.12,4.99,1.43);
   break;
  }
  case 3:{ // Princely court. White wings, blue spires and golden pear cupolas.
   wings(7.06,3.53,1.71,-.15);
   hip(0,2.2,-.15,7.58,3.92,1.05,roof,.7);
   block(0,.42,-.38,4.57,3.2,3.19);
   for(const i of pair){
    for(const s of pair){
     const x=i*3.21,z=s*1.79-.25;
     flanker(x,z,.42,.68,s<0?3.61:2.48,s<0?1.6:1.13,'cone');
    }
    flanker(i*1.90,.86,2.16,.61,1.62,.94,'cone');
    flanker(i*1.91,-1.59,2.62,.56,1.97,.93,'dome');
    arch(i*1.33,2.46,1.22,.32,.8);
    arch(i*2.285,2.47,-.18,.32,.76,i*Math.PI/2);
   }
   hip(0,3.67,-.38,4.9,3.56,1.02,roof,.55);
   block(0,.42,1.22,2.5,1.64,3.57);
   gate(.91,1.53,2.04);
   for(const i of pair){
    col(i*.958,.44,2.156,3.45,.102);
    arch(i*.728,2.36,2.05,.23,.98);
   }
   hip(0,4.04,1.22,2.88,1.96,.89,roof,.08);
   banner(0,3.98,2.255,1.15,1.91);
   crown(0,4.12,-.47,1.01,1.26,gold);
   pennant(0,6.45,-.47,.8);
   stationFlags(3.21,4.13,1.54);
   break;
  }
  case 5:{ // Nile citadel: sloping pylons, cavetto mouldings and paired obelisks.
   function pylon(x,y,z,w,d,h){
    ramp(x,y,z,w,d,h,w*.76,d*.78,wall);
    box(x,y+h-.18,z,w*.79,.10,d*.80,roof);
    ramp(x,y+h-.08,z,w*.79,d*.8,.26,w*.92,d*.97,trim);
    box(x,y+h+.19,z,w*.93,.07,d*.99,gold);
    box(x,y+h+.28,z,w*.8,.09,d*.82,roof);
    for(const side of pair){
     for(let k=0,n=Math.floor(w*4);k<n;k++){
      const u=((k+.5)/n-.5)*.81;
      box(x+u*w,y+h+.04,z+side*d*.447,.106,.195,.114,k%3?gold:roof);
     }
     const r=w*.71;
     for(let j=-2;j<=2;j++){
      const u=j*d*.136;
      box(x+side*r*.5,y+h+.333,z+u,.047,.016,d*.131,0x3c99a1);
     }
    }
    box(x,y+.13,z,w+.05,.17,d+.04,trim);
    box(x,y+.25,z,w-.042,.088,d-.028,gold);
    for(const side of pair)bar(x+side*w*.48,y,z+d*.50,x+side*w*.37,y+h-.20,z+d*.4,.09,trim);
   }
   pylon(0,.43,-1.28,6.16,2.55,3.95);
   pylon(0,4.67,-1.28,2.47,1.48,1.28);
   for(const i of pair){
    pylon(i*2.05,.42,.81,3.02,2.29,2.93);
    box(i*1.41,2,2.047,.10,3.41,.12,brass);
    banner(i*1.41,3.31,2.134,.84,1.79);
    for(let k=0;k<5;k++){
     const Y=1.09+k*.376,Z=1.946-(Y-.42)*.086;
     box(i*2.56,Y,Z,.382,.303,.049,trim);
     box(i*2.56,Y,Z+.029,.197,.197,.03,k%2?gold:roof).rotation.z=Math.PI/4;
    }
    for(const j of pair)bar(i*2.56+.253*j,.77,1.94,i*2.56+.253*j,3.11,1.74,.048,gold);
    const x=i*3.56;
    box(x,.56,1.61,.8,.35,.8,trim);
    ramp(x,.72,1.61,.57,.57,3.78,.28,.28,wall);
    ramp(x,4.5,1.61,.32,.32,.49,.012,.012,gold);
    for(const j of [-1,0,1])col(x,.44,-1.1+j*.85,2.67,.22);
    box(x,3.18,-1.1,.87,.2,2.73,trim);
   }
   box(0,1.64,.90,1.29,2.51,1.82,shade);
   gate(.76,1.8,1.81);
   box(0,2.85,1.09,2.5,.2,1.71,roof);
   drum(0,2.68,1.99,.36,.12,.36,gold,16).rotation.x=Math.PI/2;
   for(const i of pair)for(let j=0;j<3;j++)box(i*(.76-j*.067),2.95-j*.124,2.008,1-j*.13,.09,.07,gold);
   for(let j=-3;j<=3;j++){
    box(j*.425,3.96,-.205,.20,.423,.119,roof);
    box(j*.425,4.19,-.205,.257,.053,.159,gold);
   }
   for(let j of pair){
    box(j*.646,5.368,-.617,.125,.65,.094,roof);
    box(j*.646,5.639,-.595,.188,.14,.112,gold);
   }
   drum(0,5.13,-.55,.265,.113,.265,gold,16).rotation.x=Math.PI/2;
   pennant(0,6.26,-1.28,.92);break;
  }
  case 6:{ // Rajput palace. Scalloped gallery, overhanging balconies, domed pavilions.
   wings(7.45,3.97,1.94,-.31);
   box(0,2.49,-.31,7.93,.18,4.32,trim);
   block(0,2.53,-.41,5.28,3.09,1.27);
   for(let j=-3;j<=3;j++)arch(j*.65,2.69,1.14,.4,.85);
   for(const i of pair){
    for(const s of pair)flanker(i*3.39,-.28+s*1.68,.42,.59,s<0?3.86:3.08,.78,'chhatri');
    flanker(i*2.08,-.92,3.88,.52,1.17,.81,'chhatri');
    for(let j=0;j<3;j++)col(i*(1.33+j*.75),.43,1.875,1.93,.105,light);
    box(i*2.08,2.29,1.85,2.03,.15,.82,gold);
   }
   block(0,.43,1.44,2.32,1.27,2.82);
   gate(1.13,2.25,2.075);
   for(const i of pair)col(i*.94,.46,2.18,2.76,.11);
   for(const i of pair){
    const x=i*1.68,z=.33;
    drum(x,3.81,z,.49,.19,.47,trim,8);
    drum(x,4.00,z,.51,.07,.51,gold,8);
    dome(x,4.07,z,.437,.39,roof,false);
   }
   box(0,3.24,1.51,2.78,.18,1.71,trim);
   for(let i=-1;i<=1;i++)arch(i*.51,3.38,2.02,.31,.64);
   box(0,3.74,1.7,1.81,.94,.64,wall);
   hip(0,4.27,1.7,2.3,1.15,.44,roof,.5);
   crown(0,3.82,-.25,1.16,1.49,light);
   pennant(0,6.29,-.25,.91);
   break;
  }
  case 7:{ // Cascading imperial roofs with lifted, gilded corners.
   for(let k=0;k<3;k++){
    const w=[7.02,4.73,2.71][k],d=[3.72,2.86,1.88][k],h=[1.62,1.18,1.09][k],
      y=[.43,2.83,4.67][k],z=-.21;
    block(0,y,z,w,d,h,wall);
    for(const i of pair){
     for(let j=0;j<3-k;j++){
      const x=i*(w*.5-.24-j*1.05);
      col(x,y,z+d*.5+.14,h,.115,trim);
      box(x-i*.39,y+h*.43,z+d*.5+.05,.46,h*.62,.105,trim);
      box(x-i*.39,y+h*.43,z+d*.5+.11,.33,h*.52,.046,glass);
     }
     for(const j of pair)col(i*(w*.5+.03),y,z+d*.32*j,h,.11,trim);
    }
    box(0,y+h-.17,z,w+.3,.15,d+.4,flag);
    hip(0,y+h+.11,z,w+.99,d+.94,[.95,.84,.78][k],roof,.59);
   }
   box(0,1.12,1.83,1.39,1.47,.38,trim);
   gate(.86,1.28,2.02);
   for(const i of pair){
    for(const j of pair)drum(i*(2.55+.3*j),1.41,2.12,.17,.34,.17,0xff5422,8);
    banner(i*1.21,1.876,2.146,.52,.94);
   }
   pennant(0,6.66,-.21,.61);break;
  }
  case 8:{ // Colonial civic hall. Shaded arcades and a copper clock lantern.
   wings(7.47,3.47,2.29,-.42);
   for(let i=-5;i<=5;i++){
    if(!i)continue;
    const x=i*.689;
    col(x,.42,1.69,2.25,.09);
    box(x,1.54,1.41,.17,.13,.68,light);
   }
   box(0,1.57,1.52,7.48,.09,.75,trim);
   box(0,2.69,1.53,7.85,.14,.82,light);
   hip(0,2.84,-.29,7.95,4.39,.93,roof,.71);
   for(const i of pair){
    block(i*3.1,.45,.83,1.32,1.75,2.48);
    arch(i*3.1,.85,1.71,.51,1.55);
    hip(i*3.1,2.99,.83,1.77,2.18,1.09,roof,.04);
    drum(i*3.1,4.07,.83,.09,.32,.01,gold,7);
   }
   block(0,.43,1.13,1.84,1.91,3.77);
   gate(.83,1.76,2.085);
   pediment(0,2.37,2.196,2.01,.48,.15,wall);
   clock(0,3.45,2.15,.46);
   box(0,4.24,1.13,2.14,.15,2.23,light);
   ramp(0,4.32,1.13,2.14,2.23,.49,1.16,1.17,roof);
   crown(0,4.77,1.13,.53,.62,roof,false);
   pennant(0,6.36,1.13,.85);
   break;
  }
  default:{ // Neutral Rome, imperial temple.
   wings(7.34,3.5,2.2,-.47);
   hip(0,2.7,-.47,7.96,3.99,.91,roof,.77);
   block(0,.42,.35,3.94,2.94,2.69);
   gate(1,1.9,1.82);
   portico(0,2.11,4.39,2.62,8,true);
   for(const i of pair){
    for(let j=0;j<3;j++)col(i*(2.49+j*.53),.43,1.59,2.23,.15);
    banner(i*2.76,2.58,1.79,.64,1.2);
   }
   crown(0,3.23,-.62,1.41,1.16,roof,false);
   pennant(0,5.52,-.62,1.2);
  }
 }
 return cap;
}

export function tower(T,land,isGate=false){
 land=Number(land);
 const {cap,roof,flag,wall,trim,box,drum,bar,ramp,hip,pennant,banner}=atelier(T,land);
 cap.name=isGate?'Gate bastion':'Curtain tower';
 const body=(r,y,h,R,c,n=10)=>drum(0,y,0,r,h,R,c,n,Math.PI/n);
 const windows=(r,y,n,h=.34)=>{
  for(let k=0;k<n;k++){
   const a=k*tau/n;
   box(Math.sin(a)*r,y,Math.cos(a)*r,.107,h,.069,glass,a);
  }
 };
 const cone=(r,y,h,c,n=10)=>{
  body(r,y,.055,r,gold,n);
  for(let i=0;i<3;i++)body(r*(1-i*.307),y+.055+i*h/3,h/3,r*(1-(i+1)*.307)-.02,c,n);
  body(.075,y+h+.043,.19,0,gold,6);
 };
 const globe=(r,y,h,c)=>{
  body(r*.89,y,.09,r,gold,10);
  body(r,y+.09,h*.32,r*.94,c,10);
  body(r*.94,y+.09+h*.32,h*.30,r*.72,c,10);
  body(r*.72,y+.09+h*.62,h*.30,r*.2,c,10);
  body(.085,y+.09+h*.92,.19,.005,gold,6);
 };
 if(land===5){
  ramp(0,0,0,1.59,1.59,2.57,1.18,1.18,wall);
  box(0,.17,0,1.62,.27,1.62,trim);
  box(0,2.47,0,1.27,.11,1.27,roof);
  ramp(0,2.56,0,1.28,1.28,.24,1.65,1.65,trim);
  box(0,2.82,0,1.68,.11,1.68,gold);
  for(let i=0;i<4;i++){
   const a=i*Math.PI/2;
   box(.593*Math.sin(a),2.09,.593*Math.cos(a),.17,.36,.134,glass,a);
   box(.658*Math.sin(a),2.98,.658*Math.cos(a),.83,.24,.22,wall,a);
  }
  if(!isGate)pennant(0,2.89,0,.55);
 } else if(land===7||land===8||land===1){
  box(0,1.15,0,1.25,2.3,1.25,wall);
  box(0,.13,0,1.39,.26,1.39,trim);
  box(0,1.78,0,1.38,.13,1.38,trim);
  box(0,2.35,0,1.54,.16,1.54,light);
  windows(.632,2.09,4,.33);
  for(let i of [-1,1])for(let j of [-1,1])box(.58*i,1.29,.58*j,.15,2.15,.15,trim);
  if(land===1){
   ramp(0,2.43,0,1.66,1.66,.25,.96,.96,roof);
   globe(.53,2.68,.62,flag);
  } else if(land===7) {
   hip(0,2.45,0,1.45,1.45,.72,roof,.48);
   body(.07,3.19,.23,0,gold,6);
  } else {
   ramp(0,2.43,0,1.74,1.74,.69,.32,.32,roof);
   box(0,3.13,0,.35,.09,.35,gold);
   body(.07,3.17,.31,0,gold,6);
  }
 } else {
  body(.67,0,1.93,.61,wall);
  body(.72,0,.22,.72,trim);
  for(let row=0;row<5;row++)for(let j=0;j<10;j++){const a=(j+(row%2)*.5)*tau/10;const m=box(Math.sin(a)*.650,.37+row*.285,Math.cos(a)*.650,.36,.267,.048,j%3===0?trim:wall,a);m.userData.craft="stone"}
  body(.62,1.75,.18,.77,trim);
  body(.77,1.93,.45,.77,wall);
  windows(.732,2.13,10,.245);
  body(.81,2.35,.09,.81,light);
  for(let k=0;k<10;k++){
   const a=k*tau/10;
   box(.683*Math.sin(a),1.842,.683*Math.cos(a),.132,.199,.15,light,a);
  }
  if(land===0)globe(.84,2.44,.8,roof);
  else if(land===6){
   body(.87,2.44,.083,.87,roof);
   globe(.69,2.51,.8,light);
  }
  else {
   let h=land===2?.906:.755;
   cone(.87,2.44,h,roof);
   for(let k=0;k<5;k++){
    const a=k*tau/5+Math.PI/10;
    bar(.88*Math.sin(a),2.492,.88*Math.cos(a),0,2.61+h,0,.022,gold);
   }
  }
 }
 if(isGate){
  banner(0,1.88,.828,.734,1.36);
  cap.scale.setScalar(1.17);
 } else if(land===3)pennant(0,3.2,0,.351);
 return cap;
}
