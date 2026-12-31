// Individual articulated warriors. GPU batches one mesh per body part, not one draw
// call per soldier. Counts are representative at mass-army scale; server counts stay authoritative.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
const TAU=2*Math.PI,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const color=(v)=>new T.Color(v);
const tones={blue:{cloth:0x285fc3,edge:0xa8ccef,crest:0x3678c5},red:{cloth:0xb92e32,edge:0xe7a295,crest:0xc94438},ally:{cloth:0x2e8b70,edge:0x9bd8b0,crest:0x41a186}};
const metal=0xc5ccce,dark=0x48505a,wood=0x91643c,leather=0x75513b,skin=0xe0b48c,trim=0xe0b853;
const shared={
 box:new T.BoxGeometry(1,1,1),sphere:new T.SphereGeometry(1,14,10),rock:new T.IcosahedronGeometry(1,1),
 cylinder:new T.CylinderGeometry(1,1,1,10),cone:new T.CylinderGeometry(.12,1,1,12),
 torso:new T.CylinderGeometry(.92,.72,1,10),hemisphere:new T.SphereGeometry(1,12,7,0,TAU,0,Math.PI/2),
 bow:new T.TorusGeometry(.31,.027,5,16,Math.PI),
 wheel:new T.TorusGeometry(.35,.068,6,16)
};
function batchBuilder(){
 const data=[];
 function part(geo,c,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0){
  const src=shared[geo]||geo,a=src.index?src.toNonIndexed():src.clone(),m=new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),new T.Vector3(sx,sy,sz));
  a.applyMatrix4(m);for(const k of Object.keys(a.attributes))if(k!=='position'&&k!=='normal')a.deleteAttribute(k);
  if(!a.attributes.normal)a.computeVertexNormals();
  const col=color(c),p=a.attributes.position,n=a.attributes.normal,cs=new Float32Array(p.count*3);
  for(let i=0;i<p.count;i++){const factor=.9+.11*Math.max(0,n.getY(i))+.03*Math.sin(p.getX(i)*23+p.getY(i)*15);cs[i*3]=col.r*factor;cs[i*3+1]=col.g*factor;cs[i*3+2]=col.b*factor;}
  a.setAttribute('color',new T.BufferAttribute(cs,3));data.push(a)
 }
 const b=(c,x,y,z,w,h,d,rx=0,ry=0,rz=0)=>part('box',c,x,y,z,w,h,d,rx,ry,rz);
 const s=(c,x,y,z,w,h,d)=>part('sphere',c,x,y,z,w,h,d);
 const cyl=(c,x,y,z,r,h,rx=0,rz=0)=>part('cylinder',c,x,y,z,r,h,r,rx,0,rz);
 function bar(c,a,b,r){const x=new T.Vector3(...a),y=new T.Vector3(...b),v=y.clone().sub(x),mid=x.add(y).multiplyScalar(.5),q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.clone().normalize()),e=new T.Euler().setFromQuaternion(q);part('cylinder',c,mid.x,mid.y,mid.z,r,v.length(),r,e.x,e.y,e.z)}
 function finish(){const g=mergeGeometries(data);data.forEach(x=>x.dispose());return g}
 return {part,b,s,cyl,bar,finish}
}
function soldierBody(palette,cls){
 const b=batchBuilder(),{part,s,cyl,bar}=b;
 part('torso',palette.cloth,0,1.10,0,.255,.53,.178);
 part('torso',cls===2?0x745b41:metal,0,1.27,.015,.24,.35,.168);
 s(palette.cloth,0,1.43,-.016,.263,.12,.17);
 b.b(leather,0,.91,.016,.45,.083,.34);b.b(trim,0,.91,.192,.087,.068,.025);
 for(let i of [-1,1]){s(cls===2?palette.cloth:metal,i*.23,1.38,0,.135,.12,.17);b.b(trim,i*.247,1.32,.102,.095,.043,.075);b.b(leather,i*.15,1.13,.186,.035,.40,.035,0,0,-i*.18)}
 // Riveted armor, a tabard and a short travelling mantle at close zoom.
 if(cls!==2){
  for(let row=0;row<3;row++)for(let j=-2;j<=2;j++){
   const x=j*.078,y=1.12+row*.087,z=.185-Math.abs(j)*.011;
   b.b(row%2?0x989f9d:0xb5b9b2,x,y,z,.077,.082,.035,0,j*.09,0);
  }
  b.b(palette.cloth,0,1.15,.216,.095,.43,.023);b.b(trim,0,1.31,.235,.07,.052,.018,0,0,.785);
  const vs=[],n=9;
  for(let i=0;i<n;i++){const p=(t,k)=>[(t-.5)*(.47+k*.16),1.43-k*.61,-.15-k*.08+Math.cos(t*19+k)*.022];const t=i/n,u=(i+1)/n;vs.push(...p(t,0),...p(u,0),...p(t,1),...p(u,0),...p(u,1),...p(t,1))}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vs,3));g.computeVertexNormals();part(g,palette.cloth,0,0,0,1,1,1);g.dispose();
 }
 // layered tunic, neck, jaw, nose and steel helm
 for(let i of [-1,1])b.b(cls===2?0x70634f:0x777d79,i*.122,1.01,.16,.205,.13,.062,0,0,i*.09);
 cyl(skin,0,1.48,0,.075,.14);s(skin,0,1.62,.016,.129,.165,.124);
 s(0x8c6a53,0,1.565,.085,.12,.083,.065);s(skin,0,1.621,.127,.037,.042,.045);
 part('hemisphere',cls===2?0x786a54:0x79878c,0,1.67,0,.151,.166,.151);
 cyl(cls===2?0x574a38:0xb3b6aa,0,1.675,0,.157,.043);
 if(cls!==2){b.b(metal,0,1.64,.149,.038,.12,.028);b.b(dark,-.052,1.625,.139,.055,.019,.014);b.b(dark,.052,1.625,.139,.055,.019,.014)}
 if(cls===0){s(palette.crest,0,1.82,-.035,.067,.079,.17);b.b(trim,0,1.845,-.045,.028,.024,.22);for(let i of [-1,1])b.b(metal,i*.113,1.611,.04,.040,.16,.098)}
 if(cls===2){bar(leather,[-.14,1.04,-.15],[.135,1.53,-.18],.026);cyl(0x67523c,.22,1.19,-.13,.093,.46,0,-.24);for(let j=0;j<3;j++)bar(0xb19463,[.16+j*.025,1.18,-.13],[.23+j*.025,1.58,-.13],.012)}
 return b.finish()
}
function leg(cls){
 const b=batchBuilder(),{s,bar}=b;
 bar(cls===2?0x6a6353:0x777b71,[0,-.05,0],[0,-.40,.025],.091);s(dark,0,-.41,.028,.084,.076,.085);
 bar(leather,[0,-.41,.024],[0,-.72,-.015],.069);
 s(0x4c453b,0,-.755,.054,.088,.088,.149);return b.finish()
}
function soldierArm(palette,cls,side){
 const b=batchBuilder(),{part,s,cyl,bar}=b;
 s(cls===2?palette.cloth:metal,0,-.02,0,.113,.105,.115);bar(palette.cloth,[0,-.045,0],[side*.023,-.28,.04],.075);
 s(metal,side*.023,-.27,.045,.077,.073,.074);bar(leather,[side*.023,-.29,.04],[side*.05,-.51,.115],.061);s(skin,side*.05,-.52,.125,.063,.065,.066);
 if(side<0&&cls!==2){
  part('cylinder',trim,-.07,-.31,.20,.245,.064,.285,Math.PI/2);part('cylinder',palette.cloth,-.07,-.31,.238,.221,.025,.261,Math.PI/2);
  b.b(trim,-.07,-.31,.267,.17,.033,.022,0,0,.785);b.b(trim,-.07,-.31,.268,.17,.033,.022,0,0,-.785);
  part('cylinder',metal,-.07,-.31,.257,.083,.045,.083,Math.PI/2);
  for(let i=0;i<4;i++)s(trim,-.07+Math.sin(i*TAU/4)*.203,-.31+Math.cos(i*TAU/4)*.24,.264,.023,.023,.021);
 }else if(side>0&&cls!==2){
  bar(leather,[.055,-.65,.13],[.065,-.41,.12],.037);b.b(trim,.065,-.39,.12,.20,.049,.06);
  part('cone',0xd8e0e4,.065,-.02,.12,.068,.77,.04);
  if(cls===0){bar(wood,[.11,-.62,.13],[.11,.62,.13],.021);part('cone',0xdde1e5,.11,.72,.13,.048,.23,.029)}
 }else if(side>0){
  part('bow',wood,.027,-.42,.39,1.01,1.01,1.01,0,0,-Math.PI/2);
  bar(0xd2c8aa,[.033,-.728,.39],[.033,-.115,.39],.009);
  bar(0x998369,[.032,-.41,.11],[.032,-.41,.66],.012);part('cone',metal,.032,-.41,.67,.033,.10,.033,Math.PI/2);
 }
 return b.finish()
}
function mount(palette){
 const b=batchBuilder(),{s,part,bar}=b;
 s(0x865e42,0,.93,0,.335,.343,.685);s(0x6f4c36,0,1.09,-.43,.295,.29,.37);
 s(0x8f6549,0,1.22,.44,.21,.43,.27);s(0x805740,0,1.51,.65,.164,.24,.30);
 s(0x594438,0,1.43,.861,.146,.119,.168);
 for(let side of [-1,1]){part('cone',0x694b39,side*.085,1.73,.56,.057,.25,.055,side*.12,0,side*-.18);s(dark,side*.144,1.54,.72,.026,.029,.03)}
 s(0x443b30,0,1.24,.32,.16,.29,.15);s(0x443b30,0,1.57,.49,.09,.17,.22);
 bar(leather,[-.14,1.39,.68],[.15,1.39,.68],.025);
 s(palette.cloth,0,1.20,-.11,.36,.12,.39);b.b(trim,0,1.20,-.095,.72,.067,.32);
 s(leather,0,1.33,-.14,.30,.09,.26);
 for(let k of [-1,1]){
  bar(0x513e31,[k*.14,1.40,.78],[k*.28,1.45,-.14],.019);
  b.b(trim,k*.31,1.08,-.19,.033,.14,.28,0,0,k*.12);
  s(palette.cloth,k*.23,1.10,.37,.115,.28,.19);
 }
 b.b(trim,0,1.38,.74,.27,.044,.038);bar(0x44382f,[0,1.1,-.63],[0,.55,-.86],.072);
 return b.finish()
}
function horseLeg(){
 const b=batchBuilder();b.bar(0x76523b,[0,0,0],[0,-.24,.075],.091);b.s(0x5d4535,0,-.24,.075,.073,.081,.086);b.bar(0x584638,[0,-.28,.07],[0,-.60,-.015],.045);b.s(0x383530,0,-.64,.018,.069,.073,.10);return b.finish()
}
function siege(palette){
 const b=batchBuilder(),{s,bar,part}=b;
 b.b(wood,0,.48,0,.79,.18,1.12);
 for(let k of [-1,1]){b.b(0x865d3c,k*.35,.58,0,.112,.31,1.01);bar(wood,[k*.29,.57,-.4],[k*.29,1.01,.17],.063);bar(wood,[k*.29,1.01,.17],[k*.29,.50,.40],.063)}
 cylMetal(b,0,.87,.17,.09,.70,0,Math.PI/2);b.b(palette.cloth,0,.72,-.52,.52,.30,.055);
 for(let j=0;j<3;j++)s(0x79776b,(j-1)*.19,.66,-.27,.105,.105,.105);
 return b.finish()
}
function cylMetal(b,x,y,z,r,h,rx=0,rz=0){return b.cyl(metal,x,y,z,r,h,rx,rz)}
function siegeWheel(){
 const b=batchBuilder();b.part('wheel',wood,0,0,0,1,1,1,0,Math.PI/2);
 for(let i=0;i<8;i++)b.bar(0xa18457,[0,0,0],[0,Math.sin(i*TAU/8)*.32,Math.cos(i*TAU/8)*.32],.034);
 b.cyl(metal,0,0,0,.079,.16,0,Math.PI/2);return b.finish()
}
function siegeArm(){
 const b=batchBuilder();b.bar(wood,[0,-.21,-.38],[0,.45,.47],.067);b.s(0x827f71,0,.48,.47,.093,.093,.093);b.s(leather,0,.37,.43,.135,.09,.155);return b.finish()
}
function standard(palette){
 const b=batchBuilder();b.bar(wood,[0,0,0],[0,2.36,0],.036);b.s(trim,0,2.39,0,.074,.074,.074);
 // Triangulated cloth curls away from pole, with contrasting edge and metal emblem.
 const vs=[],n=14;
 for(let i=0;i<n;i++){
  const t=i/n,q=(i+1)/n,len=.92;const p=(f,j)=>[f*len,2.29-j*(.55-.15*f)+Math.sin(f*6.5)*.045,Math.sin(f*4.3)*.10];
  vs.push(...p(t,0),...p(t,1),...p(q,0),...p(q,0),...p(t,1),...p(q,1))
 }const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vs,3));g.computeVertexNormals();b.part(g,palette.crest,0,0,0,1,1,1);g.dispose();
 b.b(trim,.25,2.02,.1,.13,.13,.018,0,0,Math.PI/4);return b.finish()
}
export function createArmy39(parent,shadowGeo,shadowMat){
 const rigs=new Map(),buckets=new Map(),material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 const root=new T.Matrix4(),local=new T.Matrix4(),combined=new T.Matrix4(),q=new T.Quaternion(),euler=new T.Euler(),pos=new T.Vector3(),scale=new T.Vector3(),axis=new T.Vector3(0,1,0);
 const make=(key,geometry,mat=material)=>{
  const bucket={geometry,mat,mesh:null,buf:new Float32Array(16*64),count:0};buckets.set(key,bucket);return bucket
 };
 function store(bucket,m){
  if(bucket.count*16>=bucket.buf.length){const n=new Float32Array(bucket.buf.length*2);n.set(bucket.buf);bucket.buf=n}
  bucket.buf.set(m.elements,bucket.count++*16)
 }
 const sharedParts={
  leg:make('leg',leg()),horseLeg:make('hleg',horseLeg()),wheel:make('wheel',siegeWheel()),siegeArm:make('siegeArm',siegeArm()),
  shadow:make('contact',shadowGeo,shadowMat)
 };
 function rig(cls,team){
  const key=cls+team;if(rigs.has(key))return rigs.get(key);
  const palette=tones[team]||tones.blue,turn={};
  if(cls===3){turn.body=make(key+'s',siege(palette));turn.wheel=sharedParts.wheel;turn.arm=sharedParts.siegeArm}
  else{turn.body=make(key+'body',soldierBody(palette,cls));turn.armL=make(key+'armL',soldierArm(palette,cls,-1));turn.armR=make(key+'armR',soldierArm(palette,cls,1));turn.leg=sharedParts.leg;if(cls===1){turn.horse=make(key+'mount',mount(palette));turn.hleg=sharedParts.horseLeg}}
  turn.flag=make(key+'std',standard(palette));rigs.set(key,turn);return turn
 }
 function transform(x,y,z,s,rot){
  root.compose(pos.set(x,y,z),q.setFromAxisAngle(axis,rot),scale.setScalar(s))
 }
 function emit(bucket,x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1){
  local.compose(pos.set(x,y,z),q.setFromEuler(euler.set(rx,ry,rz)),scale.set(sx,sy,sz));combined.multiplyMatrices(root,local);store(bucket,combined)
 }
 function typesFor(cls,composition,n){
  const counts=Array.isArray(composition)&&composition.length===4?composition.map(x=>Math.max(0,Number(x)||0)):null;
  if(!counts||counts.reduce((a,b)=>a+b,0)<=0)return Array(n).fill(cls);
  const total=counts.reduce((a,b)=>a+b,0),expect=counts.map(x=>x/total*n),slots=expect.map(Math.floor);
  // Preserve a visible silhouette for every present troop class if there is room.
  if(n>=counts.filter(x=>x>0).length){for(let i=0;i<4;i++)if(counts[i]>0&&!slots[i])slots[i]=1}
  while(slots.reduce((a,b)=>a+b,0)>n){const a=slots.map((v,i)=>v>1?v-expect[i]:-Infinity);slots[a.indexOf(Math.max(...a))]--}
  while(slots.reduce((a,b)=>a+b,0)<n){const a=expect.map((v,i)=>counts[i]>0?v-slots[i]:-Infinity);slots[a.indexOf(Math.max(...a))]++}
  const list=[];for(const k of [0,2,1,3])for(let i=0;i<slots[k];i++)list.push(k);return list
 }
 let used=0,limit=320;
 function begin(eco=false){used=0;limit=eco?144:420;for(const b of buckets.values())b.count=0}
 function queue({x,z,size,rot=0,cls,team='blue',count,composition,mode='idle',ms=0,id=0,reduced=false,eco=false,detail=false}){
  const actual=clamp(Math.round(Number(count)||1),1,1e9),available=Math.max(0,limit-used);
  if(!available)return false;
  const max=detail?(eco?14:32):size<53?8:eco?10:18;
  const n=Math.min(available,actual,max,actual<=max?actual:Math.max(5,Math.round(Math.log10(actual)*5.2)));
  const list=typesFor(cls,composition,n);
  const cols=Math.max(1,Math.ceil(Math.sqrt(n*1.5))),rows=Math.ceil(n/cols),spacing=list.filter(k=>k===3).length>n*.35?1.46:list.filter(k=>k===1).length>n*.45?1.28:list.some(k=>k===1||k===3)?1.04:.78;
  const worldScale=size/Math.max(2.6,cols*spacing+1.02,rows*spacing*.78+1.3);
  const walk=mode==='walk'||mode==='back',fight=mode==='fight',t=reduced?0:ms/1000;
  const st=Math.sin(rot),ct=Math.cos(rot);
  for(let i=0;i<n;i++){
   const k=list[i],row=Math.floor(i/cols),inRow=Math.min(cols,n-row*cols),col=i%cols;
   const lx=(col-(inRow-1)/2)*spacing,lz=(row-(rows-1)/2)*spacing;
   const sx=x+(lx*ct+lz*st)*worldScale,sz=z+(-lx*st+lz*ct)*worldScale;
   const phase=t*(k===1?9.5:8.6)+i*.91+id*.37,gait=reduced?0:walk||fight&&k===1?Math.sin(phase):0,attack=reduced?0:fight?Math.pow(.5+.5*Math.sin(t*3.4+i*.81+id),2):0;
   const bodyBob=reduced?0:walk||fight&&k===1?Math.abs(Math.sin(phase))*.065:Math.sin(t*2+i)*.013;
   const R=rig(k,team),horse=k===1;
   transform(sx,.08,sz,worldScale,rot);
   if(detail&&!eco)emit(sharedParts.shadow,0,.035,0,0,0,0,horse?.74:.56,1,horse?1.2:.64);
   if(k===3){
    emit(R.body,0,bodyBob,0);
    for(const side of [-1,1])for(const front of [-1,1])emit(R.wheel,side*.47,.39,front*.40,walk&&!reduced?t*3.2+id:0,0,0);
    emit(R.arm,0,.8,.12,fight?-.85*attack:-.22);continue
   }
   if(horse){
    emit(R.horse,0,bodyBob,0);
    for(const side of [-1,1])for(const front of [-1,1])emit(R.hleg,side*.22,.76+bodyBob,front*.40,side*front*gait*.63,.0,0);
    // Rider is attached to moving saddle; the horse and its rider never separate.
    emit(R.leg,-.29,1.33+bodyBob,-.06,-.43,0,-.42,.85,.70,.85);emit(R.leg,.29,1.33+bodyBob,-.06,-.43,0,.42,.85,.70,.85);
   }else{
    for(const side of [-1,1])emit(R.leg,side*.123,.82+bodyBob,0,side*gait*.61);
   }
   const height=horse?.53:0;
   emit(R.body,0,height+bodyBob,horse?-.105:0,walk?-.036:0,0,reduced?0:Math.sin(phase)*.019);
   for(const side of [-1,1]){
    const arm=side<0?R.armL:R.armR;
    const swing=fight?(k===2?(side>0?-1.14+attack*.39:-.80):side>0?-.26-1.69*attack:-.28*attack):walk?side*gait*.38-.13:-.12;
    emit(arm,side*.259,1.40+height+bodyBob,horse?-.105:0,swing,0,side*(k===2?.16:.09))
   }
  }
  // Banners are genuine 3D geometry and sway independently of the squad.
  const first=rig(cls,team);
  transform(x+(Math.sin(rot)*-rows*spacing*.42)*worldScale,.12,z+(Math.cos(rot)*-rows*spacing*.42)*worldScale,worldScale,rot);
  emit(first.flag,0,0,0,0,reduced?0:Math.sin(t*1.8+id)*.14,0);
  used+=n;return true
 }
 function flush(){
  for(const b of buckets.values()){
   if(!b.count){if(b.mesh)b.mesh.count=0;continue}
   if(!b.mesh||b.mesh.instanceMatrix.count<b.count){
    if(b.mesh){parent.remove(b.mesh);b.mesh.dispose()}
    b.mesh=new T.InstancedMesh(b.geometry,b.mat,Math.max(16,2**Math.ceil(Math.log2(b.count))));
    b.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);b.mesh.frustumCulled=false;b.mesh.receiveShadow=b.mat!==shadowMat;
    b.mesh.castShadow=false;parent.add(b.mesh)
   }
   b.mesh.instanceMatrix.array.set(b.buf.subarray(0,b.count*16));b.mesh.count=b.count;b.mesh.instanceMatrix.needsUpdate=true
  }
 }
 function dispose(){for(const b of buckets.values()){if(b.mesh){parent.remove(b.mesh);b.mesh.dispose()}if(b.geometry!==shadowGeo)b.geometry.dispose()}material.dispose()}
 return {begin,queue,flush,dispose,get visibleCount(){return used}}
}
