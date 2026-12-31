// City districts. Local front is +Z, origin on the street. No textures or external models.
const districts36 = [
 // limewash, stone, roof, accent, banner, secondary banner
 [0xfff3d8,0xbcac96,0x3862a1,0x92b4ac,0x154396,0xdd4145],
 [0xffedcc,0xce9662,0xc85c34,0xfbbc59,0x177e68,0xffce34],
 [0xf8dfbd,0xb09881,0x33549d,0x739ecd,0x344adb,0xde3e49],
 [0xffe2b4,0xc59b72,0x285ca5,0x6496ff,0x1d4ad9,0xffd237],
 [0xf3dbb1,0xc28a65,0xa53824,0xf78348,0xba263a,0xf9c14a],
 [0xf9c473,0xbd7742,0x177f94,0x59c1b7,0x173f9a,0xe84330],
 [0xf5b480,0xbb6451,0xc44136,0xffbf64,0xd74a36,0xff9824],
 [0xfde4b1,0xbf472e,0xbc2830,0x38afa6,0xe53527,0xffce47],
 [0xffe2ac,0xd3a06f,0x178785,0x69b69f,0x177d85,0xeb4731]
];
const aliases36={stables:'shipyard',stable:'shipyard',barracks:'command',archery:'generator',range:'generator',smithy:'workshop',forge:'workshop',granary:'grain',mill:'windmill'};
export function quarter(T,land,kind,level=1){
  const n=Number(land)|0, [wall,stone,roof,trim,flag,flagB]=districts36[n]||districts36[4];
  const root=new T.Group(), cache=new Map();
  root.name='district36:'+kind;
  kind=aliases36[kind]||kind;
  let holder=root;
  const timber=0x7d5637, wood=0xb48248, plank=0xd1a260, gold=0xe5b54a, bright=0xf4d888, ivory=0xf3e4c7, shade=0x452a23, iron=0x475267, light=0xffb934, coal=0x392c30, red=0xce3829, slate=0x83838a;
  const rich=level>=3, crest=rich?gold:plank;
  const Q=Math.PI/2;
  function mesh(g,c,x,y,z){
    if(!cache.has(c)){
      const m=new T.MeshLambertMaterial({color:c,flatShading:true});
      if(c===light){m.name='lit';m.emissive.setHex(0x5b2100)}
      cache.set(c,m);
    }
    const v=new T.Mesh(g,cache.get(c));v.userData.craft=c===roof||c===trim?"roof":c===wall||c===stone||c===ivory?"stone":[timber,wood,plank].includes(c)?"wood":"";v.position.set(x,y,z);holder.add(v);return v
  }
  const box=(x,y,z,w,h,d,c)=>mesh(new T.BoxGeometry(w,h,d),c,x,y,z);
  const round=(x,y,z,r,h,c,t=r,s=8)=>mesh(new T.CylinderGeometry(t,r,h,s),c,x,y,z);
  const disc=(x,y,z,r,d,c,s=10)=>{const v=round(x,y,z,r,d,c,r,s);v.rotation.x=Q;return v};
  function beam(x,y,z,u,v,w,r,c,d=r){
    const delta=new T.Vector3(u-x,v-y,w-z);
    const b=box((u+x)/2,(v+y)/2,(w+z)/2,r,delta.length(),d,c);
    b.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());return b
  }
  function roofLines(x,y,z,w,d,rw,rd,h,c){
    const ink=new T.Color(c).multiplyScalar(.79).getHex();
    const glow=new T.Color(c).lerp(new T.Color(trim),.22).getHex();
    for(const t of [.22,.42,.62,.82])
      box(x,y+t*h+.006,z+(d+(rd-d)*t)*.5,w+(rw-w)*t-.04,.024,.039,ink);
    if(w>2)for(const i of [-2,-1,0,1,2]){
      const u=i*rw/5.4;
      beam(x+u*1.12,y,z+d*.5,x+u,y+h,z+rd*.5,.019,glow)
    }
  }
  // Four-sided frustum with optional swept eaves. Faces remain separate for crisp highlights.
  function slope(x,y,z,w,d,a,b,h,c,up=0){
    const pts=[[-w,0,d],[w,0,d],[w,0,-d],[-w,0,-d],[-a,h,b],[a,h,b],[a,h,-b],[-a,h,-b]];
    const xyz=[],idx=[],uv=[];
    const face=(A,B,C,D)=>{
      const i=xyz.length/3;
      for(const [u,v,l] of [A,B,C,D])xyz.push(u*.5,v,l*.5);
      idx.push(i,i+1,i+2,i,i+2,i+3);uv.push(0,0,1,0,1,1,0,1)
    };
    for(let i=0;i<4;i++){
      const j=(i+1)%4;
      if(!up)face(pts[i],pts[j],pts[j+4],pts[i+4]);
      else{
        const lo=pts[i].map((t,k)=>(t+pts[j][k])/2);lo[1]=-up;
        const hi=pts[i+4].map((t,k)=>(t+pts[j+4][k])/2);
        face(pts[i],lo,hi,pts[i+4]);face(lo,pts[j],pts[j+4],hi);
      }
    }
    face(pts[4],pts[5],pts[6],pts[7]);face(pts[3],pts[2],pts[1],pts[0]);
    const g=new T.BufferGeometry();g.setIndex(idx);
    g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();
    return mesh(g,c,x,y,z)
  }
  function cap(x,y,z,w,d,h,c=roof){
    const hip=[.65,.82,.72,.81,.86,.89,.66,.58,.63][n]||.7;
    const wide=w+.3, deep=d+.3;
    const rw=w*hip,rd=n===5?d*.87:n===2?d*.29:.09;
    box(x,y-.036,z,w+.2,.12,d+.2,n===7?red:timber);
    box(x,y+.034,z,wide,.066,deep,crest);
    if(n===5){
      slope(x,y+.067,z,wide,deep,rw,rd,h*.38,stone);
      box(x,y+.07+h*.38,z,rw+.14,.1,rd+.14,c);
      box(x,y+.14+h*.38,z,rw+.17,.052,rd+.17,bright);
      box(x,y+.162+h*.38,z,rw-.1,.046,rd-.1,c);
      for(let i=-2;i<=2;i++)box(x+i*rw*.173,y+.193+h*.38,z,.045,.042,rd-.132,gold);
      return y+.17+h*.38
    }
    if(n===7){
      slope(x,y+.24,z,wide+.24,deep+.24,w*.76,d*.64,h*.23,c,.18);
      slope(x,y+.24+h*.23,z,w*.76,d*.64,rw,.1,h*.69,c);
      roofLines(x,y+.24+h*.23,z,w*.76,d*.64,rw,.1,h*.69,c);
      for(const sign of [-1,1])for(const back of [-1,1])
        beam(x+sign*rw/2,y+.26+h*.92,z+back*.05,x+sign*(wide+.26)/2,y+.28,z+back*(deep+.26)/2,.061,gold);
      box(x,y+.25+h*.92,z,rw+.22,.09,.13,gold);
      return y+.29+h*.92
    }
    slope(x,y+.067,z,wide,deep,rw,rd,h,c);
    roofLines(x,y+.067,z,wide,deep,rw,rd,h,c);
    if(n===2)slope(x,y+.067+h,z,rw,rd,rw*.84,.05,h*.27,c);
    const top=y+.067+h*(n===2?1.27:1);
    box(x,top,z,rw+(n===2?0:.1),.09,.112,crest);
    for(const sign of [-1,1]){
      beam(x+sign*wide/2,y+.073,z+deep/2,x+sign*rw/2,y+.07+h,z+rd/2,.058,crest);
      if(rich)box(x+sign*rw/2,top+.08,z,.075,.17,.075,gold)
    }
    return top+.045
  }
  function banner(x,y,z,h=.91){
    box(x,y+h*.49,z,.042,h,.042,timber);
    const l=.58*h;
    for(const s of [0,1]){
      box(x+l*.5,y+h*(.86-.16*s),z,l,.163*h,.046,s?flagB:flag);
      box(x+l*1.21,y+h*(.82-.16*s),z+.025,l*.45,.164*h,.04,s?flagB:flag).rotation.z=-.08;
    }
    round(x,y+h,z,.063,.14,gold,.006,6)
  }
  function window36(x,y,z,large=false){
    const a=large?.17:.13;
    box(x,y,z,a*2+.095,a*3.38,.07,shade);
    disc(x,y+a*1.65,z,a+.045,.07,shade,8);
    box(x,y,z+.039,2*a,a*3.02,.03,light);
    disc(x,y+a*1.5,z+.04,a,.032,light,8);
    box(x,y-a*1.64,z+.03,a*2+.16,.085,.14,stone);
    box(x,y+.03,z+.064,.037,3.5*a,.025,timber)
  }
  function doorway(x,z,w,h,y=.115,c=timber){
    const r=w/2,mid=y+h-r;
    box(x,(y+mid)/2,z,w+.14,mid-y,.13,stone);
    disc(x,mid,z,r+.068,.13,stone);
    box(x,(y+mid)/2,z+.067,w,mid-y,.054,shade);
    disc(x,mid,z+.067,r,.054,shade);
    if(c){
      box(x,y+(mid-y)/2,z+.104,w*.87,mid-y,.03,c);
      disc(x,mid,z+.105,r*.87,.035,c);
      box(x,y+h*.43,z+.13,.038,h*.86,.035,shade);
      for(const t of [.2,.61])box(x,y+h*t,z+.14,w*.87,.065,.035,iron)
    }
    box(x,y*.5,z+.18,w+.29,y,.38,stone)
  }
  function hall(x,z,w,d,h,c=roof,rise=.71,style='door'){
    const front=z+d/2;
    box(x,.11,z,w+.17,.22,d+.17,stone);
    box(x,h*.5+.08,z,w,h-.12,d,wall);
    for(const sign of [-1,1]){
      box(x+sign*(w/2-.055),h/2+.08,front,.134,h-.13,.12,n===0?ivory:n===7?red:stone);
      if(w>1.94)window36(x+sign*w*.32,h*.5,front+.025,w>3.05);
      if(d>1.1){
        box(x+w/2+.021,h*.51,z+sign*d*.21,.06,.61,.33,shade);
        box(x+w/2+.058,h*.51,z+sign*d*.21,.02,.49,.215,light)
      }
    }
    if(style==='door')doorway(x,front,Math.min(.74,w*.42),Math.min(h-.12,1.2));
    else if(style==='window')window36(x,h*.48,front+.03,true);
    box(x,h-.095,z,w+.12,.1,d+.12,stone);
    return cap(x,h,z,w,d,rise,c)
  }
  function finial(x,y,z,r){
    // Regional silhouettes on cupolas and watch posts.
    const cone=(u,h,b,t,c,s=10)=>round(x,y+(u+h/2)*r,z,b*r,h*r,c,t*r,s);
    let high;
    if(n===3||n===6){
      cone(0,.25,1,1.12,gold);cone(.25,.42,1.12,.94,gold);
      cone(.67,.52,.94,.16,gold);high=1.19
    }else if(n===5||n===7){
      high=n===5?.42:1.08;
      slope(x,y+.14*r,z,r*2.25,r*2.25,r*.46,r*.46,(high-.14)*r,roof,n===7?.15:0);
      if(n===7)slope(x,y+.66*r,z,r*1.65,r*1.65,r*.37,r*.37,.65*r,roof,.12);
      high=n===7?1.32:high
    }else if(n===2||n===8){
      high=n===2?1.75:1.38;
      cone(0,.21,1.15,.89,roof);cone(.21,high-.21,.89,.08,roof)
    }else{
      cone(0,.38,1.05,.94,roof);cone(.38,.35,.94,.66,roof);cone(.73,.23,.66,.22,roof);high=.96
    }
    if(r>.72&&n!==5&&n!==7&&n!==2&&n!==8){
      const ring=n===3||n===6?[[0,1],[.25,1.12],[.67,.94],[1.19,.16]]:[[0,1.05],[.38,.94],[.73,.66],[.96,.22]];
      for(let i=-3;i<=3;i++){
        const a=i*.62832,dx=r*Math.sin(a),dz=r*Math.cos(a);
        for(let j=1;j<ring.length;j++){
          const [v,u]=ring[j-1],[t,s]=ring[j];
          beam(x+u*dx,y+v*r,z+u*dz,x+s*dx,y+t*r,z+s*dz,.033,bright)
        }
      }
    }
    cone(high,.11,.28,.2,gold,6);
    cone(high+.1,.45,.105,.01,gold,6);
    return y+(high+.55)*r
  }
  function turret(x,z,y,r,h,top=true){
    const s=n===5||n===7?4:10;
    const body=round(x,y+h*.5,z,r,h,wall,r*.96,s);
    if(s===4)body.rotation.y=Q/2;
    round(x,y+.09,z,r*1.07,.18,stone,r*1.07,s);
    round(x,y+h-.075,z,r*.98,.15,stone,r*1.12,s);
    round(x,y+h,z,r*1.14,.07,gold,r*1.14,s);
    for(const u of [-.89,0,.89]){
      for(const k of [0,1]){
        const a=(.96+.05*k)*r;
        box(x+Math.sin(u)*a,y+h*.65,z+Math.cos(u)*a,r*(k?.26:.41),Math.min(.49,h*.48)*(k?.78:1),r*.11,k?light:shade).rotation.y=u
      }
    }
    if(top)return finial(x,y+h,z,r*1.12);
    return y+h
  }
  function fence(x,z,len,span=3,alongZ=false){
    const pole=(off,y,w,h,d,c)=>box(x+(alongZ?0:off),y,z+(alongZ?off:0),alongZ?d:w,h,alongZ?w:d,c);
    for(let i=0;i<=span;i++)pole(i*len/span-len/2,.29,.115,.58,.12,timber);
    for(const y of [.19,.44])pole(0,y,len+.04,.074,.096,wood)
  }
  function crate(x,z,a=.48,y=.009){
    box(x,y+a*.5,z,a,a,a,wood);
    for(const s of [-1,1])box(x+s*a*.4,y+a*.51,z,.055,a*1.04,a*1.04,plank);
    beam(x-a*.37,y+a*.11,z+a*.54,x+a*.37,y+a*.89,z+a*.54,.05,bright)
  }
  function barrel(x,z,r=.255){
    round(x,r*1.24,z,r,r*2.48,wood);
    for(const y of [.29,2.21])round(x,r*y,z,r*1.04,.065,iron);
    round(x,2.48*r,z,r*.8,.025,plank)
  }
  function chimney(x,z,h=2.72){
    box(x,h*.53,z,.48,h*.94,.53,stone);
    for(const y of [h-.1,h*.65])box(x,y,z,.58,.13,.63,timber);
    box(x,h+.01,z,.33,.023,.39,coal)
  }
  function fruit(x,y,z,c,r=.12){
    mesh(new T.IcosahedronGeometry(r*1.125,0),c,x,y,z)
  }
  function bed(x,z,w,c){
    box(x,.155,z,w,.28,.42,timber);
    box(x,.323,z,w+.08,.1,.46,wood);
    box(x,.393,z,w,.171,.38,0x4e8225);
    for(let i=0;i<5;i++)fruit(x+(i-2)*w/5,.44+(i%2)*.05,z,c,.131)
  }
  function awning(x,z,w,c,h=1.59){
    for(const s of [-1,1])box(x+s*(w*.5-.075),h*.5,z+.61,.084,h,.084,timber);
    for(let i=-3;i<=3;i++){
      const a=x+i*w/7,clr=i%2?c:ivory;
      box(a,h+.13,z,w/7+.004,.09,1.47,clr).rotation.x=.25;
      box(a,h-.115,z+.708,w/7,.18,.077,clr)
    }
    box(x,h+.36,z-.703,w+.06,.12,.1,timber)
  }
  function wheel(x,y,z,r){
    const v=mesh(new T.TorusGeometry(r,.078,4,12),timber,x,y,z);
    for(let i=0;i<4;i++)box(x,y,z,r*1.9,.063,.077,plank).rotation.z=Q*i/2;
    disc(x,y,z,.156,.19,iron,8);return v
  }
  function horse(x,z,c){
    const group=new T.Group();group.position.set(x,0,z);group.rotation.y=-.61;root.add(group);holder=group;
    box(0,.665,0,.4,.41,.98,c);
    box(0,.73,-.08,.43,.36,.4,flag);
    box(0,.9,-.06,.45,.1,.42,timber);
    for(const s of [-1,1]){
      for(const l of [-1,1]){
        box(.14*s,.31,l*.34,.104,.62,.115,c).rotation.x=l*.055;
        box(.14*s,.06,l*.33+.03,.127,.12,.158,coal)
      }
      box(.093*s,1.24,.46,.068,.194,.09,c).rotation.x=-.21;
    }
    box(0,.903,.405,.3,.63,.31,c).rotation.x=.31;
    box(0,.98,.244,.235,.53,.092,shade).rotation.x=.38;
    box(0,1.067,.646,.278,.317,.458,c).rotation.x=.43;
    box(0,1.107,.609,.289,.34,.061,plank).rotation.x=.43;
    box(0,.98,.845,.24,.206,.154,shade).rotation.x=.43;
    box(0,.536,-.56,.15,.58,.14,shade).rotation.x=.27;
    holder=root
  }
  function piles(x,z){
    for(let i=0;i<6;i++){
      const a=x+[-.47,0,.47,-.235,.235,0][i],b=.24+(i>4?.8:i>2?.4:0);
      disc(a,b,z,.226,1.73,timber,7);
      disc(a,b,z+.87,.188,.027,plank,7);
      disc(a,b,z+.889,.087,.023,wood,6)
    }
  }
  function crops(x,z,w,d){
    box(x,.05,z,w,.1,d,0x926039);
    for(let i=0;i<8;i++){
      const a=x+(i-3.5)*w/8;
      box(a,.19,z,w*.098,.27,d-.13,0xe09719);
      for(let j=-2;j<=2;j++){
        const h=.18+.036*((i*3+j*j)%5);
        slope(a,.31,z+j*d*.185,w*.115,d*.18,w*.075,d*.146,h,[0xffc036,0xffdd67,0xecab20][(i+j+3)%3]);
      }
    }
  }
  function garrison(x,z){
    for(let i=-1;i<=1;i++){
      const u=x+i*.48;
      round(u,.31,z,.15,.42,flag,.115,6);
      round(u,.56,z,.098,.15,plank);
      round(u,.69,z,.151,.162,iron,.039,6);
      disc(u-.086,.315,z+.14,.145,.054,crest,8);
      box(u+.145,.45,z,.044,.9,.044,timber);
      round(u+.145,.946,z,.07,.17,slate,.002,4);
    }
  }
  function institute(){
    const library=kind==='academy';
    hall(0,-.33,4.39,1.96,1.63,roof,.73,'none');
    const apex=hall(0,.65,1.94,1.88,1.92,roof,.66,'none');
    for(let j=1;j<=3;j++)box(0,.085*j,2.14-j*.171,1.72-j*.16,.16,.36,stone);
    doorway(0,1.6,.74,1.42,.3);
    for(const s of [-1,1]){
      round(s*.83,1.02,1.663,.114,1.75,n===7?red:ivory);
      box(s*.83,.188,1.67,.31,.33,.31,stone);
      box(s*.83,1.78,1.67,.33,.17,.34,crest);
      window36(s*1.97,.91,.69,true);
      bed(s*1.798,1.39,1.12,library?0xa24e9a:0xe25154)
    }
    if(n===0||n===4||n===1||n===8){
      for(const s of [-1,1])for(const dx of [1.24,1.78,2.25])
        round(dx*s,.882,.884,.097,1.513,ivory);
      slope(0,1.97,1.71,2.367,.274,.085,.21,.62,ivory)
    }
    if(n===5){
      for(const s of [-1,1]){
        slope(s*1.684,.05,.11,1.12,1.91,.85,1.63,2.49,stone);
        box(s*1.684,2.53,.11,1.12,.244,1.84,roof);
        box(s*1.684,2.68,.11,1.19,.069,1.9,gold);
        box(s*1.684,1.57,1.064,.29,1.14,.1,flag);
      }
    }
    if(library){
      turret(0,-.425,1.84,.817,.8);
      if(n===8||n===1){
        box(0,2.321,1.759,.887,.378,.226,n===1?ivory:stone);
        disc(0,2.543,1.759,.442,.24,n===1?ivory:stone);
        disc(0,2.543,1.897,.341,.101,gold);
        disc(0,2.543,1.963,.275,.043,n===8?ivory:flag);
        if(n===8){
          box(0,2.64,1.999,.043,.211,.028,iron);
          box(.078,2.543,1.999,.177,.048,.026,iron)
        }else{
          box(0,2.543,1.999,.252,.253,.034,gold).rotation.z=.785;
          for(const s of [-1,1])disc(s*.592,2.176,1.772,.231,.176,ivory)
        }
      }
      // Gilt open book above the entrance.
      box(0,1.77,1.787,1.064,.72,.13,flag);
      for(const s of [-1,1]){
        box(s*.203,1.75,1.878,.411,.468,.115,gold).rotation.z=s*.129;
        box(s*.203,1.796,1.948,.353,.382,.028,ivory).rotation.z=s*.129
      }
      banner(1.59,n===5?2.69:2.115,-.36,1.09)
    }else{
      for(const s of [-1,1]){
        turret(s*1.826,-.54,1.88,.511,.715);
        box(s*1.445,1.166,.956,.489,1.194,.104,flag);
        box(s*1.445,1.733,.976,.623,.097,.128,gold);
        box(s*1.445,1.254,1.049,.237,.237,.057,bright).rotation.z=.784
      }
      disc(0,1.851,1.833,.374,.148,gold,8);disc(0,1.851,1.929,.298,.101,flag,8);
      for(const s of [-1,1])box(0,1.851,1.991,.081,.469,.041,bright).rotation.z=s*.7;
      banner(0,apex-.065,.643,1.224)
    }
  }
  switch(kind){
    case 'academy':case 'alliance':
      institute();break;
    case 'farm':case 'grain':{
      const barn=kind==='grain';
      hall(-.98,-1.084,2.693,1.519,1.17,barn?roof:0xbd7127,.792);
      for(const x of [.969,1.969]){
        const h=x<1?1.599:1.312;
        round(x,h/2,-1.188,.511,h,wood,.514,10);
        for(const f of [.19,.92])round(x,h*f,-1.188,.52,.093,timber);
        round(x,h+.302,-1.188,.628,.655,barn?roof:plank,.054,10)
      }
      banner(-1.844,1.977,-1.084);
      if(barn){
        for(let i=-2;i<=2;i++){
          const x=i*.917;
          box(x,.324,.365,.82,.648,.861,0xe7a02f);
          for(const s of [-1,1])box(x+.23*s,.336,.365,.061,.662,.883,wood)
        }
        for(const s of [-1,1]){
          barrel(s*1.74,1.513,.351);barrel(s*1.124,1.383,.251)
        }
      }else{
        crops(0,1.009,4.794,2.302);fence(0,2.22,4.864,6)
      }
      break
    }
    case 'windmill':{
      const a=-.385,b=-.525;
      round(a,1.204,b,.984,2.408,wall,.635,12);
      round(a,.152,b,1.01,.303,stone,.99,12);
      round(a,2.307,b,.807,.197,timber);
      round(a,2.448,b,.85,.108,crest);
      round(a,2.896,b,.881,.806,roof,.105,12);
      doorway(a,b+.899,.536,.901);
      for(const s of [-1,1]){
        box(a+s*.465,1.391,b+.603,.168,.363,.15,shade);
        box(a+s*.465,1.391,b+.69,.096,.307,.065,light)
      }
      banner(a,3.299,b,.77);
      disc(a,2.062,.467,.259,.666,timber);
      const rotor=new T.Group();rotor.name='sails36';rotor.position.set(a,2.062,.88);root.add(rotor);
      for(let i=0;i<4;i++){
        holder=new T.Group();holder.rotation.z=.69+i*Q;rotor.add(holder);
        box(0,.956,0,.086,1.933,.089,timber);
        box(.221,1.254,0,.397,1.271,.062,ivory);
        box(.411,1.254,.019,.059,1.347,.061,wood);
        for(let j=0;j<5;j++)box(.22,.622+j*.318,.043,.428,.053,.046,wood)
      }
      holder=root;disc(a,2.062,1.031,.192,.23,crest);
      disc(a,2.062,1.168,.09,.075,iron);
      crops(1.681,-.011,1.698,3.153);fence(1.699,1.67,1.82,2);
      barrel(-1.861,1.06);barrel(-1.405,1.423,.197);break
    }
    case 'shipyard':{
      const top=hall(-.777,-1.189,3.067,1.697,1.48,roof,.88,'none');
      hall(1.46,-.584,1.689,2.844,1.263,roof,.794);
      for(const x of [-1.493,-.235])doorway(x,-.258,1.071,1.336,.094,null);
      banner(-1.484,top,-1.184,1.074);
      horse(-1.252,.896,0xd67d3b);horse(.015,.893,0xf2dab2);
      fence(-.692,1.98,3.375);fence(-2.389,.764,2.437,2,true);
      crate(1.592,1.572,.612);barrel(2.218,1.631);
      break
    }
    case 'command':{
      const top=hall(0,-1.196,4.203,1.598,1.379,roof,.798);
      for(const s of [-1,1]){
        hall(1.933*s,.465,.98,2.493,1.226,roof,.591,'none');
        box(s*1.928,.798,1.784,.592,1.082,.079,flag);
        box(s*1.928,1.318,1.793,.734,.092,.09,crest);
        box(s*1.928,.857,1.863,.301,.301,.084,gold).rotation.z=.785;
        banner(s*1.92,1.85,.892,.793)
      }
      garrison(-.34,.51);garrison(.19,1.427);
      banner(0,top,-1.196,1.142);break
    }
    case 'generator':{
      const top=hall(0,-1.235,4.072,1.418,1.265,roof,.681,'none');
      banner(-1.287,top,-1.231,.965);
      for(let i=-1;i<=1;i++){
        const x=i*1.34;
        for(const s of [-1,1])
          beam(x+s*.357,.053,.465,x+s*.088,1.214,.188,.093,timber);
        disc(x,.917,.26,.48,.131,timber,12);
        for(let j=0;j<4;j++)
          disc(x,.917,.341+j*.02,.443-j*.112,.038,j%2?red:ivory,12);
        box(x,.04,1.69,.714,.08,.269,wood)
      }
      fence(2.302,.411,3.34,3,true);fence(-2.302,.411,3.34,3,true);
      break
    }
    case 'workshop':{
      const top=hall(-.786,-.701,2.818,2.22,1.524,roof,.806);
      banner(-1.347,top,-.69,.911);
      chimney(1.469,-.579,3.061);
      box(1.191,.743,-.116,1.523,1.473,1.723,slate);
      slope(1.191,1.431,-.116,1.54,1.725,.706,.818,.798,slate);
      doorway(1.191,.788,1.216,1.469,.09,null);
      disc(1.191,.69,.91,.479,.07,0xee490e);
      for(let i=-1;i<=1;i++){
        const h=i?.711:1.042;
        round(1.19+i*.25,.313+h/2,.977,.246,h,light,.004,6);
        round(1.195+i*.224,.318+h*.29,1.112,.159,h*.55,bright,.015,6)
      }
      box(1.175,.217,1.159,1.586,.261,.624,stone);
      round(-.402,.226,1.446,.325,.451,timber);
      box(-.402,.518,1.446,.414,.233,.351,iron);
      box(-.402,.707,1.446,.819,.17,.381,iron);
      wheel(2.079,.59,.434,.501);barrel(-1.724,1.135);
      break
    }
    case 'market':{
      hall(0,-1.408,3.535,1.172,1.397,roof,.72);
      banner(-.532,2.148,-1.423,1.038);
      for(const s of [-1,1]){
        awning(s*1.324,.034,2.092,s<0?red:flag,1.32);
        bed(s*1.32,.516,1.729,s<0?0x81ab34:0xf47b1d);
        box(s*1.32,.67,.531,1.818,.082,.482,plank);
        for(const i of [-1,0,1])for(const j of [-1,0,1])
          fruit(s*1.32+i*.51+j*.149,.826,.54,[0xd74f21,0xf7c62f,0x8eac32][s*i+1],.108)
      }
      crate(-2.03,1.423,.65);crate(-1.338,1.483);barrel(2.039,1.561,.342);barrel(1.456,1.393,.223);break
    }
    case 'sawmill':case 'warehouse':{
      const yard=kind==='sawmill';
      const top=hall(-.337,-1.068,3.918,1.83,1.321,yard?timber:roof,.84,'none');
      banner(-1.147,top,-1.065,1.014);
      for(const x of [-1.198,.412]){
        doorway(x,-.115,1.24,1.28,.075,yard?null:wood);
        if(!yard)for(const s of [-1,1])beam(x+.51*s,.159,.08,x-.51*s,.766,.08,.056,timber)
      }
      if(yard){
        piles(-1.493,1.198);piles(1.419,1.074);
        wheel(.014,.683,.693,.571);
        for(const s of [-1,1])box(-.337+s*1.922,.727,-.065,.161,1.454,.134,timber);
      }else{
        for(const s of [-1,1]){
          crate(s*1.897,.787,.714);crate(s*1.281,.813,.497);
          crate(s*1.764,.787,.469,.717);barrel(s*1.547,1.558)
        }
      }
      break
    }
    case 'quarry':case 'mine':{
      const pit=kind==='mine';
      for(let i=-2;i<=2;i++){
        const h=2.457-Math.abs(i)*.419;
        round(.835*i,h/2,-.85+Math.abs(i)*.215,.956,h,slate,.534,6).rotation.y=i*.35;
      }
      const face=hall(-.413,-.011,2.111,1.622,1.308,roof,.815,'none');
      doorway(-.413,.809,1.258,1.199,.112,null);
      for(let i=-1;i<=1;i++)box(-.413+.317*i,.541,.928,.069,1.004,.08,timber);
      banner(-.902,face,0,.9);
      if(pit){
        for(const sign of [-1,1])for(let i=-1;i<=1;i++){
          const x=sign*1.838+i*.309,z=.81+Math.abs(i)*.54;
          const r=round(x,.823,z,.299,i===0?1.619:1.291,i===0?0x51d6f0:0x8661d5,.128,5);
          r.rotation.z=-.457*i;round(x+i*.293,i===0?1.707:1.438,z,.145,.21,0xbaf4f7,.002,5)
        }
      }else{
        box(1.658,1.239,.633,.207,2.478,.254,timber);
        box(1.075,2.304,.633,2.505,.187,.17,wood);
        beam(1.658,1.288,.633,.385,2.287,.633,.126,wood);
        box(.121,1.862,.633,.042,.904,.042,timber);
        box(.121,1.37,.813,.71,.43,.573,stone);
        for(const x of [-1.995,-1.335])box(x,.281,1.593,.62,.562,.724,stone);
        box(-1.634,.81,1.593,.65,.49,.751,slate);
      }break
    }
    case 'tower':case 'mast':{
      const fire=kind==='mast';
      turret(0,-.138,0,1.092,2.541,false);
      doorway(0,.923,.761,1.217);
      if(fire){
        round(0,2.731,-.138,.447,.37,iron,.898);
        for(let i=-1;i<=1;i++){
          const h=i?.806:1.321;
          round(i*.34,2.919+h/2,-.138,.332,h,0xff6b13,.016,6);
          round(i*.29,2.89+h*.339,.068,.25,h*.717,light,.004,6)
        }
      }else{
        finial(0,2.554,-.138,.841);
        for(let i=0;i<10;i++){
          const a=i*.62832;
          box(Math.sin(a)*1.128,2.584,-.14+Math.cos(a)*1.128,.303,.374,.287,wall).rotation.y=a
        }
      }
      banner(-1.075,2.485,-.048,1.043);bed(1.254,.924,.822,0xd54f6b);break
    }
    case 'infirmary':case 'post':case 'tavern':case 'house':default:{
      const pub=kind==='tavern',post=kind==='post',herb=kind==='infirmary',home=kind==='house';
      const h=pub?1.986:1.484,w=home?2.327:3.256;
      const top=hall(-.383,-.475,w,2.103,h,home?0xbe7834:roof,home?.819:.965);
      chimney(-1.104,-.726,top+.406);
      if(!home)banner(.451,top,-.476,.924);
      if(post||herb)turret(1.434,-.628,0,.74,1.991);
      if(pub||home)awning(.572,1.194,home?1.103:1.441,pub?flag:timber,h*.759);
      bed(-1.513,1.245,1.136,herb?0xfef8f5:0xdc4876);
      if(pub){
        barrel(1.831,.952,.396);barrel(1.393,1.683,.263);barrel(2.072,1.728,.239);
        for(let i=-1;i<=1;i++)window36(-.395+i*.79,1.499,.611)
      }
      if(herb||post){
        const x=-.383,y=1.671;
        box(x,y,.841,.998,.71,.114,timber);
        box(x,y,.916,.863,.599,.049,herb?0x227352:ivory);
        if(herb){
          for(const s of [-1,1])box(x+s*.119,y,.969,.14,.414,.06,bright).rotation.z=-s*.704;
          bed(1.787,1.246,.99,0xb461bd)
        }else{
          for(const s of [-1,1])beam(x,y-.084,.956,x+s*.436,y+.234,.956,.055,red);
          disc(x,y-.085,.987,.132,.08,red);
          crate(1.289,1.148,.672);crate(1.97,1.243,.52)
        }
      }
      if(home){
        fence(1.47,.097,2.826,3,true);
        if(rich)banner(-.117,top,-.479,.729)
      }
    }
  }
  // The district fits any plot, including the tall regional variants.
  const b=new T.Box3().setFromObject(root);
  const s=Math.min(1,2.79/Math.max(b.max.x,-b.min.x),2.48/Math.max(b.max.z,-b.min.z),4.29/b.max.y);
  // A single moving mesh for all four blades. Keep its pivot independent of the static batch.
  const rotor=root.getObjectByName('sails36');
  if(rotor){
    const pos=[],rgb=[],v=new T.Vector3();
    for(const arm of rotor.children){
      arm.updateMatrix();
      for(const piece of arm.children){
        piece.updateMatrix();
        const geo=piece.geometry, tint=piece.material.color;
        for(let j=0;j<geo.index.count;j++){
          v.fromBufferAttribute(geo.attributes.position,geo.index.getX(j)).applyMatrix4(piece.matrix).applyMatrix4(arm.matrix);
          pos.push(v.x,v.y,v.z);rgb.push(tint.r,tint.g,tint.b)
        }
      }
    }
    const blade=new T.BufferGeometry();
    blade.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    blade.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
    blade.computeVertexNormals();
    rotor.clear();
    const sails=new T.Mesh(blade,new T.MeshLambertMaterial({vertexColors:true}));
    sails.castShadow=true;sails.receiveShadow=true;
    rotor.add(sails)
  }
  // The caller reserves root.scale for plot placement.
  if(s<1)for(const part of root.children){
    part.scale.multiplyScalar(s);part.position.multiplyScalar(s)
  }
  return root
}
