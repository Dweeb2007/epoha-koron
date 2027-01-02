import {Geometry,team,palette as mapPalette,rgb,tint,mix,hash,tree,rock,buildingModel,unitModel,resourceModel} from './visuals.mjs?v=26';
export const palette=mapPalette;
const colors={grass:0x82975c,road:0x777d75,forest:0x59794b,rock:0xaaa899,water:0x408a94,ford:0xa6a78a};
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),sm=x=>x*x*(3-2*x);
function cell(s,x,y){return s.terrain[clamp(y,0,s.size-1)*s.size+clamp(x,0,s.size-1)]}
function sample(s,x,y,read){let i=Math.floor(x-.5),j=Math.floor(y-.5),a=sm(x-.5-i),b=sm(y-.5-j);
 return (read(cell(s,i,j))*(1-a)+read(cell(s,i+1,j))*a)*(1-b)+(read(cell(s,i,j+1))*(1-a)+read(cell(s,i+1,j+1))*a)*b
}
export function terrainHeight(s,x,y){
 const w=sample(s,x,y,t=>t.type==='water'?1:t.type==='ford'?.65:0);
 const h=sample(s,x,y,t=>t.type==='water'||t.type==='ford'?.025:t.h);
 // Shore geometry is continuous across grid borders. The actual movement grid
 // is unchanged: the art simply softens the slopes between logical cells.
 return w>.83?.04:Math.max(.04,h*(1-sm(clamp((w-.22)/.61,0,1))*.95))
}
const shSun=[-.48,.79,-.38],sunRight=[.62,0,-.784],sunUp=[.619,.615,.49];
const VS=`#version 300 es
 precision highp float;
 layout(location=0) in vec3 pos;layout(location=1) in vec3 normal;layout(location=2) in vec3 rgb;layout(location=3) in float material;
 uniform vec4 cam;uniform vec4 view;uniform vec2 rot;
 uniform vec3 sunCenter;uniform vec3 sunRight;uniform vec3 sunUp;uniform vec3 sunDir;uniform float sunHalf;
 out vec3 color;out vec3 world;out vec3 norm;out vec3 shadowPos;flat out float mat;
 void main(){vec2 d=pos.xz-cam.xy;d=vec2(dot(rot,d),dot(vec2(-rot.y,rot.x),d));
 float v=d.y*cam.w-pos.y*view.w;vec2 q=vec2(d.x,v)*cam.z;
 gl_Position=vec4(q*vec2(2./view.x,-2./view.y)+vec2(0.,view.z),-(d.y*view.w+pos.y*cam.w)/180.,1.);
 color=rgb;world=pos;norm=normal;mat=material;
 vec3 p=pos-sunCenter;shadowPos=vec3(dot(p,sunRight)/sunHalf,dot(p,sunUp)/sunHalf,-dot(p,sunDir)/130.)*.5+.5;
 }`;
