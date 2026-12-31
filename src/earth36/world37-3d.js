// A live orthographic WebGL scene. Ground texture is the existing geographic
// map, so borders and server coordinates remain aligned with the 3D objects.
import * as T from 'three';
import {mergeGeometries,mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';
import {palace,tower} from './architecture36.js';
import {quarter} from './quarters36.js';
const sin=Math.sin(47*Math.PI/180),cos=Math.cos(47*Math.PI/180),tau=2*Math.PI;
const rng=n=>()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296);
const prim=new Map(),mats=new Map(),models=new Map();
const mat=color=>{if(!mats.has(color))mats.set(color,new T.MeshLambertMaterial({color}));return mats.get(color)};
const geo=(k,fn)=>{if(!prim.has(k))prim.set(k,fn());return prim.get(k)};
function piece(g,geo,c,x,y,z,sx=1,sy=sx,sz=sx,rot=0){
 const m=new T.Mesh(geo,mat(c));m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.rotation.y=rot;g.add(m);return m
}
const box=(g,c,x,y,z,w,h,d,r=0)=>piece(g,geo('box',()=>new T.BoxGeometry()),c,x,y,z,w,h,d,r);
// Irregular shared meshes: organic rock and foliage are not platonic solids.
function organic(seed,detail,rough){
 const source=new T.IcosahedronGeometry(1,detail);source.deleteAttribute('normal');source.deleteAttribute('uv');
 const a=mergeVertices(source,1e-4);source.dispose();
 const v=a.attributes.position;
 for(let i=0;i<v.count;i++){
  const x=v.getX(i),y=v.getY(i),z=v.getZ(i);
  const n=1+rough*(.55*Math.sin(5.8*x+3.4*y+seed)*Math.cos(6.4*z-2.5*y)+.28*Math.sin(9*z-5*x+seed*2)+.16*Math.cos(12*y+11*x-6*z));
  v.setXYZ(i,x*n,y*n,z*n);
 }
 a.computeVertexNormals();return a;
}
const rock=(g,c,x,y,z,w,h,d,r=0)=>piece(g,geo('rock'+(Math.floor((x+z+5)*5)%4),()=>organic(4+r*3,1,.31)),c,x,y,z,w,h,d,r);
const rounded=(g,c,x,y,z,w,h,d)=>piece(g,geo('round',()=>organic(9,2,.17)),c,x,y,z,w,h,d);
const leaf=(g,c,x,y,z,w,h,d,v=0)=>piece(g,geo('leaf'+v,()=>organic(v*2.37+3,v===0?2:1,.25)),c,x,y,z,w,h,d,v*1.7);
const cyl=(g,c,x,y,z,r,h,n=10,t=1)=>piece(g,geo('c'+n+':'+t,()=>new T.CylinderGeometry(t,1,1,n)),c,x,y,z,r,h,r);
const cone=(g,c,x,y,z,r,h,n=7)=>cyl(g,c,x,y,z,r,h,n,.055);
const foliage={
 spring:[0x4c7637,0x669741,0x82ad4b,0x99b85b,0x376a38],
 summer:[0x345b2c,0x47732f,0x618b36,0x82a148,0x2d653c],
 autumn:[0xa37337,0xc18b3d,0xb07236,0x8d5d36,0x62763e],
 winter:[0x97adb0,0x647f7d,0xd2dee0,0xc0ccd0,0x435f59]};
