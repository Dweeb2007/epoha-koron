// Y up, dimensions inherited from the original plot / ship sockets. One mesh per model.
globalThis.Realm3D=(()=>{
const colors=[0,0xf78917,0x3584e7,0x10ac85,0x10bdd9,0xc94b29,0x84b527,0xd82569,0x8555ee];
const gold=0xffba39, ivory=0xffedbe, wood=0x874120,oak=0xc47732,deep=0x20314c,glass=0x42f7ff,stone=0x96888b;
const TAU=Math.PI*2;
function build(id,box){
 const [,country,kind,rank]=id.split('/'),i=+country,t=+rank,c=colors[i],metal=t===5?gold:0xd79b51;
 let rotor;const p=[],rgb=[],low=[Infinity,Infinity,Infinity],high=low.map(x=>-x);
 function tri(a,b,d,col){
  for(const v of [a,b,d]){
   for(let j=0;j<3;j++){low[j]=Math.min(low[j],v[j]);high[j]=Math.max(high[j],v[j]);p.push(v[j])}
   rgb.push(col>>16,col>>8&255,col&255)
  }
 }
 // Ring profiles, outward winding. Offset is used for raked bows and curved fins.
 function lathe(x,y,z,profile,n=10,axis=1){
  let prev;
  for(const [h,r,col,k=1,off=0] of profile){
   const row=Array.from({length:n},(_,j)=>{
    const a=(j+.5)*TAU/n,u=r*Math.cos(a),v=r*k*Math.sin(a);
    return axis===1?[x+u,y+h,z+v+off]:axis===2?[x+u,y-v+off,z+h]:[x+h,y+u,z-v+off]
   });
   if(prev)for(let j=0;j<n;j++){
    const l=(j+1)%n;
    tri(prev[j],row[j],row[l],col);tri(prev[j],row[l],prev[l],col)
   }
   prev=row
  }
 }
 function drum(x,y,z,r,h,col,n=10,axis=1,k=1){
  lathe(x,y,z,[[-h/2,0],[-h/2,r,col,k],[h/2,r,col,k],[h/2,0,col]],n,axis)
 }
 const block=(x,y,z,a,b,d,col)=>drum(x,y,z,a/Math.SQRT2,b,col,4,1,d/a);
 function orb(x,y,z,r,h,col,n=8){lathe(x,y,z,[[-h,0],[0,r,col],[h,0,col]],n)}
 function beam(a,b,r,col){
  const [x,y,z]=a,[u,v,w]=b,dx=u-x,dy=v-y,dz=w-z,len=Math.hypot(dx,dy,dz),l=Math.hypot(dx,dz);
  if(l<.001)return drum(x,(v+y)/2,z,r,len,col,6);
  const s=[dz/l,0,-dx/l],q=[-dy*dx/l/len,l/len,-dy*dz/l/len];
  const ring=pt=>Array.from({length:6},(_,j)=>pt.map((v,k)=>v+r*(s[k]*Math.cos(j*TAU/6)+q[k]*Math.sin(j*TAU/6))));
  const A=ring(a),B=ring(b);
  for(let j=0;j<6;j++){let k=(j+1)%6;tri(A[j],A[k],B[j],col);tri(B[j],A[k],B[k],col)}
 }
 function pennant(x,y,z,s){
  drum(x,y+s*.46,z,.027*s,s,gold,6);orb(x,y+s,z,.07*s,.09*s,gold);
  for(let j=0;j<4;j++){
   const a=j/4,b=(j+1)/4,V=(u,h)=>[x+s*u*.76,y+s*(.94-h+.06*Math.sin(6*u)),z+s*.12*Math.sin(5*u)];
   for(const [m,n,col] of [[0,.06,gold],[.06,.39,c],[.39,.44,gold]]){
    tri(V(a,m),V(a,n),V(b,n),col);tri(V(a,m),V(b,n),V(b,m),col)
   }
  }
  orb(x+.29*s,y+.75*s,z+.12*s,.1*s,.14*s,ivory,4)
 }
 if(kind==='ship'){
  const skin=t===5?0xffc538:c;
  // Keel, stepped gun deck and gilded prow.
  lathe(0,0,0,[[-.92,0],[-.78,.31,wood,3],[-.42,.56,oak,2.9],[-.37,.59,gold,2.9],[-.12,.61,wood,3],[-.04,.64,metal,3],[0,.57,ivory,3],[0,0,oak]],10);
  for(const side of [-1,1]){
   for(let j=0;j<5;j++){
    const z=(j-2)*.48,x=side*(.59-z*z*.104);
    drum(x,-.23,z,.105,.09,gold,8,0);drum(x+side*.055,-.23,z,.069,.03,glass,8,0)
   }
   for(const z of [-1,0,1])beam([side*.51,0,z],[side*.64,1.19,z],.031,metal);
   if(t>=2)for(let j=0;j<t-1;j++)drum(.64*side,-.03,(j-(t-2)/2)*.38,.087,.44,deep,8,0);
   if(t>=3){drum(side*.77,.15,-.99,.22,.84,metal,10,2);drum(side*.77,.15,-1.43,.16,.13,glass,8,2)}
  }
  block(0,.17,-.77,.82,.36,.65,wood);block(0,.37,-.77,.93,.08,.72,gold);
  const envelope=(x,y,z,r,len,n)=>{
   const shape=[[-1,0],[-.91,.48],[-.65,.86],[-.32,1],[.32,1],[.66,.88],[.91,.48],[1,0]];
   lathe(x,y,z,shape.map(([u,v],j)=>[u*len,r*v,j===1||j===7?gold:j===4?skin:t===5&&(j===3||j===5)?c:ivory]),n,2);
   for(const [u,v] of shape.slice(1,-1))drum(x,y,z+u*len,r*v+.022,.053,metal,n,2);
  };
  if(i===2||i===4){for(const s of [-1,1])envelope(s*.47,1.1,0,.46,i===2?1.66:2.08,10)}
  else if(i===8){for(const s of [-1,1])orb(s*.42,1.14,0,.52,1.04,c,5);drum(0,1.12,0,1,.10,gold,12,1,1.62)}
  else envelope(0,1.12,0,i===5?.93:.8,i===3?2.26:1.93,i===5?8:14);
  for(const s of [-1,1]){
   const fin=(z,h,w,col)=>{
    const a=[s*.49,.33,z-.4],b=[s*w,h,z-.7],d=[s*.53,.57,z+.61],e=[s*w*.81,h-.16,z+.03];
    tri(a,b,d,col);tri(b,e,d,col);beam(a,b,.043,gold);beam(b,e,.037,gold);beam(e,d,.034,metal)
   };
   if(i===1)for(let j=0;j<5;j++)fin(-1+j*.45,.72,1.23+.34*Math.sin(j*.78),j%2?gold:skin);
   if(i===2){fin(-1,1.69,1.15,c);for(let j=0;j<3;j++)drum(s*.62,-.29,j*.58-.6,.22,.12,c,10,0)}
   if(i===3){for(let j=0;j<4;j++)fin(j*.66-.86,.83+j*.2,1.18,c);beam([0,.2,1.64],[s*.4,1.1,2.35],.07,gold)}
   if(i===4)for(let j=0;j<3;j++)fin(j*.37,.67,1.95-j*.29,j===1?c:ivory);
   if(i===5){block(s*.82,.29,0,.38,.54,1.8,deep);for(let j=0;j<4;j++)drum(s*1.03,.28,j*.4-.6,.14,.36,metal,8,0)}
   if(i===6)for(let j=0;j<3;j++){fin(j*.6-.65,1.6-j*.26,1.5,c);orb(s*1.1,1.11,j*.6-.72,.22,.36,glass,5)}
   if(i===7){fin(-.8,1.9,1.21,c);fin(.5,1.3,1.27,gold);orb(s*.74,1.25,0,.27,.58,c)}
   if(i===8){fin(-.42,1.45,1.52,c);fin(.74,.87,1.52,gold)}
   if(t>=4)orb(s*.74,1.1,.27,.21,.37,glass,6);
  }
  drum(0,.27,-1.74,.23,.59,metal,10,2);
  rotor=[p.length,[0,.27,-2.06]];
  for(let j=0;j<4;j++)beam([0,.27,-2.06],[.65*Math.cos(j*1.57+.5),.27+.65*Math.sin(j*1.57+.5),-2.06],.079,oak);
  rotor.push(p.length);orb(0,.12,1.74,.21,.41,glass);pennant(0,1.68,-.57,.87);
 }else{
  const side=[-1,1],roof=(x,y,z,r)=>{
   const bands=[
    [],[[0,1],[.12,1],[.45,.91],[.73,.71],[.9,.39],[1,0]],
    [[0,1.18],[.08,1.2],[.85,.22],[1,0]],
    [[0,1.2],[.09,1.25],[.28,.64],[.48,.46],[.51,.94],[.57,.99],[.74,.49],[1,0]],
    [[0,1],[.1,1],[.17,.77],[.52,.67],[.58,.85],[.64,.85],[.92,0]],
    [[0,1],[.18,1.04],[.22,.8],[.43,.78],[.44,0]],
    [[0,1],[.1,1.1],[.45,.53],[.84,.23],[1.33,0]],
    [[0,.79],[.08,.85],[.39,1.03],[.64,.96],[.87,.55],[1.25,0]],
    [[0,1],[.1,1],[.29,.67],[.35,.7],[1.35,0]]
   ][i];
   const n=[0,14,4,4,10,8,7,12,5][i];
   lathe(x,y,z,[[0,0],...bands.map(([h,w],j)=>[h*r,r*w,j<2||j===5&&i===3?metal:i===4&&j===3?glass:c,i===2?1.25:1])],n);
   const top=y+bands.at(-1)[0]*r;
   if(i===5)for(let j=0;j<8;j++)block(x+.83*r*Math.cos(TAU*j/8),y+.26*r,z+.83*r*Math.sin(TAU*j/8),r*.27,r*.32,r*.27,metal);
   if(i===6||i===8)for(const s of side)orb(x+s*r*.64,y+r*.44,z,r*.19,r*.48,i===6?c:glass,5);
   orb(x,top,z,r*.1,r*.21,gold)
  };
  function tower(x,z,r,h){
   const n=i===2||i===3?4:8;
   drum(x,.22+h/2,z,r,h,i===5?stone:ivory,n);
   for(const a of [.09,.86,.99])drum(x,.22+h*a,z,r*1.06,.085,metal,n);
   for(let j=0;j<n;j++){
    const a=TAU*j/n;
    drum(x+r*.9*Math.cos(a),.22+h*.56,z+r*.9*Math.sin(a),r*.115,h*.39,deep,6);
    orb(x+r*.96*Math.cos(a),.22+h*.61,z+r*.96*Math.sin(a),r*.09,h*.115,glass)
   }
   roof(x,.22+h,z,r*1.24)
  }
  drum(0,.1,0,1.83,.2,stone,8,1,.91);drum(0,.22,0,1.77,.09,0xefd298,8,1,.91);
  const tall=['town_hall','watchtower','alliance_hall','fleet_command','windmill'].includes(kind);
  const h=(kind==='watchtower'?2.58:tall?1.51:1.08)+.11*t;
  tower(0,-.38,tall?.81:.74,h);
  for(const s of side){
   if(tall||t>=3)tower(s*1.01,-.29,.38,.51+t*.14+(s===1?.22:0));
   else block(s*.91,.51,-.32,.6,.54,1.21,oak);
   block(s*.45,.68,.42,.19,.9,.26,metal);
   if(t>=2)orb(s*.45,1.21,.42,.14,.21,glass);
   if(t>=4)drum(s*1.3,.55,.48,.17,.66,gold,6)
  }
  block(0,.66,.36,.82,.84,.31,wood);block(0,.6,.55,.52,.75,.09,deep);
  block(0,1.11,.49,1.25,.14,.58,t===5?gold:c);
  for(let j=0;j<3;j++)block(0,.27+j*.075,1.06-j*.17,1-j*.08,.105,.22,ivory);
  if(t>=5)orb(0,1.33,.58,.22,.3,glass,5);
  if(kind==='town_hall'||kind==='alliance_hall'||t>=3)pennant(.89,h*.66+.57,-.38,1.06);
  switch(kind){
   case 'academy':for(let j=0;j<3;j++)block(-.94,.36+j*.165,.82,.69,.16,.58,[c,ivory,wood][j]);orb(1,.82,.82,.38,.57,glass);break;
   case 'shipyard':for(const s of side){block(s,.86,.94,.15,1.32,.15,wood);beam([s,.75,.94],[s*.46,1.55,.94],.068,oak)}block(0,1.57,.94,2.43,.17,.19,metal);drum(.54,1.22,1,.049,.7,wood);orb(.54,.91,1,.14,.18,gold);break;
   case 'windmill':rotor=[p.length,[0,1.72,.72]];for(let j=0;j<4;j++){const a=j*TAU/4+.57;beam([0,1.72,.72],[1.42*Math.cos(a),1.72+1.42*Math.sin(a),.72],.15,ivory)}rotor.push(p.length);drum(0,1.72,.73,.25,.4,gold,8,2);break;
   case 'crystal_mine':case 'stone_quarry':for(const s of side)for(let j=0;j<3;j++)orb(s*(.66+j*.26),.42,.89-j*.12,.29,kind==='crystal_mine'?.52+j*.2:.31+j*.09,kind==='crystal_mine'?0xb57aff:stone,5);break;
   case 'sawmill':rotor=[p.length,[-.88,1.08,.94]];drum(-.88,1.08,.94,.56,.09,stone,16,2);for(let a=0;a<TAU-.01;a+=TAU/12)orb(-.88+.56*Math.cos(a),1.08+.56*Math.sin(a),.94,.085,.11,metal,4);rotor.push(p.length);for(let j=0;j<4;j++)drum(-.88,.42+.22*j,.88,.14,1.31,oak,8,0);break;
   case 'farm':for(const s of side)for(let j=0;j<4;j++)drum(s*(.61+j*.2),.52,.85,.135,.6,0xfec833,6);break;
   case 'market':for(let j=0;j<9;j++)block((j-4)*.28,1.04,1,.28,.16,.8,j%2?ivory:c);for(const s of side)block(s,.63,1,.09,.76,.09,wood);break;
   case 'infirmary':block(0,1.43,.64,.67,.19,.12,0xe13743);block(0,1.43,.64,.19,.67,.12,0xe13743);break;
   case 'warehouse':for(const s of side)for(let j=0;j<2;j++){block(s,.51+j*.44,.88,.47,.45,.48,wood);block(s,.51+j*.44,.88,.1,.47,.5,metal)}break;
   case 'captain_tavern':for(const s of side){drum(s,.62,.91,.31,.7,oak);for(const y of [.4,.83])drum(s,y,.91,.32,.08,deep)}break;
   case 'fleet_command':for(const s of side)drum(s,.77,.98,.25,1,deep,10,2);break;
   case 'repair_workshop':for(const s of side){drum(s,1.03,.67,.21,1.62,deep);drum(s,1.81,.67,.28,.15,metal)}break;
   case 'post_office':block(-1,.69,.93,.12,.94,.12,wood);block(-1,1.1,.93,.63,.41,.42,c);block(-1,1.15,1.15,.44,.07,.05,deep);break;
   case 'aether_generator':for(const s of side){orb(s,1,.85,.33,.78,glass);drum(s,1,.85,.42,.12,gold)}break;
   case 'alliance_hall':pennant(-1,.27,.92,1.56);break;
   case 'town_hall':for(const s of side)tower(s*.98,.81,.29,.55+t*.11);break;
  }
 }
 const scale=low.map((v,j)=>(box[j+3]-box[j])/(high[j]-v));
 for(let k=0;k<p.length;k++)p[k]=box[k%3]+(p[k]-low[k%3])*scale[k%3];
 if(rotor)rotor[1]=rotor[1].map((v,j)=>box[j]+(v-low[j])*scale[j]);
 return {p,rgb,rotor}
}
function mesh(id,box){
 const {p,rgb,rotor}=build(id,box),pos=[],norm=[],color=[],spin=[[],[],[]];
 for(let k=0;k<p.length;k+=9){
  const [x,y,z,a,b,c,u,v,w]=p.slice(k,k+9);
  const A=(b-y)*(w-z)-(c-z)*(v-y),B=(c-z)*(u-x)-(a-x)*(w-z),C=(a-x)*(v-y)-(b-y)*(u-x),d=Math.hypot(A,B,C);
  if(d<1e-7)continue;
  const moving=rotor&&k>=rotor[0]&&k<rotor[2];
  const [P,N,COL]=moving?spin:[pos,norm,color];
  P.push(...p.slice(k,k+9).map((v,j)=>moving?v-rotor[1][j%3]:v));
  for(let j=0;j<3;j++){N.push(A/d,B/d,C/d);for(let l=0;l<3;l++)COL.push((rgb[k+l]/255)**2.2)}
 }
 return {pos,norm,color,spin,pivot:rotor?.[1]}
}
function binary(id,box){
 const {pos,norm,color,spin,pivot}=mesh(id,box),arrays=[];
 const doc={asset:{version:'2.0',generator:'Sky Caravan'},scene:0,scenes:[{nodes:[]}],nodes:[],meshes:[],
 materials:[{doubleSided:true,pbrMetallicRoughness:{metallicFactor:.12,roughnessFactor:.67}}],
 buffers:[{byteLength:0}],bufferViews:[],accessors:[]};
 function add(data,type='VEC3',bounds=false){
  const a=new Float32Array(data),n=arrays.length,len=doc.buffers[0].byteLength,k={VEC3:3,VEC4:4,SCALAR:1}[type];
  arrays.push(a);doc.bufferViews.push({buffer:0,byteOffset:len,byteLength:a.byteLength});doc.buffers[0].byteLength+=a.byteLength;
  const attr={bufferView:n,componentType:5126,type,count:a.length/k};
  if(bounds){
   attr.min=Array(k).fill(Infinity);attr.max=Array(k).fill(-Infinity);
   for(let j=0;j<a.length;j++){attr.min[j%k]=Math.min(attr.min[j%k],a[j]);attr.max[j%k]=Math.max(attr.max[j%k],a[j])}
  }
  doc.accessors.push(attr);return n
 }
 function part(name,[p,n,c],translation){
  const index=doc.nodes.length;
  doc.scenes[0].nodes.push(index);doc.nodes.push({name,mesh:index,translation});
  doc.meshes.push({primitives:[{attributes:{POSITION:add(p,'VEC3',true),NORMAL:add(n),COLOR_0:add(c)},material:0}]})
 }
 part(id.replaceAll('/','_'),[pos,norm,color]);
 if(pivot){
  part('Rotor',spin,pivot);
  const speed=id.includes('/ship/')?.48:3;
  const input=add([0,.25,.5,.75,1].map(t=>t*speed),'SCALAR',true);
  const output=add([0,.25,.5,.75,1].flatMap(t=>[0,0,Math.sin(t*Math.PI),Math.cos(t*Math.PI)]),'VEC4');
  doc.animations=[{name:id.includes('/ship/')?'Cruise_spin':id.includes('windmill')?'Spin_Sails':'Spin_Blade',samplers:[{input,output}],channels:[{sampler:0,target:{node:1,path:'rotation'}}]}]
 }
 const len=doc.buffers[0].byteLength;
 const str=JSON.stringify(doc),bytes=new TextEncoder().encode(str+' '.repeat((4-str.length%4)%4)),n=bytes.length;
 const buf=new ArrayBuffer(28+n+len);
 new Uint32Array(buf,0,5).set([0x46546c67,2,buf.byteLength,n,0x4e4f534a]);new Uint8Array(buf,20,n).set(bytes);
 new Uint32Array(buf,20+n,2).set([len,0x004e4942]);
 arrays.forEach((a,j)=>new Float32Array(buf,28+n+doc.bufferViews[j].byteOffset,a.length).set(a));
 return buf
}
// Orthographic depth-buffered thumbnails from the same model as the port.
const thumbs=new Map();
function icon(i,kind,t=1,angle){
 if(!colors[i])return null;
 if(kind==='hall')kind='town_hall';
 const ship=kind==='ship',id=['nation',i,kind,Math.min(5,Math.max(1,t))].join('/'),key=id+'@'+angle;
 if(thumbs.has(key))return thumbs.get(key);
 const {pos:p,norm,color,spin,pivot}=mesh(id,ship?[-1.24,-1.45,-2.85,1.24,2.8,2.85]:[-1.7,0,-1.53,1.7,kind==='watchtower'?4:2.94,1.53]);
 if(pivot){p.push(...spin[0].map((v,j)=>v+pivot[j%3]));norm.push(...spin[1]);color.push(...spin[2])}
 const size=240,el=document.createElement('canvas');el.width=size;el.height=size;
 const ctx=el.getContext('2d'),image=ctx.createImageData(size,size),data=image.data,depth=new Float32Array(size*size).fill(-Infinity);
 const a=angle??(ship?1.09:-.53),s=Math.sin(a),c=Math.cos(a),verts=[],scale=ship?36:49;
 let lo=Infinity,hi=-Infinity;
 for(let j=0;j<p.length;j+=3){
  const x=p[j]*c+p[j+2]*s,z=p[j+2]*c-p[j]*s,y=p[j+1],v=(z*.41-y*.912)*scale;
  lo=Math.min(lo,v);hi=Math.max(hi,v);verts.push(120+x*scale,v,z*.912+y*.41)
 }
 for(let j=0;j<p.length;j+=9){
  const [x,y,z,X,Y,Z,U,V,W]=verts.slice(j,j+9),off=120-(hi+lo)/2;
  const det=(X-x)*(V-y)-(Y-y)*(U-x);if(Math.abs(det)<.001)continue;
  const nx=norm[j]*c+norm[j+2]*s,nz=norm[j+2]*c-norm[j]*s;
  const light=.56+.58*Math.max(0,-nx*.55+norm[j+1]*.78+nz*.32)+.12*norm[j+1];
  const [r,g,b]=color.slice(j,j+3).map(v=>255*v**(1/2.2)*light);
  for(let h=Math.max(0,Math.ceil(Math.min(y,Y,V)+off));h<=Math.min(239,Math.max(y,Y,V)+off);h++){
   for(let l=Math.max(0,Math.ceil(Math.min(x,X,U)));l<=Math.min(239,Math.max(x,X,U));l++){
    const u=((l-x)*(V-y)-(h-off-y)*(U-x))/det,v=((h-off-y)*(X-x)-(l-x)*(Y-y))/det;
    if(u<0||v<0||u+v>1)continue;
    const d=z+(Z-z)*u+(W-z)*v,q=h*size+l;
    if(depth[q]>d)continue;
    depth[q]=d;data[4*q]=r;data[4*q+1]=g;data[4*q+2]=b;data[4*q+3]=255
   }
  }
 }
 ctx.putImageData(image,0,0);
 if(thumbs.size>=80)thumbs.delete(thumbs.keys().next().value);
 thumbs.set(key,el);return el
}
function model(meta,i,base){
 if(!colors[i]||!meta?.[base])return base;
 const match=/^(?:buildings|ships)\/(\w+)_t([1-5])(?:_gold)?$/.exec(base);
 if(!match)return base;
 const id=['nation',i,match[1]==='frigate'?'ship':match[1],match[2]].join('/');
 meta[id]=meta[base];return id
}
return {model,icon,binary}
})();