const FS=`#version 300 es
 precision highp float;
 in vec3 color;in vec3 world;in vec3 norm;in vec3 shadowPos;flat in float mat;
 uniform sampler2D fog;uniform sampler2D mask;uniform sampler2D grass;uniform sampler2D shadowTex;
 uniform vec3 sunDir;uniform float shadowOn;uniform float shadowPx;uniform float size;uniform float clock;uniform float zoom;
 uniform vec3 eye;uniform vec4 ghostTint;
 out vec4 outColor;
 float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
 float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y);}
 float fb(vec2 p){return n(p)*.54+n(p*2.03+13.9)*.27+n(p*4.05+7.3)*.13+n(p*8.1)*.06;}
 float sunlight(vec3 N){
   if(shadowOn<.5||any(lessThan(shadowPos.xy,vec2(.005)))||any(greaterThan(shadowPos.xy,vec2(.995))))return 1.;
   float bias=.00032+(.00036*(1.-max(0.,dot(N,sunDir))));
   float o=0.;vec2 px=vec2(shadowPx*1.1);
   o+=step(shadowPos.z-bias,texture(shadowTex,shadowPos.xy+px*vec2(-1.,-1.)).r);
   o+=step(shadowPos.z-bias,texture(shadowTex,shadowPos.xy+px*vec2( 1.,-1.)).r);
   o+=step(shadowPos.z-bias,texture(shadowTex,shadowPos.xy+px*vec2(-1., 1.)).r);
   o+=step(shadowPos.z-bias,texture(shadowTex,shadowPos.xy+px*vec2( 1., 1.)).r);
   o+=step(shadowPos.z-bias,texture(shadowTex,shadowPos.xy).r);
   return o*.2;
 }
 void main(){
  vec2 p=world.xz,uv=clamp(p/size,0.,1.);
  vec3 N=normalize(norm),V=normalize(eye),c=color;
  float f=texture(fog,uv).r,coarse=fb(p*.49+18.2),medium=n(p*3.35+19.3),fine=n(p*21.+5.),pixel=length(dFdx(p))+length(dFdy(p));
  float detail=1.-smoothstep(.04,.18,pixel);
  float spec=.035,rough=25.,water=0.;
  if(mat<.5){
   vec4 m=texture(mask,uv);
   float micro=fb(p*13.2)*.72+n(p*61.7)*.28;
   vec3 g1=texture(grass,p*.68).rgb,g2=texture(grass,vec2(p.y,-p.x)*.48+15.3).rgb;
   float grains=dot(mix(g1,g2,.45),vec3(.32,.53,.15)),gRel=clamp((grains-.41)*1.2+.8,.50,1.3);
   // Natural patches and photographs of meadow material are blended at two
   // scales; no visible grid or repeating square layer.
   vec3 turf=mix(vec3(.36,.46,.23),vec3(.59,.67,.36),smoothstep(.20,.82,coarse));
   turf=mix(turf,vec3(.56,.56,.32),smoothstep(.63,.91,medium)*.38);
   turf*=.90+.20*medium+.14*(fine-.5)*detail;
   turf*=mix(1.,gRel,.66*detail+.30);
   turf=mix(turf,turf*vec3(.69,.78,.65),m.a*.66);
   float grit=fb(p*8.6+9.7);
   vec3 stone=mix(vec3(.40,.42,.38),vec3(.72,.72,.65),grit);
   stone*=.82+.28*coarse;
   float cliff=max(smoothstep(.32,.76,m.g),smoothstep(.35,.68,1.-N.y)*.50);
   c=mix(turf,stone,cliff);
   float road=smoothstep(.31,.78,m.b+(n(p*5.)-.5)*.11);
   vec3 dirt=mix(vec3(.56,.51,.36),vec3(.68,.64,.48),medium);
   c=mix(c,dirt,smoothstep(.10,.43,m.b)*(1.-road)*.71);
   vec3 asphalt=mix(vec3(.30,.34,.34),vec3(.48,.50,.48),.50+fine*.37);
   asphalt*=.92+.15*n(p*7.);
   c=mix(c,asphalt,road);
   // Shoulder, underwater sand, shore foam, animated small surface waves.
   float shore=smoothstep(.10,.58,m.r+(n(p*5.+24.)-.5)*.1);
   c=mix(c,dirt*(.80+.20*medium),shore*.80);
   water=smoothstep(.53,.87,m.r+(n(p*5.8)-.5)*.07);
   if(water>.003){
    float wave1=sin(p.x*11.4+p.y*7.3+clock*.90+n(p*2.)*2.8);
    float wave2=sin(p.x*5.9-p.y*9.2-clock*.66);
    float pattern=n(p*6.8+vec2(clock*.045,-clock*.024));
    float ripples=(wave1+wave2)*.5;
    vec3 deep=mix(vec3(.065,.27,.32),vec3(.16,.43,.47),smoothstep(.15,.8,coarse));
    vec3 shallow=vec3(.39,.60,.51);
    vec3 liquid=mix(shallow,deep,smoothstep(.56,.91,m.r));
    liquid+=vec3(.10,.16,.17)*(ripples*.14+.11*(pattern-.5));
    float glint=pow(max(0.,wave1*.5+.5),16.)*pow(max(0.,wave2*.5+.5),10.);
    liquid+=vec3(.48,.52,.41)*glint*detail*.39;
    float foam=exp(-pow((m.r-.64)*23.,2.))*smoothstep(.59,.82,n(p*8.+clock*.08))*.58;
    liquid=mix(liquid,vec3(.82,.87,.76),foam);
    c=mix(c,liquid,water);
    N=normalize(mix(N,normalize(vec3(.052*wave1,1.,.052*wave2)),water));
    spec=mix(spec,.55,water);rough=mix(rough,95.,water);
   }
   c*=.95+.1*micro*detail;
  }else if(mat>1.5&&mat<2.5){
   c*=.82+.25*medium+.20*fine*detail;
   c=mix(c,c*vec3(1.10,1.10,.79),max(0.,N.y)*.23);
   spec=.035;rough=14.;
  }else if(mat>2.5&&mat<3.5){
   c=mix(c,vec3(.53,.67,.70),pow(1.-max(0.,dot(N,V)),2.)*.25);
   c*=.8+.18*max(0.,N.y)+.13*n(p*40.);spec=.36;rough=65.;
  }else if(mat>3.5&&mat<4.5){
   c*=.90+.18*medium+.10*fine*detail;spec=.27;rough=45.;
  }else if(mat>4.5&&mat<5.5){spec=.30;rough=30.;}
  else if(mat>6.5&&mat<7.5){
   float grain=n(p*50.+7.);
   c*=.90+.12*medium+.12*grain*detail;spec=.07;
  }else if(mat>7.5){
   c*=.84+.25*fb(p*11.+world.y*3.)+.08*fine*detail;spec=.045;
  }else c*=.93+.12*medium+.06*detail*fine;
  float lit=sunlight(N),direct=max(0.,dot(N,sunDir)),hemi=max(0.,N.y)*.13+.08;
  vec3 ambient=vec3(.52,.60,.66)+hemi;
  vec3 sun=vec3(1.0,.91,.74)*(.54*direct*lit);
  vec3 H=normalize(V+sunDir);float shine=pow(max(0.,dot(N,H)),rough)*spec*lit;
  vec3 rgb=c*(ambient+sun)+shine*vec3(1.,.91,.76);
  if(water>.05)rgb=mix(rgb,c*(.90+.12*lit)+shine*vec3(.98,.97,.87),water*.56);
  if(mat>4.5&&mat<5.5)rgb=mix(rgb,c, .63);
  rgb=clamp(rgb,0.,1.);
  // Unknown land is opaque and unexplored. Explored land has a soft blue-grey
  // veil; unit visibility remains controlled by the simulation, not this shader.
  float reveal=smoothstep(.02,.97,f);
  float examined=smoothstep(.015,.43,f);
  vec3 dusk=mix(vec3(.025,.045,.057),mix(vec3(dot(rgb,vec3(.28,.57,.15)))*vec3(.42,.54,.58),rgb*.44,.27),examined);
  rgb=mix(dusk,rgb,reveal);
  if(ghostTint.a>0.){rgb=mix(rgb,ghostTint.rgb,.64);outColor=vec4(rgb,ghostTint.a);}else outColor=vec4(rgb,1.);
 }`;