function branch(g,c,x,y,z,X,Y,Z,r){
 const v=new T.Vector3(X-x,Y-y,Z-z),m=cyl(g,c,(x+X)*.5,(y+Y)*.5,(z+Z)*.5,r,v.length(),7,.55);
 m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return m
}
function pineGeo(){
 const g=new T.BufferGeometry(),vs=[],idx=[],n=16;
 const rings=[[0,.06],[.15,.62],[.23,.67],[.29,.47],[.36,.54],[.45,.52],[.54,.36],[.60,.42],[.69,.39],[.78,.25],[.83,.25],[.92,.13],[1,.012]];
 for(let i=0;i<rings.length;i++){const [y,r]=rings[i];for(let j=0;j<n;j++){const a=j*tau/n;const d=r*(1+.12*Math.sin(a*5+i*1.7)+.075*Math.cos(a*7-i));vs.push(Math.cos(a)*d,y+(i===0||i===rings.length-1?0:.013*Math.cos(a*4+i)),Math.sin(a)*d)}}
 for(let i=0;i<rings.length-1;i++)for(let j=0;j<n;j++){const a=i*n+j,b=i*n+(j+1)%n,c=a+n,d=b+n;idx.push(a,c,b,b,c,d)}
 g.setAttribute('position',new T.Float32BufferAttribute(vs,3));g.setIndex(idx);g.computeVertexNormals();return g
}
function tree(g,x,z,r,k,season,random,simple=false){
 const p=foliage[season]||foliage.summer,tall=.82+random()*.35,lean=(random()-.5)*.12*r;
 cyl(g,0x66503a,x,.48*r*tall,z,.081*r,.96*r*tall,8,.66);
 // Feathered conifers, plus broadleaf crowns with uneven branches and distinct leaf clusters.
 if(k%4===0){
  const bark=0x63513c;branch(g,bark,x,.2*r,z,x+lean,1.52*r*tall,z,.059*r);
  piece(g,geo('pine38',pineGeo),season==='winter'?0x719594:0x325c40,x+lean,.22*r,z,r*1.04,1.70*r*tall,r*1.04,random()*tau);
  piece(g,geo('pine38',pineGeo),season==='winter'?0xc4d5da:0x5c8350,x+lean,.37*r,z,r*.77,1.51*r*tall,r*.78,random()*tau);
 }else{
  const base=p[(k+1)%5],cx=x+lean,cy=1.14*r*tall;
  leaf(g,base,cx,cy,z,.69*r,.75*r*tall,.63*r,simple?1:0);
  for(let i=0;i<(simple?3:6);i++){
   const a=i*tau/(simple?3:6)+random()*.65,rr=(.31+random()*.24)*r;
   const X=cx+Math.sin(a)*rr,Z=z+Math.cos(a)*rr,Y=(.98+random()*.59)*r*tall;
   if(!simple&&i<3)branch(g,0x705238,x,.60*r*tall,z,X,Y-.15*r,Z,.045*r);
   leaf(g,p[(k+i+Math.floor(random()*3))%5],X,Y,Z,(.31+random()*.15)*r,.40*r*tall,.34*r,1+i%3);
  }
  leaf(g,p[(k+2)%5],cx-.12*r,1.74*r*tall,z+.03*r,.42*r,.41*r,.39*r,2);
 }
}
function merge(root,kind){
 root.updateMatrixWorld(true);
 const groups=[[],[]],city=['castle','capital','throne','fort'].includes(kind),plant=kind==='grove'||kind==='timber',bounds=new T.Box3().setFromObject(root);
 const hsl={h:0,s:0,l:0};
 root.traverse(m=>{
  if(!m.isMesh||!m.material.color)return;
  const a=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone();a.applyMatrix4(m.matrixWorld);
  for(const k of Object.keys(a.attributes))if(k!=='position'&&k!=='normal')a.deleteAttribute(k);
  if(!a.attributes.normal)a.computeVertexNormals();
  const c=m.material.color.clone(),arr=new Float32Array(a.attributes.position.count*3),v=a.attributes.position,n=a.attributes.normal;
  if(city){
   c.getHSL(hsl,T.SRGBColorSpace);
   // Preserve the kingdom's roof identity, but tame glossy primary colors.
   c.setHSL(hsl.h,hsl.s*(hsl.h>.52&&hsl.h<.75?.74:.83),hsl.l*(hsl.l>.62?.93:.96),T.SRGBColorSpace);
  }
  for(let i=0,j=0;i<arr.length;i+=3,j++){
   const x=v.getX(j),y=v.getY(j),z=v.getZ(j);
   const height=Math.max(0,Math.min(1,(y-bounds.min.y)/Math.max(.2,bounds.max.y-bounds.min.y)));
   const texture=.97+.045*Math.sin(x*15.2+y*11.4+z*21.7)*Math.cos(z*9.2-x*12.6);
   const ao=(plant?.81+.20*Math.sqrt(height):.88+.16*Math.sqrt(height))*(.96+.05*Math.max(0,n.getY(j)))*texture;
   arr[i]=c.r*ao;arr[i+1]=c.g*ao;arr[i+2]=c.b*ao
  }
  a.setAttribute('color',new T.BufferAttribute(arr,3));groups[+(m.material.name==='lit')].push(a)
 });
 const g=new T.Group();for(let i=0;i<groups.length;i++)if(groups[i].length){
  const a=mergeGeometries(groups[i]);groups[i].forEach(g=>g.dispose());
  const m=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  if(i)m.name='lit';
  // Subtle, scale-independent grain in stone, grass, tiles and leaves.
  m.onBeforeCompile=sh=>{
   sh.vertexShader='varying vec3 vCraft;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvCraft=position;');
   sh.fragmentShader='varying vec3 vCraft;\nfloat grit38(vec3 p){return fract(sin(dot(floor(p),vec3(127.1,311.7,74.7)))*43758.5453); }\n'+sh.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nfloat speckle=grit38(vCraft*'+(city?'34.0':'51.0')+'); diffuseColor.rgb*=.94+.12*speckle;');
  };
  m.customProgramCacheKey=()=>city?'stonecraft38':'wildcraft38';
  g.add(new T.Mesh(a,m))
 }
 return g
}
function blockCity(g,land,level,fort=false){
 const P=palace(T,land,level);
 g.add(P);P.scale.setScalar(fort?.72:level===5?.91:.77);P.position.z=-.63;
 cyl(g,0x656c56,0,-.08,0,5.5,.23,16);
 cyl(g,0xa3a18a,0,.035,0,5.32,.14,16);
 cyl(g,0xbab5a0,0,.113,0,4.97,.07,16);
 // Paved streets, irregular masonry, deep windows, crenellations and real gate.
 for(let j=-4;j<=4;j++)for(let i=-4;i<=4;i++){
  if((j*j+i*i)>19||Math.abs(i)>1&&Math.abs(j)>1)continue;
  box(g,(i+j)%3===0?0x999687:0xb4b0a0,i*.97,.17,j*.97,.90,.07,.90)
 }
 for(let i=0;i<8;i++){
  const a=(i+.5)*tau/8,rx=Math.sin(a)*5.02,rz=Math.cos(a)*5.02;
  const t=tower(T,land,i===0||i===7);t.scale.setScalar(level===5?.57:.48);t.position.set(rx,0,rz);t.rotation.y=a;g.add(t);
  const f=(i+1)*tau/8,wallX=5.02*Math.sin(f),wallZ=5.02*Math.cos(f),d=3.74;
  const H=level===5?1.46:1.20;
  if(i!==7){
   box(g,0xa6a18f,wallX,H*.5,wallZ,d,H,.52,f);
   box(g,0x7a776d,wallX,.15,wallZ,d,.30,.70,f);
   box(g,0xcec6ad,wallX,H+.05,wallZ,d,.16,.72,f);
   for(let k=0;k<6;k++){
    const t=(k-2.5)*d/6,xx=wallX+t*Math.cos(f),zz=wallZ-t*Math.sin(f);
    box(g,0xbab49d,xx,H+.244,zz,.37,.34,.70,f);
    if(k%2===0)box(g,0x66665c,xx,.65,zz,.055,.52,.54,f)
   }
  }else{
   for(let k of [-1,1]){box(g,0xb1a58c,k*1.24,.72,4.85,.64,1.44,.60);box(g,0xd6c6a6,k*1.24,1.59,4.85,.80,.32,.64)}
   box(g,0x634634,0,.70,4.85,1.84,1.40,.28);for(let k=-3;k<=3;k++)box(g,0xa6784e,k*.25,.70,5.01,.217,1.37,.077);
   box(g,0x8a7963,0,1.48,4.85,2.64,.28,.66);
   for(let k=-3;k<=3;k++)box(g,0xbab49d,k*.42,1.74,4.85,.22,.27,.64)
  }
 }
 for(const [x,z,r]of [[-3.11,1.77,-.19],[3.13,2.08,.1],[-3.04,-2.3,.13],[3.12,-2.15,-.11]]){
  const q=quarter(T,land,'house',Math.min(level,3));q.scale.setScalar(.43);q.position.set(x,.19,z);q.rotation.y=r;g.add(q)
 }
 if(!fort){for(const [x,z] of [[-2.10,3.51],[2.22,3.50]])tree(g,x,z,.56,2,'summer',rng(2834))}
}
function cliffGeometry(seed){
 const r=rng(seed),n=19,layers=8,vs=[],ids=[];
 const angles=Array.from({length:n},(_,i)=>i*tau/n+(r()-.5)*.12);
 const ribs=angles.map(a=>.79+.17*Math.cos(3*a+seed)+.12*Math.sin(5*a-seed*.21)+r()*.18);
 for(let j=0;j<layers;j++){
  const t=j/(layers-1),radius=Math.pow(1-t,.73),dx=Math.sin(t*2.2+seed)*t*.18,dz=Math.cos(t*2.5+seed)*t*.17;
  for(let i=0;i<n;i++){
   const a=angles[i],w=(radius+.022)*(ribs[i]+(r()-.5)*.12);
   vs.push(Math.cos(a)*w+dx,(j===0?0:t+Math.sin(a*3+seed)*.045*Math.sin(t*Math.PI)+(r()-.5)*.065),Math.sin(a)*w+dz)
  }
 }
 for(let j=0;j<layers-1;j++)for(let i=0;i<n;i++){const a=j*n+i,b=j*n+(i+1)%n,c=a+n,d=b+n;ids.push(a,c,b,b,c,d)}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vs,3));geo.setIndex(ids);geo.computeVertexNormals();return geo
}
function hill(g,seed,winter,ridge){
 const r=rng(seed*22471),colors=winter?[0x83909a,0xa9b4bb,0x647782]:[0x716b5e,0x8c8b77,0x686f64],count=ridge?4:5;
 for(let i=0;i<count;i++){
  const x=i===0?0:(r()-.5)*1.56,z=i===0?0:(r()-.5)*1.04,width=.55+r()*.40,h=(i===0?(ridge?1.12:1.75):.39+r()*.99);
  const geoId=seed%4*5+i,shape=geo('cliff'+geoId,()=>cliffGeometry(geoId+3));
  piece(g,shape,colors[i%3],x,-.02,z,width,h,width*.88,r()*tau);
  if(winter||!ridge&&i===0){
   // A textured snow cap follows the original summit instead of a floating cone.
   const snow=geo('snow'+geoId,()=>{
    const a=shape.toNonIndexed(),p=a.attributes.position,positions=[];
    for(let j=0;j<p.count;j+=3){
     if((p.getY(j)+p.getY(j+1)+p.getY(j+2))/3<.64+.05*Math.sin(p.getX(j)*23))continue;
     for(let k=j;k<j+3;k++)positions.push(p.getX(k)*1.014,p.getY(k)+.006,p.getZ(k)*1.014);
    }a.dispose();const b=new T.BufferGeometry();b.setAttribute('position',new T.Float32BufferAttribute(positions,3));b.computeVertexNormals();return b
   });
   const rockMesh=g.children[g.children.length-1];piece(g,snow,winter?0xe3eced:0xcdd2cc,x,-.02,z,width,h,width*.88,rockMesh.rotation.y)
  }
  for(let j=0;j<3;j++){const a=r()*tau;rock(g,colors[(i+j)%3],x+Math.cos(a)*width*.7,.09,z+Math.sin(a)*width*.68,width*.23,.17,width*.28,a)}
 }
}
function hut(g,roof=0x925138,x=0,z=0,s=1){
 // Medieval timber-frame walls, pitched roof and individually laid ridge/roof boards.
 box(g,0x8e8873,x,.075*s,z,1.34*s,.15*s,1.23*s);
 box(g,0xc8b58b,x,.54*s,z,1.21*s,1.02*s,1.08*s);
 for(const side of [-1,1]){for(const at of [-1,1])box(g,0x76513a,x+at*.56*s,.58*s,z+side*.555*s,.094*s,.96*s,.077*s);box(g,0x805638,x,.31*s,z+side*.56*s,1.20*s,.093*s,.09*s)}
 for(let i of [-1,1]){
  const m=box(g,roof,x+i*.344*s,1.23*s,z,.90*s,.085*s,1.34*s);m.rotation.z=-i*.53;
  for(let j=0;j<5;j++){const f=j/5;const t=box(g,j%2?0x80513a:0xae7552,x+i*(.09+f*.66)*s,(1.42-f*.39)*s,z,.052*s,.067*s,1.36*s);t.rotation.z=-i*.53}
 }
 box(g,0xa48c6b,x,.96*s,z+.55*s,1.19*s,.15*s,.08*s);
 box(g,0x73513a,x,.49*s,z+.57*s,.30*s,.70*s,.07*s);
 box(g,0x3b4a43,x-.34*s,.74*s,z+.57*s,.22*s,.25*s,.07*s);
 box(g,0xe1c39a,x-.34*s,.74*s,z+.61*s,.035*s,.27*s,.025*s);
 box(g,0x877d6d,x+.31*s,1.25*s,z-.26*s,.18*s,.53*s,.22*s)
}
function model(kind,land,season,v=0,simple=false){
 const key=[kind,land,season,v,+simple].join('/');if(models.has(key))return models.get(key);
 const g=new T.Group(),random=rng(v+7323),cold=season==='winter',p=foliage[season]||foliage.summer;
 if(kind==='grove'){
  for(let i=0;i<(simple?4:6);i++){const a=i*tau/(simple?4:6)+random()*.55;tree(g,Math.sin(a)*(.32+random()*.32),Math.cos(a)*(.37+random()*.22),.40+random()*.31,(i+v)%5,season,random,simple)}
  for(let i=0;i<(simple?2:5);i++){const a=i*tau/5+random();leaf(g,p[(i+v)%5],Math.cos(a)*.87,.12,Math.sin(a)*.69,.21,.19,.20,3)}
 }else if(kind==='ridge'||kind==='peak')hill(g,v+1,cold,kind==='ridge');
 else if(kind==='castle'||kind==='capital'||kind==='throne'||kind==='fort')blockCity(g,land>=0?land:4,v>=4?5:2,kind==='fort');
 else if(kind==='fields'||kind==='grain'){
  box(g,cold?0xc7cfd6:0x806841,0,.02,0,2.40,.06,1.76);
  for(let i=0;i<8;i++){
   const x=(i-3.5)*.275;box(g,cold?0xb8c8ce:i%2?0x8b7841:0xa0904e,x,.07,0,.20,.09,1.58);
   for(let j=0;j<8;j++){
    const z=(j-3.5)*.192+(random()-.5)*.052,xx=x+(random()-.5)*.055,h=.18+random()*.15;
    if(simple&&j%2)continue;
    branch(g,cold?0xd8ddce:0xb39e50,xx,.10,z,xx+.032,h,z,.018);
    leaf(g,cold?0xe7edf5:i%2?0xd2b65d:0xe1c477,xx+.035,h,z,.066,.105,.055,1);
   }
  }
  hut(g,0x995a3b,.68,-.70,.61);
  for(let i=0;i<7;i++)box(g,0x8c7952,(i-3)*.36,.16,.98,.065,.29,.068);
  box(g,0xad9568,0,.19,.98,2.34,.049,.052);
 }else if(kind==='timber'){
  for(let i=0;i<4;i++)tree(g,(i-1.5)*.43,-.55+(i%2)*.29,.68,i,season,random);
  for(let i=0;i<4;i++){const log=cyl(g,0x9e5c27,(i-1.5)*.29,.16,.47,.13,.96,10);log.rotation.z=Math.PI/2;
   cyl(g,0xe3b371,(i-1.5)*.29,.16,.47,.105,.98,10).rotation.z=Math.PI/2}
  hut(g,0x855126,.9,.52,.56)
 }else if(['stone','gold','metal'].includes(kind)){
  const ore=kind==='gold'?0xc4a041:kind==='metal'?0x73828b:0xb9b9af;
  const bed=kind==='stone'?0x8e9086:0x616962;
  for(let i=0;i<8;i++){const a=i*tau/8,rr=.65+random()*.24;rock(g,bed,rr*Math.sin(a),.39,rr*Math.cos(a)-.12,.40,.55+random()*.35,.39,a);rock(g,ore,rr*Math.sin(a)+.12,.8,rr*Math.cos(a),.21,.16,.14,a)}
  if(kind!=='stone'){
   box(g,0x6f3e21,0,.50,.5,.88,.98,.25);
   box(g,0x241f21,0,.44,.64,.58,.76,.03);
   for(const a of [-1,1])box(g,0xd59c54,a*.34,.52,.70,.15,.98,.16);
   box(g,0xd59c54,0,1.01,.7,.96,.15,.19)
  }else for(let i=0;i<5;i++)box(g,i%2?0xb0b1aa:0x8f938c,(i-2)*.28,.17,.75,.31,.31,.36);
  hut(g,0x795336,1.05,.52,.44);if(kind!=='stone'){for(let i=0;i<5;i++){const z=.78+i*.19;box(g,0x79583a,0,.041,z,.62,.06,.09)}for(let x of [-.21,.21])box(g,0x72746c,x,.096,1.16,.055,.055,1.0)}
 }else if(kind==='beacon'){
  cyl(g,0xcfc0a2,0,.82,0,.41,1.64,10,.8);cyl(g,0xe4c496,0,1.67,0,.57,.25,10);
  for(let i=0;i<5;i++){const a=i*tau/5;cone(g,0xffa132,Math.cos(a)*.19,2.0,Math.sin(a)*.19,.19,.57,6)}
 }else if(kind==='camp'){
  for(const [x,z]of [[-.70,.1],[.65,.32],[.03,-.6]]){const roof=cone(g,0x9d694c,x,.42,z,.52,.84,4);roof.rotation.y=Math.PI/4;box(g,0x532b22,x,.14,z+.37,.25,.29,.03);branch(g,0x785638,x-.47,.02,z+.34,x,.84,z,.035);branch(g,0x785638,x+.47,.02,z+.34,x,.84,z,.035)}
  cone(g,0xeeb047,0,.26,.67,.16,.53,8);for(let i=0;i<4;i++){const a=i*tau/4;box(g,0x724a34,0,.066,.67,.42,.10,.08,a)}
  for(let i=0;i<7;i++)rock(g,0x76675d,Math.sin(i*tau/7)*.29,.09,.67+Math.cos(i*tau/7)*.29,.11,.10,.11)
 }else if(kind==='bridge'){
  box(g,0xa29b88,0,.17,0,2.20,.29,.60);
  for(let i=0;i<9;i++)box(g,i%2===0?0xbfb39a:0xada48e,(i-4)*.244,.324,0,.237,.052,.56);
  for(const side of [-1,1]){box(g,0xb4a991,0,.38,side*.28,2.26,.21,.10);for(let i=0;i<5;i++)box(g,0x9d9684,(i-2)*.52,.49,side*.27,.13,.25,.13)}
 }else if(kind==='water'){
  box(g,cold?0x8bcada:0x36afd6,0,0,0,1,.035,1);
 }else if(kind==='flag'){
  cyl(g,0xd8b46c,0,.85,0,.041,1.70,9);box(g,v?0xb52f2a:0x1558c8,.27,1.43,0,.56,.35,.047);box(g,0xf4c85d,.27,1.43,.027,.14,.14,.019,Math.PI/4)
 }else if(kind.startsWith('troop')){
  const cls=+kind.at(-1),enemy=v===1,coat=enemy?0xc83928:0x235db7;
  for(let i=0;i<9;i++){
   const x=(i%3-1)*.76,z=(Math.floor(i/3)-1)*.70;
   if(cls===3){
    box(g,0x986238,x,.29,z,.50,.33,.69);
    for(const k of [-1,1]){const wheel=cyl(g,0x583825,x+k*.27,.20,z,.23,.12,10);wheel.rotation.z=Math.PI/2}
    box(g,0x635345,x,.58,z-.10,.08,.69,.08).rotation.x=.30;
    rock(g,0xaba9a3,x,.50,z+.19,.18,.17,.22)
   }else{
    const horse=cls===1;
    if(horse){
     rounded(g,0x9b6337,x,.49,z,.24,.27,.46);rounded(g,0x734925,x,.73,z+.37,.14,.26,.24);
     for(const a of [-1,1])for(const b of [-1,1])box(g,0x6d482d,x+a*.13,.19,z+b*.24,.08,.39,.08)
    }
    const h=horse?.68:0;
    box(g,0x574132,x-.10,h+.10,z,.12,.21,.12);box(g,0x574132,x+.10,h+.10,z,.12,.21,.12);
    cyl(g,coat,x,h+.37,z,.19,.36,8,.72);rounded(g,0xefbd8b,x,h+.64,z,.14,.15,.14);cone(g,0xb4c8d0,x,h+.77,z,.17,.20,8);
    if(cls===0){const shield=cyl(g,coat,x-.22,h+.42,z+.15,.17,.07,10);shield.rotation.x=Math.PI/2;box(g,0xbfc6ca,x+.23,h+.58,z+.13,.055,.63,.05)}
    if(cls===2){const bow=new T.Mesh(geo('bow',()=>new T.TorusGeometry(.21,.025,5,10,Math.PI)),mat(0xa76a35));bow.rotation.z=-Math.PI/2;bow.position.set(x+.22,h+.48,z+.16);g.add(bow)}
   }
  }
  cyl(g,0xd5a558,0,.88,-.91,.035,1.76,7);box(g,coat,.24,1.53,-.91,.50,.34,.035);box(g,0xffd66e,.24,1.53,-.886,.13,.12,.019)
 }
 const merged=merge(g,kind);
 const size=new T.Box3().setFromObject(merged).getSize(new T.Vector3());merged.userData.size=size;

 models.set(key,merged);return merged
}
function attach(parent,model,x,y,z,s,rot=0,sx=s,sz=s){
 const m=new T.Group();for(const ch of model.children){const mesh=new T.Mesh(ch.geometry,ch.material);mesh.receiveShadow=true; m.add(mesh)}
 m.position.set(x,y,z);m.scale.set(sx,s,sz);m.rotation.y=rot;parent.add(m);return m
}
window.World3D37=function(canvas,onLost){
 const surface=document.createElement('canvas');surface.setAttribute('aria-hidden','true');surface.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
 let renderer;
 try{const gl=surface.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'low-power'});if(!gl)return null;
 renderer=new T.WebGLRenderer({canvas:surface,context:gl,alpha:false,antialias:true});}catch{return null}
 canvas.before(surface);
 const scene=new T.Scene(),rivers=new T.Group(),base=new T.Group(),staticRoot=new T.Group(),dynamic=new T.Group(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,4000);
 const temp=document.createElement('canvas'),tex=new T.CanvasTexture(temp);tex.colorSpace=T.SRGBColorSpace;tex.minFilter=T.LinearFilter;
 const material=new T.MeshBasicMaterial({map:tex,vertexColors:true,side:T.DoubleSide});
 const ambient=new T.HemisphereLight(0xfff4df,0x85927f,1.0),sun=new T.DirectionalLight(0xffefd9,1.85);sun.position.set(-480,720,-330);
 sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.camera.near=1;sun.shadow.camera.far=2200;sun.shadow.bias=-.00035;sun.shadow.normalBias=.68;sun.shadow.radius=2;
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
 const shadowReceiver=new T.ShadowMaterial({color:0x26392d,opacity:.35,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});let shadowPlane;
 scene.add(base,rivers,staticRoot,dynamic,ambient,sun);
 const riverTime={value:0};
 const riverMat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,opacity:.91,depthWrite:false});
 riverMat.onBeforeCompile=sh=>{
  sh.uniforms.riverTime38=riverTime;
  sh.vertexShader='varying vec3 vRiver38;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvRiver38=position;');
  sh.fragmentShader='varying vec3 vRiver38;uniform float riverTime38;\n'+sh.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nvec2 p=vRiver38.xz; float n=sin(p.x*.29+p.y*.67+sin(p.x*.12-p.y*.12+riverTime38*.35)*4.2+sin(p.y*.093+p.x*.18)*2.9+riverTime38*.59);float wind=sin(p.y*.11+p.x*.091+sin(p.x*.08)*2.1);float crest=smoothstep(.83,.999,n)*smoothstep(.22,.88,wind); diffuseColor.rgb*=.94+.07*n;diffuseColor.rgb+=vec3(.020,.049,.061)*crest;');
 };riverMat.customProgramCacheKey=()=> 'river38';
 let W=1,H=1,scale=1,sky,plane,active=true,data=[],nightMeshes=new Set();
 let swim,shadowMat,shadowGeo;
 const memoShadow=new T.CanvasTexture((()=>{
  const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),fade=x.createRadialGradient(32,32,2,32,32,31);fade.addColorStop(0,'#201d123b');fade.addColorStop(.65,'#201d1227');fade.addColorStop(1,'#201d1200');x.fillStyle=fade;x.fillRect(0,0,64,64);return c
 })());
 shadowMat=new T.MeshBasicMaterial({map:memoShadow,transparent:true,depthWrite:false});shadowGeo=new T.PlaneGeometry(1,1);shadowGeo.rotateX(-Math.PI/2);
 function position(u,v){return [u-W/2,(v-H/2)/sin]}
 function shadow(parent,x,z,w,h=w){const m=new T.Mesh(shadowGeo,shadowMat);m.position.set(x+w*.07,.21,z+h*.05);m.scale.set(w,1,h);parent.add(m)}
 function start(w,h,dpr,s){
  if(!active)return false;W=w;H=h;sky=s;scale=Math.min(dpr,s.eco?1:1.45,Math.sqrt(1350000/(w*h)));
  const pw=Math.round(w*scale),ph=Math.round(h*scale);if(surface.width!==pw||surface.height!==ph)renderer.setSize(pw,ph,false);Object.assign(camera,{left:-w/2,right:w/2,top:h/2,bottom:-h/2});camera.position.set(0,1200*sin,1200*cos);camera.lookAt(0,0,0);camera.updateProjectionMatrix();
  const n=s.night||0,d=s.dusk||0,weather=['cloud','rain','storm','snow'].includes(s.weather)?.75:1;
  ambient.intensity=(1.56-.82*n)*weather;ambient.color.setHex(0xf7f5e9).lerp(new T.Color(0x779ed7),n);
  sun.intensity=(1.93-1.34*n)*weather;sun.color.setHex(0xffefd8).lerp(new T.Color(d>.1?0xffb673:0x91b8ff),Math.max(n,d));
  renderer.shadowMap.enabled=!s.eco&&!s.overview;
  const ext=Math.hypot(w*.5,h*.5/sin)+105;Object.assign(sun.shadow.camera,{left:-ext,right:ext,top:ext,bottom:-ext});sun.shadow.camera.updateProjectionMatrix();
  shadowReceiver.opacity=.28*(1-.65*n)*weather;
  staticRoot.clear();dynamic.clear();for(const mesh of rivers.children)mesh.geometry.dispose();rivers.clear();data=[];nightMeshes.clear();
  for(const m of models.values())for(const c of m.children)if(c.material.name==='lit')c.material.emissive.setHex(0xf6a34a).multiplyScalar(n*.65);
  return true
 }
 function river(path,width){
  if(width<2)return;const pos=[],colors=[],winter=sky.season==='winter',night=sky.night>.5;
  const shades=(winter?[0x80bccf,0x5b9eb7,0x74b8cf]:night?[0x557f89,0x264d69,0x577a87]:[0x73aba4,0x327c90,0x72abae]).map(x=>new T.Color(x));
  // A continuous ribbon with tapered, irregular banks and dark water down the channel.
  const pair=(i,t)=>{
   const [a,b]=path[i],p=path[Math.max(0,i-1)],q=path[Math.min(path.length-1,i+1)],dx=q[0]-p[0],dy=q[1]-p[1],l=Math.hypot(dx,dy)||1;
   const w=width*.52*(1+.08*Math.sin(i*.63)+.05*Math.sin(i*1.71));
   return [a-dy/l*w*t,b+dx/l*w*t]
  };
  const bands=[-1,-.62,0,.62,1],cs=[0,1,1,1,2];
  for(let i=1;i<path.length;i++){
   const [a,b]=path[i-1],[c,d]=path[i];if(Math.max(a,c)<-width||Math.min(a,c)>W+width||Math.max(b,d)<-width||Math.min(b,d)>H+width)continue;
   for(let k=0;k<bands.length-1;k++){
    const p=pair(i-1,bands[k]),q=pair(i-1,bands[k+1]),r=pair(i,bands[k]),t=pair(i,bands[k+1]);
    const points=[[p,cs[k]],[q,cs[k+1]],[r,cs[k]],[q,cs[k+1]],[t,cs[k+1]],[r,cs[k]]];
    for(const [pt,index] of points){const [x,z]=position(...pt);pos.push(x,.055,z);const c=shades[index];colors.push(c.r,c.g,c.b)}
   }
  }
  if(!pos.length)return;const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));rivers.add(new T.Mesh(geo,riverMat));
 }
 function ground(src,ox,oy,z,s){
  temp.width=Math.min(1536,src.width);temp.height=Math.min(1536,src.height);temp.getContext('2d').drawImage(src,0,0,temp.width,temp.height);tex.needsUpdate=true;
  if(plane){base.remove(plane);base.remove(shadowPlane);plane.geometry.dispose()}
  const g=new T.PlaneGeometry(W,H/sin,Math.min(100,Math.ceil(W/9)),Math.min(75,Math.ceil(H/9)));g.rotateX(-Math.PI/2);
  // Gentle triangulated terrain. Camera projection keeps the exact ground coordinates.
  const p=g.attributes.position;
  for(let i=0;i<p.count;i++){const a=p.getX(i),b=p.getZ(i);const wx=ox+a/z,wy=oy+b*sin/z;const y=Math.sin(wx*.029+1)*Math.cos(wy*.025)+.54*Math.sin(wx*.073+wy*.049)+.27*Math.cos(wy*.14-wx*.083);p.setY(i,Math.min(-.08,y*.95-1.68))}
  g.computeVertexNormals();const normals=g.attributes.normal,shade=new Float32Array(p.count*3);for(let i=0;i<p.count;i++){const q=Math.max(.83,Math.min(1.06,.97-.72*normals.getX(i)-.57*normals.getZ(i)));shade[i*3]=shade[i*3+1]=shade[i*3+2]=q}g.setAttribute('color',new T.BufferAttribute(shade,3));plane=new T.Mesh(g,material);shadowPlane=new T.Mesh(g,shadowReceiver);shadowPlane.position.y=.026;shadowPlane.receiveShadow=true;shadowPlane.visible=!s.eco&&!s.overview;base.add(plane,shadowPlane)
 }
 function add(kind,u,v,size,land=-1,variant=0,rotation=0,dyn=false,stretch=1){
  if(!active||size<2||u< -size*2||v< -size*2||u>W+size*2||v>H+size*2)return;
  const m=model(kind,land,sky.season,variant,(kind==='grove'||kind==='fields'||kind==='grain')&&(sky.eco||size<29||sky.overview)),b=m.userData.size;
  if(!b)return;
  let s=size/Math.max(b.x,b.y*cos+b.z*sin,b.z*.8);
  if(kind==='grove'||kind==='ridge'||kind==='peak')s*=.91;
  const [x,z]=position(u,v),city=['castle','capital','throne','fort'].includes(kind);
  const p=dyn?dynamic:staticRoot,y=city?size*.17:kind.startsWith('troop')?size*.08:size*.04;
  if(kind!=='water'&&kind!=='flag'&&kind!=='bridge')shadow(p,x,z+y/sin,size*.96,size*.57/sin);
  let scaleX=s,scaleZ=s;
  if(kind==='bridge'||kind==='water'){scaleX=s*stretch;scaleZ=s}
  const obj=attach(p,m,x,0,z+y/sin,s,rotation,scaleX,scaleZ);
  return obj
 }
 // Instance the static model batches. Each cached shape has a single material
 // per emissive group, so repeated forests are cheap even on mobile.
 const instanced=new T.Group();scene.add(instanced);
 function complete(){
  for(const m of instanced.children)m.dispose();instanced.clear();
  staticRoot.updateMatrixWorld(true);const buckets=new Map();
  staticRoot.traverse(m=>{if(!m.isMesh)return;const key=m.geometry.uuid+'/'+m.material.uuid;
   if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push(m)});
  for(const items of buckets.values()){
   const first=items[0],mesh=new T.InstancedMesh(first.geometry,first.material,items.length);
   items.forEach((m,i)=>mesh.setMatrixAt(i,m.matrixWorld));mesh.instanceMatrix.needsUpdate=true;mesh.castShadow=first.material!==shadowMat;mesh.receiveShadow=first.material!==shadowMat;
   instanced.add(mesh);if(first.material.name==='lit')nightMeshes.add(mesh)
  }
  staticRoot.clear();renderer.shadowMap.needsUpdate=true
 }
 surface.addEventListener('webglcontextlost',event=>{event.preventDefault();active=false;surface.hidden=true;onLost?.()});
 surface.addEventListener('webglcontextrestored',()=>{active=true;surface.hidden=false;onLost?.()});
 return {start,ground,river,add,complete,clearArmies:()=>dynamic.clear(),render:()=>{if(active){riverTime.value=performance.now()/1000;renderer.render(scene,camera)}},get ready(){return active},
  destroy(){instanced.children.forEach(m=>m.dispose());for(const m of rivers.children)m.geometry.dispose();riverMat.dispose();sun.shadow.map?.dispose();shadowReceiver.dispose();plane?.geometry.dispose();shadowGeo.dispose();shadowMat.dispose();memoShadow.dispose();material.dispose();tex.dispose();renderer.dispose();renderer.forceContextLoss();surface.remove();for(const m of models.values())for(const c of m.children){c.geometry.dispose();c.material.dispose()}models.clear()}}
};