const SHVS=`#version 300 es
 layout(location=0) in vec3 pos;
 uniform vec3 sunCenter;uniform vec3 sunRight;uniform vec3 sunUp;uniform vec3 sunDir;uniform float sunHalf;
 void main(){vec3 p=pos-sunCenter;gl_Position=vec4(dot(p,sunRight)/sunHalf,dot(p,sunUp)/sunHalf,-dot(p,sunDir)/130.,1.);}
 `;
const SHFS=`#version 300 es
 precision mediump float;void main(){}`;
function buildProgram(gl,vs,fs,uniforms){
 const compile=(type,source)=>{let s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s};
 const p=gl.createProgram(),v=compile(gl.VERTEX_SHADER,vs),f=compile(gl.FRAGMENT_SHADER,fs);
 gl.attachShader(p,v);gl.attachShader(p,f);gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));gl.deleteShader(v);gl.deleteShader(f);
 const u={};for(const k of uniforms)u[k]=gl.getUniformLocation(p,k);return {p,u}
}
function normal(x1,x2,z1,z2,step){const a=[(x1-x2)/(step*2),1,(z1-z2)/(step*2)],l=Math.hypot(...a);return a.map(n=>n/l)}
function seedOf(x,y,k=1){return (Math.imul(x+1017,7919)^Math.imul(y+887,11317)^k)>>>0}

export class RegionRenderer{
 constructor(canvas,overlay){
  this.canvas=canvas;this.overlay=overlay;this.ctx=overlay.getContext('2d');const gl=this.gl=canvas.getContext('webgl2',{antialias:true,alpha:false});
  if(!gl)throw Error('Для игры требуется WebGL 2. Включите аппаратное ускорение.');
  this.main=buildProgram(gl,VS,FS,['cam','view','rot','fog','mask','grass','shadowTex','shadowOn','shadowPx','sunCenter','sunDir','sunRight','sunUp','sunHalf','size','clock','zoom','eye','ghostTint']);
  this.shadow=buildProgram(gl,SHVS,SHFS,['sunCenter','sunDir','sunRight','sunUp','sunHalf']);
  this.dynamic=this.buffer();this.ghostBuffer=this.buffer();this.chunks=[];this.fog=gl.createTexture();this.mask=gl.createTexture();this.grass=gl.createTexture();
  this.lastMap='';this.lastFog='';this.camera={x:10,y:10,zoom:50,yaw:-.42,tilt:.68,co:Math.sqrt(1-.68*.68)};this.smooth=new Map();this.picks=[];this.particles=[];this.lastShots=new Set();this.shownPreview=false;
  this.shadowSize=Math.min(2048,gl.getParameter(gl.MAX_TEXTURE_SIZE));this.shadowDepth=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,this.shadowDepth);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,this.shadowSize,this.shadowSize,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  this.shadowFbo=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,this.shadowFbo);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,this.shadowDepth,0);
  gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);this.shadowOk=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE;gl.bindFramebuffer(gl.FRAMEBUFFER,null);
  gl.bindTexture(gl.TEXTURE_2D,this.grass);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([113,127,71,255]));
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.REPEAT);
  const tex=new Image();tex.onload=()=>{gl.bindTexture(gl.TEXTURE_2D,this.grass);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,tex);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);this.textureReady=true;gl.bindTexture(gl.TEXTURE_2D,null)};tex.onerror=()=>{this.textureReady=false};tex.src=new URL('./grass.webp?v=26',import.meta.url).href;
  this.resize()
 }
 buffer(){const gl=this.gl,vao=gl.createVertexArray(),buf=gl.createBuffer();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buf);for(const [i,dim,offset] of [[0,3,0],[1,3,12],[2,3,24],[3,1,36]]){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,dim,gl.FLOAT,false,40,offset)}gl.bindVertexArray(null);return {vao,buf,count:0}}
 upload(b,g,dynamic=false){const gl=this.gl;gl.bindBuffer(gl.ARRAY_BUFFER,b.buf);gl.bufferData(gl.ARRAY_BUFFER,g.v instanceof Float32Array?g.v:new Float32Array(g.v),dynamic?gl.DYNAMIC_DRAW:gl.STATIC_DRAW);b.count=g.v.length/10}
 drawBuffer(b){if(b?.count){this.gl.bindVertexArray(b.vao);this.gl.drawArrays(this.gl.TRIANGLES,0,b.count)}}
 resize(){const d=Math.min(1.65,devicePixelRatio||1);this.W=innerWidth;this.H=innerHeight;this.d=d;for(const c of [this.canvas,this.overlay]){c.width=Math.round(this.W*d);c.height=Math.round(this.H*d)}this.ctx.setTransform(d,0,0,d,0,0);this.oy=this.H*.43}
 project(x,y,h=0){const c=this.camera,cs=Math.cos(c.yaw),sn=Math.sin(c.yaw),dx=x-c.x,dy=y-c.y;return {x:this.W/2+(dx*cs+dy*sn)*c.zoom,y:this.oy+((dy*cs-dx*sn)*c.tilt-h*c.co)*c.zoom}}
 ground(x,y,s){const c=this.camera,cs=Math.cos(c.yaw),sn=Math.sin(c.yaw),dx=(x-this.W/2)/c.zoom;let h=0,p;
  for(let i=0;i<7;i++){const dy=((y-this.oy)/c.zoom+h*c.co)/c.tilt;p={x:c.x+dx*cs-dy*sn,y:c.y+dy*cs+dx*sn};if(p.x<0||p.y<0||p.x>=s.size||p.y>=s.size)break;h=terrainHeight(s,p.x,p.y)}return p
 }
 setFog(s,full=false){const gl=this.gl,n=s.size,stamp=full?'full:'+n:n+':'+(s.seen||[]).join(',')+':'+(s.explored||[]).join(',');if(this.lastFog===stamp)return;this.lastFog=stamp;
  const seen=new Set(s.seen||[]),known=new Set(s.explored||[]),data=new Uint8Array(n*n);for(let i=0;i<data.length;i++)data[i]=full?255:seen.has(i)?255:known.has(i)?105:2;
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,this.fog);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,n,n,0,gl.RED,gl.UNSIGNED_BYTE,data);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
 }
 map(s,full=false){
  const stamp=s.size+':'+s.seed+':'+s.preset+':'+s.terrain.filter(t=>t.type==='forest').length;
  if(stamp!==this.lastMap){
   this.lastMap=stamp;this.lastFog='';const gl=this.gl,n=s.size,mask=new Uint8Array(n*n*4);
   for(let i=0;i<n*n;i++){const t=s.terrain[i];mask[i*4]=t.type==='water'?255:t.type==='ford'?106:0;mask[i*4+1]=t.type==='rock'?255:0;mask[i*4+2]=t.type==='road'?255:0;mask[i*4+3]=t.type==='forest'?255:0}
   gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,this.mask);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,n,n,0,gl.RGBA,gl.UNSIGNED_BYTE,mask);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
   for(const c of this.chunks){gl.deleteBuffer(c.buf);gl.deleteVertexArray(c.vao)}this.chunks=[];
   // The mesh is shared between nearby and distant views and subdivided
   // into render chunks. Logical grid boundaries never become visible seams.
   const div=3,step=1/div,width=n*div+1,heightData=new Float32Array(width*width);
   const H=(i,j)=>heightData[clamp(j,0,width-1)*width+clamp(i,0,width-1)];
   for(let j=0;j<width;j++)for(let i=0;i<width;i++)heightData[j*width+i]=terrainHeight(s,i*step,j*step);
   const P=(i,j)=>[i*step,H(i,j),j*step],N=(i,j)=>normal(H(i-1,j),H(i+1,j),H(i,j-1),H(i,j+1),step);
   const span=7,nodeCells=new Set((s.nodes||[]).map(p=>Math.floor(p.x)+','+Math.floor(p.y)));
   for(let y0=0;y0<n;y0+=span)for(let x0=0;x0<n;x0+=span){
    const g=new Geometry(),x1=Math.min(n,x0+span),y1=Math.min(n,y0+span);
    for(let j=y0*div;j<y1*div;j++)for(let i=x0*div;i<x1*div;i++){
     g.quad(P(i,j),P(i,j+1),P(i+1,j+1),P(i+1,j),0x82975c,0,[N(i,j),N(i,j+1),N(i+1,j+1),N(i+1,j)])
    }
    for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
     const t=cell(s,x,y),seed=seedOf(x,y);
     if(t.type==='forest'){
      // Irregular, visually dense deciduous and coniferous groves.
      const count=2+(hash(x,y,41)>.58?1:0);
      for(let k=0;k<count;k++){const X=x+.20+hash(x,y,k+71)*.60,Z=y+.18+hash(x,y,k+117)*.63;tree(g,X,Z,terrainHeight(s,X,Z),.24+hash(x,y,k+87)*.72,seed+k*91,hash(x,y,k+217)<.46)}
      if(hash(x,y,819)>.5){const X=x+.24,Z=y+.78;g.ellipsoid(X,Z,terrainHeight(s,X,Z)+.19,.24,.15,.23,0x607a45,7,3,2,.28,seed)}
     }else if(t.type==='rock'){
      if(hash(x,y,991)>.27){let X=x+.25+hash(x,y,5)*.5,Z=y+.26+hash(x,y,18)*.5;rock(g,X,Z,terrainHeight(s,X,Z),.21+hash(x,y,9)*.28,seed,0xaaa99d)}
     }else if(t.type==='grass'&&!nodeCells.has(x+','+y)){
      if(hash(x,y,914)>.985){
       const X=x+.47,Z=y+.53;tree(g,X,Z,terrainHeight(s,X,Z),.08+hash(x,y,591)*.29,seed,hash(x,y,177)<.3)
      }else if(hash(x,y,525)>.88){const X=x+.24+hash(x,y,31)*.53,Z=y+.24+hash(x,y,27)*.53,h=terrainHeight(s,X,Z);g.ellipsoid(X,Z,h+.09,.14,.12,.09,0x889b60,6,3,2,.4,seed)}
      else if(hash(x,y,812)>.90){const X=x+.3,Z=y+.67,h=terrainHeight(s,X,Z);rock(g,X,Z,h,.075+hash(x,y,9)*.055,seed,0x929889)}
     }
     if(t.type==='road'){
      // Lane markings follow the original diagonal road topology.
      const direction=Math.abs(x-y)<Math.abs(x+y-n+1)?Math.PI/4:-Math.PI/4,h=terrainHeight(s,x+.5,y+.5);
      if((x+y)%2===0)g.box(x+.5,y+.5,h+.014,.42,.029,.004,0xbab9a3,direction,7)
     }
    }
    const b=this.buffer();this.upload(b,g);this.chunks.push({...b,x:(x0+x1)/2,y:(y0+y1)/2,r:Math.hypot(x1-x0,y1-y0)*.5})
   }
  }
  this.setFog(s,full)
 }
 setSun(uniform,center,half){const gl=this.gl;gl.uniform3fv(uniform.sunCenter,center);gl.uniform3fv(uniform.sunRight,sunRight);gl.uniform3fv(uniform.sunUp,sunUp);gl.uniform3fv(uniform.sunDir,shSun);gl.uniform1f(uniform.sunHalf,half)}
 render(s,now,selection,preview=false,placement,drag){
  const gl=this.gl,c=this.camera,ctx=this.ctx,pick=[],g=new Geometry();
  const radius=Math.hypot(this.W*.5/c.zoom,this.H*.60/(c.zoom*c.tilt))+5;
  const visible=(x,y,extra=90)=>{const p=this.project(x,y);return p.x>-extra&&p.y>-extra&&p.x<this.W+extra&&p.y<this.H+extra};
  const chunks=this.chunks.filter(b=>Math.hypot(c.x-b.x,c.y-b.y)<radius+b.r+5);
  for(const n of s.nodes||[])if(visible(n.x,n.y,120))resourceModel(g,n,terrainHeight(s,n.x,n.y)+.04,c.zoom>28);
  for(const p of s.points||[]){
   const h=terrainHeight(s,p.x,p.y)+.025,col=team[p.owner]||team[0];
   g.disc(p.x,p.y,h,.45,0x8d9584,24,7);g.disc(p.x,p.y,h+.015,.37,0xaeb4a8,24,7);g.disc(p.x,p.y,h+.026,.31,0x596e73,20,4);
   g.box(p.x,p.y,h+.04,.32,.32,.12,0x849599,Math.PI/4,4);g.cylinder(p.x,p.y,h+.16,.025,.025,.82,0xd3d8cd,10,4);
   g.box(p.x+.16,p.y,h+.77,.31,.024,.15,col);
   for(let i=0;i<4;i++){const a=i*Math.PI/2,X=p.x+Math.cos(a)*.36,Y=p.y+Math.sin(a)*.36;g.box(X,Y,h+.02,.065,.065,.11,0x566b6f,0,4);g.box(X,Y,h+.13,.045,.045,.021,0xe1c47d,0,5)}
  }
  for(const b of s.buildings||[])if(visible(b.x,b.y,160)){buildingModel(g,b,terrainHeight(s,b.x,b.y)+.022,now,c.zoom>25);pick.push({...b,renderX:b.x,renderY:b.y})}
  const dt=Math.min(.08,Math.max(.001,now-(this.lastTime||now-.016)));this.lastTime=now;
  for(const u of s.units||[])if(!u.aboard){
   let pos=this.smooth.get(u.id);if(!pos||Math.hypot(pos.x-u.x,pos.y-u.y)>5)pos={x:u.x,y:u.y};
   const dx=u.x-pos.x,dy=u.y-pos.y,moving=Math.hypot(dx,dy)>.008,k=1-Math.exp(-dt*13);pos.x+=dx*k;pos.y+=dy*k;this.smooth.set(u.id,pos);
   if(!visible(pos.x,pos.y))continue;
   const o={...u,...pos,moving};
   const h=(['boat','transport'].includes(u.type)?.048:terrainHeight(s,pos.x,pos.y)+.035);unitModel(g,o,h,now,c.zoom>25);
   pick.push({...u,renderX:pos.x,renderY:pos.y})
  }
  for(const id of this.smooth.keys())if(!s.units.some(u=>u.id===id))this.smooth.delete(id);
  this.upload(this.dynamic,g,true);
  // A camera-relative directional depth pass gives actual cast shadows from
  // vegetation, buildings, moving troops and hills, with filtered penumbrae.
  const half=clamp(radius+3,10,Math.max(20,s.size*.96)),center=[c.x,0,c.y];
  const useShadow=this.shadowOk&&c.zoom>=9;
  gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.depthMask(true);gl.depthFunc(gl.LEQUAL);
  if(useShadow){
   gl.bindFramebuffer(gl.FRAMEBUFFER,this.shadowFbo);gl.viewport(0,0,this.shadowSize,this.shadowSize);gl.clear(gl.DEPTH_BUFFER_BIT);gl.useProgram(this.shadow.p);this.setSun(this.shadow.u,center,half);
   gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1,1.3);for(const b of chunks)this.drawBuffer(b);this.drawBuffer(this.dynamic);gl.disable(gl.POLYGON_OFFSET_FILL)
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,this.canvas.width,this.canvas.height);gl.clearColor(.027,.055,.066,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.useProgram(this.main.p);const uni=this.main.u;this.setSun(uni,center,half);
  for(const [i,t,k] of [[0,this.fog,'fog'],[1,this.mask,'mask'],[2,this.grass,'grass'],[3,this.shadowDepth,'shadowTex']]){gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t);gl.uniform1i(uni[k],i)}
  gl.uniform1f(uni.shadowOn,useShadow?1:0);gl.uniform1f(uni.shadowPx,1/this.shadowSize);
  gl.uniform1f(uni.size,s.size);gl.uniform1f(uni.clock,now);gl.uniform1f(uni.zoom,c.zoom);gl.uniform4f(uni.cam,c.x,c.y,c.zoom,c.tilt);gl.uniform4f(uni.view,this.W,this.H,1-2*this.oy/this.H,c.co);gl.uniform2f(uni.rot,Math.cos(c.yaw),Math.sin(c.yaw));gl.uniform3f(uni.eye,-Math.sin(c.yaw)*c.co,c.tilt,Math.cos(c.yaw)*c.co);
  gl.uniform4f(uni.ghostTint,0,0,0,0);for(const b of chunks)this.drawBuffer(b);this.drawBuffer(this.dynamic);
  if(placement?.kind){const x=placement.x+.5,y=placement.y+.5,ghost=new Geometry();buildingModel(ghost,{x,y,type:placement.kind,pid:placement.pid,progress:1},terrainHeight(s,x,y)+.04,now,c.zoom>25);this.upload(this.ghostBuffer,ghost,true);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.uniform4f(uni.ghostTint,placement.ok?.30:.95,placement.ok?.92:.30,placement.ok?.65:.25,.57);this.drawBuffer(this.ghostBuffer);gl.disable(gl.BLEND);gl.uniform4f(uni.ghostTint,0,0,0,0)}
  gl.bindVertexArray(null);gl.disable(gl.DEPTH_TEST);
  ctx.clearRect(0,0,this.W,this.H);this.picks=[];
  if(preview)return;
  ctx.lineWidth=1.2;
  for(const p of s.points||[]){const q=this.project(p.x,p.y,terrainHeight(s,p.x,p.y)+1);ctx.font='bold 11px Segoe UI';ctx.textAlign='center';ctx.fillStyle=p.owner?palette[p.owner]:'#e6d39b';ctx.strokeStyle='#192b32';ctx.lineWidth=3;ctx.strokeText('◈  '+(p.id.slice(1)*1+1),q.x,q.y-4);ctx.fillText('◈  '+(p.id.slice(1)*1+1),q.x,q.y-4)}
  for(const n of s.nodes||[])if(n.amount>0&&visible(n.x,n.y)&&c.zoom>15){const q=this.project(n.x,n.y,terrainHeight(s,n.x,n.y)+(n.type==='wood'?1.1:.45));ctx.font='bold 11px Segoe UI';ctx.textAlign='center';const sym={wood:'♠',metal:'◆',fuel:'◉',food:'✚'}[n.type];ctx.fillStyle='#132a2dd9';ctx.beginPath();ctx.arc(q.x,q.y,8,0,Math.PI*2);ctx.fill();ctx.fillStyle={wood:'#c2e3a8',metal:'#dae1e1',fuel:'#82cfdf',food:'#f5d37b'}[n.type];ctx.fillText(sym,q.x,q.y+4);this.picks.push({obj:n,x:q.x,y:q.y,r:12,resource:true})}
  for(const u of pick){
   const isB=u.id[0]==='b',sel=selection.has(u.id),h=terrainHeight(s,u.renderX,u.renderY);const p=this.project(u.renderX,u.renderY,h+.04),q=this.project(u.renderX,u.renderY,h+(isB?u.type==='hq'?1.4:1.05:.47));
   const r=Math.max(5,c.zoom*(isB?.54:.25));if(sel){ctx.strokeStyle='#fff0ae';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(p.x,p.y,r,r*c.tilt,0,0,6.283);ctx.stroke();if(u.goal){const dest=this.project(u.goal.x,u.goal.y,terrainHeight(s,u.goal.x,u.goal.y));ctx.strokeStyle='#f6df8990';ctx.setLineDash([4,5]);ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(dest.x,dest.y);ctx.stroke();ctx.setLineDash([])}}
   const max=u.maxHp||(isB?u._max||1:u._max||1),ratio=Math.max(0,Math.min(1,u.hp/max));
   if(sel||u.type==='hq'||u.progress<1||ratio<.97||c.zoom<13){const w=Math.max(12,Math.min(41,r*2));ctx.fillStyle='#122026c9';ctx.fillRect(q.x-w/2,q.y-6,w,4);ctx.fillStyle=palette[u.pid];ctx.fillRect(q.x-w/2,q.y-6,w*(u.progress<1?u.progress:ratio),3)}
   if(isB&&u.type==='hq'){ctx.font='bold 11px Segoe UI';ctx.textAlign='center';ctx.lineWidth=3;ctx.strokeStyle='#102329';ctx.strokeText(s.players.find(p=>p.id===u.pid)?.country||'Штаб',q.x,q.y-11);ctx.fillStyle='#e8f0ec';ctx.fillText(s.players.find(p=>p.id===u.pid)?.country||'Штаб',q.x,q.y-11)}
   this.picks.push({obj:u,x:q.x,y:(p.y+q.y)/2,r:Math.max(9,r),p})
  }
  // Show numbered construction destinations for the selected worker. The
  // order comes from the authoritative snapshot; enemy queues are not sent.
  for(const u of pick){if(!selection.has(u.id)||!Array.isArray(u.buildQueue)||u.order?.type!=='build')continue;const jobs=[u.order.id,...u.buildQueue].map(id=>s.buildings.find(b=>b.id===id&&b.pid===u.pid&&b.progress<1)).filter(Boolean);if(!jobs.length)continue;let prev=this.project(u.renderX,u.renderY,terrainHeight(s,u.renderX,u.renderY)+.04);for(const [i,b] of jobs.entries()){const p=this.project(b.x,b.y,terrainHeight(s,b.x,b.y)+.07);ctx.strokeStyle=i===0?'#f0d48ebf':'#a4d9d295';ctx.lineWidth=1.5;ctx.setLineDash([5,5]);ctx.beginPath();ctx.moveTo(prev.x,prev.y);ctx.lineTo(p.x,p.y);ctx.stroke();ctx.setLineDash([]);prev=p;const q=this.project(b.x,b.y,terrainHeight(s,b.x,b.y)+1.18);ctx.fillStyle=i===0?'#e9c879':'#21515add';ctx.strokeStyle=i===0?'#553f19':'#a7e3dd';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(q.x,q.y-8,9,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.fillStyle=i===0?'#14252c':'#e3f6f4';ctx.font='bold 11px Segoe UI';ctx.textAlign='center';ctx.fillText(String(i+1),q.x,q.y-4)}}
  // Presentation-only effects, using only shots the player's fog-of-war snapshot exposes.
  const seenShots=new Set();for(const shot of s.shots||[]){const key=[shot.at,shot.x,shot.y,shot.tx,shot.ty,shot.pid].join(':');seenShots.add(key);if(!this.lastShots.has(key)){const heavy=shot.type==='tank'||shot.type==='boat';this.particles.push({...shot,born:now,heavy,life:heavy?1.3:.78})}}
  this.lastShots=seenShots;this.particles=this.particles.filter(v=>now-v.born<v.life).slice(-85);
  const glow=(p,r,col,opacity)=>{if(r<.1)return;const a=ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,r);a.addColorStop(0,col);a.addColorStop(1,'transparent');ctx.globalAlpha=opacity;ctx.fillStyle=a;ctx.fillRect(p.x-r,p.y-r,r*2,r*2);ctx.globalAlpha=1};
  for(const shot of this.particles){const t=now-shot.born,p=this.project(shot.x,shot.y,terrainHeight(s,shot.x,shot.y)+.34),q=this.project(shot.tx,shot.ty,terrainHeight(s,shot.tx,shot.ty)+.24),v=Math.max(.55,Math.min(2,c.zoom/44));
   if(t<.25){const f=Math.min(1,t/.16),a=Math.max(0,f-(shot.heavy?.27:.15));ctx.strokeStyle=shot.heavy?'#ffe3a3':'#fff6c8';ctx.globalAlpha=Math.max(0,1-t/.25);ctx.lineWidth=shot.heavy?2.2*v:1.15;ctx.beginPath();ctx.moveTo(p.x+(q.x-p.x)*a,p.y+(q.y-p.y)*a);ctx.lineTo(p.x+(q.x-p.x)*f,p.y+(q.y-p.y)*f);ctx.stroke();ctx.globalAlpha=1;glow(p,(shot.heavy?16:8)*v,'#fff5bf',Math.max(0,1-t/.14))}
   if(t>.13){let a=(t-.13)/(shot.life-.13);glow(q,(shot.heavy?23:10)*v,'#ffcf70',Math.max(0,1-a*5));for(let k=0;k<(shot.heavy?5:2);k++){let ang=k*2.4+shot.at*.6,sp=(shot.heavy?16:6)*v*a,pp={x:q.x+Math.cos(ang)*sp,y:q.y+Math.sin(ang)*sp-a*12*v};glow(pp,(3+a*(shot.heavy?18:7))*v,'#adada1',(1-a)*.23)}}
  }
  if(placement){const {x,y,ok,label}=placement;ctx.fillStyle=ok?'#70d9b341':'#f16d634d';ctx.strokeStyle=ok?'#91f1ce':'#ff9a8d';ctx.lineWidth=2;ctx.beginPath();for(const [i,[dx,dy]] of [[0,0],[1,0],[1,1],[0,1]].entries()){const X=x+dx,Y=y+dy,p=this.project(X,Y,terrainHeight(s,X,Y)+.06);i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y)}ctx.closePath();ctx.fill();ctx.stroke();const p=this.project(x+.5,y+.5,terrainHeight(s,x+.5,y+.5)+1.50);ctx.font='600 12px Segoe UI';ctx.textAlign='center';ctx.lineWidth=3;ctx.strokeStyle='#132529';const text=ok?label+' · ЛКМ': 'Нельзя строить здесь';ctx.strokeText(text,p.x,p.y-5);ctx.fillStyle=ok?'#bcffcf':'#ffb6a9';ctx.fillText(text,p.x,p.y-5)}
  if(drag){ctx.fillStyle='#e1d9a326';ctx.strokeStyle='#ffe4a2';ctx.lineWidth=1.3;ctx.fillRect(drag.x,drag.y,drag.X-drag.x,drag.Y-drag.y);ctx.strokeRect(drag.x,drag.y,drag.X-drag.x,drag.Y-drag.y)}
 }
 hit(x,y,accept=null){const dist=p=>Math.min(Math.hypot(p.x-x,p.y-y),p.p?Math.hypot(p.p.x-x,p.p.y-y):Infinity);return this.picks.filter(p=>(!accept||accept(p.obj))&&dist(p)<p.r).sort((a,b)=>accept?dist(a)-dist(b):Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y))[0]?.obj}
}

